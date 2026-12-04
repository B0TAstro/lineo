import { Pressable, StyleSheet, Text } from 'react-native';

import { Icon, type IconName } from '@/shared/ui/Icon';
import { colors, fonts, opacity, radiusPill, touch } from '@/shared/ui/theme';

/** A pill is 40 pt high: touched 64 pt high. Its sides are left alone, the next pill is 8 pt away */
export const PILL = 40;
const PILL_SLOP = { top: (touch - PILL) / 2, bottom: (touch - PILL) / 2, left: 0, right: 0 };

/** A small button over the image (design: dark pill, lemon for « Valider ») */
export function Pill({
  icon,
  label,
  primary,
  disabled,
  onPress,
}: {
  icon?: IconName;
  label: string;
  primary?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled ?? false }}
      hitSlop={PILL_SLOP}
      style={({ pressed }) => [
        styles.pill,
        primary && styles.pillPrimary,
        disabled && styles.pillDisabled,
        pressed && styles.pressed,
      ]}
    >
      {icon && <Icon name={icon} size={18} color={primary ? colors.onAccent : colors.text} />}
      <Text style={[styles.pillText, primary && styles.pillTextPrimary]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: PILL,
    paddingHorizontal: 14,
    borderRadius: radiusPill,
    backgroundColor: colors.overlay,
  },
  pillPrimary: { backgroundColor: colors.accent },
  pillDisabled: { opacity: opacity.dim },
  pressed: { opacity: opacity.soft },
  pillText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  pillTextPrimary: { color: colors.onAccent },
});
