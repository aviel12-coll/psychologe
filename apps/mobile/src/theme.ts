import { useColorScheme } from 'react-native';
import type { TextStyle } from 'react-native';

/**
 * Hebrew everywhere, so every text style carries its own direction.
 *
 * Not `I18nManager.forceRTL`: that flips the whole layout engine, but only
 * after a relaunch the app cannot trigger itself, and under Expo Go the
 * relaunch does not reliably stick. Carrying the direction on the style is
 * the thing that is true on the first frame of the first launch.
 *
 * The cost is that it has to be carried *everywhere* - a `Text` without it
 * falls back to the device locale, which on an English phone silently
 * reorders any line that mixes Hebrew with digits or punctuation.
 */
export const rtl: TextStyle = { textAlign: 'right', writingDirection: 'rtl' };

/**
 * The same, for a label inside a centred button.
 *
 * `textAlign: 'right'` would be wrong there, but the direction is still
 * needed: "פגישה 2" with no direction set puts the 2 on the wrong side.
 */
export const rtlCenter: TextStyle = { textAlign: 'center', writingDirection: 'rtl' };

/*
 * There is no logical-edge token here, and that is deliberate.
 *
 * Because the layout engine is never flipped, Yoga lays every view out left
 * to right, so `paddingStart`, `marginStart` and `borderStartWidth` resolve
 * to the **left** edge - where a Hebrew line ends, not where it begins. This
 * was tried: setting `direction: 'rtl'` on the view does fix it under Yoga,
 * but react-native-web resolves `borderStartWidth` to `border-left-width` at
 * build time and ignores the direction, so the phone and the web build would
 * have drawn the same rule down opposite sides of the same paragraph.
 *
 * So a box that needs an edge on the reader's side uses `flexDirection:
 * 'row-reverse'` and puts the edge in as its own view, which is what every
 * row in this app already does and what can actually be checked. Only text
 * carries direction, via `rtl` above.
 */

/** Apple's minimum touch target. Nothing tappable is allowed to be smaller. */
export const HIT = 44;

/**
 * The tokens, and the single place they are defined.
 *
 * These are the same values as `apps/web/src/ui/styles.css`, which is the
 * other spelling of this file; the two are meant to be changed together. For
 * a while they were not. A wellness-inspired redesign replaced this palette
 * with soft purples, and the web kept the warm neutrals, so the comment at
 * the top of styles.css saying "the reasoning lives in theme.ts" stopped
 * being true. This file is that reasoning again.
 *
 * Warm neutrals, not blue-greys: the difference between a quiet room and a
 * form at a clinic. Two colours carry meaning and nothing else does.
 */
export type Theme = {
  /** The page. */
  bg: string;
  /** A card or a bar sitting on the page. */
  surface: string;
  /** Set *into* the page: the room behind the conversation, not a panel. */
  sunken: string;

  /** Body text and anything the player is meant to read closely. */
  fg: string;
  /** The player's own turn in the transcript: present, one step back. */
  fgQuiet: string;
  /** Observations, metadata, the clinical clause. Still a sentence. */
  muted: string;
  /** Decoration only. Below AA at body size, so never a sentence. */
  faint: string;

  /** A hairline. The only separator this design uses. */
  line: string;
  /** A hairline that has to be seen against `sunken`, or a control's edge. */
  lineStrong: string;

  /**
   * The player's own trace, and nothing else: the rule beside their turn,
   * the option they selected, their reading in the summary, the focused
   * field. Buttons are ink, not accent - a button is a control, not a
   * trace, and colouring all of them empties the accent of the one thing
   * it is for.
   */
  accent: string;
  onAccent: string;

  /**
   * Real help, and in the summary a gap between what was read and what was
   * there. Reserved: this is the one colour that must still mean something
   * when somebody is reaching for it while upset.
   */
  danger: string;

  /** A pressed state, applied as a wash rather than a colour change. */
  pressed: string;
};

const light: Theme = {
  bg: '#f7f5f2',
  surface: '#ffffff',
  sunken: '#efebe6',

  fg: '#15130f',
  fgQuiet: '#4a453e',
  muted: '#6e675d',
  faint: '#8a8278',

  line: '#e2dcd4',
  lineStrong: '#c9c1b6',

  accent: '#1c5450',
  onAccent: '#f7f5f2',

  danger: '#8a2b1e',

  pressed: 'rgba(21, 19, 15, 0.06)',
};

/**
 * Stepped against its own surfaces rather than inverted, and not pure white
 * on pure black: this is a reading app, and maximum contrast is the wrong
 * target for a screen somebody holds for twenty minutes.
 */
const dark: Theme = {
  bg: '#121110',
  surface: '#1c1a18',
  sunken: '#0c0b0a',

  fg: '#f2efe9',
  fgQuiet: '#c0b9af',
  muted: '#938c83',
  faint: '#6b655d',

  line: '#2b2825',
  lineStrong: '#403b36',

  accent: '#6fbdb4',
  onAccent: '#0c1a19',

  danger: '#e9a79b',

  pressed: 'rgba(242, 239, 233, 0.08)',
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

/**
 * Typography.
 *
 * Three rules here are specifically Hebrew, and all three were broken at
 * some point in this file's history:
 *
 * 1. No `letterSpacing`. Hebrew has no capitals, so the small widely-tracked
 *    label of Latin interfaces has nothing to be the small widely-tracked
 *    version *of*; it just pulls a word apart.
 * 2. No `textTransform: 'uppercase'`. A no-op on Hebrew letters, and it
 *    mangles any digits or Latin that share the line.
 * 3. Line height around 1.6 where Latin wants 1.3. Hebrew sets a solid band
 *    at full x-height - no ascenders, no descenders, no case - so lines set
 *    tight run together into a grey block. Display sizes take 1.4, because
 *    the band is already tall enough there to separate itself.
 *
 * Italics are not in this scale at all. There is no italic Hebrew, and the
 * system answers `fontStyle: 'italic'` with a synthetic slant that reads as
 * a rendering fault.
 */
export const typography = {
  hero: { fontSize: 32, fontWeight: '700' as const, lineHeight: 45 },
  title1: { fontSize: 28, fontWeight: '600' as const, lineHeight: 39 },
  title2: { fontSize: 24, fontWeight: '600' as const, lineHeight: 34 },
  title3: { fontSize: 20, fontWeight: '600' as const, lineHeight: 28 },

  /**
   * The patient's own line, and the only thing set at this size.
   *
   * Same size as `title3` and deliberately not the same style: a heading is
   * a label you scan, this is prose you read, and the leading is what says
   * which. It is the largest type in the session because the person talking
   * is the largest thing in the room.
   */
  read: { fontSize: 20, fontWeight: '400' as const, lineHeight: 32 },

  headline: { fontSize: 17, fontWeight: '600' as const, lineHeight: 24 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 26 },
  bodyMedium: { fontSize: 16, fontWeight: '500' as const, lineHeight: 26 },
  callout: { fontSize: 15, fontWeight: '400' as const, lineHeight: 24 },
  subheadline: { fontSize: 14, fontWeight: '400' as const, lineHeight: 22 },
  footnote: { fontSize: 13, fontWeight: '400' as const, lineHeight: 21 },
  caption: { fontSize: 12, fontWeight: '400' as const, lineHeight: 19 },

  /** A section heading. Weight, not tracking - see above. */
  label: { fontSize: 11, fontWeight: '600' as const, lineHeight: 18 },
  /** The quietest line on a card, where the clinical clause goes. */
  micro: { fontSize: 11, fontWeight: '400' as const, lineHeight: 18 },
};

/**
 * Spacing. An 8pt grid, with 4 and 12 because a hairline-based design needs
 * steps smaller than the grid between a label and the thing it labels.
 */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
};

/**
 * Corner radius. Small, and the same everywhere but the presence plate.
 *
 * There are no drop shadows in this design. A card is told apart from the
 * page by a hairline and by the page being a different warmth, which is
 * quieter than a shadow and does not have to be re-tuned for dark mode,
 * where a shadow is invisible anyway.
 */
export const radius = {
  sm: 4,
  md: 8,
  lg: 8,
  /** The presence plate: a rounded square, not a circle. See Presence.tsx. */
  plate: 14,
  full: 9999,
};

/** Animation durations (ms). Nothing in this app animates for longer. */
export const duration = {
  fast: 150,
  base: 200,
  slow: 300,
};
