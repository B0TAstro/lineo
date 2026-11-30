export type Place = 'indoor' | 'outdoor';
export type Surface = 'grass' | 'hard' | 'dirt';

/**
 * Where the match is played, as the host says it when creating the session.
 * What a camera sees of the ball changes with the light and with the ground: the detection picks its settings from it.
 * It never changes during a session.
 */
export type Court = { place: Place; surface: Surface };

/** How many players a side: doubles use the whole court, alleys included */
export type Format = 'singles' | 'doubles';

/**
 * A court and the match played on it, as one name: `indoor-hard-singles`, `outdoor-dirt-doubles`…
 * (2 places × 3 surfaces × 2 formats, 12 in all). Every setting that depends on where and how the
 * match is played is filed under it: the ball tracking's and the court detection's
 */
export type Terrain = `${Place}-${Surface}-${Format}`;

/** Singles or doubles, read back from a terrain's name */
export const formatOf = (terrain: Terrain): Format =>
  terrain.endsWith('-doubles') ? 'doubles' : 'singles';
