import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { scoreIn } from '@/shared/ui/motion';
import { colors, fonts, space, type } from '@/shared/ui/theme';
import { type MatchState, type SetScore, setLabel } from '@/sports/tennis';

import { SideScore } from './components/SideScore';
import type { PointControls } from '../logic/PointControls';

/** The match screen's score: the points, readable from a distance, and the games of every set */
export const ScoreDisplay = memo(function ScoreDisplay({
  state,
  sets,
  controls,
}: {
  state: MatchState;
  /** Finished sets, oldest first */
  sets: SetScore[];
  controls: PointControls;
}) {
  const [a, b] = state.config.sides;
  const current: SetScore = { [a.id]: state.games[a.id] ?? 0, [b.id]: state.games[b.id] ?? 0 };

  return (
    <View style={styles.board}>
      <SideScore state={state} id={a.id} controls={controls} />
      <View style={styles.sets}>
        {[...sets, current].map((set, i) => {
          const live = i === sets.length && state.matchWonBy === undefined;
          return (
            <View key={i} style={styles.setRow}>
              <Animated.Text
                key={`a${set[a.id]}`}
                {...(live && { entering: scoreIn })}
                style={[styles.games, live && styles.gamesLive]}
              >
                {set[a.id]}
              </Animated.Text>
              <Text style={styles.dot}>·</Text>
              <Animated.Text
                key={`b${set[b.id]}`}
                {...(live && { entering: scoreIn })}
                style={[styles.games, live && styles.gamesLive]}
              >
                {set[b.id]}
              </Animated.Text>
            </View>
          );
        })}
        <Text style={styles.setLabel}>{setLabel(state, sets.length)}</Text>
      </View>
      <SideScore state={state} id={b.id} controls={controls} />
    </View>
  );
});

const styles = StyleSheet.create({
  board: { flexDirection: 'row', alignItems: 'flex-start' },
  sets: { alignItems: 'center', gap: 2, paddingTop: 46 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  games: {
    fontFamily: fonts.regular,
    fontSize: 40,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  gamesLive: { color: colors.text },
  dot: { fontFamily: fonts.regular, fontSize: 32, color: colors.faint },
  setLabel: {
    ...type.section,
    letterSpacing: 1.82,
    color: colors.accent,
  },
});
