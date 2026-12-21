import type { PatientCase } from '../engine/types';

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
export function openingLine(c: PatientCase): string | null {
  const node = c.nodes[c.sessions[0]?.entryNode ?? ''];
  return node?.speaker === 'patient' ? node.text : null;
}

/**
 * "Three people" has to agree with how many there are, and Hebrew numbers
 * agree in gender, so it cannot be built by interpolating a digit.
 *
 * The fallback is not padding: a count this table has no line for still
 * has to say something, and the sentence that works at any number is the
 * one that does not mention the number.
 */
const CASE_COUNT_LINE: Record<number, string> = {
  1: 'אדם אחד מחכה.',
  2: 'שני אנשים. אתה בוחר עם מי לשבת.',
  3: 'שלושה אנשים. אתה בוחר עם מי לשבת.',
  4: 'ארבעה אנשים. אתה בוחר עם מי לשבת.',
  5: 'חמישה אנשים. אתה בוחר עם מי לשבת.',
  6: 'שישה אנשים. אתה בוחר עם מי לשבת.',
  7: 'שבעה אנשים. אתה בוחר עם מי לשבת.',
  8: 'שמונה אנשים. אתה בוחר עם מי לשבת.',
  9: 'תשעה אנשים. אתה בוחר עם מי לשבת.',
  10: 'עשרה אנשים. אתה בוחר עם מי לשבת.',
  11: 'אחד עשר אנשים. אתה בוחר עם מי לשבת.',
  12: 'שנים עשר אנשים. אתה בוחר עם מי לשבת.',
  13: 'שלושה עשר אנשים. אתה בוחר עם מי לשבת.',
  14: 'ארבעה עשר אנשים. אתה בוחר עם מי לשבת.',
};

export function caseCountLine(count: number): string {
  return CASE_COUNT_LINE[count] ?? 'אתה בוחר עם מי לשבת.';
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
export function caseInitial(name: string): string {
  return [...name.trim()][0] ?? '';
}
