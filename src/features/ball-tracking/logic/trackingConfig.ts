import type { Terrain } from '@/sports/tennis';

import { BALL_CONFIG, type BallConfig } from './ballConfig';

/**
 * What a terrain (place, surface, format) changes in the base (`BALL_CONFIG`, in ballConfig.ts,
 * where each setting is explained), and only that:
 *
 *   'outdoor-dirt-singles': { maxRedOverGreen: 25 },
 *
 * The rule: a value enters here only once a video of that terrain shows it is needed. Today no
 * terrain changes anything: the base was measured on one video (outdoor, hard, singles, filmed
 * from behind the baseline) and no video of another terrain has been measured; still pictures say
 * nothing about a ball that is told apart by its motion.
 *
 * What to measure first (worked out from typical colours, not measured):
 * - dirt: `maxRedOverGreen` probably throws out a ball of 2 to 3 px near the ground, where its
 *   colour mixes with the orange;
 * - indoor: `brighterBy` is probably too strict (less light, a more blurred ball);
 * - doubles: nothing expected, the ball is looked for on the whole picture.
 */
const BY_TERRAIN: Partial<Record<Terrain, Partial<BallConfig>>> = {};

/** The ball detection and tracking settings for the terrain of the session: the base, then what it changes */
export const trackingConfig = (terrain: Terrain): BallConfig => ({
  ...BALL_CONFIG,
  ...BY_TERRAIN[terrain],
});
