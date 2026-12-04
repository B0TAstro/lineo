import type { FrameCandidates } from '../logic/arc';

/**
 * One frame as it comes from the clip reader (packed RGB) or the live camera (BGRA or RGBA).
 * `width` is the row length in pixels: a padded camera row just adds columns on the right.
 */
export type RawImage = {
  pixels: ArrayBuffer;
  width: number;
  height: number;
  format: 'rgb' | 'bgra' | 'rgba';
};

/**
 * Finds the blobs that could be the ball, frame after frame. A frame is judged against one before
 * it and one after it, so frames must come in order with their time, the answer for a frame comes
 * a frame or two later, and `reset` is needed after a jump.
 */
export type BallDetector = {
  /**
   * Takes the next frame, at `t` seconds. Gives back the frames it can now judge, with what it
   * found in each: none yet, one, or a few. A frame that repeats the previous one is left out.
   */
  detect(image: RawImage, t: number): FrameCandidates[];
  reset(): void;
  /** Frees everything it holds natively; `detect` must not be called after */
  dispose(): void;
};
