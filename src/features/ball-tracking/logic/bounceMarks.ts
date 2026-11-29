import type { BallPoint } from './ballPoint';
import { findBounces } from './findBounces';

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
 * with no sound still gets its marks. `aspect`: the frame's height over its width.
 */
export function bounceMarks(
  points: readonly BallPoint[],
  peaks: readonly number[],
  aspect: number,
): BounceMark[] {
  return findBounces(points, aspect).map(({ t, x, y, miss }) => ({
    t,
    x,
    y,
    miss,
    heard: peaks.some((peak) => Math.abs(peak - t) <= SAME_MOMENT_S),
  }));
}
