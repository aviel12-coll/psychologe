import { useSyncExternalStore } from 'react';
import type { TextStyle, ViewStyle } from 'react-native';
import { UI, isLang, t } from '@therapy-sim/engine';
import type { Lang, Text, UiKey } from '@therapy-sim/engine';
import { saveLang } from './storage';

export type { Lang, Localized, Text } from '@therapy-sim/engine';
export { LANGS, LANG_LABEL, quoted, sentenceCase } from '@therapy-sim/engine';

/**
 * Which language the phone is reading in.
 *
 * Deliberately the same shape as `theme.ts` next door, down to the external
 * store, the hydrate-without-writing-back split and the fire and forget
 * persist, because it is the same problem: one word of preference that is
 * not game state, read once at launch, changed by a control at the foot of
 * the case list, and needed by screens that have no relationship to each
 * other. It is the phone-shaped sibling of `apps/web/src/ui/lang.ts`, which
 * is the same store written against `document.documentElement`.
 *
 * ## Why switching cannot lose the session
 *
 * It falls out of the design rather than being engineered. The game is a
 * `useReducer` over `GameState`; `GameState` holds ids, a seed and authored
 * `Text`, never a rendered sentence; and the language is not in it. So a
 * switch re-renders the tree and every screen resolves the same state
 * through `t()` again, on the same node, on the same turn, with the same
 * rng cursor. There is no save-and-restore step here, which means there is
 * no save-and-restore step to have a bug in.
 *
 * ## Why the direction lives here and not in `theme.ts`
 *
 * Because direction is a fact about the language and not about the look.
 * `theme.ts` held `rtl` and `rtlCenter` while Hebrew was the only language
 * the app had; a theme that could change the reading direction would be
 * restyling nothing and relaying out everything, which is the same argument
 * that keeps `spacing` out of the themes.
 */

/* ---------------------------------------------------------- direction */

/**
 * Direction per view, and the reason `I18nManager.forceRTL` is not used.
 *
 * `forceRTL` is the supported way to flip React Native's layout engine, and
 * it is the wrong tool here for one concrete reason: it takes effect only
 * after the app restarts, and it cannot restart itself. A language switch
 * that needed a reload would drop whoever was mid-session back at the
 * launch screen, and keeping the running session across a switch is the
 * requirement this whole feature was asked for. Under Expo Go the reload
 * does not reliably stick either, so the flip would be both destructive and
 * unreliable.
 *
 * So nothing is forced. Yoga keeps laying every view out left to right in
 * both languages, and direction is carried on the styles instead:
 * `writingDirection` and `textAlign` on text, `flexDirection` on the rows
 * where the order of the children is direction-dependent.
 *
 * The cost is that it has to be carried *everywhere*. A `Text` with no
 * direction falls back to the device locale, which silently reorders any
 * line that mixes a Hebrew run with digits or punctuation on an English
 * phone, and the same the other way round. There is no lint rule for that;
 * `useWords` exists so the correct thing is also the shortest thing to type.
 */
const READ: Record<Lang, TextStyle> = {
  he: { textAlign: 'right', writingDirection: 'rtl' },
  en: { textAlign: 'left', writingDirection: 'ltr' },
};

/**
 * The same, for a label centred inside a button.
 *
 * `textAlign` would be wrong there, but the direction is still needed:
 * "פגישה 2" with no direction set puts the 2 on the wrong side, and
 * "Session 2" on a phone whose locale is Hebrew has the mirror of that
 * problem.
 */
const READ_CENTER: Record<Lang, TextStyle> = {
  he: { textAlign: 'center', writingDirection: 'rtl' },
  en: { textAlign: 'center', writingDirection: 'ltr' },
};

/**
 * A row whose order means something: a mark then a name, a rule then the
 * line it marks, a primary action then the quiet one beside it.
 *
 * Because the layout engine is never flipped, `row` is always visually left
 * to right and `row-reverse` always right to left, on both platforms and in
 * react-native-web, which is exactly why this app draws edges as views
 * inside reversed rows rather than with `borderStartWidth`: see the note in
 * `theme.ts`. A row that is symmetric (an icon centred over a page, equal
 * padding either side) is not in this table and should not be given one.
 */
const ROW: Record<Lang, ViewStyle> = {
  he: { flexDirection: 'row-reverse' },
  en: { flexDirection: 'row' },
};

/**
 * Where a control sits inside a full-width column: the edge the reader's
 * line starts at, which is the right in Hebrew and the left in English.
 *
 * This is the one thing `paddingStart` and friends would have given for
 * free if the layout engine were flipped. It is two lines instead.
 */
const START_EDGE: Record<Lang, ViewStyle> = {
  he: { alignItems: 'flex-end' },
  en: { alignItems: 'flex-start' },
};

/* ------------------------------------------------------- which language */

let chosen: Lang = 'he';
const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function snapshot(): Lang {
  return chosen;
}

function announce(): void {
  for (const listener of [...listeners]) listener();
}

/**
 * Apply what was read from storage at launch.
 *
 * Separate from `setLang` because it must not write back: a launch that
 * re-saved the value it just read would turn a read failure into a silent
 * reset to Hebrew. Anything that is not a language this build ships falls
 * through to the default rather than being trusted, because storage
 * outlives the build that wrote it.
 */
export function hydrateLang(stored: string | null): void {
  if (!isLang(stored) || stored === chosen) return;
  chosen = stored;
  announce();
}

/** Choose a language, and remember it. */
export function setLang(lang: Lang): void {
  if (lang === chosen) return;
  chosen = lang;
  announce();
  // Fire and forget, as with the theme: the app has already switched, and a
  // storage failure should cost the preference next launch, never the tap.
  void saveLang(lang);
}

/** The chosen language. Most screens want `useWords` instead. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/**
 * The language, a way to say a word in it, and the styles that carry its
 * direction.
 *
 * The web app has the same hook inside its single-file `App.tsx`; on the
 * phone every screen is its own module, so it lives here. `ui` reaches the
 * chrome table both apps share, `txt` resolves authored `Text` off a case,
 * a node or a transcript entry, and the three style members are the
 * direction. They are returned together because a screen that reaches for
 * one of them invariably needs the others, and because every call site
 * passing `lang` by hand is the thing people forget.
 *
 * The style members are the shared objects from the tables above, not
 * fresh ones per render, so putting one in a style array costs nothing.
 */
export function useWords() {
  const lang = useLang();
  return {
    lang,
    ui: (key: UiKey) => t(UI[key], lang),
    txt: (value: Text) => t(value, lang),
    /** Body text: aligned and ordered for the reader. Was `rtl`. */
    dir: READ[lang],
    /** A centred label that still needs a direction. Was `rtlCenter`. */
    dirCenter: READ_CENTER[lang],
    /** A row whose child order is direction-dependent. */
    row: ROW[lang],
    /** The edge a control hugs inside a full-width column. */
    startEdge: START_EDGE[lang],
  } as const;
}

/* ---------------------------------------------------- small typography */



