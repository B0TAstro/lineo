/**
 * Room a point takes on disk, in MB: a minute of 60 fps video, about 10 Mbit/s. An estimate, not
 * a measure: the Infos panel shows the real size of a point (« Taille d'un point »), to check
 */
const POINT_MB = 75;
/** Kept free on top: the system and the other apps need some too */
const MARGIN_MB = 200;

/**
 * How much room is missing to film a match, in MB, or undefined when there is enough: the point
 * being filmed and the ones kept (`savedPoints`), plus a margin. Checked when a match opens: a
 * full phone would stop filming in the middle of a point
 */
export function missingStorageMB(freeMB: number, savedPoints: number): number | undefined {
  const needed = (savedPoints + 1) * POINT_MB + MARGIN_MB;
  return freeMB >= needed ? undefined : Math.ceil(needed - freeMB);
}
