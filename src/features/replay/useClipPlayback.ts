import { useMemo, useRef, useState } from 'react';
import type { VideoRef } from 'react-native-video';

import { buildTimeline, locate, type Segment } from '@/features/recording';
import { Store } from '@/shared/lib/Store';

/** Opened on the end of the point: this long before it (the end is what players argue about) */
const START_BEFORE_END_SECONDS = 1;

/**
 * Where the replay of one point stands: its files on one timeline, the one playing, the time on
 * screen, and how to move through them (seek, frame by frame, from one file to the next)
 */
export function useClipPlayback(
  segments: readonly Segment[],
  /** The frame rate when a file does not say its own */
  fps: number,
  /** From the settings: the start of the point, or its last second */
  replayStart: 'start' | 'end',
) {
  const timeline = useMemo(() => buildTimeline(segments), [segments]);
  const initial = useMemo(() => {
    const t = replayStart === 'end' ? Math.max(0, timeline.totalS - START_BEFORE_END_SECONDS) : 0;
    return { t, ...locate(timeline, t) };
  }, [timeline, replayStart]);

  const videoRefs = useRef<(VideoRef | null)[]>([]);
  // The time on screen, 30 times a second while it plays: kept out of React's state, so only the
  // parts that show it (the bar, the clock, the ball) are drawn again
  const [playhead] = useState(() => new Store({ t: initial.t }));
  const initialSeekDone = useRef(false);
  const [activeIndex, setActiveIndex] = useState(initial.index);
  const [playing, setPlaying] = useState(false);

  const setTime = (t: number) => playhead.set({ t });
  const now = () => playhead.get().t;

  const seekTo = (t: number) => {
    const target = locate(timeline, t, activeIndex);
    videoRefs.current[target.index]?.seek(target.localS, 0);
    setActiveIndex(target.index);
    setTime((timeline.segments[target.index]?.offsetS ?? 0) + target.localS);
  };

  const pauseAt = (t: number) => {
    setPlaying(false);
    seekTo(t);
  };

  // One frame of the file on screen: a match's files are not all filmed at the same rate (30 i/s
  // once the phone got hot)
  const fpsAt = (t: number) => timeline.segments[locate(timeline, t).index]?.fps ?? fps;
  const stepFrame = (direction: 1 | -1) => pauseAt(now() + direction / fpsAt(now()));

  const togglePlay = () => {
    if (!playing && now() >= timeline.totalS - 1 / fpsAt(timeline.totalS)) seekTo(0);
    setPlaying((p) => !p);
  };

  const onSegmentEnd = (index: number) => {
    if (index !== activeIndex) return;
    const segment = timeline.segments[index];
    const next = timeline.segments[index + 1];
    if (!segment || !next) {
      setPlaying(false);
      setTime(timeline.totalS);
      return;
    }
    const t = segment.offsetS + segment.durationS;
    videoRefs.current[index + 1]?.seek(Math.max(0, t - next.offsetS), 0);
    setActiveIndex(index + 1);
    setTime(t);
  };

  const onInitialSeekDone = () => {
    if (initialSeekDone.current) return;
    initialSeekDone.current = true;
    setPlaying(true);
  };

  return {
    timeline,
    initial,
    videoRefs,
    playhead,
    activeIndex,
    playing,
    setTime,
    now,
    pauseAt,
    stepFrame,
    togglePlay,
    onSegmentEnd,
    onInitialSeekDone,
  };
}
