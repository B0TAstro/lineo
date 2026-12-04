import { StyleSheet, Text } from 'react-native';

import type { Playhead } from '@/features/ball-tracking';
import { colors, type } from '@/shared/ui/theme';

import { clockText } from '../../logic/clockText';
import { usePlayhead } from '../../usePlayhead';

/** « 0:02 / 0:09 »: drawn again once a second, not at every frame */
export function ReplayClock({ playhead, totalS }: { playhead: Playhead; totalS: number }) {
  const second = usePlayhead(playhead, (t) => Math.max(0, Math.floor(t)));
  return (
    <Text style={styles.time}>
      {clockText(second)} / {clockText(totalS)}
    </Text>
  );
}

const styles = StyleSheet.create({
  time: { ...type.detail, color: colors.textBright },
});
