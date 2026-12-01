import type { CourtConfig } from './courtConfig';
import { COURT, PAINTED_LINES } from './courtModel';
import type { Homography } from './homography';

/** A picture's line mask: 255 where a pixel is on (or right next to) a painted line */
export type Mask = { pixels: Uint8Array; width: number; height: number };

/** Cost of a pixel the court paints where the picture has no line */
const MISS = 0.5;
/** Pixels of a line that must be in the picture for it to count */
const MIN_SEEN = 50;

/**
 * Walks the court as the homography paints it in the picture: one point every `step` pixels along
 * each painted line, cut where the line passes behind the camera and where it leaves the picture.
 * Measured in pixels of the picture, not in centimetres of court: otherwise a court squeezed into
 * the near half would put its whole far end on the paint of the near end
 */
function walkPaint(
  h: Homography,
  width: number,
  height: number,
  step: number,
  visit: (index: number, line: number) => void,
) {
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, k = 0] = h;
  PAINTED_LINES.forEach(({ from, to }, line) => {
    let x0 = from.x;
    let y0 = from.y;
    let x1 = to.x;
    let y1 = to.y;
    let w0 = g * x0 + k * y0 + 1;
    let w1 = g * x1 + k * y1 + 1;
    if (w0 <= 1e-6 && w1 <= 1e-6) return;
    if (w0 <= 1e-6 || w1 <= 1e-6) {
      // Cut where the line passes the camera
      const t = (1e-3 - w0) / (w1 - w0);
      const cx = x0 + t * (x1 - x0);
      const cy = y0 + t * (y1 - y0);
      if (w0 <= 1e-6) {
        x0 = cx;
        y0 = cy;
        w0 = 1e-3;
      } else {
        x1 = cx;
        y1 = cy;
        w1 = 1e-3;
      }
    }
    const px = (a * x0 + b * y0 + c) / w0;
    const py = (d * x0 + e * y0 + f) / w0;
    const dx = (a * x1 + b * y1 + c) / w1 - px;
    const dy = (d * x1 + e * y1 + f) / w1 - py;
    // Clip to the picture (Liang-Barsky)
    let t0 = 0;
    let t1 = 1;
    const clip = (delta: number, lo: number, hi: number) => {
      if (Math.abs(delta) < 1e-9) {
        if (lo > 0 || hi < 0) t1 = -1;
        return;
      }
      const ta = lo / delta;
      const tb = hi / delta;
      t0 = Math.max(t0, Math.min(ta, tb));
      t1 = Math.min(t1, Math.max(ta, tb));
    };
    clip(dx, -px, width - 1 - px);
    clip(dy, -py, height - 1 - py);
    if (t0 >= t1) return;
    const n = Math.floor((Math.hypot(dx, dy) * (t1 - t0)) / step) + 1;
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? t0 : t0 + ((t1 - t0) * i) / (n - 1);
      const u = Math.min(width - 1, Math.max(0, Math.round(px + dx * t)));
      const v = Math.min(height - 1, Math.max(0, Math.round(py + dy * t)));
      visit(v * width + u, line);
    }
  });
}

/**
 * Scores courts against a line mask: a pixel the court paints on a line pixel counts +1, one it
 * paints on bare ground -MISS. Each line pixel counts once: a court squashed onto a single line
 * would otherwise score all its lines on the same paint. The result is in pixels of paint
 */
export function paintScorer({ pixels, width, height }: Mask) {
  // When each pixel was last counted: one array for every court scored
  const counted = new Uint32Array(pixels.length);
  let round = 0;
  return (h: Homography, step: number): number => {
    round++;
    let hits = 0;
    let misses = 0;
    walkPaint(h, width, height, step, (index) => {
      if (!pixels[index]) misses++;
      else if (counted[index] !== round) {
        counted[index] = round;
        hits++;
      }
    });
    return (hits - MISS * misses) * step;
  };
}

/**
 * Is this a court, or only the least bad guess? Most of what the court paints in the picture must
 * be on line pixels, and enough different lines must be there
 */
export function isTrusted(
  h: Homography,
  { pixels, width, height }: Mask,
  { minOnPaint, minLines }: CourtConfig,
): boolean {
  const seen = new Array<number>(PAINTED_LINES.length).fill(0);
  const hit = new Array<number>(PAINTED_LINES.length).fill(0);
  walkPaint(h, width, height, 1, (index, line) => {
    seen[line] = (seen[line] ?? 0) + 1;
    if (pixels[index]) hit[line] = (hit[line] ?? 0) + 1;
  });
  const total = seen.reduce((sum, n) => sum + n, 0);
  if (total === 0) return false;
  const lines = seen.filter((n, i) => n >= MIN_SEEN && (hit[i] ?? 0) >= 0.6 * n).length;
  return hit.reduce((sum, n) => sum + n, 0) >= minOnPaint * total && lines >= minLines;
}

/** Twice the signed area of a polygon given as x0, y0, x1, y1… */
function twiceArea(points: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i += 2) {
    const j = (i + 2) % points.length;
    sum += (points[i] ?? 0) * (points[j + 1] ?? 0) - (points[i + 1] ?? 0) * (points[j] ?? 0);
  }
  return sum;
}

/**
 * The four crossings of two lines across and two lines along, in the court's order (left near,
 * right near, right far, left far): they must turn the way a court seen from above does, which
 * on a screen (y down) is a negative area. Checked before any model is tried: half of the pairs
 * of lines stop here, for the price of a few products
 */
export function quadLooksLikeACourt(quad: readonly number[], width: number, height: number) {
  const far = 3 * Math.max(width, height);
  if (quad.some((value) => Math.abs(value) > far)) return false;
  return twiceArea(quad) < -0.006 * width * height;
}

/**
 * A court seen so flat that it is a strip: its area against the square of its longest side. No
 * camera films a court that way: it is the model stretched along one long line (a net band, a
 * wall's edge), which puts its other lines on the same paint. Measured: the real courts found are
 * at 0.05 (a phone low behind the baseline) to 0.56 (seen from above), the one false court at
 * 0.004. `corners`: the doubles court's four, x0, y0, x1, y1…
 */
const SLIVER = 0.02;
function isSliver(corners: readonly number[]): boolean {
  let longest = 0;
  for (let i = 0; i < corners.length; i += 2) {
    const j = (i + 2) % corners.length;
    longest = Math.max(
      longest,
      Math.hypot(
        (corners[j] ?? 0) - (corners[i] ?? 0),
        (corners[j + 1] ?? 0) - (corners[i + 1] ?? 0),
      ),
    );
  }
  return Math.abs(twiceArea(corners)) / 2 < SLIVER * longest * longest;
}

/**
 * A court seen from above (not mirrored), with the net and at least one half in front of the
 * camera, and big enough in the picture to be measured
 */
export function isPlausible(h: Homography, width: number, height: number): boolean {
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, k = 0] = h;
  const corners = [0, 0, COURT.width, 0, COURT.width, COURT.length, 0, COURT.length];
  const net = [0, COURT.net, COURT.width, COURT.net];
  const place = (points: number[]) => {
    const out: number[] = [];
    const front: boolean[] = [];
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i] ?? 0;
      const y = points[i + 1] ?? 0;
      const w = g * x + k * y + 1;
      front.push(w > 1e-6);
      out.push((a * x + b * y + c) / w, (d * x + e * y + f) / w);
    }
    return { out, front };
  };
  const court = place(corners);
  const middle = place(net);
  if (!middle.front.every(Boolean)) return false;
  const [n0x = 0, n0y = 0, n1x = 0, n1y = 0] = middle.out;
  const p = court.out;
  let seen: number[];
  if (court.front.every(Boolean)) seen = p;
  else if (court.front[2] && court.front[3]) seen = [n0x, n0y, n1x, n1y, ...p.slice(4)];
  else if (court.front[0] && court.front[1]) seen = [...p.slice(0, 4), n1x, n1y, n0x, n0y];
  else return false;
  if (twiceArea(seen) > -0.02 * width * height) return false;
  if (court.front.every(Boolean) && isSliver(p)) return false;
  return Math.hypot(n1x - n0x, n1y - n0y) > 0.04 * width;
}
