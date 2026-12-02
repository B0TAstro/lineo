import {
  ImpactFeedbackStyle,
  impactAsync,
  NotificationFeedbackType,
  notificationAsync,
} from 'expo-haptics';

/**
 * The match's feedback, in the hand: no sound (the microphone is the voice's, a beep could be
 * heard as a call). Never during a rally: only when something changed on every phone
 */
export const haptics = {
  /** A point counted */
  point: () => void impactAsync(ImpactFeedbackStyle.Light).catch(() => {}),
  /** The VAR opened: twice, to tell it from a point */
  var: () => {
    void impactAsync(ImpactFeedbackStyle.Medium).catch(() => {});
    setTimeout(() => void impactAsync(ImpactFeedbackStyle.Medium).catch(() => {}), 140);
  },
  /** Something went wrong: the link is lost */
  error: () => void notificationAsync(NotificationFeedbackType.Error).catch(() => {}),
};
