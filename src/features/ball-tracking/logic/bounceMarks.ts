import type { BallPoint } from './ballPoint';
import { type CameraView, findBounces } from './findBounces';

/**
 * A probable bounce to draw, in fractions of the frame like a `BallPoint`. `heard`: a loud sound
 * came with it, which a ball meeting the ground makes (a racket does too: the sound says
 * something happened then, not what). `miss`: how far apart the two flights are where they meet,
 * of the frame width: how well the place is known
 */
export type BounceMark = { t: number; x: number; y: number; miss: number; heard: boolean };

/** A sound and a bounce further apart than this are not the same moment */
const SAME_MOMENT_S = 0.08;

/**
 * The marks drawn on the ground: where the ball's path says it probably bounced (`findBounces`),
 * each told whether a loud sound came with it. The path decides, the sound only confirms: a clip
 * with no sound still gets its marks. `aspect`: the frame's height over its width; `view`: where the
 * camera stands, which says how a hit shows (`findBounces`)
 */
export function bounceMarks(
  points: readonly BallPoint[],
  peaks: readonly number[],
  aspect: number,
  view: CameraView,
): BounceMark[] {
  return findBounces(points, aspect, view).map(({ t, x, y, miss }) => ({
    t,
    x,
    y,
    miss,
    heard: peaks.some((peak) => Math.abs(peak - t) <= SAME_MOMENT_S),
  }));
}

/** A mark shows from just before its moment and stays this long after it */
const MARK_EARLY_S = 0.05;
const MARK_STAYS_S = 1.2;

/** Whether a mark is on screen at this time: the drawing and the reading go by the same rule */
export const onScreen = (mark: BounceMark, timeS: number) =>
  timeS >= mark.t - MARK_EARLY_S && timeS <= mark.t + MARK_STAYS_S;

/**
 * The bounce the players have in front of them: the latest whose mark is on screen. The reading
 * is about that one only, never one the app picked elsewhere in the point
 */
export const markOnScreen = (marks: readonly BounceMark[], timeS: number) =>
  marks.filter((mark) => onScreen(mark, timeS)).at(-1);
