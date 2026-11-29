import type { Timeline } from '@/features/recording';

import type { FrameCandidates } from './logic/arc';
import type { BallPoint } from './logic/ballPoint';
import type { Span } from './logic/spans';

/** What is known of one file of a point */
export type FileTrack = {
  /** Size of the analysed frames; undefined until the file has been opened */
  size: { width: number; height: number } | undefined;
  /** What the detector found in each frame read, in time order (seconds from the file's start) */
  frames: FrameCandidates[];
  /** The stretches of the file that have been read, without a hole */
  covered: Span[];
  /** The file has been read whole and its path worked out on all of it at once: nothing more to do */
  settled: boolean;
};

/**
 * What the ball tracking knows of one point: what it has read of each of its files, and the ball's
 * path through it. It only grows: reading a stretch again replaces what was known of it
 */
export type PointTrack = {
  files: FileTrack[];
  /** The ball's path, on the replay timeline, oldest first */
  points: BallPoint[];
  /** Size of the video as played, for the drawing */
  video: { width: number; height: number } | undefined;
  /** Size of the analysed frames, for the figures in pixels */
  frame: { width: number; height: number } | undefined;
};

/**
 * The ball tracking of every point looked at during a match, kept apart from the screen that
 * shows it: turning the tracking off, moving to another point or closing the replay loses
 * nothing, and coming back to a point finds it as it was left. Candidates are a few numbers per
 * frame: a whole match of them is small. In memory only, gone with the match
 */
export class PointTracks {
  private readonly byPoint = new Map<string, PointTrack>();

  /** The track of the point these files make, started empty the first time */
  of(timeline: Timeline): PointTrack {
    // The files, not the point's number: a point taken back hands its file to the next one
    const key = timeline.segments.map((segment) => segment.path).join('|');
    let track = this.byPoint.get(key);
    if (!track) {
      track = {
        files: timeline.segments.map(() => ({
          size: undefined,
          frames: [],
          covered: [],
          settled: false,
        })),
        points: [],
        video: undefined,
        frame: undefined,
      };
      this.byPoint.set(key, track);
    }
    return track;
  }
}
