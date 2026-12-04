import type { TextStyle } from 'react-native';

/** Lineo design tokens */
export const colors = {
  bg: '#0A0A0A',
  card: '#161816',
  text: '#FFFFFF',
  /** White at 80 %: the replay's clock, the scanner's hint */
  textBright: 'rgba(255,255,255,0.8)',
  textSoft: 'rgba(255,255,255,0.6)',
  /** White at 40 %: the games of a set already played, a dot between two links */
  textMuted: 'rgba(255,255,255,0.4)',
  textDim: '#8A8F8C',
  /** White at 25 %: what is not reached yet (a step, the seek bar's track), a thin separator */
  faint: 'rgba(255,255,255,0.25)',
  accent: '#D4F53C',
  /** The lemon border of a card over the video (assisted reading) */
  accentBorder: 'rgba(212,245,60,0.35)',
  onAccent: '#0A0A0A',
  warning: '#F2A93B',
  danger: '#E5484D',
  borderFaint: 'rgba(255,255,255,0.18)',
  border: 'rgba(255,255,255,0.3)',
  borderField: 'rgba(255,255,255,0.35)',
  borderStrong: 'rgba(255,255,255,0.9)',
  /** Round buttons over the camera image, a badge on a dark card, the session phrase */
  borderSoft: 'rgba(255,255,255,0.12)',
  /** The match screen's round tools and its status pill */
  borderSubtle: 'rgba(255,255,255,0.1)',
  divider: 'rgba(255,255,255,0.08)',
  /** Dark, see-through: buttons and notes over the camera image */
  overlay: 'rgba(10,10,10,0.7)',
} as const;

/** Grid of 8, with its halves */
export const space = { xs: 4, s: 8, sm: 12, m: 16, l: 24, xl: 32, xxl: 48 } as const;
export const radius = 12;
export const radiusCard = 16;
/** A small badge or square button: the + and −, a decision's initial */
export const radiusSmall = 8;
/** A pill over the image: the status, « Calibrer », the replay's tools */
export const radiusPill = 10;
export const borderWidth = 1.5;
/** A card's border, the line between two rows */
export const hairline = 1;
export const touch = 64;
export const touchMatch = 80;
/** Left of a panel over the match (Infos, Ajouter un téléphone), after the safe area */
export const overlayMargin = 36;

/** How much a control fades */
export const opacity = {
  /** A row or a chip under the finger */
  soft: 0.6,
  /** A button under the finger, or one that cannot be used */
  dim: 0.4,
  /** A small control that cannot be used: the + and −, the replay's arrows */
  faint: 0.3,
} as const;

/** Outfit typo: same family name per weight on iOS and Android */
export const fonts = {
  light: 'Outfit-Light',
  regular: 'Outfit-Regular',
  medium: 'Outfit-Medium',
  semibold: 'Outfit-SemiBold',
} as const;

/** The text styles of the design system */
export const type = {
  score: {
    fontFamily: fonts.regular,
    fontSize: 200,
    lineHeight: 192,
    letterSpacing: -12,
    fontVariant: ['tabular-nums'],
  },
  title: { fontFamily: fonts.light, fontSize: 32, letterSpacing: -0.64 },
  button: { fontFamily: fonts.medium, fontSize: 20 },
  body: { fontFamily: fonts.light, fontSize: 16 },
  section: {
    fontFamily: fonts.medium,
    fontSize: 13,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  /** The small section over the video or in a panel (« Point contesté », « Lecture assistée ») */
  label: {
    fontFamily: fonts.medium,
    fontSize: 11,
    letterSpacing: 1.32,
    textTransform: 'uppercase',
  },
  /** A line of a card or a list: its name */
  row: { fontFamily: fonts.regular, fontSize: 16 },
  /** A sentence under a field or a group: what to do, what happens */
  hint: { fontFamily: fonts.light, fontSize: 14, lineHeight: 21 },
  /** A short text on a pill, a link */
  small: { fontFamily: fonts.regular, fontSize: 13 },
  /** A figure's name, a state, a date */
  detail: { fontFamily: fonts.light, fontSize: 13 },
  /** The smallest text: the players under a name, a set's label, a note */
  caption: { fontFamily: fonts.light, fontSize: 12 },
} as const satisfies Record<string, TextStyle>;
