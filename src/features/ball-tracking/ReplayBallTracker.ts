import { locate, type Timeline } from '@/features/recording';
import { Store } from '@/shared/lib/Store';

import type { FrameCandidates } from './logic/arc';
import { type BallConfig } from './logic/ballConfig';
import { type BallPoint, toBallPoint } from './logic/ballPoint';
import { firstGap, spanAt, withSpan } from './logic/spans';
import { trackClip } from './logic/trackClip';
import type { ClipFrames } from './native/ClipFrames';
import type { BallDetector } from './native/OpenCvDetector';
import type { FileTrack, PointTrack } from './PointTracks';

/** Reading starts this long before the time on screen: the ball's path needs what came before. */
const BEFORE_S = 1.5;
/** And goes on this long after it: the path needs what comes after too, and playing on finds it ready. */
const AHEAD_S = 1.5;
/** Further behind the time on screen than this, the reader jumps instead of catching up. */
const MAX_LAG_S = 0.5;
/** After such a jump, reading starts this long before the time on screen. */
const CATCH_UP_S = 0.2;
/** Half a frame at 120 fps: a frame this close to the time asked for is that frame. */
const SAME_FRAME_S = 0.004;
/**
 * The path is worked out again every so many frames read, and once reading has caught up. Not too
 * often, it runs on the JS thread.
 */
const TRACK_EVERY = 30;
/**
 * And each time on the frames of the last seconds only, not on the whole point: a long point
 * would take longer and longer. What is older keeps the path it had.
 */
const WINDOW_S = 8;
/** The first second of that window keeps its older path: an arc cut at the window's edge is worse */
const WINDOW_EDGE_S = 1;
/**
 * A file of at most this many frames (30 s at 60 frames per second) gets its path worked out
 * once more on all of it, when it has been read whole. Longer, it keeps the path found window
 * by window: one pass over it would hold the JS thread too long.
 */
const WHOLE_MAX = 1800;
/** Reading picks up this long before the end of what is known: the detector needs a few frames to start */
const OVERLAP_S = 0.1;
/** The time on screen has not moved for this long: the replay is paused, the rest of the point is read */
const IDLE_MS = 600;
/** With nothing to read, the reader looks again this often */
const POLL_MS = 100;

export type BallTrackState = {
  on: boolean;
  /** The ball's path through what has been read of the point, oldest first */
  points: BallPoint[];
  /** Frames read of the point, and how many of them show the ball. */
  frames: number;
  seen: number;
  /** Size of the video as played, for the drawing. */
  video: { width: number; height: number } | undefined;
  /** Size of the analysed frames, for the figures in pixels. */
  frame: { width: number; height: number } | undefined;
  error: string | undefined;
  /** Every file of the point has been read from its first frame to its last */
  done: boolean;
};

/**
 * Dev figures, apart from the state: OpenCV's time changes at every frame read, and only the dev
 * HUD shows it, so the replay screen is not drawn again for it
 */
export type BallTrackFigures = {
  /** Time OpenCV took on the last frame, in ms. */
  ms: number;
  /** Time the last working out of the path took, in ms. */
  trackMs: number;
};

/** One run of the reader through a file: frames in a row from `startS` */
type Reading = {
  index: number;
  startS: number;
  /** The time it was started for: until reading gets there, it is not "behind". */
  aimS: number;
  /** Time of the last frame read; before the first, just before `startS`. */
  readS: number;
  ended: boolean;
  /** Frames read since the path was last worked out. */
  untracked: number;
};

/**
 * The ball tracked on the replay. While it is on, the frames around the time on screen are read
 * (native reader) and searched (OpenCV), from a little before it to a little after, and the ball's
 * path is worked out on them (`logic/trackClip`): a replay is a file, what comes after a frame is
 * known as well as what came before.
 *
 * What is read is kept for good, in the point's track (`PointTracks`): the candidates of each
 * frame and which stretches of each file they cover. Reading only goes where nothing is known
 * yet; while the replay is paused, it goes on to the stretches left, until the whole point is
 * known (`done`). Turning it off only stops the reader and hides the path: turned on again, or
 * back on this point later, it starts from what it knew. Nothing runs while it is off, nor while
 * the match is filmed.
 */
export class ReplayBallTracker {
  readonly store: Store<BallTrackState>;
  readonly figures = new Store<BallTrackFigures>({ ms: 0, trackMs: 0 });
  /** Made the first time the tracking is turned on: a point only watched needs no OpenCV */
  private detector: BallDetector | undefined;
  private generation = 0;
  private target = 0;
  private followedAt = 0;
  /** The generation the running pump works for: at most one pump per generation. */
  private pumping = -1;
  private reading: Reading | undefined;

  constructor(
    private readonly timeline: Timeline,
    private readonly frames: ClipFrames,
    private readonly createDetector: () => BallDetector,
    private readonly config: BallConfig,
    /** What is already known of this point, and where what is read goes */
    private readonly track: PointTrack,
  ) {
    this.store = new Store<BallTrackState>({
      on: false,
      error: undefined,
      ...this.known(),
    });
  }

  /** Off: the reader stops and the path is hidden; what is known of the point stays */
  setOn(on: boolean) {
    this.release();
    this.store.set({ on, error: undefined, ...this.known() });
  }

  /** The time on screen, on the replay timeline: reading keeps a little ahead of it. */
  follow(timeS: number) {
    if (!this.store.get().on) return;
    this.target = timeS;
    this.followedAt = performance.now();
    if (this.pumping !== this.generation) void this.pump(this.generation);
  }

  /** Lets the reader go (another point, the replay closed). The point's track is kept. */
  stop() {
    this.release();
    this.detector?.dispose();
    this.detector = undefined;
    this.store.set({ on: false });
  }

  private release() {
    this.generation++;
    this.reading = undefined;
    this.detector?.reset();
    this.frames.close();
  }

  /** What the point's track says, as the screen reads it: each file's path at its place in the point */
  private known() {
    const { files } = this.track;
    const points = files.flatMap((file, i) => {
      const offsetS = this.timeline.segments[i]?.offsetS ?? 0;
      return offsetS === 0 ? file.points : file.points.map((point) => shifted(point, offsetS));
    });
    return {
      points,
      frames: files.reduce((sum, file) => sum + file.frames.length, 0),
      seen: points.filter((point) => point.state === 'detected').length,
      video: files.find((file) => file.video)?.video,
      frame: files.find((file) => file.size)?.size,
      done: files.every(
        (file, i) => !firstGap(file.covered, this.timeline.segments[i]?.durationS ?? 0),
      ),
    };
  }

  /**
   * Where to read next. `following`: around the time on screen, where nothing is known yet,
   * starting at the time on screen if what is known stops before it, else at the end of what is
   * known; then, once the replay is paused, the first stretch of the point nothing is known of.
   * Undefined when there is nothing to read for now.
   */
  private wanted():
    { index: number; fromS: number; toS: number; aimS: number; following: boolean } | undefined {
    const { index, localS } = locate(this.timeline, this.target);
    const segment = this.timeline.segments[index];
    const file = this.track.files[index];
    if (!segment || !file) return undefined;
    const toS = Math.min(segment.durationS, localS + AHEAD_S);
    const now = spanAt(file.covered, localS);
    if (now && now.to < toS - SAME_FRAME_S) {
      return { index, fromS: Math.max(0, now.to - OVERLAP_S), toS, aimS: localS, following: true };
    }
    if (!now) {
      // Nothing known at the time on screen: from a little before it, or from where what is
      // known before it stops
      const before = spanAt(file.covered, Math.max(0, localS - BEFORE_S));
      const fromS = before ? before.to - OVERLAP_S : localS - BEFORE_S;
      return { index, fromS: Math.max(0, fromS), toS, aimS: localS, following: true };
    }
    if (performance.now() - this.followedAt < IDLE_MS) return undefined;
    for (let i = 0; i < this.track.files.length; i++) {
      const gap = firstGap(
        this.track.files[i]?.covered ?? [],
        this.timeline.segments[i]?.durationS ?? 0,
      );
      if (gap) {
        const from = Math.max(0, gap.from - OVERLAP_S);
        return { index: i, fromS: from, toS: gap.to, aimS: from, following: false };
      }
    }
    return undefined;
  }

  private async pump(generation: number) {
    this.pumping = generation;
    try {
      for (;;) {
        if (generation !== this.generation) return;
        const want = this.wanted();
        const reading = this.reading;
        if (!want) {
          if (reading && reading.untracked > 0) this.trackWindow(reading);
          // Nothing to read for now: either the replay plays on and what it needs is ready, or it
          // is paused and the rest of the point waits for it to have been still a moment
          if (this.store.get().done) return;
          await new Promise<void>((resolve) => setTimeout(resolve, POLL_MS));
          continue;
        }
        const here = reading && reading.index === want.index && !reading.ended;
        // Too far behind the time on screen (a jump ahead, playback faster than the analysis):
        // from just before it. Measured from where the reader is, not from what it was asked for;
        // the stretch skipped is read later, in a pause
        if (
          here &&
          want.following &&
          want.aimS >= reading.startS - SAME_FRAME_S &&
          want.aimS - Math.max(reading.readS, reading.aimS) > MAX_LAG_S
        ) {
          if (reading.untracked > 0) this.trackWindow(reading);
          await this.open(want.index, Math.max(0, want.aimS - CATCH_UP_S), want.aimS);
          continue;
        }
        // Another file, back before this run (the time on screen for the replay, the stretch for
        // a pause), or a stretch further on: a new run
        const back = want.following ? want.aimS : want.fromS;
        if (
          !here ||
          back < reading.startS - SAME_FRAME_S ||
          want.fromS > reading.readS + OVERLAP_S + MAX_LAG_S
        ) {
          if (reading && reading.untracked > 0) this.trackWindow(reading);
          await this.open(want.index, want.fromS, want.aimS);
          continue;
        }
        if (reading.readS >= want.toS - SAME_FRAME_S) {
          if (reading.untracked > 0) this.trackWindow(reading);
          continue;
        }

        const pixels = await this.frames.next();
        if (generation !== this.generation) return;
        const file = this.track.files[reading.index];
        const segment = this.timeline.segments[reading.index];
        if (!file || !segment) return;
        if (pixels.byteLength === 0) {
          // The reader met the end: only now is the end of the file known
          reading.ended = true;
          file.covered = withSpan(file.covered, { from: reading.startS, to: segment.durationS });
          this.trackWindow(reading);
          continue;
        }
        reading.readS = this.frames.time();
        this.search(reading, file, pixels);
        if (reading.untracked >= TRACK_EVERY) this.trackWindow(reading);
      }
    } catch (reason) {
      if (generation === this.generation) this.store.set({ error: String(reason) });
    } finally {
      if (this.pumping === generation) this.pumping = -1;
    }
  }

  private async open(index: number, startS: number, aimS: number) {
    const generation = this.generation;
    const segment = this.timeline.segments[index];
    const file = this.track.files[index];
    if (!segment || !file) return;
    const size = await this.frames.open(
      segment.path,
      startS,
      segment.durationS,
      this.config.maxSide,
    );
    if (generation !== this.generation) return;
    // The detector compares each frame with its neighbours: a jump in time starts it over
    this.detector?.reset();
    this.reading = {
      index,
      startS,
      aimS,
      readS: startS - SAME_FRAME_S,
      ended: false,
      untracked: 0,
    };
    // The same objects while the size stays: the screen only draws again for a new size
    if (file.size?.width !== size.width || file.size.height !== size.height) {
      file.size = { width: size.width, height: size.height };
    }
    if (file.video?.width !== size.videoWidth || file.video.height !== size.videoHeight) {
      file.video = { width: size.videoWidth, height: size.videoHeight };
    }
    this.store.set({ video: file.video, frame: file.size });
  }

  /** One more frame for the detector: the frames it can now judge join what is known of the file. */
  private search(reading: Reading, file: FileTrack, pixels: ArrayBuffer) {
    const size = file.size;
    if (!size) return;
    const start = performance.now();
    // It judges a frame against the ones after it: its answers are a frame or two behind, and
    // carry their own time. A repeated frame (screen recordings) gets no answer.
    const detector = (this.detector ??= this.createDetector());
    const judged = detector.detect({ pixels, ...size, format: 'rgb' }, reading.readS);
    this.figures.set({ ms: performance.now() - start });
    reading.untracked += judged.length;
    addFrames(file, judged);
    file.covered = withSpan(file.covered, { from: reading.startS, to: reading.readS });
  }

  /**
   * The ball's path through the last seconds read, put in place of what was known of them. The
   * rest of the file keeps its path. Times are the file's own: the point places it
   */
  private trackWindow(reading: Reading) {
    reading.untracked = 0;
    const file = this.track.files[reading.index];
    const size = file?.size;
    if (!file || !size) return;
    const start = performance.now();
    const durationS = this.timeline.segments[reading.index]?.durationS ?? 0;
    if (!file.settled && !firstGap(file.covered, durationS) && file.frames.length <= WHOLE_MAX) {
      // The file is known from end to end: its path once more, on all of it at once. Read in
      // several runs, it had seams where a run started; this is the path that stays.
      file.points = trackClip(file.frames, size, this.config).map((ball) =>
        toBallPoint(ball, size),
      );
      file.settled = true;
      this.figures.set({ trackMs: performance.now() - start });
      this.store.set(this.known());
      return;
    }
    if (file.settled) return;
    const fromS = Math.max(reading.startS, reading.readS - WINDOW_S);
    const window = file.frames.filter((frame) => frame.t >= fromS && frame.t <= reading.readS);
    const balls = trackClip(window, size, this.config);
    // An arc cut by the window's edge is worse than the one found earlier with what came before
    const older = file.frames.some((frame) => frame.t < fromS - SAME_FRAME_S);
    const keepUntil = fromS + (older ? WINDOW_EDGE_S : 0);
    const until = reading.readS;
    const fresh = balls
      .map((ball) => toBallPoint(ball, size))
      .filter((point) => point.t >= keepUntil);
    file.points = [
      ...file.points.filter((point) => point.t < keepUntil || point.t > until),
      ...fresh,
    ].sort((a, b) => a.t - b.t);
    this.figures.set({ trackMs: performance.now() - start });
    this.store.set(this.known());
  }
}

/** A point of a file's path, placed in the point: the file starts `offsetS` into it */
const shifted = (point: BallPoint, offsetS: number): BallPoint => ({
  ...point,
  t: point.t + offsetS,
  ...(point.flight !== undefined && { flight: point.flight + offsetS }),
});

/**
 * The frames just judged join those known of the file, in place of what was known at their
 * times. Reading on past everything known, the usual case, only appends: a long point is not
 * copied again at every frame
 */
function addFrames(file: FileTrack, judged: readonly FrameCandidates[]) {
  const first = judged[0];
  const last = judged.at(-1);
  if (!first || !last) return;
  const newest = file.frames.at(-1);
  if (!newest || newest.t < first.t - SAME_FRAME_S) {
    file.frames.push(...judged);
    return;
  }
  file.frames = [
    ...file.frames.filter((frame) => frame.t < first.t - SAME_FRAME_S),
    ...judged,
    ...file.frames.filter((frame) => frame.t > last.t + SAME_FRAME_S),
  ];
}
