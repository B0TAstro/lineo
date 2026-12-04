import { StyleSheet, View } from 'react-native';

import { DEV_TOOLS } from '@/shared/lib/devTools';
import { IconButton } from '@/shared/ui/IconButton';
import { space } from '@/shared/ui/theme';

/** The buttons down the left of the match: infos, invite (host), camera, voice, and the dev's */
export function MatchRail({
  isHost,
  facing,
  voiceOn,
  showHeard,
  onInfo,
  onInvite,
  onFlip,
  onToggleVoice,
  onToggleHeard,
}: {
  isHost: boolean;
  facing: 'front' | 'back';
  voiceOn: boolean;
  /** Dev tools only: what the voice hears is shown under the status pill */
  showHeard: boolean;
  onInfo: () => void;
  onInvite: () => void;
  onFlip: () => void;
  onToggleVoice: () => void;
  onToggleHeard: () => void;
}) {
  return (
    <View style={styles.rail}>
      <IconButton icon="info" label="Infos du match" onPress={onInfo} />
      {isHost && <IconButton icon="qr" label="Inviter un téléphone" onPress={onInvite} />}
      <IconButton
        icon="cameraSwitch"
        label={facing === 'back' ? 'Passer à la caméra avant' : 'Passer à la caméra arrière'}
        onPress={onFlip}
      />
      <IconButton
        icon={voiceOn ? 'mic' : 'micOff'}
        label={voiceOn ? 'Couper la voix' : 'Activer la voix'}
        onPress={onToggleVoice}
      />
      {DEV_TOOLS && (
        <IconButton
          icon="bot"
          label={showHeard ? 'Masquer ce que la voix entend' : 'Voir ce que la voix entend'}
          selected={showHeard}
          onPress={onToggleHeard}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { gap: space.sm, paddingTop: 56 },
});
