import { useEffect } from 'react';
import { StyleSheet, Text, type ViewStyle } from 'react-native';
import {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motion } from './motion';
import { Tappable } from './Tappable';
import { borderWidth, colors, fonts, opacity, radius, space } from './theme';

/** One choice among a few (simple or double, who serves first): the selected one is plain white */
export function Chip({
  label,
  selected,
  compact,
  onPress,
  style,
}: {
  label: string;
  selected: boolean;
  /** Three chips in a row: smaller text */
  compact?: boolean;
  onPress: () => void;
  style?: ViewStyle;
}) {
  // The white fills the chip that was chosen, and leaves the one that no longer is
  const on = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    on.set(withTiming(selected ? 1 : 0, { duration: motion.fast }));
  }, [on, selected]);
  const fill = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.get(), [0, 1], ['rgba(255,255,255,0)', colors.text]),
    borderColor: interpolateColor(on.get(), [0, 1], [colors.border, colors.text]),
  }));

  return (
    <Tappable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, style, fill]}
      pressedStyle={styles.pressed}
    >
      <Text
        style={[styles.label, compact && styles.labelCompact, selected && styles.labelOn]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flex: 1,
    height: 56,
    paddingHorizontal: space.s,
    borderRadius: radius,
    borderWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: opacity.soft },
  label: { fontFamily: fonts.regular, fontSize: 18, color: colors.text },
  labelCompact: { fontSize: 16 },
  labelOn: { fontFamily: fonts.medium, color: colors.onAccent },
});
