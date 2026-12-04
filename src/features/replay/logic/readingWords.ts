import type { BoundaryLine } from '@/features/court';

/** Between 40 and 60 %, the reading says it cannot tell (design.md §5.7) */
export const UNSURE = { from: 0.4, to: 0.6 };

export const LINE: Record<BoundaryLine, string> = { sideline: 'de côté', baseline: 'de fond' };

/** « 4 cm à l’extérieur »: beyond the line's outer edge, or short of it */
export const distance = (outBy: number) =>
  `${Math.round(Math.abs(outBy))} cm ${outBy > 0 ? 'à l’extérieur' : 'à l’intérieur'}`;

export const verdictWord = (share: number) =>
  share >= UNSURE.to ? 'dehors' : share <= UNSURE.from ? 'dedans' : 'incertain';

/** How sure the reading is of its side, in or out */
export const percent = (share: number) => Math.round((share >= 0.5 ? share : 1 - share) * 100);
