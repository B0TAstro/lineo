import type { BallPoint } from './ballPoint';

/**
 * Where the ball probably met the ground: fractions of the frame like a `BallPoint`, `t` on the
 * same clock. `miss`: how far apart the two flights are where they meet, of the frame width
 * (small: the place is well known)
 */
export type Bounce = { t: number; x: number; y: number; miss: number };

/** Two flights further apart in time than this are not joined: the ball was lost in between */
const MAX_GAP_S = 0.3;
/** The two flights must come this close to each other, of the frame width */
const MAX_MISS = 0.025;
/** They may meet this long before the end of the first, or after the start of the second */
const REACH_S = 0.1;
const STEP_S = 0.002;
/** Going up the picture after going down: by at least this, in frame widths per second */
const TURN = 0.04;
/** Leaving this much faster than it came: a racket adds speed, the ground only takes some */
const FASTER = 1.3;
/** Sideways speed, in frame widths per second, above which a change of side is a change of course */
const SIDEWAYS = 0.05;

type Flight = { first: BallPoint; last: BallPoint };

/**
 * The probable bounces along the ball's path. The path is a chain of flights, each a parabola
 * (`trackClip`): where one ends and the next begins, the ball met something, the ground or a
 * racket. It is a probable bounce when the ball was going down the picture and leaves going up,
 * unless it clearly was hit: it leaves much faster than it came, or the other way sideways.
 *
 * The place is where the two parabolas come closest, between two frames: at 30 frames per second
 * the ball travels up to a metre from one frame to the next, the ground is never filmed.
 *
 * « Probable » and not more: seen from behind, a ball hit low and a ball that bounces draw the
 * same path, and no cue in the picture tells them apart for sure (measured: a player nearby, or
 * the ball's height against the player's, each lose true bounces at a player's feet). A mark on a
 * racket shows at once on the video; a bounce missed would leave the players without a reading.
 * `aspect`: the frame's height over its width, to measure distances in one unit.
 */
export function findBounces(points: readonly BallPoint[], aspect: number): Bounce[] {
  const flights: Flight[] = [];
  for (const point of points) {
    const flight = flights.at(-1);
    // One parabola has one acceleration: a change of it is the next flight
    if (flight && flight.last.ax === point.ax && flight.last.ay === point.ay) flight.last = point;
    else flights.push({ first: point, last: point });
  }

  const at = (from: BallPoint, t: number) => {
    const dt = t - from.t;
    return {
      x: from.x + from.vx * dt + (from.ax / 2) * dt * dt,
      y: from.y + from.vy * dt + (from.ay / 2) * dt * dt,
      vx: from.vx + from.ax * dt,
      vy: (from.vy + from.ay * dt) * aspect,
    };
  };

  const bounces: Bounce[] = [];
  for (let i = 0; i + 1 < flights.length; i++) {
    const before = (flights[i] as Flight).last;
    const after = (flights[i + 1] as Flight).first;
    if (after.t - before.t > MAX_GAP_S) continue;

    let best = { miss: Infinity, t: before.t };
    for (let t = before.t - REACH_S; t <= after.t + REACH_S; t += STEP_S) {
      const a = at(before, t);
      const b = at(after, t);
      const miss = Math.hypot(a.x - b.x, (a.y - b.y) * aspect);
      if (miss < best.miss) best = { miss, t };
    }
    if (best.miss > MAX_MISS) continue;

    const came = at(before, best.t);
    const left = at(after, best.t);
    const turnedUp = came.vy > 0 && left.vy < came.vy - TURN;
    const faster = Math.hypot(left.vx, left.vy) > FASTER * Math.hypot(came.vx, came.vy);
    const otherWay =
      came.vx * left.vx < 0 && Math.min(Math.abs(came.vx), Math.abs(left.vx)) > SIDEWAYS;
    if (!turnedUp || faster || otherWay) continue;
    bounces.push({
      t: best.t,
      x: (came.x + left.x) / 2,
      y: (came.y + left.y) / 2,
      miss: best.miss,
    });
  }
  return bounces;
}
