import { Store } from '@/shared/lib/Store';

import type { CourtConfig } from './logic/courtConfig';
import type { Calibration } from './logic/courtGeometry';
import { detectCourt } from './logic/detectCourt';
import type { ReadStills } from './native/ClipStills';
import type { CreateLineMask } from './native/OpenCvLineMask';

/** A file the camera has finished writing; `startedAt`: when it started (`Date.now()`) */
export type CourtClip = { path: string; durationS: number; startedAt: number };

export type CourtFinderState = {
  /** `failed`: the last clip looked at showed no court that could be trusted */
  status: 'waiting' | 'searching' | 'found' | 'failed';
  /** Clips looked at since the camera last changed */
  attempts: number;
};

const START: CourtFinderState = { status: 'waiting', attempts: 0 };
/** Pictures taken from a clip, spread over its length: players move, lines do not */
const STILLS = 9;
/** Fewer pictures than this were read: the clip is not judged */
const MIN_STILLS = 3;

/** Thrown into a search that was dropped: it stops at its next pause */
class Dropped extends Error {}

/** What the finder is built with: the clip reader, the pixels (OpenCV), the settings, and a pause */
export type CourtFinderDeps = {
  readStills: ReadStills;
  createLineMask: CreateLineMask;
  /** The settings of the session's terrain */
  config: CourtConfig;
  /** Hands the thread back for a moment: the search is long, the app must stay alive */
  breathe: () => Promise<void>;
};

/**
 * Finds the court by itself, in the clips the camera writes: a few pictures of a clip, their
 * line mask (OpenCV), then the court model fitted to it (`logic/detectCourt`). One clip at a
 * time; a clip that shows no court is simply a failed attempt, the next clip is another one.
 * It only looks: what to do with a court found is the caller's business
 */
export class CourtFinder {
  readonly store = new Store<CourtFinderState>(START);
  /** Changes when a search is dropped: what it finds afterwards is ignored */
  private run = 0;
  private lastPath: string | undefined;
  /** The camera filming (front, back), and since when: clips started earlier are another picture */
  private picture: string | undefined;
  private since = Number.NEGATIVE_INFINITY;

  constructor(private readonly deps: CourtFinderDeps) {}

  /** The court in this clip; undefined when none is found, or when the clip is not looked at */
  readonly lookAt = async ({
    path,
    durationS,
    startedAt,
  }: CourtClip): Promise<Calibration | undefined> => {
    if (this.store.get().status === 'searching' || path === this.lastPath) return undefined;
    if (startedAt < this.since) return undefined;
    this.lastPath = path;
    const run = ++this.run;
    const dropped = () => run !== this.run;
    this.store.set({ status: 'searching' });
    const mask = this.deps.createLineMask(this.deps.config);
    let calibration: Calibration | undefined;
    try {
      const times = Array.from({ length: STILLS }, (_, i) => (durationS * (i + 0.5)) / STILLS);
      let read = 0;
      await this.deps.readStills(
        path,
        times,
        (image) => {
          mask.add(image);
          read++;
        },
        dropped,
      );
      const picture = !dropped() && read >= MIN_STILLS ? mask.finish() : undefined;
      // The search is long: dropped meanwhile, it stops at its next pause instead of running on
      const breathe = async () => {
        if (dropped()) throw new Dropped();
        await this.deps.breathe();
        if (dropped()) throw new Dropped();
      };
      if (picture) calibration = await detectCourt(picture, this.deps.config, breathe);
    } catch (e) {
      // Dropped, or the replay took the reader over: not a failure
      if (!dropped()) console.warn('Court detection failed', e);
    } finally {
      mask.release();
    }
    if (dropped()) return undefined;
    this.store.set({
      status: calibration ? 'found' : 'failed',
      attempts: this.store.get().attempts + 1,
    });
    return calibration;
  };

  /** Drops the search in progress (a replay opens, the match pauses): the clip is not judged */
  readonly drop = () => {
    if (this.store.get().status !== 'searching') return;
    this.run++;
    this.store.set({ status: 'waiting' });
  };

  /**
   * The camera filming. When it changes (front, back), what was found or missed before says
   * nothing about the new picture: everything starts again, and the clips it filmed are ignored
   */
  readonly showing = (picture: string) => {
    if (picture === this.picture) return;
    const first = this.picture === undefined;
    this.picture = picture;
    if (first) return;
    this.since = Date.now();
    this.run++;
    this.store.set(START);
  };
}
