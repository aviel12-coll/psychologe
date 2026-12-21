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
 * of them gets corrected and the other does not, and nothing fails — the
 * wrong number just sits there looking right. There is no test that can
 * catch that, so the fix is to make a second copy impossible.
 *
 * Numbers verified against each service's own site, Israel, 2026.
 */

export type CrisisResource = {
  name: string;
  detail: string;
  action?: { label: string; url: string };
};

/** Ordered by urgency: immediate danger first, a quieter option last. */
export const CRISIS_RESOURCES: readonly CrisisResource[] = [
  {
    name: 'מד"א — 101',
    detail: 'בסכנה מיידית לחיים. חירום רפואי, מסביב לשעון.',
    action: { label: 'חיוג 101', url: 'tel:101' },
  },
  {
    name: 'ער"ן — 1201',
    detail: 'עזרה ראשונה נפשית בטלפון, בהתנדבות, מסביב לשעון וללא תשלום.',
    action: { label: 'חיוג 1201', url: 'tel:1201' },
  },
  {
    name: 'סה"ר — סיוע והקשבה ברשת',
    detail: 'שיחה בכתב עם מתנדב, בלי לדבר בטלפון.',
    action: { label: 'פתיחת האתר', url: 'https://sahar.org.il' },
  },
  {
    name: 'נט"ל — 1-800-363-363',
    detail: 'תמיכה בנפגעי טראומה על רקע לאומי ומלחמה.',
    action: { label: 'חיוג', url: 'tel:1800363363' },
  },
] as const;

export const CRISIS_TITLE = 'אם קשה לך עכשיו';

/**
 * The one line that has to land. It names the boundary the whole product
 * depends on: everything else on the screen is invented, and this is not.
 */
export const CRISIS_LEAD = 'המשחק הזה הוא בדיה. השורות האלה לא.';
