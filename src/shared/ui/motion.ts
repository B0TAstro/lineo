import {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeInUp,
  FadeOut,
  FadeOutUp,
  LinearTransition,
} from 'react-native-reanimated';

/**
 * How the app moves (design §8): short, 250 ms at most, never during a rally. Reanimated follows
 * the phone's « Reduce motion » setting by itself (`ReduceMotion.System`, its default): with it
 * on, every animation below jumps to its end
 */
export const motion = {
  /** A press, a colour that changes */
  fast: 150,
  /** Something that enters or leaves */
  base: 220,
  /** Between two blocks of a screen that enter one after the other */
  stagger: 60,
  /** A new score figure */
  score: 200,
  /** The replay's controls, fading out over the video and back */
  chrome: 200,
  /** The camera image growing to the full screen to calibrate the court */
  grow: 250,
} as const;

const ease = Easing.out(Easing.cubic);

/** Fades in while rising a little: a screen's blocks, `index` steps after the first */
export const rise = (index = 0) =>
  FadeInDown.duration(motion.base)
    .delay(index * motion.stagger)
    .easing(ease);

/** Fades in from the side it comes from: the next step from the right, the one before from the left */
export const slideIn = (from: 'right' | 'left') =>
  (from === 'right' ? FadeInRight : FadeInLeft).duration(motion.base).easing(ease);

/** A banner over the screen: drops in from the top, goes back up */
export const dropIn = FadeInUp.duration(motion.base).easing(ease);
export const dropOut = FadeOutUp.duration(motion.fast);

/** Appears and disappears in place */
export const fadeIn = FadeIn.duration(motion.base);
export const fadeOut = FadeOut.duration(motion.fast);

/** A new score figure: comes up from below, the old one simply goes */
export const scoreIn = FadeInDown.duration(motion.score).easing(ease);

/** A block that changes size or place: it moves there instead of jumping */
export const resize = LinearTransition.duration(motion.base).easing(ease);

/** The camera image growing to the full screen, then what comes over it once it has */
export const grow = LinearTransition.duration(motion.grow);
export const afterGrow = FadeIn.duration(motion.base).delay(motion.grow);
