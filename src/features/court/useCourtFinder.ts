import { useEffect, useState, useSyncExternalStore } from 'react';

import type { Terrain } from '@/sports/tennis';

import { type CourtClip, CourtFinder, type CourtFinderState } from './CourtFinder';
import { courtConfig } from './logic/courtConfig';
import type { Calibration } from './logic/courtGeometry';
import { readClipStills } from './native/ClipStills';
import { createOpenCvLineMask } from './native/OpenCvLineMask';

/** After this long filming with no court, a first file is asked for, without waiting for a point */
const FIRST_LOOK_MS = 3000;

const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * The court found by itself (v0.8): as soon as the match films, then on every file the camera
 * writes, until a court is placed (found here, or by hand).
 * - `terrain`: the session's, read once: it picks the detection's settings;
 * - `enabled`: the camera films and no replay is open (the clip reader is the replay's then);
 * - `calibrated`: a court is placed, nothing more to look for;
 * - `picture`: changes when the camera does (front, back): everything starts again;
 * - `clip`: the file written last; `askForClip` has the camera close one now;
 * - `onFound`: a court was found.
 */
export function useCourtFinder({
  terrain,
  enabled,
  calibrated,
  picture,
  clip,
  askForClip,
  onFound,
}: {
  terrain: Terrain;
  enabled: boolean;
  calibrated: boolean;
  picture: string;
  clip: CourtClip | undefined;
  askForClip: () => void;
  onFound: (calibration: Calibration) => void;
}): CourtFinderState {
  const [finder] = useState(
    () =>
      new CourtFinder({
        readStills: readClipStills,
        createLineMask: createOpenCvLineMask,
        config: courtConfig(terrain),
        breathe,
      }),
  );
  const state = useSyncExternalStore(finder.store.subscribe, finder.store.get);
  const looking = enabled && !calibrated;

  useEffect(() => finder.showing(picture), [finder, picture]);
  // Leaving the match: a search in progress stops, and its court is never handed over. Apart
  // from the clip effect below, so that a newer clip does not throw away a search that holds
  useEffect(() => () => finder.drop(), [finder]);

  // The first look: a point may be minutes away, so the camera closes a short file now. The
  // point it belongs to then has two files, played one after the other
  const untried = state.attempts === 0 && state.status === 'waiting';
  useEffect(() => {
    if (!looking || !untried) return;
    const timer = setTimeout(askForClip, FIRST_LOOK_MS);
    return () => clearTimeout(timer);
  }, [looking, untried, askForClip]);

  // Then every file the camera writes: the end of each point is another try
  useEffect(() => {
    if (!looking) {
      finder.drop();
      return;
    }
    if (!clip) return;
    // A search dropped since (replay, pause, other camera) gives nothing back: no need to
    // cancel here, and a newer clip arriving must not throw away the court this one shows
    // A clip that came during a search is looked at once the finder is idle again: `status`
    void finder.lookAt(clip).then((calibration) => {
      if (calibration) onFound(calibration);
    });
  }, [finder, looking, clip, onFound, state.status]);

  return state;
}
