import type { ImageLine } from './imageLine';
import type { PaintedLine } from './paintedLines';

/** A point of the picture as (x, y, w): w = 0 is a point infinitely far away */
export type FarPoint = readonly [x: number, y: number, w: number];

/** One direction of the court: its lines, strongest first, and the point they all aim at */
export type LineFamily = { lines: ImageLine[]; point: FarPoint };

/** Strongest lines sorted into the two directions of the court */
const KEEP_LINES = 30;
/** Lines kept per direction */
const KEEP_FAMILY = 9;
/** A line aims at a point if it misses it by less than this angle (radians) */
const SAME_POINT = 0.03;

/**
 * Lines that are parallel on the ground all aim at one point of the picture (their vanishing
 * point; infinitely far when they look parallel). The group of lines sharing such a point that
 * carries the most paint is one direction of the court: lamp posts, fence posts and wall edges do
 * not join it. The most paint, not the most lines: two long court lines must outweigh a handful
 * of short ones from the fence or the next court.
 */
function aimingAtOnePoint(lines: readonly PaintedLine[]) {
  let best: number[] = [];
  let bestPoint: FarPoint | undefined;
  let bestPaint = 0;
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const p = (lines[i] as PaintedLine).line;
      const q = (lines[j] as PaintedLine).line;
      const x = p[1] * q[2] - p[2] * q[1];
      const y = p[2] * q[0] - p[0] * q[2];
      const w = p[0] * q[1] - p[1] * q[0];
      const norm = Math.hypot(x, y, w);
      if (norm < 1e-12) continue;
      const point: FarPoint = [x / norm, y / norm, w / norm];
      const group: number[] = [];
      let paint = 0;
      lines.forEach(({ line, support, mid }, k) => {
        // The angle by which the line misses the point, seen from the middle of the line
        const away = Math.hypot(point[0] - point[2] * mid.x, point[1] - point[2] * mid.y);
        const miss = Math.abs(line[0] * point[0] + line[1] * point[1] + line[2] * point[2]);
        if (miss < SAME_POINT * Math.max(away, 1e-12)) {
          group.push(k);
          paint += support;
        }
      });
      if (paint > bestPaint) {
        best = group;
        bestPoint = point;
        bestPaint = paint;
      }
    }
  }
  return { group: best, point: bestPoint };
}

/**
 * The two directions of the court: the group of lines aiming at one point with the most paint,
 * then the same among the rest. Which one runs across the court is not known yet: the fit tries
 * both. Undefined when a direction has fewer than 2 lines
 */
export function lineFamilies(found: readonly PaintedLine[]): [LineFamily, LineFamily] | undefined {
  const strongest = [...found].sort((a, b) => b.support - a.support).slice(0, KEEP_LINES);
  const first = aimingAtOnePoint(strongest);
  const rest = strongest.filter((_, k) => !first.group.includes(k));
  const second = aimingAtOnePoint(rest);
  if (!first.point || !second.point) return undefined;
  const pick = (from: readonly PaintedLine[], group: number[]) =>
    group
      .map((k) => from[k] as PaintedLine)
      .sort((a, b) => b.support - a.support)
      .slice(0, KEEP_FAMILY)
      .map(({ line }) => line);
  const one = pick(strongest, first.group);
  const two = pick(rest, second.group);
  if (one.length < 2 || two.length < 2) return undefined;
  return [
    { lines: one, point: first.point },
    { lines: two, point: second.point },
  ];
}
