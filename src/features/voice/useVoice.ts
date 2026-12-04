import { useEffect, useState, useSyncExternalStore } from 'react';

import { VoskEngine } from './native/VoskEngine';
import { type VoiceInput, VoiceListener, type VoiceStatus } from './VoiceListener';

/**
 * The voice for the match screen, on Vosk. The listener does the work; this only wires it to React.
 * The screen reads the status only (it changes a few times a match); what is heard goes to
 * `HeardLine`, which reads the listener itself
 */
export function useVoice(input: VoiceInput): { status: VoiceStatus; listener: VoiceListener } {
  const [listener] = useState(
    () => new VoiceListener((grammar, hooks) => new VoskEngine(grammar, hooks)),
  );
  // Every render: the listener keeps the latest score and callback, and only acts on a change.
  useEffect(() => listener.update(input));
  useEffect(() => () => listener.stop(), [listener]);
  const status = useSyncExternalStore(listener.store.subscribe, () => listener.store.get().status);
  return { status, listener };
}
