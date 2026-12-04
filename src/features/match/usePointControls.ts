import { useMemo } from 'react';

import type { PointControls } from '@/features/score';
import type { MatchEvent } from '@/features/session';
import type { SideId } from '@/sports/tennis';

/**
 * The + and − beside each name. They count at once, no confirmation: the end screen lists them,
 * with the phone they were tapped on, for everyone to see. The same object while nothing they
 * depend on changes: the score is not drawn again for nothing
 */
export function usePointControls({
  matchOver,
  points,
  seq,
  dispatch,
  device,
}: {
  matchOver: boolean;
  /** Who won each point so far */
  points: readonly SideId[];
  /** The log's last number: a + is refused if the log moved since */
  seq: number;
  dispatch: (event: MatchEvent) => void;
  /** This phone */
  device: string;
}) {
  return useMemo<PointControls>(
    () => ({
      canAdd: !matchOver,
      // Only the side that won the last point can take it back
      canRemove: (side: SideId) => points.at(-1) === side,
      onAdd: (side) => dispatch({ type: 'point-tapped', winner: side, afterSeq: seq, by: device }),
      onRemove: () => dispatch({ type: 'point-undone', by: device }),
    }),
    [matchOver, points, seq, dispatch, device],
  );
}
