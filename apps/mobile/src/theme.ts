import { useSyncExternalStore } from 'react';
import { useColorScheme } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { DEFAULT_THEME, isThemeName, resolveTheme } from '@therapy-sim/design';
import type { Design, Scheme, ThemeName } from '@therapy-sim/design';
import { saveThemeName } from './storage';

export type { Design, ThemeName } from '@therapy-sim/design';
export { THEMES, THEME_NAMES } from '@therapy-sim/design';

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

/**
 * Interface durations (ms): a press, a line settling, a crossfade.
 *
 * This used to say that nothing in the app animates for longer, and the
 * opening made that false. The door is 520ms, which is well over the 300ms
 * ceiling interface motion is held to, and deliberately: a door is not on the
 * way to the content, it is the content, and it happens once per run. So the
 * opening keeps its own numbers, in `opening/choreography.ts`, with the
 * argument for each of them written there. What is still true is the thing
 * this object is for - nothing that is *interface* animates for longer than
 * `slow` - and the one piece of the opening that borrows from here is its
 * reduced-motion frame, which takes `base` on purpose, because that frame is
 * the app's ordinary fade standing in for a sequence rather than a shortened
 * version of one.
 */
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
