import { useCallback, useMemo, useState } from 'react';
import {
  CommonResolutions,
  useCameraDevice,
  useFrameOutput,
  useFrameRenderer,
  useVideoOutput,
} from 'react-native-vision-camera';
import { createSynchronizable, scheduleOnRN } from 'react-native-worklets';

import { useCapturePermissions } from './useCapturePermissions';

const TARGET_BIT_RATE = 10_000_000;

/**
 * A camera frame handed to JS (dev live tracking): BGRA or RGBA, upright. `width` is the row length
 * in pixels, padding included; `visibleWidth` the picture's. `t` in seconds.
 */
export type CameraFrame = {
  pixels: ArrayBuffer;
  width: number;
  visibleWidth: number;
  height: number;
  format: 'bgra' | 'rgba';
  t: number;
};

/**
 * The match camera: its permissions, front or back, and its two outputs. With `onCameraFrame`
 * (dev builds), the frame output also hands frames to JS, one at a time: the next one only once
 * the previous is processed.
 */
export function useMatchCamera(onCameraFrame?: (frame: CameraFrame) => void) {
  const { camera, micGranted } = useCapturePermissions();
  // Front: the players see the screen, and the score, from the court. Back: better picture...
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const device = useCameraDevice(facing);
  // The real fps, counted on the camera thread: JS reads it only where it is shown (Infos), so
  // counting never re-renders the match
  const [frameCount] = useState(() => createSynchronizable(0, { fixedType: true }));
  const [windowStart] = useState(() => createSynchronizable(0, { fixedType: true }));
  const [measuredFps] = useState(() => createSynchronizable(0, { fixedType: true }));
  const [selectedFps, setSelectedFps] = useState<number>();
  const [running, setRunning] = useState(false);
  // Decided before the camera runs: a new value rebuilds the video output, and with it the
  // recorder and its clips. A microphone granted mid-match counts from the next match
  const [enableAudio, setEnableAudio] = useState(micGranted);
  if (!running && enableAudio !== micGranted) setEnableAudio(micGranted);

  // The calibration loupe: while it is up, the frames the output already gets are also drawn into
  // it (`frameRenderer`), with no extra camera output
  const frameRenderer = useFrameRenderer();
  const [magnifying] = useState(() => createSynchronizable(false));

  const live = onCameraFrame !== undefined;
  // Shared with the camera thread: true while JS is busy with a frame, so frames are skipped
  const [busy] = useState(() => createSynchronizable(false));
  const onLiveFrame = useCallback(
    (frame: CameraFrame) => {
      try {
        onCameraFrame?.(frame);
      } finally {
        busy.setBlocking(false);
      }
    },
    [onCameraFrame, busy],
  );

  // Frames are counted, to show the real fps on screen. Live: one at a time also goes to JS, upright and in RGB, which costs the camera a conversion (dev only)
  const frameOutput = useFrameOutput({
    targetResolution: CommonResolutions.VGA_16_9,
    pixelFormat: live ? 'rgb' : 'native',
    enablePhysicalBufferRotation: live,
    onFrame(frame) {
      'worklet';
      const timestamp = frame.timestamp;
      const format =
        frame.pixelFormat === 'rgb-bgra-8-bit'
          ? 'bgra'
          : frame.pixelFormat === 'rgb-rgba-8-bit'
            ? 'rgba'
            : undefined;
      if (live && format && frame.hasPixelBuffer && !busy.getDirty()) {
        busy.setBlocking(true);
        scheduleOnRN(onLiveFrame, {
          // A copy: the camera reuses its buffer once the frame is disposed
          pixels: frame.getPixelBuffer().slice(0),
          width: frame.bytesPerRow / 4,
          visibleWidth: frame.width,
          height: frame.height,
          format,
          t: timestamp,
        });
      }
      if (magnifying.getDirty()) frameRenderer.renderFrame(frame);
      frame.dispose();
      // Frames over the last second of camera time (seconds): the JS thread's jitter does not count
      const since = windowStart.getDirty();
      const frames = frameCount.getDirty() + 1;
      if (since === 0 || timestamp < since) {
        windowStart.setDirty(timestamp);
        frameCount.setDirty(0);
      } else if (timestamp - since >= 1) {
        measuredFps.setDirty(frames / (timestamp - since));
        windowStart.setDirty(timestamp);
        frameCount.setDirty(0);
      } else {
        frameCount.setDirty(frames);
      }
    },
  });
  const videoOutput = useVideoOutput({
    targetResolution: CommonResolutions.HD_16_9,
    enablePersistentRecorder: true,
    fileType: 'mp4',
    targetBitRate: TARGET_BIT_RATE,
    // The sound of the rally helps read the replay, and its peaks are marked on the timeline.
    enableAudio,
  });

  const flip = useCallback(() => setFacing((f) => (f === 'back' ? 'front' : 'back')), []);
  const magnify = useCallback((on: boolean) => magnifying.setBlocking(on), [magnifying]);
  const readFps = useCallback(() => measuredFps.getDirty(), [measuredFps]);

  // One object while nothing changes, so the screens that take it can skip a render
  return useMemo(
    () => ({
      permission: camera,
      facing,
      flip,
      device,
      frameOutput,
      videoOutput,
      /** Draws the live frames into a NativeFrameRendererView while `magnify(true)` */
      frameRenderer,
      magnify,
      /** The fps measured over the last second: read it where it is shown, not in a render loop */
      readFps,
      selectedFps,
      setSelectedFps,
      running,
      setRunning,
    }),
    [
      camera,
      facing,
      flip,
      device,
      frameOutput,
      videoOutput,
      frameRenderer,
      magnify,
      readFps,
      selectedFps,
      running,
    ],
  );
}

export type MatchCamera = ReturnType<typeof useMatchCamera>;
