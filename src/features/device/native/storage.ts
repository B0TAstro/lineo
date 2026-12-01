import { Paths } from 'expo-file-system';

/** Free room on the phone, in MB; Infinity when it cannot tell (nothing is blocked then) */
export function freeStorageMB(): number {
  try {
    return Paths.availableDiskSpace / 1e6;
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}
