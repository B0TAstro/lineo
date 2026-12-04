import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Playhead } from '@/features/ball-tracking';
import { Fade } from '@/shared/ui/Fade';
import { motion } from '@/shared/ui/motion';
import { space } from '@/shared/ui/theme';

import { PlayerControls } from './PlayerControls';
import { PlayerTools } from './PlayerTools';
import { ReplayClock } from './ReplayClock';
import { Seekbar } from './Seekbar';
import type { Rate } from '../../logic/rate';

/**
 * The controls, over the video like any player: the top bar, play and the jumps in the middle,
 * the clock, the seek bar and the tools at the bottom. They fade out after a few idle seconds
 */
export function PlayerChrome({
  visible,
  panelShown,
  topBar,
  playhead,
  totalS,
  peaks,
  playing,
  hasPeaks,
  onTogglePlay,
  onStepFrame,
  onJumpToPeak,
  onScrub,
  tracking,
  onTrack,
  muted,
  onToggleMute,
  rate,
  onNextRate,
}: {
  visible: boolean;
  /** The decision panel is beside the video: it takes the screen's right inset */
  panelShown: boolean;
  topBar: ReactNode;
  playhead: Playhead;
  totalS: number;
  peaks: readonly number[];
  playing: boolean;
  hasPeaks: boolean;
  onTogglePlay: () => void;
  onStepFrame: (direction: 1 | -1) => void;
  onJumpToPeak: (direction: 1 | -1) => void;
  onScrub: (t: number) => void;
  tracking: boolean;
  onTrack: () => void;
  muted: boolean;
  onToggleMute: () => void;
  rate: Rate;
  onNextRate: () => void;
}) {
  const insets = useSafeAreaInsets();
  const chromeStyle = useAnimatedStyle(
    () => ({ opacity: withTiming(visible ? 1 : 0, { duration: motion.chrome }) }),
    [visible],
  );
  const right = (panelShown ? 0 : insets.right) + space.l;

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, chromeStyle]}
      pointerEvents={visible ? 'box-none' : 'none'}
    >
      <Fade from={0.85} to={0} style={styles.fadeTop} />
      <Fade from={0} to={0.9} style={styles.fadeBottom} />
      <View
        style={[styles.top, { top: insets.top + space.m, left: insets.left + space.l, right }]}
        pointerEvents="box-none"
      >
        {topBar}
      </View>
      <View style={styles.center} pointerEvents="box-none">
        <PlayerControls
          playing={playing}
          hasPeaks={hasPeaks}
          onTogglePlay={onTogglePlay}
          onStepFrame={onStepFrame}
          onJumpToPeak={onJumpToPeak}
        />
      </View>
      <View
        style={[
          styles.bottom,
          { bottom: insets.bottom + space.m, left: insets.left + space.l, right },
        ]}
        pointerEvents="box-none"
      >
        <ReplayClock playhead={playhead} totalS={totalS} />
        <View style={styles.bottomRow}>
          <Seekbar playhead={playhead} totalS={totalS} peaks={peaks} onSeek={onScrub} />
          <PlayerTools
            tracking={tracking}
            onTrack={onTrack}
            muted={muted}
            onToggleMute={onToggleMute}
            rate={rate}
            onNextRate={onNextRate}
          />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fadeTop: { position: 'absolute', top: 0, left: 0, right: 0, height: 96 },
  fadeBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 110 },
  top: { position: 'absolute' },
  center: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottom: { position: 'absolute', gap: space.s },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
});
