import { useEffect, useState } from 'react';

import type { Terrain } from '@/sports/tennis';

import type { CalibrationState } from './CourtCalibration';
import { CourtFinder } from './CourtFinder';
import { courtConfig } from './logic/courtConfig';
import { courtGeometry } from './logic/courtGeometry';
import { readClipStills } from './native/ClipStills';
import { createOpenCvLineMask } from './native/OpenCvLineMask';

const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
const NONE: CalibrationState = { calibration: undefined, geometry: undefined };

export type ClipCourt = CalibrationState & {
  /** `searching` while the clip is looked at; `missing` when it showed no court */
  status: 'searching' | 'found' | 'missing';
};

/**
 * Dev builds only: the court of a test video, found in the video itself. A test video was not
 * filmed by this phone's camera, so the match's calibration says nothing about it: the same
 * search as during a match (`CourtFinder`) runs on the clip shown, once per clip, and its result
 * is kept while the replay is open.
 *
 * The clip reader is shared with the ball tracking: turning the tracking on while the court is
 * still being looked for takes the reader, and the court is then missing for this clip until it
 * is shown again. `clip`: undefined when no test video is on screen (nothing runs).
 */
export function useClipCourt(
  clip: { path: string; durationS: number } | undefined,
  terrain: Terrain,
): ClipCourt {
  const [found, setFound] = useState<Record<string, CalibrationState>>({});
  const [missing, setMissing] = useState<string>();
  const path = clip?.path;
  const durationS = clip?.durationS ?? 0;
  const known = path !== undefined && found[path] !== undefined;

  useEffect(() => {
    if (path === undefined || known) return;
    // A finder per clip: it looks at a clip once, and remembers nothing worth keeping here
    const finder = new CourtFinder({
      readStills: readClipStills,
      createLineMask: createOpenCvLineMask,
      config: courtConfig(terrain),
      breathe,
    });
    void finder.lookAt({ path, durationS, startedAt: Date.now() }).then((calibration) => {
      const geometry = calibration && courtGeometry(calibration);
      if (calibration && geometry)
        setFound((all) => ({ ...all, [path]: { calibration, geometry } }));
      else if (finder.store.get().status === 'failed') setMissing(path);
    });
    return finder.drop;
  }, [path, durationS, known, terrain]);

  const court = path === undefined ? undefined : found[path];
  if (court) return { ...court, status: 'found' };
  return { ...NONE, status: path !== undefined && missing === path ? 'missing' : 'searching' };
}
