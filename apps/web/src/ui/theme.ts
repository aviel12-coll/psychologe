import { useSyncExternalStore } from 'react';
import { DEFAULT_THEME, THEME_STORAGE_KEY, isThemeName } from '@therapy-sim/design';
import type { ThemeName } from '@therapy-sim/design';

/**
 * Which look the page is wearing.
 *
 * The web's half of the phone's store in `apps/mobile/src/theme.ts`, and
 * deliberately much smaller, because on the web a theme is an attribute and
 * the browser does the rest. There is no palette object here and no context
 * provider: `themesCss()` has already put every theme's values on the
 * document, keyed by `data-theme`, so switching is one attribute write and
 * no React tree re-renders to repaint.
 *
 * What React is still needed for is the picker's own checked state, which
 * is why there is a store at all rather than a bare function.
 *
 * `prefers-color-scheme` is not read here, and that is the point of the
 * arrangement: light and dark stay the browser's business, in a media query
 * the generated stylesheet carries, so a theme answers to the system
 * setting without this file ever learning the system setting exists.
 */

/**
 * The attribute, already set by the boot script in `<head>` before the
 * first paint. Reading it back rather than reading storage again keeps one
 * answer to "what is on screen", and means a theme the current build no
 * longer ships has already been rejected once, by the script that
 * validated it.
 */
function current(): ThemeName {
  const attr = document.documentElement.dataset.theme;
  return isThemeName(attr) ? attr : DEFAULT_THEME;
}

const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function setTheme(name: ThemeName): void {
  if (name === current()) return;
  document.documentElement.dataset.theme = name;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, name);
  } catch {
    // Storage is blocked or full. The page has already changed, which is
    // what was asked for; the choice simply will not outlive the tab. A
    // theme is not worth an error dialog.
  }
  for (const listener of [...listeners]) listener();
}

export function useThemeName(): ThemeName {
  // The server snapshot is the default rather than a read: this app does
  // not render on a server, and a function that touched `document` here
  // would be a crash waiting for the day it does.
  return useSyncExternalStore(subscribe, current, () => DEFAULT_THEME);
}
