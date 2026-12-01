/** What the players can set before a match: read when a match starts, so a change applies to the next one */
export type Settings = {
  /** Frame rate the camera aims for: 60 for frame by frame, 30 spares a hot phone */
  fps: 30 | 60;
  /** Finished points kept on disk on top of the one being filmed */
  savedPoints: 1 | 2 | 3;
  /** The server's call counts the point (it can still be turned off during the match) */
  voice: boolean;
  /** The assisted reading card once the whole point is tracked */
  assistedReading: boolean;
  /** Where the replay opens: the start of the point, or its last second (where the call is) */
  replayStart: 'start' | 'end';
  /** What the ball tracking shows: the ball and the calibrated court's lines, or the ball alone */
  tracking: 'ball-court' | 'ball';
  /**
   * The players agreed, at the first launch: names or initials only, nothing leaves the phone,
   * every video goes at the end of the match (GDPR). Asked once, on this phone
   */
  accepted: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  fps: 60,
  savedPoints: 2,
  voice: true,
  assistedReading: true,
  replayStart: 'start',
  tracking: 'ball-court',
  accepted: false,
};

export const FPS_CHOICES = [60, 30] as const;
export const SAVED_POINTS_CHOICES = [1, 2, 3] as const;
export const REPLAY_START_CHOICES = ['start', 'end'] as const;
export const TRACKING_CHOICES = ['ball-court', 'ball'] as const;

const oneOf = <T>(choices: readonly T[], value: unknown, fallback: T): T =>
  choices.includes(value as T) ? (value as T) : fallback;

/** The settings saved on the phone; anything missing or malformed takes its default */
export function parseSettings(text: string | undefined): Settings {
  let saved: Partial<Record<keyof Settings, unknown>> = {};
  try {
    if (text) saved = JSON.parse(text) as typeof saved;
  } catch {
    // A broken file is not worth an error: back to the defaults
  }
  return {
    fps: oneOf(FPS_CHOICES, saved.fps, DEFAULT_SETTINGS.fps),
    savedPoints: oneOf(SAVED_POINTS_CHOICES, saved.savedPoints, DEFAULT_SETTINGS.savedPoints),
    voice: typeof saved.voice === 'boolean' ? saved.voice : DEFAULT_SETTINGS.voice,
    assistedReading:
      typeof saved.assistedReading === 'boolean'
        ? saved.assistedReading
        : DEFAULT_SETTINGS.assistedReading,
    replayStart: oneOf(REPLAY_START_CHOICES, saved.replayStart, DEFAULT_SETTINGS.replayStart),
    tracking: oneOf(TRACKING_CHOICES, saved.tracking, DEFAULT_SETTINGS.tracking),
    accepted: saved.accepted === true,
  };
}
