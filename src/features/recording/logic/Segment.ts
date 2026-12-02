/** One video file on disk, written by the camera. Times come from the JS clock (`Date.now()`) */
export type Segment = {
  path: string;
  startedAt: number;
  endedAt: number;
  durationS: number;
  sizeBytes: number;
  /**
   * The frame rate the camera was set to when the file started: a match can go from 60 to 30
   * frames per second when the phone gets hot, and a replay steps one frame of this file at a time
   */
  fps?: number;
};
