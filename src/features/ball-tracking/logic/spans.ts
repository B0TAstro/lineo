/** A stretch of time, in seconds */
export type Span = { from: number; to: number };

/** Two stretches this close are one: frames are a few hundredths of a second apart */
const TOUCHING_S = 0.1;
/** A file's first frame may come a little after 0 */
const EDGE_S = 0.15;

/** The stretches with one more: merged with those it touches or overlaps. Sorted, apart. */
export function withSpan(spans: readonly Span[], add: Span): Span[] {
  if (add.to < add.from) return [...spans];
  const merged = { ...add };
  const apart: Span[] = [];
  for (const span of spans) {
    if (span.to < merged.from - TOUCHING_S || span.from > merged.to + TOUCHING_S) apart.push(span);
    else {
      merged.from = Math.min(merged.from, span.from);
      merged.to = Math.max(merged.to, span.to);
    }
  }
  return [...apart, merged].sort((a, b) => a.from - b.from);
}

/** The stretch that holds a time, if one does */
export const spanAt = (spans: readonly Span[], t: number): Span | undefined =>
  spans.find((span) => t >= span.from - TOUCHING_S && t <= span.to + TOUCHING_S);

/**
 * The first stretch of a file of `durationS` that no stretch covers; undefined when it is whole.
 * The end is only covered once the reader has met it (a stretch then goes to `durationS`): a
 * last frame read a little before the end does not say none comes after it
 */
export function firstGap(spans: readonly Span[], durationS: number): Span | undefined {
  let at = 0;
  for (const span of spans) {
    if (span.from > at + EDGE_S) return { from: at, to: span.from };
    at = Math.max(at, span.to);
  }
  return at < durationS ? { from: at, to: durationS } : undefined;
}
