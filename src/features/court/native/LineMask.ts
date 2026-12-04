import type { CourtConfig } from '../logic/courtConfig';
import type { CourtPicture } from '../logic/detectCourt';

/** One picture of the court, upright: packed RGB, 3 bytes per pixel */
export type CourtImage = { pixels: ArrayBuffer; width: number; height: number };

/**
 * Builds the line mask of the court from a few pictures of the same camera: `add` each picture,
 * then `finish` gives what the detection works on. `release` frees all it holds: it is not used
 * after that
 */
export type LineMask = {
  add(image: CourtImage): void;
  finish(): CourtPicture | undefined;
  release(): void;
};
export type CreateLineMask = (config: CourtConfig) => LineMask;
