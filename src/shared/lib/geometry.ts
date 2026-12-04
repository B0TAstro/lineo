/** A point on a picture or on the ground, in whatever unit its caller works in */
export type Point = { x: number; y: number };

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
