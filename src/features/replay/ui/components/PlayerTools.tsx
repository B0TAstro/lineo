import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/shared/ui/Icon';
import { colors, fonts, opacity, radiusPill, space, touch } from '@/shared/ui/theme';

import { type Rate, rateLabel } from '../../logic/rate';

/**
 * A tool is 40 × 36 pt, the speed about 44 × 20: each touched 64 pt high, and on the sides up to
 * half the gap, so two zones never overlap
 */
const GAP = space.m;
const TOOL_SLOP = {
  top: (touch - 36) / 2,
  bottom: (touch - 36) / 2,
  left: GAP / 2,
  right: GAP / 2,
};
const RATE_SLOP = { top: (touch - 20) / 2, bottom: (touch - 20) / 2, left: GAP / 2, right: 10 };

/** At the end of the seek bar: the ball tracking (with the court lines, once calibrated), the sound, the speed */
export function PlayerTools({
  tracking,
  onTrack,
  muted,
  onToggleMute,
  rate,
  onNextRate,
}: {
  tracking: boolean;
  onTrack: () => void;
  muted: boolean;
  onToggleMute: () => void;
  rate: Rate;
  onNextRate: () => void;
}) {
  return (
    <View style={styles.row}>
      <Tool
        icon="sparkle"
        label={tracking ? 'Arrêter le suivi de la balle' : 'Suivre la balle'}
        active={tracking}
        onPress={onTrack}
      />
      {/* No "sound off" icon in the design system: muted, a slash crosses the speaker */}
      <Tool
        icon="volume"
        label={muted ? 'Activer le son' : 'Couper le son'}
        crossed={muted}
        onPress={onToggleMute}
      />
      <Pressable
        onPress={onNextRate}
        accessibilityRole="button"
        accessibilityLabel={`Vitesse ${rateLabel(rate)}, toucher pour changer`}
        hitSlop={RATE_SLOP}
        style={styles.rate}
      >
        <Text style={styles.rateText}>{rateLabel(rate)}</Text>
      </Pressable>
    </View>
  );
}

function Tool({
  icon,
  label,
  active,
  crossed,
  onPress,
}: {
  icon: IconName;
  label: string;
  active?: boolean;
  crossed?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active ?? false }}
      hitSlop={TOOL_SLOP}
      style={({ pressed }) => [styles.tool, active && styles.toolActive, pressed && styles.pressed]}
    >
      <Icon
        name={icon}
        color={active ? colors.onAccent : icon === 'sparkle' ? colors.accent : colors.text}
      />
      {crossed && <View style={styles.strike} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: GAP },
  tool: { paddingHorizontal: space.s, paddingVertical: 6, borderRadius: radiusPill },
  toolActive: { backgroundColor: colors.accent },
  pressed: { opacity: opacity.dim },
  // Muted: a slash over the speaker
  strike: {
    position: 'absolute',
    left: 8,
    top: 17,
    width: 24,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.text,
    transform: [{ rotate: '-45deg' }],
  },
  rate: { minWidth: 44, alignItems: 'center' },
  rateText: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
});
