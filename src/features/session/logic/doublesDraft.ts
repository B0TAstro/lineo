/**
 * A doubles session as it is being set: the two team names, who plays in which, and who serves
 * first for each team. The four then serve in turn: the first server, the other team's first,
 * the first server's partner, the other team's second
 */
export type DoublesDraft = {
  teams: { A: string; B: string };
  players: { name: string; team: 'A' | 'B' }[];
  /** Index in `players`: serves the first game of the match */
  firstServer: number;
  /** Index in `players`: serves first for the other team (the second game) */
  otherServer: number;
};

export const DEFAULT_DOUBLES: DoublesDraft = {
  teams: { A: 'Équipe A', B: 'Équipe B' },
  players: [
    { name: '', team: 'A' },
    { name: '', team: 'A' },
    { name: '', team: 'B' },
    { name: '', team: 'B' },
  ],
  firstServer: 0,
  otherServer: 2,
};

export const otherTeam = (team: 'A' | 'B') => (team === 'A' ? 'B' : 'A');

/** Indexes in `players` of the team's players */
export const members = (draft: DoublesDraft, team: 'A' | 'B') =>
  draft.players.flatMap((player, index) => (player.team === team ? [index] : []));

/** Two players in each team: a doubles match can start */
export const teamsReady = (draft: DoublesDraft) =>
  members(draft, 'A').length === 2 && members(draft, 'B').length === 2;

/** Who serves first for the other team: the one picked if still in it, else its first player */
export function otherFirst(draft: DoublesDraft): number | undefined {
  const team = otherTeam(draft.players[draft.firstServer]?.team ?? 'A');
  const inIt = members(draft, team);
  return inIt.includes(draft.otherServer) ? draft.otherServer : inIt[0];
}

/** Each team's players in serving order, the one who serves first for it first */
export function servingOrder(draft: DoublesDraft): { A: string[]; B: string[] } {
  const leads = [draft.firstServer, otherFirst(draft)];
  const team = (side: 'A' | 'B') => {
    const inIt = members(draft, side);
    const lead = inIt.find((index) => leads.includes(index));
    return [...inIt.filter((i) => i === lead), ...inIt.filter((i) => i !== lead)].map(
      // A blank name gets its default here, from its own place: once reordered, « Joueur 2 »
      // chosen to serve first would otherwise be renamed « Joueur 1 »
      (index) => draft.players[index]?.name.trim() || `Joueur ${index + 1}`,
    );
  };
  return { A: team('A'), B: team('B') };
}
