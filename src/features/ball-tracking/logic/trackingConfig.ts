import type { Terrain } from '@/sports/tennis';

import { BALL_CONFIG, type BallConfig } from './ballConfig';

/**
 * What a terrain (place, surface, format) changes in the base (`BALL_CONFIG`, in ballConfig.ts,
 * where each setting is explained), and only that, e.g. a brightness threshold for one terrain:
 *
 *   'indoor-hard-singles': { brighterBy: 15 },
 *
 * The rule: a value enters here only once a video of that terrain shows it is needed. The base
 * was measured on one video (outdoor, hard, singles, filmed from behind the baseline); clay
 * (see `CLAY`) and indoor hard courts (see `INDOOR_HARD`) are the terrains measured since. Still
 * pictures say nothing about a ball that is told apart by its motion: it takes a video.
 *
 * What to measure next (worked out, not measured):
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

/**
 * Indoor hard courts: a ball needs to be 15 grey levels brighter than before and after, not 25
 * (less light, a more blurred ball). Measured on two indoor hard clips at about 30 frames per
 * second: on one the ball is followed through a bounce it lost before (the bounce is found, and
 * heard); on the other nothing changes (same bounce, same reading). It does not bring back a
 * fast ball in front of the net: there it is a dim streak, which no threshold catches. Not for
 * indoor clay: measured there, it loses a little (27 % of frames followed instead of 29).
 */
const INDOOR_HARD: Partial<BallConfig> = { brighterBy: 15 };

const BY_TERRAIN: Partial<Record<Terrain, Partial<BallConfig>>> = {
  'outdoor-dirt-singles': CLAY,
  'outdoor-dirt-doubles': CLAY,
  'indoor-dirt-singles': CLAY,
  'indoor-dirt-doubles': CLAY,
  'indoor-hard-singles': INDOOR_HARD,
  'indoor-hard-doubles': INDOOR_HARD,
};

/** The ball detection and tracking settings for the terrain of the session: the base, then what it changes */
export const trackingConfig = (terrain: Terrain): BallConfig => ({
  ...BALL_CONFIG,
  ...BY_TERRAIN[terrain],
});
