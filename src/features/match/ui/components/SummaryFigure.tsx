import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, hairline, type } from '@/shared/ui/theme';

/** A line of the end screen's card: a figure of the match, lemon for the one that matters */
export function SummaryFigure({
  label,
  value,
  accent,
  last,
}: {
  label: string;
  value: string;
  accent?: boolean;
  last?: boolean;
}) {
  return (
    <View style={[styles.figure, !last && styles.figureLine]}>
      <Text style={styles.figureLabel}>{label}</Text>
      <Text style={[styles.figureValue, accent && styles.figureAccent]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  figure: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  figureLine: { borderBottomWidth: hairline, borderBottomColor: colors.divider },
  figureLabel: { ...type.detail, color: colors.textDim },
  figureValue: { fontFamily: fonts.light, fontSize: 20, color: colors.text },
  figureAccent: { color: colors.accent },
});
