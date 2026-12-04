import { COURT_CORNERS, COURT_LINES, type Reference, REFERENCE_CORNERS } from './courtModel';
import { homography, type Point, project } from './homography';
import { turned } from './orderCorners';

/**
 * A calibration, as the player left it: 4 points on the picture (fractions of its width and
 * height, already in order: top left, top right, bottom right, bottom left), the rectangle of the
 * court they stand for, and how many quarters it was turned
 */
export type Calibration = { corners: readonly Point[]; reference: Reference; turns: number };

/** A segment of the picture, in fractions */
export type Segment = { from: Point; to: Point };

/** The court drawn over the picture: its lines, ready to draw */
export type CourtGeometry = { lines: Segment[] };

/** Court (cm) to picture (fractions), from the 4 points; undefined if they make no quadrilateral */
export const courtToPicture = ({ corners, reference, turns }: Calibration) =>
  homography(turned(REFERENCE_CORNERS[reference], turns), corners);

export function courtGeometry(calibration: Calibration): CourtGeometry | undefined {
  const h = courtToPicture(calibration);
  if (!h) return undefined;
  // A corner behind the camera: the 4 points make no court this phone can see
  if (COURT_CORNERS.some((corner) => project(h, corner) === undefined)) return undefined;
  const lines: Segment[] = [];
  for (const { from, to } of COURT_LINES) {
    const a = project(h, from);
    const b = project(h, to);
    if (a && b) lines.push({ from: a, to: b });
  }
  return { lines };
}
