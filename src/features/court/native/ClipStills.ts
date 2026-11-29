import type { CourtImage } from './OpenCvLineMask';
import ClipFramesModule from '../../../../modules/clip-frames';

/** Long side of the pictures the court is looked for in: the size the settings were measured at */
const SIDE = 1280;
/** A window this long after each time always holds a frame, at 30 or 60 fps */
const WINDOW_S = 0.25;

/**
 * Reads still pictures of a clip, upright, at the times asked (seconds from the start of the
 * file), and hands each to `onStill` as soon as it is read: they are large, none is kept. The
 * native reader on the phone, a fake one in tests. `stopped` is asked before each picture: the
 * clip reader is shared with the replay's ball tracking (one reader for the whole app), which
 * takes it over as soon as a replay opens
 */
export type ReadStills = (
  path: string,
  times: readonly number[],
  onStill: (image: CourtImage) => void,
  stopped: () => boolean,
) => Promise<void>;

export const readClipStills: ReadStills = async (path, times, onStill, stopped) => {
  for (const time of times) {
    if (stopped()) return;
    const { width, height } = await ClipFramesModule.open(path, time, time + WINDOW_S, SIDE);
    let pixels: ArrayBuffer;
    try {
      pixels = await ClipFramesModule.next();
    } finally {
      // Stopped meanwhile: the reader may be the replay's already, it is left alone (opening it
      // again closes this one). Otherwise it is closed, even when the picture failed
      if (!stopped()) ClipFramesModule.close();
    }
    if (stopped()) return;
    if (pixels.byteLength === width * height * 3) onStill({ pixels, width, height });
  }
};
