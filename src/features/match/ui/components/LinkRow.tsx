import { StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/shared/ui/Icon';
import { type LinkState, StatusDot } from '@/shared/ui/StatusDot';
import { colors, type } from '@/shared/ui/theme';

/** One link of the info panel (Bluetooth, Wi-Fi, the voice): its dot, none when it is off */
export function LinkRow({
  icon,
  name,
  word,
  state,
}: {
  icon: IconName;
  name: string;
  word: string;
  state: LinkState | undefined;
}) {
  return (
    <View style={styles.linkRow}>
      <Icon name={icon} />
      <View>
        <Text style={styles.linkName}>{name}</Text>
        <View style={styles.linkState}>
          {state ? <StatusDot state={state} size={6} /> : <View style={styles.dotOff} />}
          <Text style={styles.linkWord}>{word}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  linkName: { ...type.row, color: colors.text },
  linkState: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  linkWord: { ...type.detail, color: colors.textDim },
  dotOff: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.textDim },
});
