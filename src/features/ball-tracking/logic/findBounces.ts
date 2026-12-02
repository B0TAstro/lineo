import type { BallPoint } from './ballPoint';

/**
 * Where the ball probably met the ground: fractions of the frame like a `BallPoint`, `t` on the
 * same clock. `miss`: how far apart the two flights are where they meet, of the frame width
 * (small: the place is well known)
 */
export type Bounce = { t: number; x: number; y: number; miss: number };

/**
 * Where the camera stands, which says how the court's length shows in the picture. `behind`: the
 * phone stands behind a baseline, the length is the depth of the picture (towards or away from the
 * camera). `side`: the length runs across the picture, left to right
 */
export type CameraView = 'behind' | 'side';

/**
 * Two flights further apart in time than this are not joined: the ball was lost in between.
 * 0.45 and not 0.3: a ball that bounces at a player's feet is lost for about 0.37 s (it merges
 * with the player's moving area), just over the former limit. Measured on a steady high view of a
 * rally: 6 bounces read instead of 4, the 2 gained checked frame by frame; on 9 other clips one
 * more mark, nothing lost. At 0.6 marks appear on hits.
 */
const MAX_GAP_S = 0.45;
/** The two flights must come this close to each other, of the frame width */
const MAX_MISS = 0.025;
/** They may meet this long before the end of the first, or after the start of the second */
const REACH_S = 0.1;
const STEP_S = 0.002;
/**
 * Turning upwards in the picture after going down: its downward speed drops by at least this, in
 * frame widths per second. It need not go up the picture: close to a camera behind the baseline,
 * a ball that bounces towards it rises less fast than it comes nearer, and keeps going down the
 * picture, only slower (at 5 m from a camera 1.5 m high, 5 m/s up and 20 m/s towards it). Asking
 * for an upward speed would lose the bounces this phone reads best; a hit is told by the way along
 * the court instead (`wayOf`)
 */
const TURN = 0.04;
/** Leaving this much faster than it came: a racket adds speed, the ground only takes some */
const FASTER = 1.3;
/** Sideways speed, in frame widths per second, above which a change of side is a change of course */
const SIDEWAYS = 0.05;
/** Frames where the ball was seen, at least, to tell whether a flight comes closer or goes away */
const SIZE_FRAMES = 6;
/**
 * How much the ball's size must change over a flight to say it comes closer or goes away: the
 * size at its end over the size at its start. Far from the camera the ball is 3 to 4 px, read to
 * the half pixel: less than this is the noise of the reading, not a change of distance
 */
const SIZE_CHANGE = 1.3;

/** Along the court's length: towards the camera (1), away from it (-1), or not known (0) */
type Way = 1 | -1 | 0;
type Flight = { points: BallPoint[]; first: BallPoint; last: BallPoint };

/**
 * Which way a flight goes along the court's length, seen from behind a baseline: a ball coming
 * closer grows in the picture, one going away shrinks. One frame says nothing (a blob of a few
 * pixels); the whole flight does: its size over its last third against its size over its first
 * third, each taken as the largest reading of that third.
 *
 * The largest, not a slope nor a median: a reading is wrong one way only. A ball half hidden, or
 * passing in front of the white net band, reads 1 px instead of 4, sometimes for several frames
 * in a row; it never reads larger than it is. Measured on a true bounce: after it the ball read
 * 4, 4, 3.5, 3, 3.5, 3, 3, 3.5, 3, 3, 3, 1, 1, 1, 1, 1, 3.5 px; a slope and a median both said
 * « going away », which made the bounce a hit. The largest readings say 4 then 3.5: no change.
 */
function wayOf(points: readonly BallPoint[]): Way {
  const seen = points.filter((point) => point.state === 'detected' && point.r > 0);
  if (seen.length < SIZE_FRAMES) return 0;
  const third = Math.max(2, Math.floor(seen.length / 3));
  const start = Math.max(...seen.slice(0, third).map((point) => point.r));
  const end = Math.max(...seen.slice(-third).map((point) => point.r));
  const change = end / start;
  return change >= SIZE_CHANGE ? 1 : change <= 1 / SIZE_CHANGE ? -1 : 0;
}

/**
 * The probable bounces along the ball's path. The path is a chain of flights, each a parabola
 * (`trackClip`): where one ends and the next begins, the ball met something, the ground or a
 * racket. It is a probable bounce when the ball was going down the picture and leaves going up,
 * unless it clearly was hit.
 *
 * What tells a hit from a bounce is the court's length: a bounce keeps the ball going towards the
 * same baseline (only its height turns), a hit sends it back to the other one. Seen from behind
 * a baseline, that is the depth of the picture, read from the ball's size: a ball that came
 * closer and leaves going away was hit. The way is carried from flight to flight, kept through a
 * bounce and turned at a hit: a flight too short to read (a bounce at a player's feet, hit right
 * after) still has the way it came with, and hits and bounces come in turn. Seen from the side,
 * the length runs across the picture: the ball going back the other way sideways was hit. Both
 * views also take a ball leaving much faster than it came as hit: a racket adds speed, the ground
 * only takes some.
 *
 * The place is where the two parabolas come closest, between two frames: at 30 frames per second
 * the ball travels up to a metre from one frame to the next, the ground is never filmed.
 *
 * « Probable » and not more: the ball's size is a blob of a few pixels, far away too small to
 * read, and a volley or a ball hit low still look alike. A mark on a racket shows at once on the
 * video; a bounce missed would leave the players without a reading. `aspect`: the frame's height
 * over its width, to measure distances in one unit.
 */
export function findBounces(
  points: readonly BallPoint[],
  aspect: number,
  view: CameraView = 'behind',
): Bounce[] {
  const flights: Flight[] = [];
  for (const point of points) {
    const flight = flights.at(-1);
    // Points of one flight share its start (`flight`): a change of it is the next flight
    if (flight && flight.last.flight === point.flight) {
      flight.points.push(point);
      flight.last = point;
    } else flights.push({ points: [point], first: point, last: point });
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
  // The way the ball goes along the court's length, carried from flight to flight
  let way: Way = view === 'behind' ? wayOf(flights[0]?.points ?? []) : 0;
  for (let i = 0; i + 1 < flights.length; i++) {
    const coming = flights[i] as Flight;
    const leaving = flights[i + 1] as Flight;
    const before = coming.last;
    const after = leaving.first;
    const read = view === 'behind' ? wayOf(coming.points) : 0;
    const came: Way = read !== 0 ? read : way;
    const left: Way = view === 'behind' ? wayOf(leaving.points) : 0;
    // The way after this junction, whatever it turns out to be: what is read wins
    way = left;

    if (after.t - before.t > MAX_GAP_S) {
      way = 0;
      continue;
    }

    let best = { miss: Infinity, t: before.t };
    for (let t = before.t - REACH_S; t <= after.t + REACH_S; t += STEP_S) {
      const a = at(before, t);
      const b = at(after, t);
      const miss = Math.hypot(a.x - b.x, (a.y - b.y) * aspect);
      if (miss < best.miss) best = { miss, t };
    }
    if (best.miss > MAX_MISS) continue;

    const into = at(before, best.t);
    const out = at(after, best.t);
    const turnedUp = into.vy > 0 && out.vy < into.vy - TURN;
    const faster = Math.hypot(out.vx, out.vy) > FASTER * Math.hypot(into.vx, into.vy);
    const sideways =
      into.vx * out.vx < 0 && Math.min(Math.abs(into.vx), Math.abs(out.vx)) > SIDEWAYS;
    // Back towards the other baseline: closer then away, or away then closer
    const sentBack = came !== 0 && left !== 0 && came !== left;
    const hit = faster || sideways || sentBack;
    if (hit) {
      // Too short to read after a hit: it goes the other way from what came
      if (left === 0 && came !== 0) way = came === 1 ? -1 : 1;
      continue;
    }
    // A bounce keeps the way it came with, for a next flight too short to read
    if (left === 0) way = came;
    if (!turnedUp) continue;
    bounces.push({ t: best.t, x: (into.x + out.x) / 2, y: (into.y + out.y) / 2, miss: best.miss });
  }
  return bounces;
}
