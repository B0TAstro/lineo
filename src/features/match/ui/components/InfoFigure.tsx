import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, type } from '@/shared/ui/theme';

/** One recording figure of the info panel: its label, then its value */
export function InfoFigure({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.figure}>
      <Text style={styles.figureLabel}>{label}</Text>
      <Text style={styles.figureValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  figure: { gap: 2 },
  figureLabel: { ...type.detail, color: colors.textDim },
  figureValue: { fontFamily: fonts.light, fontSize: 22, color: colors.text },
});
