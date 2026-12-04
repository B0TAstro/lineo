import { Pressable, StyleSheet, Text } from 'react-native';

import { Icon } from '@/shared/ui/Icon';
import { colors, fonts, opacity, radiusPill, space, touch } from '@/shared/ui/theme';

/** « Calibrer », about 34 pt high: touched 64 pt high */
const CALIBRATE_SLOP = {
  top: (touch - 34) / 2,
  bottom: (touch - 34) / 2,
  left: space.s,
  right: space.s,
};

/** Top right of the camera image: places the court by hand, or again */
export function CalibrateButton({
  calibrated,
  onPress,
}: {
  calibrated: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      hitSlop={CALIBRATE_SLOP}
      style={({ pressed }) => [styles.calibrate, pressed && styles.pressed]}
    >
      <Icon name="calibrate" color={colors.onAccent} />
      <Text style={styles.calibrateText}>{calibrated ? 'Recalibrer' : 'Calibrer'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  calibrate: {
    position: 'absolute',
    top: 14,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingHorizontal: space.sm,
    paddingVertical: space.s,
    borderRadius: radiusPill,
    backgroundColor: colors.accent,
  },
  calibrateText: { fontFamily: fonts.medium, fontSize: 13, color: colors.onAccent },
  pressed: { opacity: opacity.dim },
});
