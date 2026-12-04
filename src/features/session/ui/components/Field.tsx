import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { SectionLabel } from '@/shared/ui/SectionLabel';
import { space } from '@/shared/ui/theme';

/** One question of a step: its label, then its choices */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <SectionLabel>{label}</SectionLabel>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.sm },
});
