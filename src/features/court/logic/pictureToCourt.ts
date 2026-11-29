import { type Calibration, courtToPicture } from './courtGeometry';
import { COURT } from './courtModel';
import { type Homography, invert, type Point, project } from './homography';

/**
 * From a point of the picture (fractions of it) to the court's ground, in cm: the calibration
 * the other way round. Right only for what is ON the ground: a ball in the air lies on the ray
 * above the point this gives, so only a bounce can be read this way. Undefined when the
 * calibration makes no court; the function gives undefined for a point above the horizon.
 */
export function pictureToCourt(
  calibration: Calibration,
): ((point: Point) => Point | undefined) | undefined {
  const toPicture = courtToPicture(calibration);
  const inverse = toPicture && invert(toPicture);
  const middle = toPicture && project(toPicture, { x: COURT.width / 2, y: COURT.net });
  if (!inverse || !middle) return undefined;
  // A homography is the same multiplied by any number, but `project` reads the sign of its last
  // row as « in front »: the ground must be on the positive side. The picture's top-left corner,
  // which `invert` makes positive, is usually sky, on the other side of the horizon
  const [, , , , , , g = 0, k = 0, m = 1] = inverse;
  const ground = g * middle.x + k * middle.y + m > 0;
  const toCourt: Homography = ground ? inverse : inverse.map((value) => -value);
  return (point) => project(toCourt, point);
}
