import { type Insets, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Icon, type IconName } from './Icon';
import { Tappable } from './Tappable';
import { borderWidth, colors, fonts, opacity, radius, space, touch, type } from './theme';

type Variant = 'primary' | 'secondary' | 'var' | 'ghost';

/** A full button, 64 pt high: readable with a sweaty thumb */
export function Button({
  label,
  icon,
  onPress,
  variant = 'primary',
  disabled,
  hitSlop,
  style,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  /** A button drawn smaller than its touch zone (the match's bar) */
  hitSlop?: Insets;
  style?: ViewStyle;
}) {
  const onAccent = variant === 'primary' || variant === 'var';
  const color = onAccent ? colors.onAccent : colors.text;
  return (
    <Tappable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      {...(hitSlop && { hitSlop })}
      style={[styles.base, styles[variant], disabled && styles.dim, style]}
      pressedStyle={styles.dim}
    >
      <View style={styles.content}>
        {icon && <Icon name={icon} color={color} />}
        <Text style={[styles.label, variant === 'var' && styles.labelVar, { color }]}>{label}</Text>
      </View>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touch,
    borderRadius: radius,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.accent },
  secondary: { borderWidth, borderColor: colors.borderStrong },
  var: { backgroundColor: colors.accent },
  ghost: { backgroundColor: colors.card, borderWidth, borderColor: colors.borderFaint },
  dim: { opacity: opacity.dim },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  label: { ...type.button, textAlign: 'center' },
  labelVar: { fontFamily: fonts.semibold },
});
