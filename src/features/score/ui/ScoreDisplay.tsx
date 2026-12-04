import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icon, type IconName } from '@/shared/ui/Icon';
import { fadeIn, scoreIn } from '@/shared/ui/motion';
import { ServeDot } from '@/shared/ui/ServeDot';
import { Tappable } from '@/shared/ui/Tappable';
import {
  colors,
  fonts,
  hairline,
  opacity,
  radiusSmall,
  space,
  touch,
  touchMatch,
  type,
} from '@/shared/ui/theme';
import {
  type MatchState,
  pointText,
  servingPlayer,
  type SetScore,
  sideName,
  type SideId,
  teamPlayers,
} from '@/sports/tennis';

/** The point buttons next to each name: + counts the point at once, − takes back the last one */
export type PointControls = {
  canAdd: boolean;
  canRemove: (side: SideId) => boolean;
  onAdd: (side: SideId) => void;
  onRemove: (side: SideId) => void;
};

/**
 * The + and − are drawn small (30 pt) but touched as match buttons: 80 pt wide, 64 high. The zone
 * grows away from the name, never into the other button (two gaps away at least), and down over
 * the figures: above it is the status pill, which a + must never take
 */
const POINT_BUTTON = 30;
const NAME_GAP = 10;
const SLOP_IN = NAME_GAP;
const SLOP_OUT = touchMatch - POINT_BUTTON - SLOP_IN;
const SLOP_DOWN = touch - POINT_BUTTON;
const SLOP = {
  minus: { top: 0, bottom: SLOP_DOWN, left: SLOP_OUT, right: SLOP_IN },
  plus: { top: 0, bottom: SLOP_DOWN, left: SLOP_IN, right: SLOP_OUT },
};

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

  const side = (id: SideId) => {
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
  };

  return (
    <View style={styles.board}>
      {side(a.id)}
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
      {side(b.id)}
    </View>
  );
});

function setLabel(state: MatchState, finished: number): string {
  if (state.matchWonBy !== undefined) return 'Match terminé';
  if (state.tieBreak?.isSuper) return 'Super tie-break';
  if (state.tieBreak !== undefined) return 'Tie-break';
  return `Set ${finished + 1}`;
}

function PointButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: IconName;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Tappable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={icon === 'minus' ? SLOP.minus : SLOP.plus}
      style={[
        styles.pointButton,
        icon === 'minus' && styles.pointButtonMinus,
        disabled && styles.pointButtonDim,
      ]}
      pressedStyle={styles.pointButtonDim}
    >
      <Icon name={icon} size={16} />
    </Tappable>
  );
}

const styles = StyleSheet.create({
  board: { flexDirection: 'row', alignItems: 'flex-start' },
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
  pointButton: {
    width: POINT_BUTTON,
    height: POINT_BUTTON,
    borderRadius: radiusSmall,
    borderWidth: hairline,
    borderColor: 'rgba(255,255,255,0.22)',
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointButtonMinus: { opacity: 0.7 },
  pointButtonDim: { opacity: opacity.faint },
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
