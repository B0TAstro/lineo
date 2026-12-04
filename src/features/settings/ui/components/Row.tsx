import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, hairline, space, type } from '@/shared/ui/theme';

/** A line of a card: a label, then its control */
export function Row({
  label,
  last,
  children,
}: {
  label: string;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={[styles.row, !last && styles.rowLine]}>
      <Text style={styles.rowLabel}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 56, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  rowLine: { borderBottomWidth: hairline, borderBottomColor: colors.divider },
  rowLabel: { flex: 1, ...type.row, color: colors.text },
});
