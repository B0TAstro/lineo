import { useState } from 'react';

import { freeStorageMB, missingStorageMB } from '@/features/device';

/**
 * Room on the phone for the points kept: checked when the match opens, again on « Réessayer ».
 * `missingMB`: what is missing, undefined when there is room
 */
export function useStorageCheck(savedPoints: number) {
  const [missingMB, setMissingMB] = useState(() => missingStorageMB(freeStorageMB(), savedPoints));
  const retry = () => setMissingMB(missingStorageMB(freeStorageMB(), savedPoints));
  return { missingMB, retry };
}
