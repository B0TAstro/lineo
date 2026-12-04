import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Circle, Rect } from 'react-native-svg';

import type { AssistedReading as Reading, BoundaryLine } from '@/features/court';
import { Icon } from '@/shared/ui/Icon';
import { fadeIn, resize } from '@/shared/ui/motion';
import { SectionLabel } from '@/shared/ui/SectionLabel';
import {
  colors,
  fonts,
  hairline,
  radiusPill,
  radiusSmall,
  space,
  touch,
  type,
} from '@/shared/ui/theme';

/** Between 40 and 60 %, the reading says it cannot tell (design.md §5.7) */
const UNSURE = { from: 0.4, to: 0.6 };
const GAUGE = { width: 208, height: 14 };
/** The close button is 28 pt: touched 64 pt around it */
const CLOSE = 28;
/** The folded reading, about 34 pt high: touched 64 pt high */
const PILL_SLOP = { top: (touch - 34) / 2, bottom: (touch - 34) / 2 };

const LINE: Record<BoundaryLine, string> = { sideline: 'de côté', baseline: 'de fond' };
/** « 4 cm à l’extérieur »: beyond the line's outer edge, or short of it */
const distance = (outBy: number) =>
  `${Math.round(Math.abs(outBy))} cm ${outBy > 0 ? 'à l’extérieur' : 'à l’intérieur'}`;

const verdictWord = (share: number) =>
  share >= UNSURE.to ? 'dehors' : share <= UNSURE.from ? 'dedans' : 'incertain';
const percent = (share: number) => Math.round((share >= 0.5 ? share : 1 - share) * 100);

/**
 * The assisted reading over the replay, in three states (design: Match · Replay, lecture assistée):
 * 1. `pending`: a small pill, « en cours », while the point has not been read to its end;
 * 2. open: how likely the ball was out, the gauge from in to out, and the figures behind it;
 * 3. folded by the player into a pill, to give the picture its room back.
 * The card (the mockup) only ever holds a reading: with none to show (no court placed, no bounce
 * found, the replay not on a bounce), a pill says why instead of an empty card with dashes. The
 * app never shows a number it did not work out.
 */
export function AssistedReading({
  pending,
  reading,
  missing,
  open,
  onOpen,
  onClose,
}: {
  /** The point is still being read: nothing to show yet */
  pending: boolean;
  reading: Reading | undefined;
  /** Why there is no reading, once the point has been read: shown in the pill */
  missing: string;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  if (pending) {
    return (
      <Animated.View
        entering={fadeIn}
        layout={resize}
        style={styles.pill}
        accessibilityLabel="Lecture assistée en cours"
      >
        <Icon name="sparkle" size={16} color={colors.accent} />
        <Text style={styles.pillText}>Lecture assistée en cours…</Text>
      </Animated.View>
    );
  }

  // Nothing to read here: why, in a pill, never an empty card
  if (!reading) {
    return (
      <Animated.View
        entering={fadeIn}
        layout={resize}
        style={styles.pill}
        accessibilityLabel={`Lecture assistée : ${missing}`}
      >
        <Icon name="sparkle" size={16} color={colors.accent} />
        <Text style={styles.pillText} numberOfLines={2}>
          {missing}
        </Text>
      </Animated.View>
    );
  }

  const headline = `${percent(reading.outShare)} %`;
  const word = verdictWord(reading.outShare);

  if (!open) {
    return (
      <Animated.View entering={fadeIn} layout={resize}>
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel="Ouvrir la lecture assistée"
          hitSlop={PILL_SLOP}
          style={styles.pill}
        >
          <Icon name="sparkle" size={16} color={colors.accent} />
          <Text style={styles.pillText}>
            {headline} {word}
          </Text>
          <Icon name="chevronRight" size={16} />
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View entering={fadeIn} layout={resize} style={styles.card}>
      <View style={styles.head}>
        <Icon name="sparkle" size={16} color={colors.accent} />
        <SectionLabel tone="accent" small style={styles.section}>
          Lecture assistée
        </SectionLabel>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Masquer la lecture assistée"
          hitSlop={(touch - CLOSE) / 2}
          style={styles.close}
        >
          <Icon name="close" size={16} />
        </Pressable>
      </View>

      <View style={styles.headline}>
        <Text style={styles.percent}>{headline}</Text>
        <Text style={styles.word}>{word}</Text>
      </View>

      <View style={styles.gaugeBlock}>
        <Gauge share={reading.outShare} />
        <View style={styles.gaugeLabels}>
          <Text style={styles.gaugeLabel}>Dedans</Text>
          <Text style={styles.gaugeLabel}>Incertain</Text>
          <Text style={styles.gaugeLabel}>Dehors</Text>
        </View>
      </View>

      <View style={styles.rule} />
      <Figure label="Rebond" value={distance(reading.outBy)} />
      <Figure label="Ligne" value={LINE[reading.line]} />
      <Figure label="Marge d’erreur" value={`± ${Math.max(1, Math.round(reading.margin))} cm`} />
    </Animated.View>
  );
}

/** From in (left) to out (right): the unsure band in the middle, lemon from the middle to the reading */
function Gauge({ share }: { share: number | undefined }) {
  const { width, height } = GAUGE;
  const at = share === undefined ? undefined : share * width;
  const middle = width / 2;
  return (
    <Svg width={width} height={height}>
      <Rect y={4} width={width} height={6} rx={3} fill={colors.text} fillOpacity={0.15} />
      <Rect
        x={UNSURE.from * width}
        y={4}
        width={(UNSURE.to - UNSURE.from) * width}
        height={6}
        fill={colors.text}
        fillOpacity={0.12}
      />
      {at !== undefined && (
        <>
          <Rect
            x={Math.min(middle, at)}
            y={4}
            width={Math.abs(at - middle)}
            height={6}
            rx={3}
            fill={colors.accent}
          />
          <Circle cx={at} cy={7} r={6} fill={colors.accent} stroke={colors.bg} strokeWidth={2} />
        </>
      )}
    </Svg>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.figure}>
      <Text style={styles.figureLabel}>{label}</Text>
      <Text style={styles.figureValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 240,
    gap: space.s,
    paddingHorizontal: space.m,
    paddingVertical: space.sm,
    borderRadius: 14,
    borderWidth: hairline,
    borderColor: colors.accentBorder,
    // Nearly opaque, as in the mockup: the figures stay readable over a bright court
    backgroundColor: 'rgba(12,14,12,0.94)',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  section: { flex: 1 },
  close: {
    width: CLOSE,
    height: CLOSE,
    borderRadius: radiusSmall,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headline: { flexDirection: 'row', alignItems: 'baseline', gap: space.s },
  percent: { fontFamily: fonts.light, fontSize: 34, letterSpacing: -0.68, color: colors.accent },
  word: { fontFamily: fonts.light, fontSize: 18, color: colors.text },
  gaugeBlock: { gap: 6 },
  gaugeLabels: { width: GAUGE.width, flexDirection: 'row', justifyContent: 'space-between' },
  gaugeLabel: { fontFamily: fonts.light, fontSize: 10, color: colors.textDim },
  rule: { height: hairline, backgroundColor: colors.borderSubtle },
  figure: { flexDirection: 'row', justifyContent: 'space-between' },
  figureLabel: { ...type.caption, color: colors.textDim },
  figureValue: { fontFamily: fonts.regular, fontSize: 12, color: colors.text },
  pill: {
    maxWidth: 280,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    alignSelf: 'flex-start',
    paddingHorizontal: space.sm,
    paddingVertical: space.s,
    borderRadius: radiusPill,
    borderWidth: hairline,
    borderColor: colors.accentBorder,
    backgroundColor: 'rgba(10,10,10,0.88)',
  },
  pillText: { flexShrink: 1, ...type.small, color: colors.text },
});
