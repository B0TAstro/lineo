import { type Calibration, courtToPicture } from './courtGeometry';
import { COURT } from './courtModel';
import { project } from './homography';

/**
 * Where the camera stands against the court, read from the calibration: `behind` a baseline when
 * the court's length runs up the picture (its depth), `side` when it runs across it. The ball
 * tracking needs it to tell a hit from a bounce: a hit sends the ball back along the length.
 * `aspect`: the picture's height over its width. Behind, the app's usual place, when the
 * calibration makes no court
 */
export function cameraView(calibration: Calibration, aspect: number): 'behind' | 'side' {
  const h = courtToPicture(calibration);
  const near = h && project(h, { x: COURT.width / 2, y: 0 });
  const far = h && project(h, { x: COURT.width / 2, y: COURT.length });
  if (!near || !far) return 'behind';
  const across = Math.abs(far.x - near.x);
  const up = Math.abs(far.y - near.y) * aspect;
  return up >= across ? 'behind' : 'side';
}
