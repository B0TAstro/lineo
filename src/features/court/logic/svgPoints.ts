import type { Point } from './homography';

/** Points as an SVG polygon or polyline takes them: "x,y x,y …" */
export const svgPoints = (list: Point[]) => list.map(({ x, y }) => `${x},${y}`).join(' ');
