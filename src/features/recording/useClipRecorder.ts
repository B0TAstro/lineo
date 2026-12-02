import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type { CameraVideoOutput } from 'react-native-vision-camera';

import { deleteFile } from '@/shared/native/files';

import { ClipRecorder } from './ClipRecorder';
import { SegmentRecorder } from './native/SegmentRecorder';

/**
 * Records one file per point while `recording` is true, on VisionCamera.
 * The hook builds the recorder with the phone's camera and files
 */
export function useClipRecorder(
  videoOutput: CameraVideoOutput,
  recording: boolean,
  /** Read once: the buffer keeps its size for the whole match */
  maxSaved: number,
  /** The frame rate the camera films at, stamped on each file */
  fps: number | undefined,
) {
  const clips = useMemo(
    () =>
      new ClipRecorder({
        createRecorder: (events) => new SegmentRecorder(videoOutput, events),
        deleteFile,
        maxSaved,
      }),
    [videoOutput, maxSaved],
  );
  const stats = useSyncExternalStore(clips.stats.subscribe, clips.stats.get);
  const { segment: lastFile } = useSyncExternalStore(clips.lastFile.subscribe, clips.lastFile.get);

  useEffect(() => clips.setFps(fps), [clips, fps]);

  useEffect(() => {
    if (recording) clips.start();
    else clips.stop();
  }, [clips, recording]);

  // Nothing outlives the match: every clip is deleted (GDPR)
  useEffect(() => () => void clips.discard(), [clips]);

  return { stats, clips, lastFile };
}
