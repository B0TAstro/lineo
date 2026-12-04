import type { LoggedEvent } from '@/features/session';
import {
  applyPoint,
  createMatch,
  type MatchSetup,
  type MatchState,
  scoreLabel,
  sideName,
  type SideId,
} from '@/sports/tennis';

/** A point given or taken back by hand, with + or −: who for, on which phone, the score after */
export type HandPoint = {
  added: boolean;
  side: SideId;
  name: string;
  phone: string;
  score: string;
};

/**
 * Every + and − tapped during the match, in order, for the end screen: they count at once with no
 * confirmation, so everyone can see afterwards what was tapped and where. The phones are named by
 * their order of first tap: the host, then « Téléphone 2 », « Téléphone 3 »…
 *
 * One pass over the log, the same rules as `replayLog`: the score after each counted point is kept,
 * so a − goes back one score instead of replaying the whole match
 */
export function handPoints(setup: MatchSetup, log: readonly LoggedEvent[]): HandPoint[] {
  const phones = new Map<string, string>([['host', 'Hôte']]);
  const phoneName = (by: string) => {
    if (!phones.has(by)) phones.set(by, `Téléphone ${phones.size + 1}`);
    return phones.get(by) ?? by;
  };
  const points: SideId[] = [];
  // scores[k]: the score after k counted points
  const scores: MatchState[] = [createMatch(setup.config, setup.firstServer)];
  const score = () => scores[scores.length - 1] as MatchState;
  const result: HandPoint[] = [];
  const push = (added: boolean, side: SideId, by: string) =>
    result.push({
      added,
      side,
      name: sideName(score(), side),
      phone: phoneName(by),
      score: scoreLabel(score()),
    });

  for (const event of log) {
    switch (event.type) {
      case 'point-tapped':
        points.push(event.winner);
        scores.push(applyPoint(score(), event.winner));
        push(true, event.winner, event.by);
        break;
      case 'point-called':
        for (const winner of event.winners) {
          points.push(winner);
          scores.push(applyPoint(score(), winner));
        }
        break;
      case 'point-undone': {
        const side = points.pop();
        if (side === undefined) break;
        scores.pop();
        if (event.by !== undefined) push(false, side, event.by);
        break;
      }
      case 'point-corrected':
        if (points.length === 0) break;
        points[points.length - 1] = event.winner;
        scores.pop();
        scores.push(applyPoint(score(), event.winner));
        break;
      case 'var-opened':
      case 'var-closed':
        break;
    }
  }
  return result;
}
