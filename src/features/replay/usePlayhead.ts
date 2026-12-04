import { useSyncExternalStore } from 'react';

import type { Playhead } from '@/features/ball-tracking';

/**
 * What a part of the player reads from the time on screen: drawn again only when `select` gives
 * something else (the second shown, the mark on screen), not at every frame of the video
 */
export function usePlayhead<T>(playhead: Playhead, select: (t: number) => T): T {
  return useSyncExternalStore(playhead.subscribe, () => select(playhead.get().t));
}
