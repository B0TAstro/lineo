import type { Point } from './homography';

/** The point the finger is on, if one is within `reach` (in pt) */
export function nearestPoint(points: Point[], at: Point, reach: number): number | undefined {
  let best: number | undefined;
  let bestDistance = reach;
  points.forEach((p, i) => {
    const d = Math.hypot(p.x - at.x, p.y - at.y);
    if (d < bestDistance) {
      best = i;
      bestDistance = d;
    }
  });
  return best;
}

/** A point kept inside the picture (fractions of it) */
export const clampToPicture = ({ x, y }: Point): Point => ({
  x: Math.min(Math.max(x, 0), 1),
  y: Math.min(Math.max(y, 0), 1),
});
