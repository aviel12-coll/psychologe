/**
 * Two languages, one simulation.
 *
 * The rule this whole module exists to enforce: **nothing about the game
 * changes with the language**. Same seeds, same node ids, same vitals, same
 * numbers, same branches. A save written in Hebrew opens in English on the
 * same turn of the same node, because what is saved is ids and a seed and
 * never a sentence. If a behaviour differs between the two, that is a bug
 * even when the English reads better for it.
 *
 * ## Why the pairs sit next to each other
 *
 * The obvious shape is `he.ts` and `en.ts`, two files with matching keys.
 * This repository has been bitten by exactly that shape twice: the web
 * stylesheet and the phone theme sat a redesign apart for two months, and
 * `apps/web/tests/figure.test.ts` exists because the drawn figure drifted
 * between the two apps. Two files with matching keys drift, and the drift
 * is invisible until someone switches language and reads a sentence that
 * stopped being true three commits ago.
 *
 * So a translated string is one object with both languages in it, written
 * on adjacent lines, and `fullyLocalized` in the tests walks every shipped
 * case and every table in here to prove neither side is missing. The
 * strings still live apart from the logic: tables in `*.strings.ts`,
 * decisions in the module beside them.
 *
 * ## `Text` is deliberately loose
 *
 * `Text = string | Localized`, so a bare string still compiles. It means
 * Hebrew. That is a migration affordance, not a licence: the test suite
 * refuses any shipped case with a bare string in it. Fixtures in tests may
 * use one, which is the only reason the union survives.
 */

export type Lang = 'he' | 'en';

export const LANGS: Lang[] = ['he', 'en'];

/** A string that exists in both languages. Both sides are required. */
export type Localized = { he: string; en: string };

/**
 * Authored text. A bare string is Hebrew; see the note above about why
 * that is allowed to compile and not allowed to ship.
 */
export type Text = string | Localized;

/** Reading direction, which the apps put on the document and on text styles. */
export const DIR: Record<Lang, 'rtl' | 'ltr'> = { he: 'rtl', en: 'ltr' };

/** What each language calls itself, for the switch. Never translated. */
export const LANG_LABEL: Record<Lang, string> = { he: 'עברית', en: 'English' };

/** The html lang attribute. */
export const HTML_LANG: Record<Lang, string> = { he: 'he', en: 'en' };

export function isLang(v: unknown): v is Lang {
  return v === 'he' || v === 'en';
}

/**
 * Resolve authored text in one language.
 *
 * Falls back to Hebrew rather than throwing, because the one place this can
 * be reached with a half-translated value at runtime is a case file someone
 * is in the middle of writing, and a missing sentence should show the
 * sentence that does exist rather than take the screen down. The test suite
 * is what makes that unreachable in anything shipped.
 */
export function t(text: Text, lang: Lang): string {
  if (typeof text === 'string') return text;
  return text[lang] || text.he;
}

/** `t` over a list, for the places that hold arrays of sentences. */
export function tAll(texts: Text[], lang: Lang): string[] {
  return texts.map((x) => t(x, lang));
}

/** True when both sides are present and non-empty. The shipping gate. */
export function isLocalized(text: Text): text is Localized {
  return (
    typeof text === 'object' &&
    text !== null &&
    typeof text.he === 'string' &&
    typeof text.en === 'string' &&
    text.he.trim().length > 0 &&
    text.en.trim().length > 0
  );
}

/**
 * First letter upper case, for a line that starts a heading.
 *
 * The role nouns are authored lower case because the engine writes them
 * mid-sentence nearly everywhere ("he stopped coming after the third
 * lesson"). The few places that put one at the head of a line need the
 * capital, and in English a bold heading that starts lower case reads as a
 * typo rather than as a style.
 *
 * Hebrew has no case to fold, so this is a no-op there, and it is still
 * called unconditionally: a branch on the language at every call site is
 * how one of them ends up branching the wrong way.
 */
export function sentenceCase(line: string): string {
  return line.charAt(0).toLocaleUpperCase() + line.slice(1);
}

/**
 * Quotation marks, which the two languages do not draw the same way.
 *
 * Hebrew uses the gershayim pair ״…״ and English uses curly doubles. Both
 * apps had written this out, which is one more pair of files that could
 * drift; the web's version also carried the note that CSS `quotes` would
 * be tidier and is not available, because the text is interpolated into a
 * span rather than wrapped in a `<q>`, and wrapping it would change what a
 * screen reader announces.
 */
export function quoted(line: string, lang: Lang): string {
  return lang === 'he' ? `״${line}״` : `“${line}”`;
}
