import { Linking } from 'react-native';

import type { MatchCamera } from '@/features/recording';
import { Button } from '@/shared/ui/Button';
import { MessageScreen } from '@/shared/ui/MessageScreen';

/**
 * No camera to film with: not allowed yet (asked here, or in the phone's settings once refused),
 * or none on this side of the phone
 */
export function CameraGate({ camera }: { camera: MatchCamera }) {
  if (!camera.permission.granted) {
    return (
      <MessageScreen
        message="Lineo a besoin de la caméra pour filmer les points."
        {...(!camera.permission.canAsk && { hint: 'Autorisez-la dans Réglages › Lineo.' })}
      >
        {camera.permission.canAsk ? (
          <Button label="Autoriser" onPress={camera.permission.ask} />
        ) : (
          <Button label="Ouvrir les Réglages" onPress={() => void Linking.openSettings()} />
        )}
      </MessageScreen>
    );
  }
  return (
    <MessageScreen
      message={camera.facing === 'front' ? 'Aucune caméra avant.' : 'Aucune caméra arrière.'}
    >
      <Button label="Changer de caméra" variant="secondary" onPress={camera.flip} />
    </MessageScreen>
  );
}
