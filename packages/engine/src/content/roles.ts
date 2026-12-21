import type { PatientCase, RoleId } from '../engine/types';
import { caseCountLine } from './picker';

/**
 * Who the player is practising to be.
 *
 * The engine does not know about roles beyond a string on the case. Its
 * rules, the eight moves, the alliance that gates them and the fatigue that
 * punishes spamming one, are the same whether the person across from you is
 * a patient, a student or a team: that is the claim this registry rests on,
 * and it is why a new role is an entry here plus cases that name it, and
 * never a change to the reducer.
 *
 * What a role does own is everything the player reads that is not dialogue:
 * what the list of people is called, what an encounter is called, what the
 * screen calls the person across from you. Those live here rather than in
 * the apps so that the web and the phone cannot drift apart on them, the
 * same argument `picker.ts` makes for the opening line.
 *
 * To add a role: add an entry to `ROLES`, then give a case `role: '<id>'` and
 * register it in `CASES`. A role with no cases yet is still listed, marked
 * as not ready, so the picker shows where the product is going without
 * opening onto an empty room.
 */
export type RoleDefinition = {
  id: RoleId;
  /** The button: "מטפל", "מורה". */
  label: string;
  /** One line under the label: what practising this role is about. */
  blurb: string;
  /** Heading over the list of cases for this role. */
  pickerTitle: string;
  /** What one meeting is called, in the singular: "פגישה", "מפגש". */
  sessionNoun: string;
  /** The same, plural, for counts: "פגישות", "מפגשים". Hebrew plurals are not derivable. */
  sessionNounPlural: string;
  /** Back-link from a run to the list. */
  backToList: string;
  /** Heading over the observation panel during a scene. */
  observeTitle: string;
  /**
   * Heading on the closing screen when the other person walked away. About
   * them, so written in both genders: a masculine-only line here was correct
   * only while the one arc case was a man.
   */
  dropoutTitle: { m: string; f: string };
  /** Heading on the closing screen when every meeting was held. */
  completedTitle: string;
  /**
   * The line under the draw button: what pressing it gets you.
   *
   * The draw is the same in every room, and who is in the room is not:
   * "מטופל אקראי" in a classroom is wrong, and so is a group called a
   * person. It also has to say the second half out loud, that you will not
   * know who it is until you are in front of them, because that is the
   * point of the button rather than a side effect of it.
   */
  drawNote: string;
  /**
   * The line under the list heading, by how many cases there are. Absent
   * means the therapist's waiting-room sentences (`caseCountLine`), which
   * say "אנשים מחכים" and are wrong in a classroom. Absent counts fall back
   * to `other`, which must not mention a number: Hebrew numbers agree in
   * gender, so a count cannot be interpolated.
   */
  countLines?: { byCount: Record<number, string>; other: string };
};

export const THERAPIST_ROLE: RoleId = 'therapist';

/** Back-link from any role's list to the role screen. */
export const BACK_TO_ROLES = '← לבחירת תפקיד';

export const ROLES: readonly RoleDefinition[] = [
  {
    id: 'therapist',
    label: 'מטפל',
    blurb: 'פגישות טיפול והערכה. תזמון, ברית טיפולית, ומה עושים עם מה ששומעים.',
    pickerTitle: 'מי מחכה',
    sessionNoun: 'פגישה',
    sessionNounPlural: 'פגישות',
    backToList: '← לרשימת המקרים',
    observeTitle: 'מה אתה רואה',
    dropoutTitle: { m: 'הוא הפסיק להגיע', f: 'היא הפסיקה להגיע' },
    completedTitle: 'סוף הקשת',
    drawNote: 'אדם אקראי מהרשימה. מי זה, תדע כשתשב מולו.',
  },
  {
    id: 'teacher',
    label: 'מורה',
    blurb: 'תלמיד שמתנתק, מתוסכל או מפריע. מה עושים ברגע, ומה עושים אחריו.',
    pickerTitle: 'מי בכיתה שלך',
    sessionNoun: 'מפגש',
    sessionNounPlural: 'מפגשים',
    backToList: '← לרשימת התלמידים',
    observeTitle: 'מה אתה רואה',
    dropoutTitle: { m: 'הוא נסגר', f: 'היא נסגרה' },
    completedTitle: 'סוף התרחיש',
    drawNote: 'תלמיד אקראי מהכיתה. מי זה, תדע כשהשיעור מתחיל.',
    countLines: {
      byCount: { 1: 'תלמיד אחד. השיעור מתחיל בעוד דקה.' },
      other: 'בחר עם מי להתחיל.',
    },
  },
  {
    id: 'coach',
    label: 'מאמן',
    blurb: 'מתאמן שתקוע מול מטרה שהוא עצמו בחר. אחריות בלי לקחת אותה ממנו.',
    pickerTitle: 'מי מתאמן אצלך',
    sessionNoun: 'מפגש',
    sessionNounPlural: 'מפגשים',
    backToList: '← לרשימת המתאמנים',
    observeTitle: 'מה אתה רואה',
    dropoutTitle: { m: 'הוא הפסיק להגיע', f: 'היא הפסיקה להגיע' },
    completedTitle: 'סוף התהליך',
    drawNote: 'מתאמן אקראי. מי זה, תדע כשהוא נכנס.',
  },
  {
    id: 'facilitator',
    label: 'מנחה',
    blurb: 'קבוצה עם מתח שאף אחד לא אומר בקול. להחזיק את החדר בלי להשתלט עליו.',
    pickerTitle: 'מי בקבוצה',
    sessionNoun: 'מפגש',
    sessionNounPlural: 'מפגשים',
    backToList: '← לרשימת הקבוצות',
    observeTitle: 'מה אתה רואה בחדר',
    dropoutTitle: { m: 'הקבוצה התפרקה', f: 'הקבוצה התפרקה' },
    completedTitle: 'סוף התהליך',
    drawNote: 'קבוצה אקראית. מה יש בה, תדע בחדר.',
  },
];

/** A case without a role is a therapist's: every case written before roles. */
export function roleOf(c: PatientCase): RoleId {
  return c.role ?? THERAPIST_ROLE;
}

export function getRole(id: RoleId): RoleDefinition {
  const found = ROLES.find((r) => r.id === id);
  if (!found) throw new Error(`unknown role: ${id}`);
  return found;
}

/** The role a case belongs to, falling back to the therapist's for an unknown id. */
export function roleForCase(c: PatientCase): RoleDefinition {
  return ROLES.find((r) => r.id === roleOf(c)) ?? getRole(THERAPIST_ROLE);
}

/**
 * The cases for one role, in registry order.
 *
 * Takes the roster rather than importing `CASES`, so it stays a pure function
 * that tests can hand any list, and so this file does not import the barrel
 * that imports it.
 */
export function casesForRole(cases: Record<string, PatientCase>, role: RoleId): PatientCase[] {
  return Object.values(cases).filter((c) => roleOf(c) === role);
}

/** Whether a role has anything to play yet. */
export function roleReady(cases: Record<string, PatientCase>, role: RoleId): boolean {
  return casesForRole(cases, role).length > 0;
}

/**
 * The draw button's label, in the role's word for a meeting.
 *
 * Derived rather than a fifth string in every entry, because this one is
 * derivable without a Hebrew trap: the infinitive does not agree with the
 * noun that follows it, so "להתחיל" + the role's singular is correct for
 * פגישה and for מפגש alike. The sentence under the button is not derivable,
 * which is why `drawNote` is written out per role.
 */
export function roleDrawLabel(role: RoleDefinition): string {
  return `להתחיל ${role.sessionNoun}`;
}

/** The sentence under a role's list heading. */
export function roleCountLine(role: RoleDefinition, count: number): string {
  if (!role.countLines) return caseCountLine(count);
  return role.countLines.byCount[count] ?? role.countLines.other;
}
