import type { Calibration } from './courtGeometry';
import { COURT, type Reference, REFERENCE_CORNERS } from './courtModel';
import { type Homography, type Point, project } from './homography';
import { orderCorners } from './orderCorners';

/** How far from the picture's edge a corner must be for the player to grab it (fraction) */
const EDGE = 0.03;

/**
 * The court is the same turned half a turn. Names « near » the baseline closer to the camera, so
 * the same court always gives the same answer
 */
export function nearEndFirst(h: Homography): Homography {
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, k = 0] = h;
  const nearDepth = (g * COURT.width) / 2 + 1;
  const farDepth = (g * COURT.width) / 2 + k * COURT.length + 1;
  if (nearDepth <= farDepth) return h;
  const scale = g * COURT.width + k * COURT.length + 1;
  return [
    -a,
    -b,
    a * COURT.width + b * COURT.length + c,
    -d,
    -e,
    d * COURT.width + e * COURT.length + f,
    -g,
    -k,
    scale,
  ].map((value) => value / scale);
}

/**
 * A detected court (court cm to pixels) as the calibration the player could have placed by hand:
 * 4 points and the rectangle they stand for. The largest rectangle whose 4 corners are in the
 * picture is taken, so the player can drag each of them: the doubles court, else the singles
 * court, else the service boxes; the doubles court with corners off the picture when none fits.
 * Four exact points of a homography give that same homography back: nothing is lost
 */
export function toCalibration(
  h: Homography,
  width: number,
  height: number,
): Calibration | undefined {
  const place = (reference: Reference) => {
    const points: Point[] = [];
    for (const corner of REFERENCE_CORNERS[reference]) {
      const p = project(h, corner);
      if (!p) return undefined;
      points.push({ x: p.x / width, y: p.y / height });
    }
    return points;
  };
  const inside = ({ x, y }: Point) => x > EDGE && x < 1 - EDGE && y > EDGE && y < 1 - EDGE;
  const references: Reference[] = ['doubles', 'singles', 'service'];
  const reference = references.find((r) => place(r)?.every(inside)) ?? 'doubles';
  const points = place(reference);
  if (!points) return undefined;
  // The points come in the court's order; the calibration keeps them in the picture's order and
  // says by how many quarters the two differ
  // The court drawn from these points is the doubles one (`courtGeometry`): each of its corners
  // must be in front of the camera, or the calibration would be refused once handed over
  if (REFERENCE_CORNERS.doubles.some((corner) => !project(h, corner))) return undefined;
  const corners = orderCorners(points);
  const turns = points.indexOf(corners[0] as Point);
  return { corners, reference, turns };
}
