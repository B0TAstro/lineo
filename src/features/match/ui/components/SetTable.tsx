import { StyleSheet, Text, View } from 'react-native';

import { ServeDot } from '@/shared/ui/ServeDot';
import { colors, fonts, space, type } from '@/shared/ui/theme';
import {
  type MatchState,
  type SetScore,
  sideName,
  type SideId,
  teamPlayers,
} from '@/sports/tennis';

import { setColumnLabel } from '../../logic/setColumnLabel';

/** The games of every set, the winner's line first, a column per set, each set's label under it */
export function SetTable({ state, sets }: { state: MatchState; sets: SetScore[] }) {
  const winner = state.matchWonBy as SideId;
  const [a, b] = state.config.sides;
  // Five sets do not fit at the size of three: narrower columns
  const narrow = sets.length > 3;

  const row = (id: SideId) => {
    const won = id === winner;
    // Doubles: the players of each team, under its name
    const players = teamPlayers(state, id)?.map((player) => player.name) ?? [];
    return (
      <View style={styles.row}>
        <View style={styles.who}>
          <View style={styles.nameLine}>
            {won && <ServeDot size={8} />}
            <Text style={[styles.name, !won && styles.nameLost]} numberOfLines={1}>
              {sideName(state, id)}
            </Text>
          </View>
          {players.length > 0 && <Text style={styles.players}>{players.join(' · ')}</Text>}
        </View>
        {sets.map((set, i) => {
          const other = id === a.id ? b.id : a.id;
          const tookIt = (set[id] ?? 0) > (set[other] ?? 0);
          return (
            <Text
              key={i}
              style={[styles.games, narrow && styles.gamesNarrow, !tookIt && styles.gamesLost]}
            >
              {set[id] ?? 0}
            </Text>
          );
        })}
      </View>
    );
  };

  return (
    <>
      {row(winner)}
      <View style={styles.rule} />
      {row(winner === a.id ? b.id : a.id)}
      <View style={styles.row}>
        <View style={styles.who} />
        {sets.map((_, i) => (
          <Text key={i} style={[styles.setLabel, narrow && styles.setLabelNarrow]}>
            {setColumnLabel(state.config, i)}
          </Text>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  who: { width: 140 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  name: {
    fontFamily: fonts.medium,
    fontSize: 18,
    letterSpacing: 1.44,
    textTransform: 'uppercase',
    color: colors.text,
  },
  nameLost: { color: 'rgba(255,255,255,0.5)' },
  players: { ...type.caption, color: colors.textDim, marginTop: 2 },
  games: {
    width: 66,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 48,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  gamesLost: { color: 'rgba(255,255,255,0.3)' },
  gamesNarrow: { width: 48, fontSize: 38 },
  rule: { height: 1, backgroundColor: colors.divider },
  setLabelNarrow: { width: 48 },
  setLabel: {
    width: 66,
    textAlign: 'center',
    ...type.caption,
    color: colors.textDim,
  },
});
