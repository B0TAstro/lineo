import { StyleSheet, Text } from 'react-native';

import type { Playhead } from '@/features/ball-tracking';
import { fonts } from '@/shared/ui/theme';

import { usePlayhead } from '../../usePlayhead';

/** « 0:02 / 0:09 »: drawn again once a second, not at every frame */
export function ReplayClock({ playhead, totalS }: { playhead: Playhead; totalS: number }) {
  const second = usePlayhead(playhead, (t) => Math.max(0, Math.floor(t)));
  return (
    <Text style={styles.time}>
      {clock(second)} / {clock(totalS)}
    </Text>
  );
}

/** 0:02 */
function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  time: { fontFamily: fonts.light, fontSize: 13, color: 'rgba(255,255,255,0.8)' },
});
