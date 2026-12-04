import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, space, type } from '@/shared/ui/theme';

import type { HandPoint } from '../../logic/handPoints';

/** One line of the hand points, and the space between two */
const HAND_LINE = 20;
const HAND_GAP = 6;

/** Every + and − tapped by hand, with the score and the phone: 3 lines, the rest scrolls */
export function HandPointsList({ handPoints }: { handPoints: HandPoint[] }) {
  return (
    <View style={styles.handBlock}>
      <Text style={styles.caption}>Points à la main : {handPoints.length}</Text>
      <ScrollView style={styles.hand} contentContainerStyle={styles.handContent}>
        {handPoints.map((point, i) => (
          <View key={i} style={styles.handRow}>
            <Text style={[styles.handSign, !point.added && styles.handRemoved]}>
              {point.added ? '+1' : '−1'}
            </Text>
            <Text style={styles.handName} numberOfLines={1}>
              {point.name}
            </Text>
            <Text style={styles.handDetail} numberOfLines={1}>
              {point.score} · {point.phone}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: { ...type.caption, color: colors.textDim },
  handBlock: { gap: 6 },
  // 3 lines of 20, 6 apart: the rest scrolls
  hand: { maxHeight: 3 * HAND_LINE + 2 * HAND_GAP, flexGrow: 0 },
  handContent: { gap: HAND_GAP },
  handRow: { height: HAND_LINE, flexDirection: 'row', alignItems: 'center', gap: space.s },
  handSign: {
    width: 26,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.accent,
    fontVariant: ['tabular-nums'],
  },
  handRemoved: { color: colors.warning },
  handName: { flex: 1, ...type.small, color: colors.text },
  handDetail: { ...type.caption, color: colors.textDim },
});
