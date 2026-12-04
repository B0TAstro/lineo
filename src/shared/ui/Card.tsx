import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, hairline, radius, radiusCard, space } from './theme';

/**
 * Lines on a dark card (the settings, the end of the match). `large`: rounder and roomier, the
 * home screen's tips and the first launch's promises
 */
export function Card({ large, children }: { large?: boolean; children: ReactNode }) {
  return <View style={[styles.card, large && styles.large]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: space.m,
    borderRadius: radius,
    borderWidth: hairline,
    borderColor: colors.divider,
    backgroundColor: colors.card,
  },
  large: { paddingHorizontal: 18, paddingVertical: 6, borderRadius: radiusCard },
});
