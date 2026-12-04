import type { MatchState, Player, Side, SideId } from './types';

/** One side of the net, by its id */
export const sideOf = (state: MatchState, id: SideId): Side | undefined =>
  state.config.sides.find((side) => side.id === id);

/** The other side of the net */
export function opponent(state: MatchState, side: SideId): SideId {
  const [a, b] = state.config.sides;
  return side === a.id ? b.id : a.id;
}

/** Doubles: the team's players in serving order, shown under its name; undefined in singles */
export function teamPlayers(state: MatchState, id: SideId): Player[] | undefined {
  const side = sideOf(state, id);
  return side?.name !== undefined ? side.players : undefined;
}
