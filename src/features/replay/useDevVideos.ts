import { useState } from 'react';

import type { ReplayClip } from './logic/toReplayClips';
import { loadDevVideos } from './native/loadDevVideos';

/** Shown when `npm run dev:videos` has not been run on this phone */
const NO_DEV_VIDEOS: ReplayClip = {
  key: 'dev-none',
  title: 'Aucune vidéo test',
  subtitle: 'npm run dev:videos',
  segments: [],
};

/**
 * The clips the replay moves through, and the one shown. Dev builds only: `toggle` puts the test
 * videos in place of the match's points, from the first, then back to the point it opened on
 */
export function useDevVideos(clips: readonly ReplayClip[], initialIndex: number) {
  const [index, setIndex] = useState(initialIndex);
  const [devClips, setDevClips] = useState<ReplayClip[]>();

  const toggle = () => {
    if (devClips) {
      setDevClips(undefined);
      setIndex(initialIndex);
      return;
    }
    void loadDevVideos().then((videos) => {
      setDevClips(videos.length > 0 ? videos : [NO_DEV_VIDEOS]);
      setIndex(0);
    });
  };

  return { shown: devClips ?? clips, index, setIndex, dev: devClips !== undefined, toggle };
}
