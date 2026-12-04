import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { fadeIn, scoreIn } from '@/shared/ui/motion';
import { ServeDot } from '@/shared/ui/ServeDot';
import { colors, fonts, space, type } from '@/shared/ui/theme';
import {
  type MatchState,
  pointText,
  servingPlayer,
  sideName,
  type SideId,
  teamPlayers,
} from '@/sports/tennis';

import { NAME_GAP, PointButton, SLOP_DOWN, SLOP_OUT } from './PointButton';
import type { PointControls } from '../../logic/PointControls';

/** One side of the board: its name between − and +, its players in doubles, its points */
export function SideScore({
  state,
  id,
  controls,
}: {
  state: MatchState;
  id: SideId;
  controls: PointControls;
}) {
  const serving = state.server === id && state.matchWonBy === undefined;
  // Doubles: the team's two players under its name, the dot on the one who serves
  const players = teamPlayers(state, id);
  const server = servingPlayer(state);
  return (
    <View style={styles.side}>
      <View style={styles.nameRow}>
        <PointButton
          icon="minus"
          label={`Retirer le dernier point de ${sideName(state, id)}`}
          disabled={!controls.canRemove(id)}
          onPress={() => controls.onRemove(id)}
        />
        {/* Under the touch zones of the + and −: the name, the players and the figure let it through */}
        <View style={styles.name} pointerEvents="none">
          {serving && !players && (
            <Animated.View entering={fadeIn}>
              <ServeDot size={10} />
            </Animated.View>
          )}
          <Text style={styles.nameText} numberOfLines={1}>
            {sideName(state, id)}
          </Text>
        </View>
        <PointButton
          icon="plus"
          label={`Point pour ${sideName(state, id)}`}
          disabled={!controls.canAdd}
          onPress={() => controls.onAdd(id)}
        />
      </View>
      {players && (
        <View style={styles.players} pointerEvents="none">
          {players.map((player, i) => (
            <View key={player.id} style={styles.player}>
              {serving && i === server && (
                <Animated.View entering={fadeIn}>
                  <ServeDot size={6} />
                </Animated.View>
              )}
              <Text
                style={[styles.playersText, serving && i === server && styles.playerServing]}
                numberOfLines={1}
              >
                {player.name}
              </Text>
            </View>
          ))}
        </View>
      )}
      {/* A new figure comes up from below (design §8): at the end of a point, never during it */}
      <Animated.Text
        key={pointText(state, id)}
        entering={scoreIn}
        pointerEvents="none"
        style={styles.point}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {pointText(state, id)}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  side: { flex: 1, alignItems: 'center' },
  // A touch zone is only reached inside its parent: the row's box holds the zones of its buttons,
  // without moving anything
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: NAME_GAP,
    paddingHorizontal: SLOP_OUT,
    marginHorizontal: -SLOP_OUT,
    paddingBottom: SLOP_DOWN,
    marginBottom: -SLOP_DOWN,
  },
  name: { flexDirection: 'row', alignItems: 'center', gap: space.s, maxWidth: 180 },
  nameText: {
    fontFamily: fonts.medium,
    fontSize: 20,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: colors.text,
  },
  players: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs },
  player: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  playersText: { ...type.caption, color: colors.textDim },
  playerServing: { color: colors.text },
  // iOS takes the negative letter spacing off after the last digit too: the box comes out
  // narrower than the digit and crops its right edge. The padding gives that width back
  point: {
    ...type.score,
    color: colors.text,
    marginTop: 6,
    paddingHorizontal: -type.score.letterSpacing,
  },
});
