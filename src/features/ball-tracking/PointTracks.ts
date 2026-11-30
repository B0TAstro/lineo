import type { Timeline } from '@/features/recording';

import type { FrameCandidates } from './logic/arc';
import type { BallPoint } from './logic/ballPoint';
import type { Span } from './logic/spans';

/** What is known of one file: kept by its path, whatever point it belongs to */
export type FileTrack = {
  /** Size of the analysed frames; undefined until the file has been opened */
  size: { width: number; height: number } | undefined;
  /** Size of the video as played, for the drawing */
  video: { width: number; height: number } | undefined;
  /** What the detector found in each frame read, in time order (seconds from the file's start) */
  frames: FrameCandidates[];
  /** The stretches of the file that have been read, without a hole */
  covered: Span[];
  /** The ball's path through the file, in seconds from its start */
  points: BallPoint[];
  /** The file has been read whole and its path worked out on all of it at once: nothing more to do */
  settled: boolean;
};

/** What the ball tracking knows of one point: its files, in the order they play */
export type PointTrack = { files: FileTrack[] };

/**
 * The ball tracking of every file looked at during a match, kept apart from the screen that
 * shows it: turning the tracking off, moving to another point or closing the replay loses
 * nothing, and coming back finds it as it was left. Kept by file, not by point: a point taken
 * back gets the next one's file glued to it (and a point can have two files), so what was read
 * of a file stays, whatever point it ends up in. Candidates are a few numbers per frame: a whole
 * match of them is small. In memory only, gone with the match
 */
export class PointTracks {
  private readonly byFile = new Map<string, FileTrack>();

  /** The track of the point these files make: each file as known, started empty the first time */
  of(timeline: Timeline): PointTrack {
    return { files: timeline.segments.map((segment) => this.file(segment.path)) };
  }

  private file(path: string): FileTrack {
    let file = this.byFile.get(path);
    if (!file) {
      file = {
        size: undefined,
        video: undefined,
        frames: [],
        covered: [],
        points: [],
        settled: false,
      };
      this.byFile.set(path, file);
    }
    return file;
  }
}
