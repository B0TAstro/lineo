import { useEffect, useState } from 'react';

import type { ClipRecorder } from '@/features/recording';

/**
 * Nothing outlives the match (GDPR): the videos go as soon as it is won. True once none is left,
 * for the end screen to say so (until then it says they are being deleted)
 */
export function useVideosGone(over: boolean, clips: Pick<ClipRecorder, 'discard'>) {
  const [videosGone, setVideosGone] = useState(false);
  useEffect(() => {
    if (!over) return;
    let shown = true;
    void clips.discard().then(() => {
      if (shown) setVideosGone(true);
    });
    return () => {
      shown = false;
    };
  }, [over, clips]);
  return videosGone;
}
