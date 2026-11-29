import type { Point } from './homography';

/** A line of the picture, in pixels: a·x + b·y + c = 0, with a² + b² = 1 */
export type ImageLine = readonly [a: number, b: number, c: number];

/** The line pixels of a picture, as two columns: only the first `count` are in use */
export type LinePixels = { xs: Float32Array; ys: Float32Array; count: number };

/** A pixel this close to a line belongs to it */
export const NEAR_PX = 2.5;

/** A line as the Hough transform gives it: its distance to the origin and its normal's angle */
export const fromPolar = (rho: number, theta: number): ImageLine => [
  Math.cos(theta),
  Math.sin(theta),
  -rho,
];

/** Signed distance from a point to the line, in pixels */
export const offset = ([a, b, c]: ImageLine, x: number, y: number) => a * x + b * y + c;

/** Where two lines cross; undefined when they are parallel */
export function meet(p: ImageLine, q: ImageLine): Point | undefined {
  const w = p[0] * q[1] - p[1] * q[0];
  if (Math.abs(w) < 1e-9) return undefined;
  return { x: (p[1] * q[2] - p[2] * q[1]) / w, y: (p[2] * q[0] - p[0] * q[2]) / w };
}

/** The line through two points; undefined when they are the same point */
export function through(p: Point, q: Point): ImageLine | undefined {
  const a = p.y - q.y;
  const b = q.x - p.x;
  const norm = Math.hypot(a, b);
  if (norm < 1e-9) return undefined;
  return [a / norm, b / norm, -(a * p.x + b * p.y) / norm];
}

/**
 * The least-squares line through the pixels near `line` (total least squares: the main axis of
 * the cloud), twice over, and how many pixels it rests on: 0 when too few to tell. `keep` leaves
 * out pixels that are near the line but not on its painted stretch
 */
export function refit(
  line: ImageLine,
  { xs, ys, count }: LinePixels,
  keep?: (x: number, y: number) => boolean,
): { line: ImageLine; support: number } {
  let current = line;
  let support = 0;
  for (let pass = 0; pass < 2; pass++) {
    const [a, b, c] = current;
    let n = 0;
    let sx = 0;
    let sy = 0;
    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (let i = 0; i < count; i++) {
      const x = xs[i] as number;
      const y = ys[i] as number;
      if (Math.abs(a * x + b * y + c) >= NEAR_PX || (keep && !keep(x, y))) continue;
      n++;
      sx += x;
      sy += y;
      sxx += x * x;
      syy += y * y;
      sxy += x * y;
    }
    if (n < 20) return { line: current, support: 0 };
    const mx = sx / n;
    const my = sy / n;
    // The direction of the cloud's main axis
    const angle =
      0.5 * Math.atan2(2 * (sxy - n * mx * my), sxx - n * mx * mx - (syy - n * my * my));
    const na = -Math.sin(angle);
    const nb = Math.cos(angle);
    current = [na, nb, -(na * mx + nb * my)];
    support = n;
  }
  return { line: current, support };
}

/** Where the line enters and leaves a picture; undefined when it misses it */
export function endsInPicture(
  [a, b, c]: ImageLine,
  width: number,
  height: number,
): [Point, Point] | undefined {
  const points: Point[] = [];
  if (Math.abs(b) > 1e-9) {
    points.push({ x: 0, y: -c / b }, { x: width - 1, y: -(a * (width - 1) + c) / b });
  }
  if (Math.abs(a) > 1e-9) {
    points.push({ x: -c / a, y: 0 }, { x: -(b * (height - 1) + c) / a, y: height - 1 });
  }
  const inside = points
    .filter((p) => p.x >= -1 && p.x <= width && p.y >= -1 && p.y <= height)
    .sort((p, q) => p.x - q.x || p.y - q.y);
  const first = inside[0];
  const last = inside.at(-1);
  return first && last && inside.length >= 2 ? [first, last] : undefined;
}
