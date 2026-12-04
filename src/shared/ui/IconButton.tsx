import { StyleSheet } from 'react-native';

import { Icon, type IconName } from './Icon';
import { Tappable } from './Tappable';
import { colors, hairline, opacity, touch } from './theme';

/** Drawn size of each variant: the touch zone grows to 64 pt around it */
const SIZE = { tool: 48, plain: 44, overlay: 44 } as const;

/**
 * A round icon button: `tool` in the match screen's rail, `plain` for back and close at the top of
 * a screen, `overlay` over the camera image
 */
export function IconButton({
  icon,
  label,
  variant = 'tool',
  selected,
  onPress,
}: {
  icon: IconName;
  label: string;
  variant?: 'tool' | 'plain' | 'overlay';
  /** A switch that is on */
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Tappable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: selected ?? false }}
      hitSlop={(touch - SIZE[variant]) / 2}
      style={[styles.base, styles[variant], selected && styles.selected]}
      pressedStyle={styles.dim}
    >
      <Icon name={icon} {...(selected && { color: colors.onAccent })} />
    </Tappable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  tool: {
    width: SIZE.tool,
    height: SIZE.tool,
    borderRadius: SIZE.tool / 2,
    borderWidth: hairline,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.card,
  },
  plain: { width: SIZE.plain, height: SIZE.plain },
  overlay: {
    width: SIZE.overlay,
    height: SIZE.overlay,
    borderRadius: SIZE.overlay / 2,
    borderWidth: hairline,
    borderColor: colors.borderSoft,
    backgroundColor: colors.overlay,
  },
  selected: { backgroundColor: colors.warning, borderColor: colors.warning },
  dim: { opacity: opacity.dim },
});
