import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/shared/ui/Icon';
import { IconButton } from '@/shared/ui/IconButton';
import { colors, opacity, radiusPill, space, touch } from '@/shared/ui/theme';

/** The live tracking's button, as the replay's tools (40 × 36 pt); the camera's button is 8 pt away */
const TRACK_SLOP = {
  top: (touch - 36) / 2,
  bottom: (touch - 36) / 2,
  left: space.s / 2,
  right: space.s / 2,
};

/** Bottom right of the camera image: the live tracking (dev tools), the camera, the voice */
export function PreviewTools({
  liveTracking,
  facing,
  onFlip,
  voiceOn,
  onToggleVoice,
}: {
  /** Dev builds only: the replay's ball tracking, live on the camera image (off by default) */
  liveTracking: { on: boolean; onToggle: () => void } | undefined;
  facing: 'front' | 'back';
  onFlip: () => void;
  voiceOn: boolean;
  onToggleVoice: () => void;
}) {
  return (
    <View style={styles.imageTools}>
      {liveTracking && (
        // Same look as the replay's tracking button: the sparkle, lemon when on
        <Pressable
          onPress={liveTracking.onToggle}
          accessibilityRole="button"
          accessibilityLabel={
            liveTracking.on ? 'Arrêter le suivi de la balle' : 'Suivre la balle en direct'
          }
          accessibilityState={{ selected: liveTracking.on }}
          hitSlop={TRACK_SLOP}
          style={({ pressed }) => [
            styles.track,
            liveTracking.on && styles.trackOn,
            pressed && styles.pressed,
          ]}
        >
          <Icon name="sparkle" color={liveTracking.on ? colors.onAccent : colors.accent} />
        </Pressable>
      )}
      <IconButton
        icon="cameraSwitch"
        label={facing === 'back' ? 'Passer à la caméra avant' : 'Passer à la caméra arrière'}
        variant="overlay"
        onPress={onFlip}
      />
      <IconButton
        icon={voiceOn ? 'mic' : 'micOff'}
        label={voiceOn ? 'Couper la voix' : 'Activer la voix'}
        variant="overlay"
        onPress={onToggleVoice}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  imageTools: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  track: {
    paddingHorizontal: space.s,
    paddingVertical: 6,
    borderRadius: radiusPill,
    backgroundColor: colors.overlay,
  },
  trackOn: { backgroundColor: colors.accent },
  pressed: { opacity: opacity.dim },
});
