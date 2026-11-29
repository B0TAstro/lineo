import { ACROSS_LINES, ALONG_LINES } from './courtModel';
import { isPlausible, quadLooksLikeACourt } from './courtOnPicture';
import { type Homography, homography } from './homography';
import { type ImageLine, meet } from './imageLine';
import type { LineFamily } from './lineFamilies';

/** A court placed on the picture (court cm to pixels), and its score in pixels of paint */
export type CourtFit = { h: Homography; score: number };

/** Pixels between scored points while searching */
const SEARCH_STEP = 8;
/** Best coarse scores, scored again pixel by pixel */
const FINALISTS = 20;
/** How close a predicted line must fall to a found one, in pixels */
const THIRD_LINE_PX = 5;
/** Homographies worked out between two pauses that let the app breathe */
const WORK_PER_BREATH = 250;

type AlongPair = { left: ImageLine; right: ImageLine; x0: number; x1: number };

const pairsOf = <T>(items: readonly T[]): [T, T][] =>
  items.flatMap((a, i) => items.slice(i + 1).map((b): [T, T] => [a, b]));

/**
 * Which pairs of lines along the court can be which pair of model lines, judged on one dimension
 * only.
 *
 * Walk along a line across the court: the lines along it are met at positions that depend only on
 * their x on the court (a projective scale, fixed by two lines and by the point where the lines
 * across meet: `walk` and `other` are two of them). So a pair of lines and a pair of model lines predict where the three other model
 * lines are met; if none of them is a line that was found, the pair is wrong, whatever the lines
 * across. Settled once, before the search, it removes most of it. With only two lines along the
 * court there is nothing to confirm with: every pairing is kept
 */
function confirmedPairs(
  walk: ImageLine,
  other: ImageLine,
  along: readonly ImageLine[],
): AlongPair[] {
  const models = pairsOf(ALONG_LINES);
  if (along.length === 2) {
    const [left, right] = along as [ImageLine, ImageLine];
    return models.map(([x0, x1]) => ({ left, right, x0, x1 }));
  }
  // Where the lines across meet, as (x, y, w): where these two do. The point the whole family
  // shares is too rough when it is far away, and the court is built on these two lines anyway
  const vx = walk[1] * other[2] - walk[2] * other[1];
  const vy = walk[2] * other[0] - walk[0] * other[2];
  const vw = walk[0] * other[1] - walk[1] * other[0];
  const met = along.map((line) => meet(walk, line));
  const out: AlongPair[] = [];
  for (let i = 0; i < along.length; i++) {
    for (let j = i + 1; j < along.length; j++) {
      const pi = met[i];
      const pj = met[j];
      if (!pi || !pj) continue;
      const position = (x: number, y: number) => -walk[1] * (x - pi.x) + walk[0] * (y - pi.y);
      const t1 = position(pj.x, pj.y);
      // Where the lines across meet, along this walk: undefined when infinitely far
      const reach = -walk[1] * (vx - vw * pi.x) + walk[0] * (vy - vw * pi.y);
      const tv = Math.abs(vw) * 1e7 < Math.abs(reach) ? undefined : reach / vw;
      const others = met.flatMap((p, k) => (p && k !== i && k !== j ? [position(p.x, p.y)] : []));
      for (const [x0, x1] of models) {
        const d = x1 - x0;
        const confirmed = ALONG_LINES.some((x) => {
          if (x === x0 || x === x1) return false;
          let t: number;
          if (tv === undefined) t = (t1 * (x - x0)) / d;
          else {
            const k = (d * (tv - t1)) / t1;
            if (Math.abs(x - x0 + k) < 1e-9) return false;
            t = (tv * (x - x0)) / (x - x0 + k);
          }
          return others.some((other) => Math.abs(t - other) < THIRD_LINE_PX);
        });
        if (confirmed)
          out.push({ left: along[i] as ImageLine, right: along[j] as ImageLine, x0, x1 });
      }
    }
  }
  return out;
}

/**
 * Fits the court model to the lines found (Farin et al., « Robust camera calibration for sport
 * videos using court models », 2004): every pair of lines across and pair of lines along is tried
 * as every pair of model lines, and the court that puts the most paint on line pixels wins.
 *
 * Three sieves, cheapest first: the pairs along that a third line confirms (`confirmedPairs`),
 * the four crossings alone (`quadLooksLikeACourt`), then the homography (`isPlausible`). What is
 * left gets a coarse score, and only the best few are scored pixel by pixel. Lines across are
 * tried both ways round: nothing says yet which end is the near one. `breathe` hands the thread
 * back now and then: the search can take a second or more
 */
export async function fitCourt(
  across: LineFamily,
  along: readonly ImageLine[],
  width: number,
  height: number,
  score: (h: Homography, step: number) => number,
  breathe: () => Promise<void>,
): Promise<CourtFit | undefined> {
  const models = pairsOf(ACROSS_LINES);
  let best: CourtFit[] = [];
  let work = 0;
  for (const near of across.lines) {
    for (const far of across.lines) {
      if (near === far) continue;
      const pairs = confirmedPairs(near, far, along);
      for (const { left, right, x0, x1 } of pairs) {
        const a = meet(near, left);
        const b = meet(near, right);
        const c = meet(far, right);
        const d = meet(far, left);
        if (!a || !b || !c || !d) continue;
        if (!quadLooksLikeACourt([a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y], width, height)) continue;
        const picture = [a, b, c, d];
        for (const [y0, y1] of models) {
          if (++work % WORK_PER_BREATH === 0) await breathe();
          const h = homography(
            [
              { x: x0, y: y0 },
              { x: x1, y: y0 },
              { x: x1, y: y1 },
              { x: x0, y: y1 },
            ],
            picture,
          );
          if (!h || !isPlausible(h, width, height)) continue;
          const coarse = score(h, SEARCH_STEP);
          const last = best.at(-1);
          if (best.length < FINALISTS || (last && coarse > last.score)) {
            best = [...best, { h, score: coarse }]
              .sort((p, q) => q.score - p.score)
              .slice(0, FINALISTS);
          }
        }
      }
    }
  }
  let winner: CourtFit | undefined;
  for (const { h } of best) {
    const fine = score(h, 1);
    if (!winner || fine > winner.score) winner = { h, score: fine };
  }
  return winner;
}
