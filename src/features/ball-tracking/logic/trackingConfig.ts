import type { Terrain } from '@/sports/tennis';

import { BALL_CONFIG, type BallConfig } from './ballConfig';

/**
 * What a terrain (place, surface, format) changes in the base (`BALL_CONFIG`, in ballConfig.ts,
 * where each setting is explained), and only that:
 *
 *   'outdoor-dirt-singles': { maxRedOverGreen: 25 },
 *
 * The rule: a value enters here only once a video of that terrain shows it is needed. The base
 * was measured on one video (outdoor, hard, singles, filmed from behind the baseline); clay is
 * the only terrain measured since (see `CLAY`). Still pictures say nothing about a ball that is
 * told apart by its motion: it takes a video.
 *
 * What to measure next (worked out, not measured):
 * - indoor: `brighterBy` is probably too strict (less light, a more blurred ball);
 * - doubles: nothing expected, the ball is looked for on the whole picture.
 *
 * Measured and no use: lowering `brighterBy`, `yellowerBy` or `motionThreshold` does not bring
 * back a ball in the far half of the court seen from a low camera. There it is 1 to 2 px behind
 * the net: one phone reads its own half of the court.
 */
/**
 * Clay: the « not redder than green » test goes. Measured on a clip filmed from behind the
 * baseline (outdoor clay, about 30 frames per second): coming down to a bounce the ball is
 * blurred into the orange ground and reads red 30 to 60 above green; the test threw it out on 7
 * frames in a row, right before the bounce. Without it the ball is seen on every frame through
 * the bounce, with no more false candidates (0.4 per frame). Same gain on an indoor clay clip.
 * Not on hard courts: there the test costs nothing and still keeps arms and legs out.
 */
const CLAY: Partial<BallConfig> = { maxRedOverGreen: 255 };

const BY_TERRAIN: Partial<Record<Terrain, Partial<BallConfig>>> = {
  'outdoor-dirt-singles': CLAY,
  'outdoor-dirt-doubles': CLAY,
  'indoor-dirt-singles': CLAY,
  'indoor-dirt-doubles': CLAY,
};

/** The ball detection and tracking settings for the terrain of the session: the base, then what it changes */
export const trackingConfig = (terrain: Terrain): BallConfig => ({
  ...BALL_CONFIG,
  ...BY_TERRAIN[terrain],
});
