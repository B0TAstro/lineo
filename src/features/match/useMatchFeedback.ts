import { useEffect, useRef } from 'react';

import { haptics } from '@/features/device';

/**
 * What the match says in the hand, on every phone at once (design §8): a short tap when a point
 * counts, two when the VAR opens, a long one when the link is lost. Only on a change: a guest
 * that catches up on the whole match when it joins does not buzz for each point
 */
export function useMatchFeedback({
  points,
  varOpen,
  linkLost,
}: {
  /** Points played so far */
  points: number;
  varOpen: boolean;
  linkLost: boolean;
}) {
  const seen = useRef<{ points: number; varOpen: boolean; linkLost: boolean } | undefined>(
    undefined,
  );
  useEffect(() => {
    const before = seen.current;
    seen.current = { points, varOpen, linkLost };
    if (!before) return;
    if (varOpen && !before.varOpen) haptics.var();
    // One more point, not a catch-up of several
    else if (points === before.points + 1) haptics.point();
    if (linkLost && !before.linkLost) haptics.error();
  }, [points, varOpen, linkLost]);
}
