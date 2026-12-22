import { useSyncExternalStore } from 'react';
import { useColorScheme } from 'react-native';
import type { ViewStyle } from 'react-native';
import { DEFAULT_THEME, isThemeName, resolveTheme } from '@therapy-sim/design';
import type { Design, Scheme, ThemeName } from '@therapy-sim/design';
import { saveThemeName } from './storage';

export type { Design, ThemeName } from '@therapy-sim/design';
export { THEMES, THEME_NAMES } from '@therapy-sim/design';

/*
 * Direction is not in here, and that is the one thing worth saying about
 * this file twice.
 *
 * `rtl` and `rtlCenter` used to live at the top of this module, from when
 * Hebrew was the only language the app had and the direction looked like a
 * constant of the design. It is not: it is a fact about the language, it
 * changes under the player while a session is running, and a theme that
 * could change it would not be restyling the app, it would be relaying it
 * out. They are now `dir` and `dirCenter` on `useWords()` in `lang.ts`,
 * together with the row and edge styles that go with them, and the argument
 * against `I18nManager.forceRTL` is there too.
 *
 * There is still no logical-edge token here, and that is also deliberate.
 * Because the layout engine is never flipped, Yoga lays every view out left
 * to right in both languages, so `paddingStart`, `marginStart` and
 * `borderStartWidth` resolve to the **left** edge whatever the player is
 * reading. This was tried: setting `direction: 'rtl'` on the view does fix
 * it under Yoga, but react-native-web resolves `borderStartWidth` to
 * `border-left-width` at build time and ignores the direction, so the phone
 * and the web build would have drawn the same rule down opposite sides of
 * the same paragraph.
 *
 * So a box that needs an edge on the reader's side uses a reversed row from
 * `useWords().row` and puts the edge in as its own view, which is what every
 * row in this app already does and what can actually be checked.
 */

/** Apple's minimum touch target. Nothing tappable is allowed to be smaller. */
export const HIT = 44;

/**
 * Spacing, and the reason it is not part of a theme.
 *
 * A theme is a look: the palette, the type, the corners, how a card lifts
 * off the page. Spacing is the layout grid underneath all of that, and a
 * theme that moved it would not be restyling the app, it would be relaying
 * it out - every safe-area calculation, every composer inset and every
 * keyboard offset in this app is expressed against these numbers. Switching
 * the look should change what the app looks like, not where things are.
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

/** Animation durations (ms). Nothing in this app animates for longer. */
export const duration = {
  fast: 150,
  base: 200,
  slow: 300,
};

/**
 * The lift a card gets under a theme whose `elevation` is `shadow`.
 *
 * It lives here rather than in `@therapy-sim/design` because it is a React
 * Native style object and that module is deliberately free of anything
 * platform-shaped. A theme chooses *whether* a card lifts; this is the one
 * way it lifts when it does.
 */
export const CARD_SHADOW: ViewStyle = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.08,
  shadowRadius: 8,
  elevation: 3,
};

/* ------------------------------------------------------- which theme */

/**
 * The chosen theme, held outside React.
 *
 * A context provider would work and would mean wrapping the tree and
 * threading a value that every screen already reaches for through
 * `useTheme`. An external store gives the same thing with no wiring: a
 * screen that wants the design asks for it, and a screen that does not is
 * unaffected. `useSyncExternalStore` is what makes that safe under
 * concurrent rendering rather than merely working most of the time.
 *
 * The choice is one word in storage. It is not game state, so it is not in
 * the save file: wiping your progress should not change what the app looks
 * like, and switching the look should not touch your progress.
 */
let chosen: ThemeName = DEFAULT_THEME;
const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function snapshot(): ThemeName {
  return chosen;
}

function announce(): void {
  for (const listener of [...listeners]) listener();
}

/**
 * Apply what was read from storage at launch.
 *
 * Separate from `setTheme` because it must not write back: a launch that
 * re-saved the value it just read would turn a read failure into a silent
 * reset to the default. An unrecognised name - a theme that was removed, a
 * truncated write - falls through to the default rather than painting the
 * app with undefined colours.
 */
export function hydrateTheme(stored: string | null): void {
  if (!isThemeName(stored) || stored === chosen) return;
  chosen = stored;
  announce();
}

/** Choose a theme, and remember it. */
export function setTheme(name: ThemeName): void {
  if (name === chosen) return;
  chosen = name;
  announce();
  // Persisting is fire and forget on purpose: the app has already changed
  // colour, and a storage failure should cost the preference next launch,
  // never the tap.
  void saveThemeName(name);
}

/** The chosen theme's name. For the picker; screens want `useTheme`. */
export function useThemeName(): ThemeName {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/**
 * Everything a screen needs to draw itself.
 *
 * The palette is spread flat on the returned object, so `t.fg` and `t.line`
 * mean exactly what they have always meant, and the new parts - `t.type`
 * for the scale, `t.radius`, `t.elevation` - have to be reached for by
 * name. No screen ever sees a theme's *name*: a component that branched on
 * one would be a component the next theme has to be taught about.
 *
 * Light and dark are orthogonal to all of this. A theme carries both, and
 * the system's setting picks between them, so adding a theme never means
 * thinking about dark mode separately.
 */
export function useTheme(): Design {
  const name = useThemeName();
  const scheme: Scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return resolveTheme(name, scheme);
}
