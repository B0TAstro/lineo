import { type Homography, type Point, solve } from './homography';

/**
 * The homography that best takes the `from` points onto the `to` points (least squares), for 4
 * points or more: with more than 4, a wrong point no longer bends the whole court. Solved through
 * the normal equations, with each column brought to the same size first: court centimetres run to
 * 2377 and their products with pixels to millions, which would drown the small terms otherwise
 */
export function fitHomography(
  from: readonly Point[],
  to: readonly Point[],
): Homography | undefined {
  const rows: number[][] = [];
  const right: number[] = [];
  from.forEach(({ x, y }, i) => {
    const { x: u, y: v } = to[i] ?? { x: 0, y: 0 };
    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]);
    right.push(u, v);
  });
  if (rows.length < 8) return undefined;
  const scale = Array.from({ length: 8 }, (_, c) =>
    Math.max(...rows.map((row) => Math.abs(row[c] ?? 0)), 1e-12),
  );
  const normal: number[][] = [];
  for (let r = 0; r < 8; r++) {
    const line: number[] = [];
    for (let c = 0; c <= 8; c++) {
      let sum = 0;
      rows.forEach((row, i) => {
        const left = (row[r] ?? 0) / (scale[r] ?? 1);
        sum += left * (c < 8 ? (row[c] ?? 0) / (scale[c] ?? 1) : (right[i] ?? 0));
      });
      line.push(sum);
    }
    normal.push(line);
  }
  const solution = solve(normal);
  if (!solution || solution.some((value) => !Number.isFinite(value))) return undefined;
  return [...solution.map((value, c) => value / (scale[c] ?? 1)), 1];
}
