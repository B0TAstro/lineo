/** A jump to a sound peak lands this long before it */
const PEAK_LEAD_SECONDS = 0.15;

/**
 * The moments worth a look, in time order, where ◀ ▶ stop: just before a loud sound (a hit, a
 * bounce, or anything else), or on a probable bounce, where its mark and its reading show
 */
export function lookMoments(peaks: readonly number[], bounces: readonly { t: number }[]): number[] {
  return [
    ...peaks.map((t) => Math.max(0, t - PEAK_LEAD_SECONDS)),
    ...bounces.map((bounce) => bounce.t),
  ].sort((a, b) => a - b);
}
