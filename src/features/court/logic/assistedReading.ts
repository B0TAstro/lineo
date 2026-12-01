import type { Format } from '@/sports/tennis';

import type { Calibration } from './courtGeometry';
import { pictureToCourt } from './pictureToCourt';
import { type BoundaryLine, readBounce } from './readBounce';

/**
 * What the app can say of a bounce: how far in or out it reads, against which line, within what
 * margin, and how likely it is that the ball was out. A help to read the picture, never a call:
 * the players decide.
 */
export type AssistedReading = {
  /** In cm: beyond the line's outer edge when positive (out), short of it when negative (in) */
  outBy: number;
  line: BoundaryLine;
  /**
   * The margin of error, in cm: the reading is within this of the truth about two times in three
   * (one standard deviation)
   */
  margin: number;
  /** Between 0 and 1: how likely the ball was out, given the reading and its margin */
  outShare: number;
};

/** A bounce in the picture: fractions of it, and how far apart its two flights are (of its width) */
type PictureBounce = { x: number; y: number; miss: number };

/**
 * How well a bounce is placed in the picture, in pixels, before the court comes in. The ball's
 * centre: the middle of a blob a few pixels wide. The court: its lines are fitted to a pixel or
 * two near the camera. Starting values, not measured: no clip with a known bounce yet. The court
 * is taken at 3 px, not 2, until measured: too small a margin would make the likelihood sound
 * surer than the picture is (a court found is fitted to a pixel or two, one placed by hand often
 * less well)
 */
const BALL_PX = 1.5;
const COURT_PX = 3;
/** The likelihood shown stops this far from 0 and from 1 */
const LEAST = 0.01;
/** A bounce read further out than this is not on this court: a run-back is a few metres deep */
const FAR_OUT_CM = 1000;
/** A margin wider than this says nothing: no reading rather than « somewhere within a metre » */
const VAGUE_CM = 100;

/** The share of a normal distribution below `z` standard deviations (Abramowitz and Stegun 7.1.26) */
function below(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const poly =
    t *
    (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-x * x);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

/**
 * Reads a bounce on the court, with its margin of error and how likely the ball was out.
 *
 * The margin has three sources, added as independent errors: where the ball's centre is in the
 * picture, how well the court's lines are placed on it, and how well the bounce itself is known
 * (it is never filmed: it is where the flight before and the flight after meet, and `miss` says
 * how far apart they still are there). That error in pixels becomes centimetres through the
 * court's scale at that place, across the line judged: seen from a low camera one pixel is 1 to
 * 2 cm sideways but 4 to more than 20 cm in depth, so a sideline is read far better than a
 * baseline, and the margin says so.
 *
 * The ball was out with the probability that the true distance is positive, the error taken as
 * normal: 50 % on the line's edge, towards 0 or 100 % only when the reading is several margins
 * away. `frame`: the size of the frames the ball was tracked on, in pixels (not always 1280 wide:
 * the reader scales down by a whole factor, and turns a portrait clip): one of their pixels is
 * the unit of the errors. Undefined when the calibration makes no
 * court, or when the bounce is not on its ground (above the horizon).
 */
export function assistedReading(
  calibration: Calibration,
  format: Format,
  bounce: PictureBounce,
  frame: { width: number; height: number },
): AssistedReading | undefined {
  const pixelX = 1 / frame.width;
  const pixelY = 1 / frame.height;
  const toCourt = pictureToCourt(calibration);
  const at = toCourt?.({ x: bounce.x, y: bounce.y });
  // One pixel to the right, one pixel down: what they are worth on the court at that place
  const right = toCourt?.({ x: bounce.x + pixelX, y: bounce.y });
  const down = toCourt?.({ x: bounce.x, y: bounce.y + pixelY });
  if (!at || !right || !down) return undefined;
  const { outBy, line } = readBounce(at, format);
  // Across the line judged: a sideline is crossed along the court's width, a baseline along its length
  const across = (p: { x: number; y: number }) => (line === 'sideline' ? p.x - at.x : p.y - at.y);
  const cmPerPixel = Math.hypot(across(right), across(down));
  const pixels = Math.hypot(BALL_PX, COURT_PX, (bounce.miss * frame.width) / 2);
  const margin = pixels * cmPerPixel;
  // Not a reading any more: the place is off the court by far, or known to a metre. A court
  // wrongly placed gives both (measured: « 71 m out, within 5 m »), and saying so beats a figure
  if (outBy > FAR_OUT_CM || margin > VAGUE_CM) return undefined;
  const share = margin > 0 ? below(outBy / margin) : outBy > 0 ? 1 : 0;
  // Never 0 nor 100 %: the model of the error is itself a guess, and the app does not rule
  return { outBy, line, margin, outShare: Math.min(Math.max(share, LEAST), 1 - LEAST) };
}
