import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { VarSummary } from '@/features/replay';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { fadeIn, rise } from '@/shared/ui/motion';
import { SectionLabel } from '@/shared/ui/SectionLabel';
import { colors, fonts, hairline, radius, space, type } from '@/shared/ui/theme';
import {
  type MatchState,
  type SetScore,
  sideName,
  type SideId,
  teamPlayers,
} from '@/sports/tennis';

import { HandPointsList } from './components/HandPointsList';
import { SetTable } from './components/SetTable';
import { SummaryFigure } from './components/SummaryFigure';
import { formatDuration } from '../logic/formatDuration';
import type { HandPoint } from '../logic/handPoints';

/**
 * The end of the match, on every phone: who won, the score of every set, what the VAR did, every
 * + and − tapped by hand (they count with no confirmation: everyone sees them here, and where),
 * and the proof that the videos are gone (they are deleted as this screen opens: until none is
 * left, it says they are being deleted)
 */
export function MatchEndScreen({
  state,
  sets,
  vars,
  handPoints,
  videosGone,
  durationMs,
  averageVarMs,
}: {
  state: MatchState;
  sets: SetScore[];
  vars: VarSummary;
  handPoints: HandPoint[];
  /** Every video of the match has been deleted from this phone */
  videosGone: boolean;
  durationMs: number;
  averageVarMs: number | undefined;
}) {
  const winner = state.matchWonBy as SideId;
  // Doubles: the winning team's players, under its name
  const winnerPlayers = teamPlayers(state, winner)?.map((player) => player.name) ?? [];
  const subtitle = [
    winnerPlayers.length > 0 ? winnerPlayers.join(' et ') : undefined,
    `en ${sets.length} set${sets.length > 1 ? 's' : ''}`,
    formatDuration(durationMs),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.columns}>
        <View style={styles.left}>
          <Animated.View entering={rise(0)}>
            <SectionLabel tone="accent">Match terminé</SectionLabel>
            <Text style={styles.title} numberOfLines={1}>
              {sideName(state, winner)} gagne
            </Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </Animated.View>

          <Animated.View entering={rise(1)} style={styles.table}>
            <SetTable state={state} sets={sets} />
          </Animated.View>
        </View>

        <Animated.View entering={rise(2)} style={styles.right}>
          <Card>
            <SummaryFigure label="Durée" value={formatDuration(durationMs)} />
            <SummaryFigure label="Points revus au VAR" value={String(vars.reviewed)} />
            <SummaryFigure
              label="Litiges réglés sans rejouer"
              value={`${vars.settled} sur ${vars.closed}`}
              accent
              last
            />
          </Card>
          {/* Every + and − tapped by hand, only when there were some */}
          {handPoints.length > 0 && <HandPointsList handPoints={handPoints} />}
          {averageVarMs !== undefined && (
            <Text style={styles.caption}>
              Litiges réglés en moyenne en {Math.round(averageVarMs / 1000)} s après le replay.
            </Text>
          )}
        </Animated.View>
      </View>

      <Animated.View entering={rise(3)} style={styles.footer}>
        <View style={styles.deleted}>
          {/* The check appears once the last video is gone */}
          {videosGone ? (
            <Animated.View entering={fadeIn}>
              <Icon name="check" />
            </Animated.View>
          ) : (
            <ActivityIndicator size="small" color={colors.accent} />
          )}
          <Text style={styles.deletedText}>
            {videosGone ? 'Vidéos supprimées' : 'Suppression des vidéos…'}
          </Text>
        </View>
        <Button label="Terminer" onPress={() => router.replace('/')} style={styles.done} />
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 56,
    paddingVertical: space.l,
    justifyContent: 'space-between',
  },
  // Takes the room between the top and the footer, never more: the footer stays where it is
  columns: {
    flex: 1,
    minHeight: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.xxl,
  },
  left: { flex: 1, maxWidth: 400 },
  title: { fontFamily: fonts.light, fontSize: 40, letterSpacing: -0.8, color: colors.text },
  subtitle: { fontFamily: fonts.light, fontSize: 15, color: colors.textDim },
  table: { marginTop: 18 },
  right: { width: 278, gap: space.sm },
  caption: { ...type.caption, color: colors.textDim },
  footer: { flexDirection: 'row', gap: space.xxl, marginTop: space.m },
  deleted: {
    flex: 1,
    maxWidth: 436,
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: space.m,
    borderRadius: radius,
    borderWidth: hairline,
    borderColor: colors.divider,
    backgroundColor: colors.card,
  },
  deletedText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  done: { width: 278, minHeight: 60 },
});
