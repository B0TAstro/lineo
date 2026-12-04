import { router } from 'expo-router';

import { Button } from '@/shared/ui/Button';
import { MessageScreen } from '@/shared/ui/MessageScreen';

/** Not enough room on the phone to film the match: free some, then try again */
export function StorageGate({ missingMB, onRetry }: { missingMB: number; onRetry: () => void }) {
  return (
    <MessageScreen
      message={`Il manque ${missingMB} Mo pour filmer ce match.`}
      hint="Libérez de la place sur le téléphone (photos, vidéos, apps), puis réessayez."
    >
      <Button label="Réessayer" onPress={onRetry} />
      <Button label="Quitter" variant="secondary" onPress={() => router.replace('/')} />
    </MessageScreen>
  );
}
