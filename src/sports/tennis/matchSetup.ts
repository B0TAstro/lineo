import type { Court, Terrain } from './court';
import type { MatchConfig, Player, SideId } from './types';

/** What the host chooses before the match. It travels to the match screen as a route parameter, and to guests in the snapshot */
export type SetupForm = {
  /** The player's name in singles, the team's in doubles */
  nameA: string;
  nameB: string;
  /** Best of 3 sets or of 5. Left out by a host on an older build: 3 */
  bestOf?: 3 | 5;
  /** Match tie-break to 10 instead of the deciding set */
  superTieBreak: boolean;
  /** Sudden death at 40-40 */
  noAd: boolean;
  firstServer: 'A' | 'B';
  /** Not for the score: every phone of the session sets its ball detection from it */
  court: Court;
  /**
   * Doubles: the two players of each team, in serving order (the first serves first for the
   * team). The match is played between the two team names (`nameA`, `nameB`)
   */
  teams?: { A: string[]; B: string[] };
};

export const DEFAULT_FORM: SetupForm = {
  nameA: 'Joueur A',
  nameB: 'Joueur B',
  bestOf: 3,
  superTieBreak: true,
  noAd: false,
  firstServer: 'A',
  court: { place: 'outdoor', surface: 'hard' },
};

/** The terrain of a session: its court, and doubles when the host named the teams' players */
export const terrainOf = (form: SetupForm): Terrain =>
  `${form.court.place}-${form.court.surface}-${form.teams ? 'doubles' : 'singles'}`;

/** Everything the score needs to start: the format of the match and who serves first */
export type MatchSetup = {
  config: MatchConfig;
  firstServer: SideId;
};

/**
 * The players of one side: the player alone in singles; in doubles the team's two, in serving
 * order, named « Joueur 1 »… when left blank
 */
function playersOf(side: 'A' | 'B', name: string, team: string[] | undefined): Player[] {
  if (!team) return [{ id: `${side.toLowerCase()}1`, name }];
  return [0, 1].map((i) => ({
    id: `${side.toLowerCase()}${i + 1}`,
    name: team[i]?.trim() || `Joueur ${side === 'A' ? i + 1 : i + 3}`,
  }));
}

/** The match the host set up: singles or doubles, best of 3 or of 5 */
export function toMatchSetup(form: SetupForm): MatchSetup {
  const nameA = form.nameA.trim() || (form.teams ? 'Équipe A' : 'Joueur A');
  const nameB = form.nameB.trim() || (form.teams ? 'Équipe B' : 'Joueur B');
  const config: MatchConfig = {
    sides: [
      {
        id: 'A',
        ...(form.teams && { name: nameA }),
        players: playersOf('A', nameA, form.teams?.A),
      },
      {
        id: 'B',
        ...(form.teams && { name: nameB }),
        players: playersOf('B', nameB, form.teams?.B),
      },
    ],
    gamesToWinSet: 6,
    noAd: form.noAd,
    setsToWinMatch: form.bestOf === 5 ? 3 : 2,
    tieBreakAt: 6,
    tieBreakTarget: 7,
    superTieBreakTarget: form.superTieBreak ? 10 : null,
  };
  return { config, firstServer: form.firstServer };
}
