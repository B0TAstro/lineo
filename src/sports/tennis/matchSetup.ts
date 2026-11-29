import type { Court, Terrain } from './court';
import type { MatchConfig, SideId } from './types';

/** What the host chooses before the match. It travels to the match screen as a route parameter, and to guests in the snapshot */
export type SetupForm = {
  nameA: string;
  nameB: string;
  /** Match tie-break to 10 instead of a third set */
  superTieBreak: boolean;
  /** Sudden death at 40-40 */
  noAd: boolean;
  firstServer: 'A' | 'B';
  /** Not for the score: every phone of the session sets its ball detection from it */
  court: Court;
  /** UI only: doubles are not scored yet, the players of each team are only shown under its name */
  teams?: { A: string[]; B: string[] };
};

export const DEFAULT_FORM: SetupForm = {
  nameA: 'Joueur A',
  nameB: 'Joueur B',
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

/** Singles for now: a side holds one player, doubles will add the second one */
export function toMatchSetup(form: SetupForm): MatchSetup {
  const config: MatchConfig = {
    sides: [
      { id: 'A', players: [{ id: 'a1', name: form.nameA.trim() || 'Joueur A' }] },
      { id: 'B', players: [{ id: 'b1', name: form.nameB.trim() || 'Joueur B' }] },
    ],
    gamesToWinSet: 6,
    noAd: form.noAd,
    setsToWinMatch: 2,
    tieBreakAt: 6,
    tieBreakTarget: 7,
    superTieBreakTarget: form.superTieBreak ? 10 : null,
  };
  return { config, firstServer: form.firstServer };
}
