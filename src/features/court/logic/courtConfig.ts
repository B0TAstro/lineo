import type { Terrain } from '@/sports/tennis';

/**
 * The court detection's settings that could depend on the terrain: how a painted line looks
 * (the mask), how long and how continuous it must be, and when a court found is trusted. Sizes
 * are in pixels of a 1280 px wide picture, the size the detection works at. The geometry of the
 * search (how lines are grouped, which pairs are tried) depends on no terrain and stays with it.
 */
export type CourtConfig = {
  /**
   * Side of the top-hat kernel: a line is what is brighter than its surroundings and narrower
   * than this. It must be wider than the widest line (POC's finding); wider still, it lets in
   * whatever else is bright and small.
   */
  readonly tophat: number;
  /** Grey levels (0-255) a line is brighter by than the ground around it. */
  readonly brighterBy: number;
  /** Share of the pictures a pixel must be a line pixel on: players move, lines do not. */
  readonly onMost: number;
  /** A patch this wide around a line pixel… */
  readonly densityBox: number;
  /** …is at most this full: more is a crowd, a fence or a wall, not a line (two lines crossing: about 0.2). */
  readonly densityMax: number;
  /** Line pixels a Hough line must pass through. */
  readonly houghVotes: number;
  /** Pixels of continuous paint: the shortest line worth keeping. */
  readonly minSupport: number;
  /** A hole this wide ends a line. A player's feet are wider: the vote over pictures fills them. */
  readonly maxGap: number;
  /** Share of the court, where it is in the picture, that must be on line pixels to be trusted. */
  readonly minOnPaint: number;
  /** Painted lines that must be found, out of 9, to be trusted. */
  readonly minLines: number;
};

/**
 * The base settings. Measured on 15 cases at once: 11 still pictures (hard, clay and grass,
 * indoor and outdoor, from behind the baseline, from above and from the side) and 4 moments of 2
 * videos filmed from behind the baseline (outdoor, hard), each checked by eye against its
 * corners. They find the court on 14; the one they miss by 30 px is filmed so close that its
 * near lines are thicker than `tophat`.
 *
 * No terrain asks for other values: `brighterBy` at 28 or 45, `tophat` at 21 or 25, `densityMax`
 * at 0.32 each lose cases on every surface alike, none gains one. A line is told by its shape (a
 * thin strip brighter than the ground on both sides), not by a colour, so clay, hard and grass
 * give the same mask.
 */
export const COURT_CONFIG: CourtConfig = {
  tophat: 17,
  brighterBy: 35,
  onMost: 0.6,
  densityBox: 41,
  densityMax: 0.25,
  houghVotes: 60,
  minSupport: 50,
  maxGap: 12,
  minOnPaint: 0.6,
  minLines: 5,
};

/**
 * What a terrain (place, surface, format) changes in the base, and only that:
 *
 *   'indoor-dirt-singles': { brighterBy: 30 },
 *
 * The rule: a value enters here only once a clip of that terrain, filmed by the app, shows it is
 * needed. Today no terrain changes anything (see above). What to look at first on real courts:
 * worn or dusty lines on clay (`brighterBy`), a dim hall (`brighterBy`), a neighbouring court's
 * lines. The format changes nothing here: the same lines are painted, and the court found is the
 * doubles court (the singles lines matter for in or out, v0.9).
 */
const BY_TERRAIN: Partial<Record<Terrain, Partial<CourtConfig>>> = {};

/** The court detection settings for the terrain of the session: the base, then what it changes */
export const courtConfig = (terrain: Terrain): CourtConfig => ({
  ...COURT_CONFIG,
  ...BY_TERRAIN[terrain],
});
