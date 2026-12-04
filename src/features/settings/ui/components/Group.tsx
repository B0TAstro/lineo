import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/shared/ui/Card';
import { SectionLabel } from '@/shared/ui/SectionLabel';
import { space } from '@/shared/ui/theme';

/** A titled card of settings */
export function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <SectionLabel>{label}</SectionLabel>
      <Card>{children}</Card>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
});
