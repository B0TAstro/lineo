import { requireNativeModule } from 'expo';

type ClipFramesModule = {
  /**
   * Starts reading the frames of a video between two times, in seconds. One reader at a time: a
   * new open closes the previous one. Frames come out upright (the file's rotation applied) and
   * scaled down so their long side is about `maxSide`.
   */
  open(path: string, startS: number, endS: number, maxSide: number): Promise<FrameSize>;
  /** The next frame as packed RGB, 3 bytes per pixel, row after row. Empty after the last one. */
  next(): Promise<ArrayBuffer>;
  /** Time of the frame `next` returned last, in seconds from the start of the file. */
  time(): number;
  close(): void;
};

export type FrameSize = {
  /** Size of the frames returned. */
  width: number;
  height: number;
  /** Size of the video as played, upright: frame coordinates scale up to it. */
  videoWidth: number;
  videoHeight: number;
};

const native = requireNativeModule<ClipFramesModule>('ClipFrames');

/** Thrown to a user of the reader whose turn is over: another one opened it since */
export class ReaderTakenOver extends Error {
  constructor() {
    super('The clip reader was taken over');
  }
}

/** The ticket of the last open: its holder owns the native reader */
let owner = 0;
/** Native calls run one after the other: an open still running cannot land after a newer one */
let queue: Promise<unknown> = Promise.resolve();
const inTurn = <T>(task: () => Promise<T>): Promise<T> => {
  const next = queue.then(task, task);
  queue = next.catch(() => undefined);
  return next;
};

/**
 * A user of the one native reader (the replay's ball tracking, the court detection). Opening
 * takes the reader over: from then on, what an earlier user still asks (a frame, a close) fails
 * with `ReaderTakenOver` or does nothing, so it never reads nor closes the newer user's clip.
 */
export function clipReader(): ClipFramesModule {
  let ticket = -1;
  const mine = () => ticket === owner;
  return {
    open: (path, startS, endS, maxSide) => {
      ticket = ++owner;
      const mineNow = ticket;
      return inTurn(async () => {
        if (mineNow !== owner) throw new ReaderTakenOver();
        return native.open(path, startS, endS, maxSide);
      });
    },
    next: () =>
      inTurn(async () => {
        if (!mine()) throw new ReaderTakenOver();
        return native.next();
      }),
    time: () => native.time(),
    // In turn too: a close must not land while a `next` still decodes on its own thread
    close: () => {
      void inTurn(async () => {
        if (mine()) native.close();
      });
    },
  };
}
