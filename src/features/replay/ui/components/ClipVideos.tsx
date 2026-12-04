import type { RefObject } from 'react';
import { StyleSheet } from 'react-native';
import Video, { type VideoRef } from 'react-native-video';

import type { Timeline } from '@/features/recording';
import { toUri } from '@/shared/native/files';

import type { Rate } from '../../logic/rate';

/**
 * The point's files, stacked: all loaded, only the active one visible and playing, so switching
 * files needs no reload. The first seek (to where the replay opens) starts the playback
 */
export function ClipVideos({
  timeline,
  initial,
  videoRefs,
  activeIndex,
  playing,
  rate,
  muted,
  fps,
  onInitialSeekDone,
  onTime,
  onSegmentEnd,
}: {
  timeline: Timeline;
  /** Where the replay opens: this file, this far into it */
  initial: { index: number; localS: number };
  videoRefs: RefObject<(VideoRef | null)[]>;
  activeIndex: number;
  playing: boolean;
  rate: Rate;
  muted: boolean;
  /** The frame rate when a file does not say its own */
  fps: number;
  onInitialSeekDone: () => void;
  /** The time on screen, on the point's timeline */
  onTime: (t: number) => void;
  onSegmentEnd: (index: number) => void;
}) {
  return (
    <>
      {timeline.segments.map((segment, index) => (
        <Video
          key={segment.path}
          ref={(ref) => {
            videoRefs.current[index] = ref;
          }}
          source={{ uri: toUri(segment.path) }}
          style={[StyleSheet.absoluteFill, index !== activeIndex && styles.hidden]}
          resizeMode="contain"
          paused={!playing || index !== activeIndex}
          rate={rate}
          // Sound at normal speed only: stretched to slow motion it is no help. Played even with
          // the phone on silent, which it usually is on court
          muted={muted || rate !== 1 || index !== activeIndex}
          ignoreSilentSwitch="ignore"
          repeat={false}
          progressUpdateInterval={33}
          onLoad={() => {
            if (index !== initial.index) return;
            // Already on the right frame: no seek, so no onSeek event to wait for
            if (initial.localS < 1 / (timeline.segments[index]?.fps ?? fps)) onInitialSeekDone();
            else videoRefs.current[index]?.seek(initial.localS, 0);
          }}
          onSeek={() => {
            if (index === initial.index) onInitialSeekDone();
          }}
          onProgress={(e) => {
            if (index === activeIndex && playing) onTime(segment.offsetS + e.currentTime);
          }}
          onEnd={() => onSegmentEnd(index)}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  hidden: { opacity: 0 },
});
