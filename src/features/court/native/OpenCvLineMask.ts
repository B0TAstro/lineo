import {
  BorderTypes,
  ColorConversionCodes,
  DataTypes,
  type Mat,
  MorphShapes,
  MorphTypes,
  OpenCV,
  ThresholdTypes,
} from 'react-native-fast-opencv';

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

/** A pixel this close to a line pixel still scores: thickens the mask by 2 pixels */
const THICKEN = 5;
/** Hough peaks handed to the detection, strongest first */
const HOUGH_PEAKS = 400;

/**
 * The line pixels of a court, with no colour: a painted line is a thin strip brighter than the
 * ground on both sides, whatever the ground (clay, hard, grass) and the light.
 * 1. top-hat on the brightness: what is brighter than its surroundings and narrower than the
 *    kernel. The kernel must be wider than the widest line (POC's finding);
 * 2. a vote over the pictures: a player standing on a line hides it on some of them only;
 * 3. crowded patches go: around a line pixel most pixels are ground, while a crowd, a fence or a
 *    wall light up whole patches, where any court would « fit »;
 * 4. Hough on the mask itself, not on its edges: one strip of paint gives one line, not two.
 * Only the masks and the Hough peaks go back to JS; finding the court in them stays in `logic/`.
 * The settings are the terrain's (`logic/courtConfig`).
 */
export const createOpenCvLineMask: CreateLineMask = (config) => {
  const kernelSize = OpenCV.Size.create(config.tophat, config.tophat);
  const kernel = OpenCV.getStructuringElement(MorphShapes.MORPH_RECT, kernelSize);
  const thickenSize = OpenCV.Size.create(THICKEN, THICKEN);
  const thicken = OpenCV.getStructuringElement(MorphShapes.MORPH_RECT, thickenSize);
  const box = OpenCV.Size.create(config.densityBox, config.densityBox);
  const anchor = OpenCV.Point.create(-1, -1);
  const border = OpenCV.Scalar.create(0);
  let votes: Mat | undefined;
  let size = { width: 0, height: 0 };
  let count = 0;

  const dropVotes = () => {
    votes?.release();
    votes = undefined;
    count = 0;
  };

  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    dropVotes();
    for (const held of [kernelSize, kernel, thickenSize, thicken, box, anchor, border]) {
      held.release();
    }
  };

  const add = ({ pixels, width, height }: CourtImage) => {
    if (votes && (width !== size.width || height !== size.height)) dropVotes();
    const channel = () => OpenCV.Mat.create(height, width, DataTypes.CV_8UC1);
    votes ??= channel();
    size = { width, height };
    const rgb = OpenCV.Mat.createFromBuffer('uint8', height, width, 3, new Uint8Array(pixels));
    const grey = channel();
    const hat = channel();
    OpenCV.cvtColor(rgb, grey, ColorConversionCodes.COLOR_RGB2GRAY);
    OpenCV.morphologyEx(grey, hat, MorphTypes.MORPH_TOPHAT, kernel);
    OpenCV.threshold(hat, hat, config.brighterBy, 1, ThresholdTypes.THRESH_BINARY);
    // A new matrix holds whatever was in memory: the votes start at zero with the first picture
    if (count === 0) OpenCV.subtract(hat, hat, votes);
    OpenCV.add(votes, hat, votes);
    count++;
    rgb.release();
    grey.release();
    hat.release();
  };

  const finish = (): CourtPicture | undefined => {
    if (!votes || count === 0) return undefined;
    const { width, height } = size;
    const channel = () => OpenCV.Mat.create(height, width, DataTypes.CV_8UC1);
    const mask = channel();
    const crowded = channel();
    const thick = channel();
    const lines = OpenCV.Mat.create(1, 1, DataTypes.CV_32FC2);
    OpenCV.threshold(votes, mask, count * config.onMost, 255, ThresholdTypes.THRESH_BINARY);
    OpenCV.blur(mask, crowded, box, anchor, BorderTypes.BORDER_DEFAULT);
    OpenCV.threshold(
      crowded,
      crowded,
      255 * config.densityMax,
      255,
      ThresholdTypes.THRESH_BINARY_INV,
    );
    OpenCV.bitwise_and(mask, crowded, mask);
    OpenCV.dilate(mask, thick, thicken, anchor, 1, BorderTypes.BORDER_CONSTANT, border);
    OpenCV.HoughLines(mask, lines, 1, Math.PI / 360, config.houghVotes);
    // (rho, theta) pairs, strongest first: copies, the matrices are freed right after
    const peaks = lines.toBuffer('float32').buffer;
    const picture: CourtPicture = {
      mask: new Uint8Array(mask.toBuffer('uint8').buffer),
      thick: new Uint8Array(thick.toBuffer('uint8').buffer),
      width,
      height,
      // Nothing found: the 1×1 matrix it was given comes back as it was
      peaks: peaks.length >= 4 ? peaks.slice(0, 2 * HOUGH_PEAKS) : new Float32Array(0),
    };
    mask.release();
    crowded.release();
    thick.release();
    lines.release();
    dropVotes();
    return picture;
  };

  return { add, finish, release };
};
