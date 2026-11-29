import type { CourtConfig } from './courtConfig';
import {
  endsInPicture,
  fromPolar,
  type ImageLine,
  type LinePixels,
  NEAR_PX,
  refit,
} from './imageLine';

/** A painted line found in the picture: the line, how long its paint is, and its middle */
export type PaintedLine = { line: ImageLine; support: number; mid: { x: number; y: number } };

/** Hough peaks looked at, strongest first */
const MAX_PEAKS = 400;
/** Peaks looked at between two pauses that let the app breathe */
const PEAKS_PER_BREATH = 25;
/** Pixels this close to a kept line are used up */
const CLAIM_PX = 6;
/** Two lines closer than this where they cross the picture's edges are one */
const SAME_LINE_PX = 7;

/** The line pixels of a mask (255 on a line), as coordinates */
export function linePixels(mask: Uint8Array, width: number, height: number): LinePixels {
  let count = 0;
  for (let i = 0; i < mask.length; i++) if (mask[i]) count++;
  const xs = new Float32Array(count);
  const ys = new Float32Array(count);
  let n = 0;
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      if (!mask[row + x]) continue;
      xs[n] = x;
      ys[n] = y;
      n++;
    }
  }
  return { xs, ys, count };
}

/**
 * One line per painted line. The Hough peaks are taken strongest first: each is refitted on the
 * line pixels nobody has claimed yet, cut down to its longest stretch of continuous paint, then
 * claims its pixels. The weaker peaks along the same paint find nothing left.
 *
 * Paint is continuous: a line that only threads through scattered specks (a crowd, a fence) has
 * no long stretch and is dropped. `peaks` are (rho, theta) pairs. `breathe` hands the thread back
 * now and then: every peak is a pass over the line pixels.
 */
export async function paintedLines(
  all: LinePixels,
  width: number,
  height: number,
  peaks: Float32Array,
  { minSupport, maxGap }: CourtConfig,
  breathe: () => Promise<void>,
): Promise<PaintedLine[]> {
  // A working copy: claimed pixels are removed from it
  const pixels: LinePixels = { xs: all.xs.slice(), ys: all.ys.slice(), count: all.count };
  const { xs, ys } = pixels;
  // Positions along a line, in pixels, shifted to be positive
  const reach = Math.ceil(Math.hypot(width, height)) + 2;
  const lit = new Uint8Array(2 * reach + 1);
  const kept: PaintedLine[] = [];
  const total = Math.min(peaks.length / 2, MAX_PEAKS);

  for (let p = 0; p < total && pixels.count >= minSupport; p++) {
    if (p % PEAKS_PER_BREATH === PEAKS_PER_BREATH - 1) await breathe();
    const rough = fromPolar(peaks[2 * p] as number, peaks[2 * p + 1] as number);
    // Most peaks are a kept line again, a hair off: told from where it crosses the picture's
    // edges, without a pass over the pixels
    const ends = endsInPicture(rough, width, height);
    if (!ends) continue;
    const again = kept.some(({ line: [a, b, c] }) =>
      ends.every(({ x, y }) => Math.abs(a * x + b * y + c) < SAME_LINE_PX),
    );
    if (again) continue;

    let near = 0;
    for (let i = 0; i < pixels.count; i++) {
      const d = rough[0] * (xs[i] as number) + rough[1] * (ys[i] as number) + rough[2];
      if (d < NEAR_PX && d > -NEAR_PX) near++;
    }
    if (near < minSupport) continue;

    let line = refit(rough, pixels).line;
    let from = 0;
    let to = 0;
    let covered = 0;
    for (let pass = 0; pass < 2; pass++) {
      // Along the line, the longest stretch of lit pixels with no hole wider than maxGap
      const [a, b, c] = line;
      lit.fill(0);
      for (let i = 0; i < pixels.count; i++) {
        const x = xs[i] as number;
        const y = ys[i] as number;
        if (Math.abs(a * x + b * y + c) >= NEAR_PX) continue;
        lit[Math.round(-b * x + a * y) + reach] = 1;
      }
      covered = 0;
      let start = -1;
      let last = -1;
      let run = 0;
      for (let t = 0; t <= lit.length; t++) {
        if (t < lit.length && lit[t]) {
          if (start < 0 || t - last > maxGap) {
            start = t;
            run = 0;
          }
          run++;
          last = t;
          if (run > covered) {
            covered = run;
            from = start - reach;
            to = t - reach;
          }
        }
      }
      if (covered < minSupport) break;
      const lo = from - 1;
      const hi = to + 1;
      line = refit(line, pixels, (x, y) => {
        const along = -b * x + a * y;
        return along >= lo && along <= hi;
      }).line;
    }
    if (covered < minSupport) continue;

    const [a, b, c] = line;
    if (endsInPicture(line, width, height)) {
      const middle = (from + to) / 2;
      kept.push({
        line,
        support: covered,
        mid: { x: -c * a - middle * b, y: -c * b + middle * a },
      });
    }
    // Its paint is used up
    let n = 0;
    for (let i = 0; i < pixels.count; i++) {
      const x = xs[i] as number;
      const y = ys[i] as number;
      const along = -b * x + a * y;
      if (along >= from - 1 && along <= to + 1 && Math.abs(a * x + b * y + c) < CLAIM_PX) continue;
      xs[n] = x;
      ys[n] = y;
      n++;
    }
    pixels.count = n;
  }
  return kept;
}
