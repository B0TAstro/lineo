import { useSyncExternalStore } from 'react';

import {
  BallHud,
  type BallPoint,
  BallTrackOverlay,
  type BounceMark,
  type Playhead,
  type ReplayBallTracker,
} from '@/features/ball-tracking';

import { usePlayhead } from '../../usePlayhead';

const time = (t: number) => t;

/** The ball over the video, at the time on screen: the only part of the player drawn every frame */
export function TrackedBall({
  playhead,
  points,
  bounces,
  video,
}: {
  playhead: Playhead;
  points: readonly BallPoint[];
  bounces: readonly BounceMark[];
  video: { width: number; height: number };
}) {
  const timeS = usePlayhead(playhead, time);
  return <BallTrackOverlay points={points} bounces={bounces} video={video} timeS={timeS} />;
}

/** Dev builds only: the tracking's figures at the time on screen */
export function TrackedBallHud({
  playhead,
  tracker,
  points,
  frame,
  frames,
  seen,
}: {
  playhead: Playhead;
  tracker: ReplayBallTracker;
  points: readonly BallPoint[];
  frame: { width: number; height: number };
  frames: number;
  seen: number;
}) {
  const timeS = usePlayhead(playhead, time);
  const { ms, trackMs } = useSyncExternalStore(tracker.figures.subscribe, tracker.figures.get);
  return (
    <BallHud
      points={points}
      timeS={timeS}
      frame={frame}
      frames={frames}
      seen={seen}
      extra={`${ms.toFixed(0)} ms / image   trajectoire ${trackMs.toFixed(0)} ms`}
    />
  );
}
