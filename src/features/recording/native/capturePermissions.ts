import { VisionCamera } from 'react-native-vision-camera';

/**
 * The camera, then the microphone, asked one after the other so the two prompts do not overlap.
 * Refused, nothing breaks: the camera is asked again when a match opens, the microphone only
 * makes the video silent and the voice off
 */
export async function askCapturePermissions(): Promise<void> {
  try {
    await VisionCamera.requestCameraPermission();
    await VisionCamera.requestMicrophonePermission();
  } catch (e) {
    console.warn('Could not ask for the camera or the microphone', e);
  }
}
