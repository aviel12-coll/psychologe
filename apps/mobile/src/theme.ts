import { StyleSheet, useColorScheme } from 'react-native';
import type { TextStyle } from 'react-native';

/**
 * One visual language for the whole app.
 *
 * The shape of it: **the text is the thing**. The screen a player looks at
 * for ninety percent of the game is a transcript, so everything here is
 * arranged to keep reading comfortable and to keep the interface from
 * competing with what is being read. Which means: near-monochrome, generous
 * line height, no boxes where a rule will do, and colour held in reserve.
 *
 * Two colours carry meaning, and nothing else is coloured at all:
 *
 *   `accent`  — the player's own trace. Their line in the transcript, the
 *               option they picked, the read they committed to. Nowhere else.
 *   `danger`  — real help, and, in the debrief, a gap between what the player
 *               read and what was actually there.
 *
 * There is deliberately no "success" colour. The debrief marks divergence and
 * leaves agreement unmarked, because the gap is the thing being taught and a
 * screen full of green ticks would be a different, more flattering game.
 */

/* --------------------------------------------------------------- colour */

export type Theme = {
  /** The page. */
  bg: string;
  /** Raised against the page: a card, the composer's field. */
  surface: string;
  /** Recessed into the page: the room, which is behind the conversation. */
  sunken: string;

  /** Body text, and anything the player is meant to read. */
  fg: string;
  /** A second voice — present, but not the one being read. */
  fgQuiet: string;
  /** Labels, metadata, counters. Still passes AA; still text. */
  muted: string;
  /** Decoration only. Below AA — never put a sentence in it. */
  faint: string;

  /** Hairline separators. */
  line: string;
  /** Outlines of things that can be touched. */
  lineStrong: string;

  accent: string;
  /** Text drawn on top of an `accent` fill. */
  onAccent: string;
  danger: string;
  /** A wash of `danger`, for the edge of a block rather than its text. */
  dangerSoft: string;
};

/**
 * Warm neutrals rather than blue-greys, which is the whole difference
 * between a quiet room and a form at a clinic. Contrast ratios against
 * `bg`/`surface`/`sunken` were checked: `fg` 15-18, `fgQuiet` 8-10,
 * `muted` 4.7-5.9, `accent` and `danger` 7.2-9.8. `faint` is 3.0-3.8,
 * which is why it is documented above as not for text.
 */
const light: Theme = {
  bg: '#F7F5F2',
  surface: '#FFFFFF',
  sunken: '#EFEBE6',
  fg: '#15130F',
  fgQuiet: '#4A453E',
  muted: '#6E675D',
  faint: '#8A8278',
  line: '#E2DCD4',
  lineStrong: '#C9C1B6',
  accent: '#1C5450',
  onAccent: '#F7F5F2',
  danger: '#8A2B1E',
  dangerSoft: '#D9B5AD',
};

/**
 * A real dark mode, stepped against its own surfaces rather than inverted.
 *
 * Not pure black and not pure white on it: this is a reading app, and
 * maximum contrast is the wrong target for a page somebody holds for twenty
 * minutes. Warm off-white on warm charcoal, with the surfaces running the
 * other way — `surface` is *lighter* than the page here, `sunken` darker.
 */
const dark: Theme = {
  bg: '#121110',
  surface: '#1C1A18',
  sunken: '#0C0B0A',
  fg: '#F2EFE9',
  fgQuiet: '#C0B9AF',
  muted: '#938C83',
  faint: '#6B655D',
  line: '#2B2825',
  lineStrong: '#403B36',
  accent: '#6FBDB4',
  onAccent: '#0C1A19',
  danger: '#E9A79B',
  dangerSoft: '#6B3A33',
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

/** For `<StatusBar style={...}>`, which needs the inverse of the page. */
export function useBarStyle(): 'light' | 'dark' {
  return useColorScheme() === 'dark' ? 'light' : 'dark';
}

/* -------------------------------------------------------------- writing */

/**
 * Hebrew everywhere, so every text style carries its own direction.
 *
 * Not `I18nManager.forceRTL`: that flips the whole layout engine, but only
 * after a relaunch the app cannot trigger itself, and under Expo Go the
 * relaunch does not reliably stick. Carrying the direction on the style is
 * the thing that is true on the first frame of the first launch.
 *
 * The cost is that it has to be carried *everywhere* — a `Text` without it
 * falls back to the device locale, which on an English phone silently
 * reorders any line that mixes Hebrew with digits or punctuation. Every
 * entry in `type` below already carries it, which is the real defence:
 * a style picked off the scale cannot forget.
 */
export const rtl: TextStyle = { textAlign: 'right', writingDirection: 'rtl' };

/**
 * The same, for a label inside a centred button.
 *
 * `textAlign: 'right'` would be wrong there, but the direction is still
 * needed: "פגישה 2" with no direction set puts the 2 on the wrong side.
 * Compose it *after* a `type` entry, so it wins on alignment only.
 */
export const rtlCenter: TextStyle = { textAlign: 'center', writingDirection: 'rtl' };

/* ----------------------------------------------------------------- type */

/**
 * The scale.
 *
 * Two things here are specific to Hebrew and are the reason this is not the
 * usual iOS scale:
 *
 * 1. **Line height runs ~1.6, not ~1.3.** Hebrew has no ascenders or
 *    descenders worth the name and no case, so a line of it is a solid band
 *    at full x-height. At Latin leading it packs into a grey slab.
 *
 * 2. **Nothing is letter-spaced and nothing is italic.** Hebrew has no
 *    uppercase, so the tracked-out small label — the thing Latin interfaces
 *    use for an overline — just damages legibility here. And there is no
 *    italic Hebrew: iOS answers `fontStyle: 'italic'` with a synthetic
 *    slant, which on these letterforms reads as a rendering fault. Both jobs
 *    are done with size, weight and colour instead.
 *
 * The system font is used as-is. It is the best-hinted Hebrew on the device,
 * it tracks Dynamic Type, and bundling a webfont would cost megabytes to be
 * worse at the one thing that matters here.
 */
export const type = {
  /** The name of a screen. */
  display: { fontSize: 28, lineHeight: 36, fontWeight: '600', ...rtl },
  /** The name of a section of a screen. */
  title: { fontSize: 21, lineHeight: 28, fontWeight: '600', ...rtl },
  /** A heading inside a section. Weight, not tracking. */
  heading: { fontSize: 16, lineHeight: 22, fontWeight: '600', ...rtl },
  /** The transcript's own size. The longest-read text in the app. */
  read: { fontSize: 18, lineHeight: 30, ...rtl },
  /** Prose. */
  body: { fontSize: 16, lineHeight: 26, ...rtl },
  /** Secondary prose: leads, explanations, the observation of the room. */
  callout: { fontSize: 15, lineHeight: 23, ...rtl },
  /** Labels, domain names, counters. */
  meta: { fontSize: 13, lineHeight: 19, ...rtl },
  /** Annotation that must not compete: the technique on a line. */
  micro: { fontSize: 11, lineHeight: 15, ...rtl },
  /** Inside a button. */
  button: { fontSize: 16, lineHeight: 21, fontWeight: '600', ...rtl },
  buttonQuiet: { fontSize: 15, lineHeight: 20, fontWeight: '500', ...rtl },
} as const;

/* -------------------------------------------------------------- measure */

/** A 4pt grid. `gutter` is the page margin and is not on it on purpose. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  huge: 48,
  gutter: 20,
} as const;

/** Small radii. A serious thing is not very round. */
export const radius = { sm: 4, md: 8, lg: 12 } as const;

export const border = {
  /** Separators, which should be felt rather than seen. */
  hair: StyleSheet.hairlineWidth,
  /** The outline of something touchable. */
  thin: 1,
  /** The rule that marks a voice or a verdict. */
  mark: 2,
} as const;

/** Apple's minimum touch target. Nothing tappable is allowed to be smaller. */
export const HIT = 44;
