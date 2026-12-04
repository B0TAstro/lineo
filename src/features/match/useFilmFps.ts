import { useState } from 'react';

/**
 * The frame rate the camera films at. Hot: 30 frames per second from the next point, never in
 * the middle of one (the camera would start over). It does not go back up: a phone that has been
 * hot heats again fast. Once lowered, it stays: a point taken back (−) must not bring 60 back in
 * the point replayed
 */
export function useFilmFps(
  hot: boolean,
  /** Points played so far */
  points: number,
  /** From the settings, read when the match started */
  fps: number,
) {
  const [hotAtPoint, setHotAtPoint] = useState<number>();
  const [fpsLowered, setFpsLowered] = useState(false);
  if (hot && hotAtPoint === undefined) setHotAtPoint(points);
  if (!fpsLowered && hotAtPoint !== undefined && points > hotAtPoint) {
    setFpsLowered(true);
  }
  return fpsLowered ? 30 : fps;
}
