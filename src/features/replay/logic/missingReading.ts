/** Why the assisted reading has nothing to read: said in its card, never a figure made up */
export function missingReading({
  calibrated,
  bounces,
  onScreen,
}: {
  /** A court is placed on this phone's picture */
  calibrated: boolean;
  /** Probable bounces found on the point */
  bounces: number;
  /** One of them has its mark on screen */
  onScreen: boolean;
}): string {
  if (!calibrated) return 'Court non placé : calibrez-le dans Infos';
  if (bounces === 0) return 'Aucun rebond trouvé sur ce point';
  if (!onScreen) return 'Avancez jusqu’à un rebond';
  return 'Rebond hors du court placé';
}
