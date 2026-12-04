import type { SetupForm } from '@/sports/tennis';

import { type DoublesDraft, servingOrder } from './doublesDraft';

/** Singles or doubles, best of 3 or of 5 */
export type MatchFormat = { doubles: boolean; bestOf: 3 | 5 };

/**
 * The form the match starts from. In doubles the match is played between the two team names, the
 * first server's team serves first, and each team's players come in serving order
 */
export function toForm(form: SetupForm, format: MatchFormat, doubles: DoublesDraft): SetupForm {
  const { teams: _singles, ...rest } = form;
  if (!format.doubles) return { ...rest, bestOf: format.bestOf };
  return {
    ...rest,
    bestOf: format.bestOf,
    nameA: doubles.teams.A.trim() || 'Équipe A',
    nameB: doubles.teams.B.trim() || 'Équipe B',
    firstServer: doubles.players[doubles.firstServer]?.team ?? 'A',
    teams: servingOrder(doubles),
  };
}
