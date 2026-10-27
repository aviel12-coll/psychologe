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
 * The cost is that it has to be carried *everywhere* — a `Text` without it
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

/** Apple's minimum touch target. Nothing tappable is allowed to be smaller. */
export const HIT = 44;

export type Theme = {
  bg: string;
  fg: string;
  muted: string;
  line: string;
  card: string;
  danger: string;
};

const light: Theme = {
  bg: '#fafafa',
  fg: '#111111',
  muted: '#6b6b6b',
  line: '#dddddd',
  card: '#ffffff',
  danger: '#8c1d18',
};

const dark: Theme = {
  bg: '#141414',
  fg: '#eeeeee',
  muted: '#9a9a9a',
  line: '#333333',
  card: '#1c1c1c',
  danger: '#f2b8b5',
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
