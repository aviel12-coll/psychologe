import { useColorScheme } from 'react-native';
import type { TextStyle } from 'react-native';

/** Hebrew everywhere, so every text style carries its own direction. */
export const rtl: TextStyle = { textAlign: 'right', writingDirection: 'rtl' };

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
