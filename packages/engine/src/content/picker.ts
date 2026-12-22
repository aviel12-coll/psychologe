import type { Lang, Localized, Text } from '../i18n/lang';
import { t } from '../i18n/lang';
import type { Case } from '../engine/types';

/**
 * What the two case pickers have to agree about.
 *
 * Same argument as `crisis.ts` next door, and for the same reason: the
 * phone and the web both draw this screen, and the three answers below are
 * ones they must not give differently. None of them is game logic. No
 * condition is evaluated, no state is read, nothing is scored. They are
 * content access and content, which is what this directory is.
 *
 * The C++ port mirrors the reducer and the scoring, not this directory; it
 * does not carry `crisis.ts` either, and nothing here changes that.
 */

/**
 * The patient's first line, as they say it.
 *
 * This is the one thing that turns a description into a person, and the
 * engine was already carrying it: the entry node of the first session is
 * what the patient says before the player has done anything. Reading it is
 * content access and not game logic, because `text` is the unconditional
 * line and the variants under it are gated on state the player has not
 * touched yet. Nothing is spoiled either: this is the first line of the
 * session the card opens.
 *
 * Returns null for a case whose first node is narration rather than
 * speech, because a stage direction in quotation marks would be a lie
 * about who said it. Both cards are designed to stand without the quote.
 */
export function openingLine(c: Case): Text | null {
  const node = c.nodes[c.sessions[0]?.entryNode ?? ''];
  return node?.speaker === 'person' ? node.text : null;
}

/**
 * "Three people" has to agree with how many there are, and Hebrew numbers
 * agree in gender, so it cannot be built by interpolating a digit.
 *
 * The fallback is not padding: a count this table has no line for still
 * has to say something, and the sentence that works at any number is the
 * one that does not mention the number.
 */
const CASE_COUNT_LINE: Record<number, Localized> = {
  1: { he: 'אדם אחד מחכה.', en: 'One person is waiting.' },
  2: {
    he: 'שני אנשים. אתה בוחר עם מי לשבת.',
    en: 'Two people. You choose who to sit with.',
  },
  3: {
    he: 'שלושה אנשים. אתה בוחר עם מי לשבת.',
    en: 'Three people. You choose who to sit with.',
  },
  4: {
    he: 'ארבעה אנשים. אתה בוחר עם מי לשבת.',
    en: 'Four people. You choose who to sit with.',
  },
};

const CASE_COUNT_FALLBACK: Localized = {
  he: 'אתה בוחר עם מי לשבת.',
  en: 'You choose who to sit with.',
};

export function caseCountLine(count: number, lang: Lang): string {
  return t(CASE_COUNT_LINE[count] ?? CASE_COUNT_FALLBACK, lang);
}

/**
 * The letter on a patient's mark, by code point rather than by index.
 *
 * `name[0]` is a UTF-16 unit, so a name beginning outside the basic plane
 * would give half a character. No case to fold: Hebrew has none.
 *
 * Shared rather than written twice because the two apps drawing a
 * different letter for the same person is the same class of silent
 * divergence as two copies of a phone number: nothing fails, it just
 * quietly stops being the same app.
 */
export function caseInitial(name: Text, lang: Lang): string {
  return [...t(name, lang).trim()][0] ?? '';
}
