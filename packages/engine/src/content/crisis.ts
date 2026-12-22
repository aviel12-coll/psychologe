import type { Localized } from '../i18n/lang';

/**
 * Real help, as data, in the engine rather than in either app.
 *
 * This is not a formality. The app simulates a conversation about wanting to
 * die, and some of the people playing it will not be at a comfortable
 * distance from that subject. A game about noticing distress that gives you
 * nowhere to go is the wrong shape.
 *
 * It lives here, next to the authored cases, for one reason: the phone app
 * and the web app both show it, and two copies of a phone number drift. One
 * of them gets corrected and the other does not, and nothing fails: the
 * wrong number just sits there looking right. There is no test that can
 * catch that, so the fix is to make a second copy impossible.
 *
 * Numbers verified against each service's own site, Israel, 2026.
 *
 * ## The English is for a reader, not for a traveller
 *
 * These are Israeli services and they stay Israeli services in both
 * languages: a player reading the interface in English is overwhelmingly
 * someone in Israel who prefers English, or someone reading over their
 * shoulder, and handing them a American hotline number would be worse than
 * useless. So the names keep their own identity (Magen David Adom, ERAN)
 * and only the description is translated. The one thing that is NOT
 * translated under any circumstance is a digit.
 */

export type CrisisResource = {
  name: Localized;
  detail: Localized;
  action?: { label: Localized; url: string };
};

/** Ordered by urgency: immediate danger first, a quieter option last. */
export const CRISIS_RESOURCES: readonly CrisisResource[] = [
  {
    name: { he: 'מד"א — 101', en: 'Magen David Adom, 101' },
    detail: {
      he: 'בסכנה מיידית לחיים. חירום רפואי, מסביב לשעון.',
      en: 'Immediate danger to life. Medical emergency, around the clock.',
    },
    action: { label: { he: 'חיוג 101', en: 'Call 101' }, url: 'tel:101' },
  },
  {
    name: { he: 'ער"ן — 1201', en: 'ERAN, 1201' },
    detail: {
      he: 'עזרה ראשונה נפשית בטלפון, בהתנדבות, מסביב לשעון וללא תשלום.',
      en: 'Emotional first aid by phone. Volunteer-run, around the clock, free.',
    },
    action: { label: { he: 'חיוג 1201', en: 'Call 1201' }, url: 'tel:1201' },
  },
  {
    name: { he: 'סה"ר — סיוע והקשבה ברשת', en: 'SAHAR, help and listening online' },
    detail: {
      he: 'שיחה בכתב עם מתנדב, בלי לדבר בטלפון.',
      en: 'A written conversation with a volunteer, without having to speak on the phone.',
    },
    action: { label: { he: 'פתיחת האתר', en: 'Open the site' }, url: 'https://sahar.org.il' },
  },
  {
    name: { he: 'נט"ל — 1-800-363-363', en: 'NATAL, 1-800-363-363' },
    detail: {
      he: 'תמיכה בנפגעי טראומה על רקע לאומי ומלחמה.',
      en: 'Support for trauma related to war and national conflict.',
    },
    action: { label: { he: 'חיוג', en: 'Call' }, url: 'tel:1800363363' },
  },
] as const;

export const CRISIS_TITLE: Localized = {
  he: 'אם קשה לך עכשיו',
  en: 'If things are hard right now',
};

/**
 * The one line that has to land. It names the boundary the whole product
 * depends on: everything else on the screen is invented, and this is not.
 */
export const CRISIS_LEAD: Localized = {
  he: 'המשחק הזה הוא בדיה. השורות האלה לא.',
  en: 'This game is fiction. These lines are not.',
};
