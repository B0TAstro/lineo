import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { Camera, type CameraDevice, type CameraSessionConfig } from 'react-native-vision-camera';

import type { MatchCamera } from '@/features/recording';

/**
 * The match camera, filling its box: the one Camera of the match, never remounted while the
 * match lasts, so the recording goes on whatever the panel shows
 */
export function CameraFeed({
  camera,
  device,
  active,
  targetFps,
  whole,
}: {
  camera: MatchCamera;
  device: CameraDevice;
  active: boolean;
  /** From the settings, read when the match started */
  targetFps: number;
  /** The whole picture (`contain`), as the recorded clip: while placing the court */
  whole: boolean;
}) {
  // New arrays would make the camera compare its configuration on every render
  const outputs = useMemo(
    () => [camera.videoOutput, camera.frameOutput],
    [camera.videoOutput, camera.frameOutput],
  );
  const constraints = useMemo(
    () => [{ fps: targetFps }, { resolutionBias: camera.videoOutput }],
    [targetFps, camera.videoOutput],
  );
  return (
    <Camera
      style={StyleSheet.absoluteFill}
      device={device}
      isActive={active}
      outputs={outputs}
      constraints={constraints}
      // The replay shows the court as it is: a mirrored clip would swap the lines
      mirrorMode="off"
      onStarted={() => camera.setRunning(true)}
      onStopped={() => camera.setRunning(false)}
      onSessionConfigSelected={(config: CameraSessionConfig) =>
        camera.setSelectedFps(config.selectedFPS)
      }
      resizeMode={whole ? 'contain' : 'cover'}
    />
  );
}
