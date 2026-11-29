import { Store } from '@/shared/lib/Store';

import type { CourtConfig } from './logic/courtConfig';
import type { Calibration } from './logic/courtGeometry';
import { detectCourt } from './logic/detectCourt';
import type { ReadStills } from './native/ClipStills';
import type { CreateLineMask } from './native/OpenCvLineMask';

/** A file the camera has finished writing */
export type CourtClip = { path: string; durationS: number };

export type CourtFinderState = {
  /** `failed`: the last clip looked at showed no court that could be trusted */
  status: 'waiting' | 'searching' | 'found' | 'failed';
  /** Clips looked at since the last reset */
  attempts: number;
};

const START: CourtFinderState = { status: 'waiting', attempts: 0 };
/** Pictures taken from a clip, spread over its length: players move, lines do not */
const STILLS = 9;
/** Fewer pictures than this were read: the clip is not judged */
const MIN_STILLS = 3;

/** What the finder is built with: the clip reader, the pixels (OpenCV), the settings, and a pause */
export type CourtFinderDeps = {
  readStills: ReadStills;
  createLineMask: CreateLineMask;
  /** The settings of the session's terrain */
  config: CourtConfig;
  /** Hands the thread back for a moment: the search is long, the app must stay alive */
  breathe: () => Promise<void>;
};

/**
 * Finds the court by itself, in the clips the camera writes: a few pictures of a clip, their
 * line mask (OpenCV), then the court model fitted to it (`logic/detectCourt`). One clip at a
 * time; a clip that shows no court is simply a failed attempt, the next clip is another one.
 * It only looks: what to do with a court found is the caller's business
 */
export class CourtFinder {
  readonly store = new Store<CourtFinderState>(START);
  /** Changes when a search is dropped: what it finds afterwards is ignored */
  private run = 0;
  private lastPath: string | undefined;

  constructor(private readonly deps: CourtFinderDeps) {}

  /** The court in this clip; undefined when none is found, or when the clip is not looked at */
  readonly lookAt = async ({ path, durationS }: CourtClip): Promise<Calibration | undefined> => {
    if (this.store.get().status === 'searching' || path === this.lastPath) return undefined;
    this.lastPath = path;
    const run = ++this.run;
    const dropped = () => run !== this.run;
    this.store.set({ status: 'searching' });
    const mask = this.deps.createLineMask(this.deps.config);
    let calibration: Calibration | undefined;
    try {
      const times = Array.from({ length: STILLS }, (_, i) => (durationS * (i + 0.5)) / STILLS);
      let read = 0;
      await this.deps.readStills(
        path,
        times,
        (image) => {
          mask.add(image);
          read++;
        },
        dropped,
      );
      const picture = !dropped() && read >= MIN_STILLS ? mask.finish() : undefined;
      if (picture) calibration = await detectCourt(picture, this.deps.config, this.deps.breathe);
    } catch (e) {
      console.warn('Court detection failed', e);
    } finally {
      mask.release();
    }
    if (dropped()) return undefined;
    this.store.set({
      status: calibration ? 'found' : 'failed',
      attempts: this.store.get().attempts + 1,
    });
    return calibration;
  };

  /** Drops the search in progress (a replay opens, the match pauses): the clip is not judged */
  readonly drop = () => {
    if (this.store.get().status !== 'searching') return;
    this.run++;
    this.store.set({ status: 'waiting' });
  };

  /** The camera changed: what was found or missed before says nothing about the new picture */
  readonly reset = () => {
    this.run++;
    this.store.set(START);
  };
}
