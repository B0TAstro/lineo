import { StyleSheet, Text, type TextProps } from 'react-native';

import { colors, type } from './theme';

/**
 * A section's name, in capitals: grey over a group of fields, lemon over a screen or a panel.
 * `small` over the video or in a narrow panel
 */
export function SectionLabel({
  tone = 'dim',
  small,
  style,
  ...props
}: TextProps & { tone?: 'accent' | 'dim'; small?: boolean }) {
  return <Text {...props} style={[small ? styles.small : styles.base, styles[tone], style]} />;
}

const styles = StyleSheet.create({
  base: type.section,
  small: type.label,
  accent: { color: colors.accent },
  dim: { color: colors.textDim },
});
