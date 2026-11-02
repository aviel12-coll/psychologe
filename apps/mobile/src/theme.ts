import { useColorScheme } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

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

/**
 * Design System — Inspired by modern wellness and mental health apps
 * 
 * Color Philosophy:
 * - Calming, trustworthy palette with soft purples and blues
 * - Warm, accessible neutrals
 * - Professional but approachable
 */

export type Theme = {
  // Backgrounds
  bg: string;
  bgSecondary: string;
  bgElevated: string;
  
  // Foregrounds
  fg: string;
  fgSecondary: string;
  fgTertiary: string;
  
  // Brand colors
  primary: string;
  primaryDark: string;
  primaryLight: string;
  
  // Semantic colors
  success: string;
  warning: string;
  danger: string;
  info: string;
  
  // UI elements
  border: string;
  borderLight: string;
  card: string;
  cardShadow: string;
  
  // Chat bubbles
  therapistBubble: string;
  therapistBubbleText: string;
  patientBubble: string;
  patientBubbleText: string;
  
  // Interactive
  overlay: string;
  ripple: string;
};

const light: Theme = {
  bg: '#F8F7FC',
  bgSecondary: '#FFFFFF',
  bgElevated: '#FFFFFF',
  
  fg: '#1A1A2E',
  fgSecondary: '#4A4A68',
  fgTertiary: '#8E8EA9',
  
  primary: '#6B5DD3',
  primaryDark: '#5647B8',
  primaryLight: '#8B7FE8',
  
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#DC2626',
  info: '#3B82F6',
  
  border: '#E5E4ED',
  borderLight: '#F0EFF7',
  card: '#FFFFFF',
  cardShadow: 'rgba(107, 93, 211, 0.08)',
  
  therapistBubble: '#F3F1FC',
  therapistBubbleText: '#4A4A68',
  patientBubble: '#6B5DD3',
  patientBubbleText: '#FFFFFF',
  
  overlay: 'rgba(26, 26, 46, 0.6)',
  ripple: 'rgba(107, 93, 211, 0.12)',
};

const dark: Theme = {
  bg: '#0F0F1A',
  bgSecondary: '#1A1A2E',
  bgElevated: '#232341',
  
  fg: '#F8F7FC',
  fgSecondary: '#C1C1D7',
  fgTertiary: '#8E8EA9',
  
  primary: '#8B7FE8',
  primaryDark: '#6B5DD3',
  primaryLight: '#A99FF0',
  
  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',
  info: '#60A5FA',
  
  border: '#2D2D4A',
  borderLight: '#232341',
  card: '#1A1A2E',
  cardShadow: 'rgba(0, 0, 0, 0.3)',
  
  therapistBubble: '#232341',
  therapistBubbleText: '#C1C1D7',
  patientBubble: '#6B5DD3',
  patientBubbleText: '#FFFFFF',
  
  overlay: 'rgba(0, 0, 0, 0.7)',
  ripple: 'rgba(139, 127, 232, 0.12)',
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

/**
 * Typography Scale
 */
export const typography = {
  hero: {
    fontSize: 32,
    fontWeight: '700' as const,
    lineHeight: 40,
    letterSpacing: -0.5,
  },
  title1: {
    fontSize: 28,
    fontWeight: '700' as const,
    lineHeight: 36,
    letterSpacing: -0.3,
  },
  title2: {
    fontSize: 24,
    fontWeight: '600' as const,
    lineHeight: 32,
  },
  title3: {
    fontSize: 20,
    fontWeight: '600' as const,
    lineHeight: 28,
  },
  headline: {
    fontSize: 17,
    fontWeight: '600' as const,
    lineHeight: 24,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
  },
  bodyMedium: {
    fontSize: 16,
    fontWeight: '500' as const,
    lineHeight: 24,
  },
  callout: {
    fontSize: 15,
    fontWeight: '400' as const,
    lineHeight: 22,
  },
  subheadline: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  footnote: {
    fontSize: 13,
    fontWeight: '400' as const,
    lineHeight: 18,
  },
  caption: {
    fontSize: 12,
    fontWeight: '400' as const,
    lineHeight: 16,
    letterSpacing: 0.3,
  },
  label: {
    fontSize: 11,
    fontWeight: '600' as const,
    lineHeight: 16,
    letterSpacing: 0.5,
    textTransform: 'uppercase' as const,
  },
};

/**
 * Spacing Scale (8pt grid system)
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
 * Border Radius Scale
 */
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
};

/**
 * Shadow Definitions
 */
export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 5,
  },
};

/**
 * Animation Durations (ms)
 */
export const duration = {
  fast: 150,
  base: 200,
  slow: 300,
};
