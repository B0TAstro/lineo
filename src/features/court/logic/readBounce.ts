import type { Format } from '@/sports/tennis';

import { COURT } from './courtModel';
import type { Point } from './homography';

/** The line a ball is judged against: the one it is closest to going out by */
export type BoundaryLine = 'baseline' | 'sideline';

/**
 * A bounce read against the court's limits. `outBy`, in cm: how far the ball's mark on the ground
 * is beyond the outer edge of `line` (positive: out by that much), or short of it (negative: in,
 * that far from being out). A reading, never a call: its margin of error comes with it
 */
export type BounceReading = { at: Point; outBy: number; line: BoundaryLine };

/**
 * Half the width of the mark a ball leaves on the ground, in cm. A ball is in when any part of it
 * touches the line: its centre may be this far beyond the line's edge. A ball is 3.3 cm in
 * radius and flattens a little on impact
 */
const CONTACT_CM = 3;

/**
 * Where a bounce stands against the limits of play, for a ball in a rally: the two baselines and
 * the sidelines of the format (singles: the inner ones; doubles: the outer ones, alleys in). The
 * court's dimensions are measured to the outer edge of its lines, so the lines are in.
 *
 * Not the service boxes: which box is in play depends on who serves from which end, which the
 * picture does not tell. `at`: the bounce on the court's ground, in cm (x across from the left
 * doubles sideline, y from the near baseline).
 */
export function readBounce(at: Point, format: Format): BounceReading {
  const left = format === 'doubles' ? 0 : COURT.singlesLeft;
  const right = format === 'doubles' ? COURT.width : COURT.singlesRight;
  // How far beyond each limit the centre is: negative inside
  const beyond: { line: BoundaryLine; by: number }[] = [
    { line: 'sideline', by: left - at.x },
    { line: 'sideline', by: at.x - right },
    { line: 'baseline', by: -at.y },
    { line: 'baseline', by: at.y - COURT.length },
  ];
  let worst = beyond[0] as (typeof beyond)[number];
  for (const limit of beyond) if (limit.by > worst.by) worst = limit;
  return { at, outBy: worst.by - CONTACT_CM, line: worst.line };
}
