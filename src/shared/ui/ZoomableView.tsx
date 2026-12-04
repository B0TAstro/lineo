import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useExclusiveGestures,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { motion } from './motion';

const MAX_SCALE = 6;
/** Back to the whole picture */
const RESET = { duration: motion.base };

/**
 * Pinch to zoom, drag to pan while zoomed, double tap to reset. Runs on the UI thread. A single
 * tap (`onTap`, on the JS thread) waits until it cannot be a double tap
 */
export function ZoomableView({ children, onTap }: { children: ReactNode; onTap?: () => void }) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  const pinch = usePinchGesture({
    onUpdate: (e) => {
      scale.value = Math.min(Math.max(savedScale.value * e.scale, 1), MAX_SCALE);
    },
    onDeactivate: () => {
      savedScale.value = scale.value;
      if (scale.value === 1) {
        translateX.value = withTiming(0, RESET);
        translateY.value = withTiming(0, RESET);
        savedX.value = 0;
        savedY.value = 0;
      }
    },
  });

  const pan = usePanGesture({
    minPointers: 1,
    maxPointers: 2,
    onUpdate: (e) => {
      if (scale.value <= 1) return;
      translateX.value = savedX.value + e.translationX / scale.value;
      translateY.value = savedY.value + e.translationY / scale.value;
    },
    onDeactivate: () => {
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      scale.value = withTiming(1, RESET);
      translateX.value = withTiming(0, RESET);
      translateY.value = withTiming(0, RESET);
      savedScale.value = 1;
      savedX.value = 0;
      savedY.value = 0;
    },
  });

  const singleTap = useTapGesture({
    runOnJS: true,
    enabled: onTap !== undefined,
    onActivate: () => onTap?.(),
  });

  const taps = useExclusiveGestures(doubleTap, singleTap);
  const gesture = useSimultaneousGestures(pinch, pan, taps);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.fill, animatedStyle]}>{children}</Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
});
