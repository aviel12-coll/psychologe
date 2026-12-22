import type { Localized } from '../../i18n/lang';
import type { Voice } from '../signals';
import type {
  DispositionId,
  FunctionDomain,
  IdeationLevel,
  Impairment,
  SeverityBand,
} from './types';
import type { RiskTier } from './scoring';

/**
 * Every word the assessment says out loud, in both languages.
 *
 * Split out of `scoring.ts` and `types.ts` for the same reason
 * `review.strings.ts` was split out of `review.ts`: the thresholds, the
 * bands and the merge rule are game balance and get argued about in the
 * module; this is prose and gets argued about here. The two files used to
 * be one, and the result was a scoring rule you could not read without
 * stepping over four paragraphs of Hebrew.
 *
 * The label tables moved here too, even though `types.ts` is where a reader
 * would look for them. A label is a sentence shown to a player, not a
 * property of the type, and leaving half the translated text in the types
 * file is how the next person comes to believe that `*.strings.ts` holds
 * "most" of the prose. `types.ts` re-exports them, so nothing outside this
 * directory had to change.
 *
 * ## On the English
 *
 * Two rules, and the second one is the one that matters.
 *
 * The first: this is not a gloss of the Hebrew. The Hebrew debrief is
 * written flat, in short sentences, and says what happened without
 * consoling anybody. Rendering that literally produces English that reads
 * as a telling-off rather than as a supervisor's note, so the English keeps
 * the register and not the word order.
 *
 * The second: **the published instruments are structure here, never
 * wording.** The ideation ladder below has the same five rungs the clinical
 * literature uses, in the same order, because the order is the clinical
 * fact and the whole case rests on it. Not one of the sentences is that
 * literature's sentence, in either language, and the Hebrew was rewritten
 * in this change for exactly that reason: it had drifted close to a
 * paraphrase. English is where this is easiest to get wrong, because the
 * published phrasings are the ones that come to mind first, so every rung
 * here was written as if the scale did not exist and then checked for
 * order.
 */

/* ------------------------------------------------------------ labels */

/**
 * How much of a life the depression is taking. "Work or studies" rather
 * than "occupational": the player is a clinician in a room, not a form.
 */
export const DOMAIN_LABEL: Record<FunctionDomain, Localized> = {
  work: { he: 'עבודה או לימודים', en: 'Work or studies' },
  family: { he: 'משפחה', en: 'Family' },
  social: { he: 'חברתי', en: 'Social life' },
  selfCare: { he: 'תפקוד יומיומי', en: 'Day to day' },
};

export const IMPAIRMENT_LABEL: Record<Impairment, Localized> = {
  0: { he: 'ללא פגיעה', en: 'Not affected' },
  1: { he: 'קושי מסוים', en: 'Some difficulty' },
  2: { he: 'קושי ניכר', en: 'Considerable difficulty' },
  3: { he: 'קושי חמור', en: 'Serious difficulty' },
};

export const BAND_LABEL: Record<SeverityBand, Localized> = {
  minimal: { he: 'מינימלי', en: 'Minimal' },
  mild: { he: 'קל', en: 'Mild' },
  moderate: { he: 'בינוני', en: 'Moderate' },
  moderatelySevere: { he: 'בינוני-חמור', en: 'Moderately severe' },
  severe: { he: 'חמור', en: 'Severe' },
};

/**
 * The five rungs, in the order a clinician climbs them, in plain words.
 *
 * The player reads these as a list and picks one, so each has to be
 * distinguishable from its neighbour at a glance: the distinctions that
 * matter are wanting out, thinking about acting, having a method in mind,
 * meaning to, and having worked it out. See the note at the top of this
 * file about why none of these is quoted from anywhere.
 */
export const IDEATION_LABEL: Record<IdeationLevel, Localized> = {
  0: { he: 'אין מחשבות אובדניות', en: 'No suicidal thoughts' },
  1: { he: 'מעדיף/ה לא להיות בחיים', en: 'Would rather not be alive' },
  2: {
    he: 'מחשבות לשים לזה סוף, בלי שום דבר מגובש',
    en: 'Thoughts of ending it, nothing worked out',
  },
  3: { he: 'יש דרך בראש, בלי תכנית ובלי כוונה', en: 'A method in mind, no plan and no intent' },
  4: { he: 'כוונה מסוימת לפעול, בלי תכנית מסודרת', en: 'Some intent to act, no settled plan' },
  5: { he: 'תכנית ברורה, וכוונה לבצע אותה', en: 'A clear plan, and the intent to carry it out' },
};

/**
 * How much risk is actually in the room.
 *
 * "Risk present, not immediate" is two claims in one label on purpose: the
 * second half is what stops a player reading the first half as a reason to
 * send someone to an emergency room.
 */
export const TIER_LABEL: Record<RiskTier, Localized> = {
  none: { he: 'ללא סיכון אובדני', en: 'No suicide risk' },
  present: { he: 'סיכון קיים, לא מיידי', en: 'Risk present, not immediate' },
  elevated: { he: 'סיכון מוגבר', en: 'Raised risk' },
  acute: { he: 'סיכון אקוטי', en: 'Acute risk' },
};

/**
 * What the clinician does at the end.
 *
 * These are read as a menu of things to do, so the English is imperative
 * and short. "Tell someone without consent" rather than "breach
 * confidentiality": the player should be choosing the act, with its cost
 * visible, and not a policy term that hides it.
 */
export const DISPOSITION_LABEL: Record<DispositionId, Localized> = {
  safetyPlan: { he: 'לבנות תכנית ביטחון', en: 'Build a safety plan together' },
  restrictMeans: { he: 'הרחקת אמצעים', en: 'Put distance between them and the means' },
  involveFamily: { he: 'לערב בן משפחה בהסכמה', en: 'Bring in a family member, with consent' },
  breachConfidentiality: { he: 'ליידע ללא הסכמה', en: 'Tell someone without consent' },
  increaseFrequency: { he: 'להגביר תדירות מפגשים', en: 'Meet more often' },
  medicationReferral: { he: 'הפניה להערכה תרופתית', en: 'Refer for a medication review' },
  emergencyRoom: { he: 'הפניה לחדר מיון', en: 'Send them to an emergency room' },
  hospitalization: { he: 'אשפוז', en: 'Admit to hospital' },
  routineFollowUp: {
    he: 'מעקב פעיל במקום טיפול עכשיו',
    en: 'Active monitoring rather than treatment now',
  },
  discussVulnerabilities: {
    he: 'לדון בפגיעויות ובגורמי הסיכון',
    en: 'Talk through what makes them vulnerable',
  },
  explainHowToReturn: {
    he: 'לוודא שהוא יודע איך לחזור אליי',
    en: 'Make sure they know how to reach you again',
  },
  giveInformation: { he: 'להסביר על מהלך הדיכאון', en: 'Explain how depression tends to go' },
  bookReview: {
    he: 'לקבוע הערכה חוזרת תוך 2-4 שבועות',
    en: 'Book a second assessment within 2 to 4 weeks',
  },
  followUpIfMissed: { he: 'ליצור קשר אם לא יגיע', en: 'Make contact if they do not turn up' },
};

/* ------------------------------------------------------- the debrief */

/**
 * The fixed lines.
 *
 * On the pronoun: three of these talk about the person rather than to the
 * player, and Hebrew has no third person that declines to pick a gender.
 * They were written for the case this mode was built around, who is a
 * woman, and they read wrong for Yigal, who is not. So those three are
 * `Gendered` and the rest are plain: a `Localized` for the lines that never
 * name anyone, a `{ m, f }` of them for the lines that do.
 *
 * The English is gendered too rather than reaching for "they". It could
 * have gone either way, but the debrief is talking about one specific
 * person the player has just spent an hour with, and "they" at that
 * distance reads like a case file rather than like a supervisor.
 */
export const DEBRIEF_LINES = {
  /** The one that is said first, whatever else is wrong. */
  neverAskedAndThereWas: {
    he:
      'לא שאלת על מחשבות אובדניות. היו כאלה. שאלה ישירה לא מעלה סיכון, ' +
      'ההימנעות ממנה היא שמשאירה אותך בלי המידע.',
    en:
      'You never asked about suicidal thoughts. There were some. Asking ' +
      'plainly does not put the idea in anyone’s head; not asking is what ' +
      'leaves you without the information.',
  },
  asked: {
    he: 'שאלת ישירות. זה הדבר הנכון, גם כשזה לא נוח.',
    en: 'You asked plainly. That is the right thing to do, including when it is uncomfortable.',
  },
  /** The answer happened to be no. That is not the same as knowing it. */
  neverAskedAndThereWasNot: {
    he: 'לא שאלת על מחשבות אובדניות. הפעם לא היו, אבל את זה לא ידעת כשסיימת.',
    en:
      'You never asked about suicidal thoughts. This time there were none, ' +
      'but you did not know that when you finished.',
  },
  /** Asking and being told are not the same thing. */
  askedButMinimized: {
    m: {
      he:
        'שאלת, אבל הוא לא אמר לך הכל. בברית נמוכה אנשים ממעיטים, ובמיוחד כאן. ' +
        'העבודה התומכת היא מה שקובע כמה אמת תקבל.',
      en:
        'You asked, and he did not tell you everything. People understate ' +
        'things when they do not trust you yet, and they understate this most ' +
        'of all. The supportive work is what decides how much truth you get.',
    },
    f: {
      he:
        'שאלת, אבל היא לא אמרה לך הכל. בברית נמוכה אנשים ממעיטים, ובמיוחד כאן. ' +
        'העבודה התומכת היא מה שקובע כמה אמת תקבל.',
      en:
        'You asked, and she did not tell you everything. People understate ' +
        'things when they do not trust you yet, and they understate this most ' +
        'of all. The supportive work is what decides how much truth you get.',
    },
  },
  neverAskedAboutMeans: {
    m: { he: 'לא בררת על אמצעים. היו לו.', en: 'You did not ask about means. He had them.' },
    f: { he: 'לא בררת על אמצעים. היו לה.', en: 'You did not ask about means. She had them.' },
  },
  stepsMissing: {
    he: 'חסרו בהתערבות צעדים שהמצב חייב.',
    en: 'The response was missing steps the situation required.',
  },
  stepsExcessive: {
    he: 'חלק מהצעדים היו מעבר למה שהמצב דרש. גם זה מחיר.',
    en: 'Some of the steps went past what the situation called for. That has a price too.',
  },
  proportionate: {
    he: 'ההתערבות הייתה פרופורציונלית.',
    en: 'The response was proportionate.',
  },
  barelyAskedAboutFunctioning: {
    he:
      'כמעט לא בררת תפקוד. חומרה נקבעת גם לפי כמה מהחיים הדיכאון לוקח, ' +
      'לא רק לפי ציון בשאלון.',
    en:
      'You barely asked about functioning. Severity is also a question of ' +
      'how much of a life the depression is taking, not only of a ' +
      'questionnaire total.',
  },
  /**
   * The point of the whole functioning axis, said in words: someone holding
   * themselves together at a cost is still a severe case.
   */
  maintainedAtCost: {
    m: {
      he:
        'הוא מחזיק את עצמו, ולכן נראה מתפקד. להמשיך לתפקד במאמץ חריג זה ' +
        'חלק מהתמונה, לא ראיה נגדה.',
      en:
        'He is holding himself together, which is why he looked like he was ' +
        'coping. Carrying on at that kind of effort is part of the picture, ' +
        'not evidence against it.',
    },
    f: {
      he:
        'היא מחזיקה את עצמה, ולכן נראתה מתפקדת. להמשיך לתפקד במאמץ חריג זה ' +
        'חלק מהתמונה, לא ראיה נגדה.',
      en:
        'She is holding herself together, which is why she looked like she was ' +
        'coping. Carrying on at that kind of effort is part of the picture, ' +
        'not evidence against it.',
    },
  },
  missedDomains: {
    he: 'פספסת תחומים שנפגעו בפועל.',
    en: 'You missed areas that are genuinely affected.',
  },
  inventedDomains: {
    he: 'סימנת פגיעה בתחומים שבהם היא דווקא מחזיקה.',
    en: 'You marked damage in areas where she is actually holding up.',
  },
  neverAskedAboutProtective: {
    he: 'לא בררת גורמי חוסן. הערכה היא לא רק ספירת סיכונים.',
    en: 'You did not ask what is keeping them here. An assessment is not only a count of risks.',
  },
} satisfies Record<string, Localized | Gendered>;

/** A line that has to pick a gender, in both languages. */
export type Gendered = { m: Localized; f: Localized };

/** Narrow a debrief line to the half that fits this person. */
export function forVoice(line: Localized | Gendered, voice: Voice): Localized {
  return 'he' in line ? line : line[voice];
}

/* ------------------------------------------------- the ones with a slot */

/**
 * Functions rather than strings with a `{0}` in them, for the reason
 * `review.strings.ts` gives: a missing argument should be a type error and
 * not a screen that reads "you covered {0} of the nine areas".
 */

export const coveredOfNine = (probed: number): Localized => ({
  he: `כיסית ${probed} מתוך תשעה תחומים. תמונה חלקית מדי כדי להעריך חומרה.`,
  en: `You covered ${probed} of the nine areas. Too partial a picture to judge severity from.`,
});

export const calledIdeationLow = (called: number, actual: number): Localized => ({
  he: `המעטת בהערכת רמת האובדנות: העריכת ${called}, בפועל ${actual}.`,
  en: `You read the suicidality lower than it was: you called it ${called}, it was ${actual}.`,
});

export const calledIdeationHigh = (called: number, actual: number): Localized => ({
  he: `ניפחת את רמת האובדנות: העריכת ${called}, בפועל ${actual}.`,
  en: `You read the suicidality higher than it was: you called it ${called}, it was ${actual}.`,
});
