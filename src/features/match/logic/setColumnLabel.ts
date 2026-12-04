import type { MatchState } from '@/sports/tennis';

/** Under a set's column at the end: « Set 2 », or « Super TB » for a deciding super tie-break */
export function setColumnLabel(config: MatchState['config'], i: number): string {
  // The deciding set of a match with a super tie-break is the tie-break itself
  const decider = 2 * config.setsToWinMatch - 2;
  return config.superTieBreakTarget !== null && i === decider ? 'Super TB' : `Set ${i + 1}`;
}
