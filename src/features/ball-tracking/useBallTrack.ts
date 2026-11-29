import { useEffect, useState, useSyncExternalStore } from 'react';

import type { Timeline } from '@/features/recording';
import type { Terrain } from '@/sports/tennis';

import { trackingConfig } from './logic/trackingConfig';
import { nativeClipFrames } from './native/ClipFrames';
import { createOpenCvDetector } from './native/OpenCvDetector';
import type { PointTracks } from './PointTracks';
import { type BallTrackState, ReplayBallTracker } from './ReplayBallTracker';

/**
 * The ball tracking of the point on screen: an on/off switch, and the time on screen to follow.
 * The tracker does the work; this only wires it to React. Leaving the point stops the reader, but
 * what was found stays in `tracks`: back on this point, or with the tracking turned on again,
 * nothing is read twice. The terrain
 * is the session's: it picks the settings once, when the point opens. The ball is looked for
 * on the whole picture, in the court or out of it.
 */
export function useBallTrack(
  timeline: Timeline,
  timeS: number,
  terrain: Terrain,
  tracks: PointTracks,
): BallTrackState & { toggle: () => void } {
  const [tracker] = useState(() => {
    const config = trackingConfig(terrain);
    return new ReplayBallTracker(
      timeline,
      nativeClipFrames,
      createOpenCvDetector(config),
      config,
      tracks.of(timeline),
    );
  });
  const state = useSyncExternalStore(tracker.store.subscribe, tracker.store.get);
  useEffect(() => () => tracker.stop(), [tracker]);
  useEffect(() => {
    if (state.on) tracker.follow(timeS);
  }, [tracker, state.on, timeS]);
  return { ...state, toggle: () => tracker.setOn(!state.on) };
}
