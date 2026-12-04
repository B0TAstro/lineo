import type { FrameCandidates } from './arc';
import type { FileTrack } from './PointTracks';

/** Half a frame at 120 fps: a frame this close to the time asked for is that frame. */
export const SAME_FRAME_S = 0.004;

/**
 * The frames just judged join those known of the file, in place of what was known at their
 * times. Reading on past everything known, the usual case, only appends: a long point is not
 * copied again at every frame
 */
export function addFrames(file: FileTrack, judged: readonly FrameCandidates[]) {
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
