import { useEffect, useState } from 'react';

import { MatchClock } from './logic/MatchClock';

/** The match's times on this phone: the replay and the pauses are timed, it stops once won */
export function useMatchClock({
  varOpen,
  paused,
  over,
}: {
  varOpen: boolean;
  paused: boolean;
  over: boolean;
}) {
  const [clock] = useState(() => new MatchClock());
  useEffect(() => clock.varChanged(varOpen), [clock, varOpen]);
  useEffect(() => clock.pausedChanged(paused), [clock, paused]);
  useEffect(() => {
    if (over) clock.finish();
  }, [over, clock]);
  return clock;
}
