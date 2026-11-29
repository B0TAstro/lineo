import type { CourtConfig } from './courtConfig';
import type { Calibration } from './courtGeometry';
import { isTrusted, paintScorer } from './courtOnPicture';
import { type CourtFit, fitCourt } from './fitCourt';
import { lineFamilies } from './lineFamilies';
import { linePixels, paintedLines } from './paintedLines';
import { refineCourt } from './refineCourt';
import { nearEndFirst, toCalibration } from './toCalibration';

/**
 * What the pixels give (OpenCV): the line mask of a picture, the same mask thickened by 2 pixels
 * (what the court is scored against) and the Hough peaks of the mask, as (rho, theta) pairs,
 * strongest first
 */
export type CourtPicture = {
  mask: Uint8Array;
  thick: Uint8Array;
  width: number;
  height: number;
  peaks: Float32Array;
};

/**
 * Finds the court in a picture, from its line pixels alone: the painted lines, sorted into the
 * court's two directions, then the court model fitted to them and refined. Undefined when no
 * court can be trusted: the player then places the 4 corners by hand. `config`: the settings of
 * the session's terrain. `breathe` hands the thread
 * back between steps: the whole takes a second or more
 */
export async function detectCourt(
  { mask, thick, width, height, peaks }: CourtPicture,
  config: CourtConfig,
  breathe: () => Promise<void>,
): Promise<Calibration | undefined> {
  const pixels = linePixels(mask, width, height);
  await breathe();
  const lines = await paintedLines(pixels, width, height, peaks, config, breathe);
  const families = lineFamilies(lines);
  if (!families) return undefined;
  const [one, two] = families;
  const thickMask = { pixels: thick, width, height };
  const score = paintScorer(thickMask);

  // Which direction runs across the court? Both are tried
  let best: CourtFit | undefined;
  for (const [across, along] of [
    [one, two],
    [two, one],
  ] as const) {
    await breathe();
    const fit = await fitCourt(across, along.lines, width, height, score, breathe);
    if (fit && (!best || fit.score > best.score)) best = fit;
  }
  if (!best) return undefined;

  let h = nearEndFirst(best.h);
  for (let pass = 0; pass < 2; pass++) {
    await breathe();
    const better = refineCourt(h, pixels, width, height);
    if (score(better, 1) >= score(h, 1)) h = better;
  }
  if (!isTrusted(h, thickMask, config)) return undefined;
  return toCalibration(h, width, height);
}
