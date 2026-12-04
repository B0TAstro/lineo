import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { IconButton } from '@/shared/ui/IconButton';
import { SectionLabel } from '@/shared/ui/SectionLabel';
import {
  colors,
  fonts,
  hairline,
  opacity,
  radius,
  radiusSmall,
  space,
  type,
} from '@/shared/ui/theme';
import type { SideId } from '@/sports/tennis';

import type { ReplayOutcome } from '../../logic/outcome';

/** A side of the net as the replay shows it: its name and its role on this point */
export type Side = { id: SideId; name: string; role: string };

/** Narrowest and widest the panel gets, before the screen's right inset */
const MIN_WIDTH = 220;
const MAX_WIDTH = 320;
/** What a button holds beside its title: paddings, badge, gaps, chevron */
const AROUND_TITLE = 124;
/** Width of a letter of a button's title (15 pt, medium), a little wide to be safe */
const LETTER = 9;

/**
 * How wide the panel must be for its buttons to show whole: « Point Joueur A » on one line, not
 * « Point… ». It follows the longest name, between a floor (the title and the hint need room)
 * and a ceiling (the video keeps most of the screen; a longer name is then cut with « … »)
 */
export function decisionPanelWidth(sides: readonly Side[]): number {
  const longest = Math.max(
    'Point rejoué'.length,
    ...sides.map((side) => `Point ${side.name}`.length),
  );
  return Math.min(Math.max(AROUND_TITLE + longest * LETTER, MIN_WIDTH), MAX_WIDTH);
}

/**
 * The panel beside the video: the three outcomes, always available. Choosing one asks the other
 * side to confirm on the same screen: the result only counts once both sides agree
 */
export function DecisionPanel({
  sides,
  onOutcome,
  onClose,
}: {
  sides: readonly [Side, Side];
  onOutcome: (outcome: ReplayOutcome) => void;
  onClose: () => void;
}) {
  const [chosen, setChosen] = useState<ReplayOutcome>();
  const chosenLabel =
    chosen?.kind === 'replayed'
      ? 'Point rejoué'
      : `Point ${sides.find((s) => chosen?.kind === 'point' && s.id === chosen.winner)?.name ?? ''}`;

  return (
    <ScrollView contentContainerStyle={styles.panel}>
      <View style={styles.head}>
        <SectionLabel tone="accent" small>
          Point contesté
        </SectionLabel>
        <IconButton
          icon="panelClose"
          label="Fermer la décision"
          variant="plain"
          onPress={onClose}
        />
      </View>
      <Text style={styles.title}>Décision</Text>
      <Text style={styles.hint}>
        {chosen
          ? `${chosenLabel} : l’autre camp est d’accord ?`
          : 'Choisissez ensemble, l’autre camp confirme.'}
      </Text>

      {chosen ? (
        <View style={styles.options}>
          <Button label="Valider" onPress={() => onOutcome(chosen)} />
          <Button label="Changer" variant="ghost" onPress={() => setChosen(undefined)} />
        </View>
      ) : (
        <View style={styles.options}>
          {sides.map((side) => (
            <Option
              key={side.id}
              badge={<Text style={styles.badgeText}>{side.name.charAt(0).toUpperCase()}</Text>}
              title={`Point ${side.name}`}
              detail={side.role}
              onPress={() => setChosen({ kind: 'point', winner: side.id })}
            />
          ))}
          <Option
            badge={<Icon name="rewind" size={16} />}
            title="Point rejoué"
            detail="À rejouer"
            onPress={() => setChosen({ kind: 'replayed' })}
          />
        </View>
      )}
    </ScrollView>
  );
}

function Option({
  badge,
  title,
  detail,
  onPress,
}: {
  badge: ReactNode;
  title: string;
  detail: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      <View style={styles.badge}>{badge}</View>
      <View style={styles.optionText}>
        <Text style={styles.optionTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.optionDetail} numberOfLines={1}>
          {detail}
        </Text>
      </View>
      <Icon name="chevronRight" size={16} color={colors.textDim} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingHorizontal: space.m,
    paddingTop: 6,
    paddingBottom: space.m,
    gap: space.xs,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.light, fontSize: 24, letterSpacing: -0.24, color: colors.text },
  hint: { ...type.caption, lineHeight: 17, color: colors.textDim },
  options: { gap: space.s, marginTop: 14 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    height: 50,
    paddingLeft: 10,
    paddingRight: space.sm,
    borderRadius: radius,
    borderWidth: hairline,
    borderColor: colors.borderFaint,
    backgroundColor: colors.bg,
  },
  pressed: { opacity: opacity.soft },
  badge: {
    width: 30,
    height: 30,
    borderRadius: radiusSmall,
    borderWidth: hairline,
    borderColor: colors.borderSoft,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  optionText: { flex: 1 },
  optionTitle: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  optionDetail: { fontFamily: fonts.light, fontSize: 11, color: colors.textDim },
});
