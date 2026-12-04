import { useEffect, useState, useSyncExternalStore } from 'react';

import type { Timeline } from '@/features/recording';
import type { Terrain } from '@/sports/tennis';

import type { PointTracks } from './logic/PointTracks';
import { trackingConfig } from './logic/trackingConfig';
import { nativeClipFrames } from './native/ClipFrames';
import { createOpenCvDetector } from './native/OpenCvDetector';
import { type BallTrackState, ReplayBallTracker } from './ReplayBallTracker';

/** The time on screen, as the player keeps it: read when it changes, never drawn for */
export type Playhead = {
  get: () => { t: number };
  subscribe: (listener: () => void) => () => void;
};

/**
 * The ball tracking of the point on screen: an on/off switch, and the time on screen to follow.
 * The tracker does the work; this only wires it to React. Leaving the point stops the reader, but
 * what was found stays in `tracks`: back on this point, or with the tracking turned on again,
 * nothing is read twice. The terrain is the session's: it picks the settings once, when the point
 * opens. The ball is looked for on the whole picture, in the court or out of it.
 */
export function useBallTrack(
  timeline: Timeline,
  playhead: Playhead,
  terrain: Terrain,
  tracks: PointTracks,
): BallTrackState & { toggle: () => void; tracker: ReplayBallTracker } {
  const [tracker] = useState(() => {
    const config = trackingConfig(terrain);
    return new ReplayBallTracker(
      timeline,
      nativeClipFrames,
      () => createOpenCvDetector(config),
      config,
      tracks.of(timeline),
    );
  });
  const state = useSyncExternalStore(tracker.store.subscribe, tracker.store.get);
  useEffect(() => () => tracker.stop(), [tracker]);
  // Follows the time on screen from the playhead itself: the player is not drawn again for it
  useEffect(() => {
    if (!state.on) return;
    const follow = () => tracker.follow(playhead.get().t);
    follow();
    return playhead.subscribe(follow);
  }, [tracker, state.on, playhead]);
  return { ...state, toggle: () => tracker.setOn(!state.on), tracker };
}
