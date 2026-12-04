import { useCallback, useState } from 'react';

import { type Calibration, useCourtFinder } from '@/features/court';

/**
 * The court is found by itself, in the files the camera writes: a first short one a few seconds
 * into the match, then the one each point ends, until a court is placed (found, or by hand). What
 * Infos says of it: not found yet (place it by hand), or found by itself (once, to be checked)
 */
export function useFoundCourt({
  court,
  ...finder
}: {
  /** This phone's court: the one found is placed here */
  court: { calibration: Calibration | undefined; set: (calibration: Calibration) => void };
} & Omit<Parameters<typeof useCourtFinder>[0], 'calibrated' | 'onFound'>) {
  // The court the finder placed, kept to tell it apart from one placed by hand: Infos says it once
  const [found, setFound] = useState<Calibration>();
  const { set: setCourt } = court;
  const onCourtFound = useCallback(
    (calibration: Calibration) => {
      setCourt(calibration);
      setFound(calibration);
    },
    [setCourt],
  );
  const courtFinder = useCourtFinder({
    ...finder,
    calibrated: court.calibration !== undefined,
    onFound: onCourtFound,
  });
  return {
    autoFailed: courtFinder.status === 'failed' && !court.calibration,
    autoFound: found !== undefined && found === court.calibration ? found : undefined,
  };
}
