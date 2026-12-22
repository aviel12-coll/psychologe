import { useSyncExternalStore } from 'react';
import { LANG_STORAGE_KEY } from '@therapy-sim/design';
import { DIR, HTML_LANG, isLang } from '@therapy-sim/engine';
import type { Lang } from '@therapy-sim/engine';

/**
 * Which language the page is reading in.
 *
 * Deliberately the same shape as `theme.ts` next door, down to the external
 * store, because it is the same problem: a document-level attribute that
 * React does not own, a boot script that set it before the first paint, and
 * a picker that needs to re-render when it changes.
 *
 * ## Why this is not a context provider
 *
 * The requirement is that switching language mid-session keeps the session.
 * That falls out of this design rather than being engineered: the game is a
 * `useReducer` over `GameState`, `GameState` holds ids, seeds and authored
 * `Text` and never a rendered sentence, and the language is not in it. So
 * switching re-renders the tree and every screen resolves the same state
 * through `t()` again. Nothing is reloaded, nothing is refetched, nothing is
 * lost, and there is no save-and-restore step that could have a bug in it.
 *
 * ## Why `dir` goes on the document
 *
 * Because the stylesheet is written in logical properties throughout
 * (`padding-inline-start`, `inline-size`, `border-inline-start`), which is
 * what `dir` drives. One attribute flips the whole layout, and there is no
 * second set of rules for the other direction to keep in step. The one
 * place that still needs to know is the back arrow, which points the other
 * way in a left-to-right page.
 */

/**
 * The attribute, already set by the boot script in `<head>`.
 *
 * Read back rather than read from storage again, so there is one answer to
 * "what is on screen", and so a stored value the build no longer supports
 * has already been rejected once by the script that validated it.
 */
function current(): Lang {
  const attr = document.documentElement.lang;
  return isLang(attr) ? attr : 'he';
}

const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function setLang(lang: Lang): void {
  if (lang === current()) return;
  const root = document.documentElement;
  root.lang = HTML_LANG[lang];
  root.dir = DIR[lang];
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Storage is blocked or full. The page has already switched, which is
    // what was asked for; the choice simply will not outlive the tab.
  }
  for (const listener of [...listeners]) listener();
}

export function useLang(): Lang {
  // The server snapshot is the default rather than a read: this app does
  // not render on a server, and a function that touched `document` here
  // would be a crash waiting for the day it does.
  return useSyncExternalStore(subscribe, current, () => 'he' as const);
}
