import type { BallPoint } from './ballPoint';

/** A longer hole between two points is a lost track: the trail is not drawn across it */
const MAX_GAP_S = 0.1;

/** How many points, in time order, come at or before `t` */
export function countUpTo(points: readonly BallPoint[], t: number): number {
  let low = 0;
  let high = points.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if ((points[mid] as BallPoint).t <= t) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** The last points before `end`, cut at the first hole (where the track was lost) */
export function recentTrail(
  points: readonly BallPoint[],
  end: number,
  length: number,
): BallPoint[] {
  const trail: BallPoint[] = [];
  for (let i = end - 1; i >= 0 && trail.length < length; i--) {
    const point = points[i] as BallPoint;
    const newer = trail[0];
    if (newer && newer.t - point.t > MAX_GAP_S) break;
    trail.unshift(point);
  }
  return trail;
}
