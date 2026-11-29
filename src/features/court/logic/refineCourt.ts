import { ACROSS_LINES, ALONG_LINES, COURT } from './courtModel';
import { isPlausible } from './courtOnPicture';
import { fitHomography } from './fitHomography';
import { type Homography, type Point, project } from './homography';
import { type ImageLine, type LinePixels, meet, refit, through } from './imageLine';

type Fitted = { across: boolean; at: number; line: ImageLine };

/**
 * A fitted court rests on 4 lines only: 2 across, 2 along. Here every model line is refitted on
 * the line pixels along its painted part, then one homography goes through all their crossings
 * (least squares): the far end no longer hangs on two short lines. The court must have its near
 * end first (`nearEndFirst`): a line that passes behind the camera is read from the net on
 */
export function refineCourt(
  h: Homography,
  pixels: LinePixels,
  width: number,
  height: number,
): Homography {
  const fitted: Fitted[] = [];
  const add = (across: boolean, at: number) => {
    let from: Point = across ? { x: 0, y: at } : { x: at, y: 0 };
    const to: Point = across ? { x: COURT.width, y: at } : { x: at, y: COURT.length };
    if (!across && at === COURT.centre) {
      from = { x: at, y: COURT.serviceNear };
      to.y = COURT.serviceFar;
    }
    let p = project(h, from);
    const q = project(h, to);
    if (!p && !across) p = project(h, { x: at, y: COURT.net });
    if (!p || !q) return;
    const guess = through(p, q);
    if (!guess) return;
    // Only the pixels along the painted part of the line
    const left = Math.min(p.x, q.x) - 4;
    const right = Math.max(p.x, q.x) + 4;
    const top = Math.min(p.y, q.y) - 4;
    const bottom = Math.max(p.y, q.y) + 4;
    const { line, support } = refit(
      guess,
      pixels,
      (x, y) => x >= left && x <= right && y >= top && y <= bottom,
    );
    const length = Math.hypot(q.x - p.x, q.y - p.y);
    if (support > 0.4 * Math.min(length, Math.max(width, height)))
      fitted.push({ across, at, line });
  };
  ACROSS_LINES.forEach((y) => add(true, y));
  ALONG_LINES.forEach((x) => add(false, x));

  const court: Point[] = [];
  const picture: Point[] = [];
  for (const a of fitted) {
    if (!a.across) continue;
    for (const b of fitted) {
      if (b.across) continue;
      // The centre line stops at the service lines
      if (b.at === COURT.centre && (a.at === 0 || a.at === COURT.length)) continue;
      const crossing = meet(a.line, b.line);
      if (!crossing) continue;
      court.push({ x: b.at, y: a.at });
      picture.push(crossing);
    }
  }
  if (court.length < 4) return h;
  const better = fitHomography(court, picture);
  return better && isPlausible(better, width, height) ? better : h;
}
