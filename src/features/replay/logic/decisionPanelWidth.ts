/** Narrowest and widest the panel gets, before the screen's right inset */
const MIN_WIDTH = 220;
const MAX_WIDTH = 320;
/** What a button holds beside its title: paddings, badge, gaps, chevron */
const AROUND_TITLE = 124;
/** Width of a letter of a button's title (15 pt, medium), a little wide to be safe */
const LETTER = 9;

/**
 * How wide the decision panel must be for its buttons to show whole: « Point Joueur A » on one
 * line, not « Point… ». It follows the longest name, between a floor (the title and the hint need
 * room) and a ceiling (the video keeps most of the screen; a longer name is then cut with « … »)
 */
export function decisionPanelWidth(sides: readonly { name: string }[]): number {
  const longest = Math.max(
    'Point rejoué'.length,
    ...sides.map((side) => `Point ${side.name}`.length),
  );
  return Math.min(Math.max(AROUND_TITLE + longest * LETTER, MIN_WIDTH), MAX_WIDTH);
}
