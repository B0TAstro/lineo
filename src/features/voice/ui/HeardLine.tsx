import { useSyncExternalStore } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colors, fonts } from '@/shared/ui/theme';

import { heardLine } from '../logic/heardLine';
import type { VoiceListener } from '../VoiceListener';

/**
 * What Vosk hears, live (dev tool). It reads the listener itself: the partial results change
 * several times a second, and only this line re-renders for them
 */
export function HeardLine({ listener }: { listener: VoiceListener }) {
  const state = useSyncExternalStore(listener.store.subscribe, listener.store.get);
  const line = heardLine(state);
  if (line === null) return null;
  return (
    <Text style={styles.heard} numberOfLines={1}>
      {line}
    </Text>
  );
}

const styles = StyleSheet.create({
  heard: { flex: 1, fontFamily: fonts.light, fontSize: 15, color: colors.textSoft },
});
