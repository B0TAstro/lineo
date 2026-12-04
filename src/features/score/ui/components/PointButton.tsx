import { StyleSheet } from 'react-native';

import { Icon, type IconName } from '@/shared/ui/Icon';
import { Tappable } from '@/shared/ui/Tappable';
import { colors, hairline, opacity, radiusSmall, touch, touchMatch } from '@/shared/ui/theme';

/**
 * The + and − are drawn small (30 pt) but touched as match buttons: 80 pt wide, 64 high. The zone
 * grows away from the name, never into the other button (two gaps away at least), and down over
 * the figures: above it is the status pill, which a + must never take
 */
const POINT_BUTTON = 30;
/** Between a button and the name */
export const NAME_GAP = 10;
const SLOP_IN = NAME_GAP;
/** How far a zone reaches past its button, away from the name, and down */
export const SLOP_OUT = touchMatch - POINT_BUTTON - SLOP_IN;
export const SLOP_DOWN = touch - POINT_BUTTON;
const SLOP = {
  minus: { top: 0, bottom: SLOP_DOWN, left: SLOP_OUT, right: SLOP_IN },
  plus: { top: 0, bottom: SLOP_DOWN, left: SLOP_IN, right: SLOP_OUT },
};

/** A + or a − beside a name */
export function PointButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: IconName;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Tappable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={icon === 'minus' ? SLOP.minus : SLOP.plus}
      style={[
        styles.pointButton,
        icon === 'minus' && styles.pointButtonMinus,
        disabled && styles.pointButtonDim,
      ]}
      pressedStyle={styles.pointButtonDim}
    >
      <Icon name={icon} size={16} />
    </Tappable>
  );
}

const styles = StyleSheet.create({
  pointButton: {
    width: POINT_BUTTON,
    height: POINT_BUTTON,
    borderRadius: radiusSmall,
    borderWidth: hairline,
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointButtonMinus: { opacity: 0.7 },
  pointButtonDim: { opacity: opacity.faint },
});
