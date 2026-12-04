import { useEffect, useState } from 'react';

import type { Timeline } from '@/features/recording';

import { findSoundPeaks, LEVEL_WINDOW_MS } from './logic/soundPeaks';
import { readSoundLevels } from './native/readSoundLevels';

/** Until read, and for a silent clip: always the same empty list, so nothing below draws again */
const NONE: readonly number[] = [];
/** Files whose peaks are kept: more than a replay goes back and forth between */
const KEPT_FILES = 16;
/**
 * The peaks of each file read, in its own time, by path: a file never changes once closed, and
 * decoding its sound again at every return to a point is what took time. Only numbers are kept
 */
const byFile = new Map<string, Promise<number[]>>();

function filePeaks(path: string): Promise<number[]> {
  const known = byFile.get(path);
  if (known) return known;
  const read = readSoundLevels(path, LEVEL_WINDOW_MS)
    .catch(() => [])
    .then(findSoundPeaks);
  byFile.set(path, read);
  // The oldest file read goes first: a Map keeps its keys in the order they came
  for (const old of byFile.keys()) {
    if (byFile.size <= KEPT_FILES) break;
    byFile.delete(old);
  }
  return read;
}

/**
 * The sound peaks of the point on screen, on its replay timeline. Read when the replay opens, for
 * this point only: nothing runs while the match is being filmed. Empty until read, and for a silent clip
 */
export function useSoundPeaks(timeline: Timeline): readonly number[] {
  const [peaks, setPeaks] = useState<{ for: Timeline; times: number[] }>();

  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      timeline.segments.map(async (segment) =>
        (await filePeaks(segment.path))
          .filter((t) => t <= segment.durationS)
          .map((t) => segment.offsetS + t),
      ),
    ).then((perSegment) => {
      if (!cancelled) setPeaks({ for: timeline, times: perSegment.flat().sort((a, b) => a - b) });
    });
    return () => {
      cancelled = true;
    };
  }, [timeline]);

  return peaks?.for === timeline ? peaks.times : NONE;
}
