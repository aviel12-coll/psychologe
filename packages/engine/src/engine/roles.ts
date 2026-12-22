import type { Role, TechniqueId } from './types';

/**
 * Four jobs, one engine.
 *
 * The model underneath does not change between a therapy hour and a maths
 * lesson, and that claim is the reason this file is small. Four numbers:
 * how much the person trusts you, how much pressure they are under, how
 * much they have worked out, and how closed they are. A student who has
 * decided you think they are stupid is the same shape as a patient who has
 * decided you are judging them, and both of them answer in two words.
 *
 * What does change is three things, and this file is all three:
 *
 *  1. **The vocabulary.** You are not a therapist in a classroom, and the
 *     person opposite is not a patient. Every screen and the server's
 *     prompt ask this file what to call the two of them.
 *  2. **The moves.** Half of them are shared, because listening is
 *     listening: a reflection, an open question, a silence and a boundary
 *     belong to all four. The rest are the craft, and the craft is what
 *     makes a teacher a teacher.
 *  3. **What the ending says.** A patient who stops coming is not a student
 *     who stops trying, and the sentence has to be written for the room it
 *     is in.
 *
 * What deliberately does not change is `readPose` and `readSignals`. Those
 * describe a body in a chair, and a body is a body. If a role ever needs
 * its own observations, it will be because somebody found a sentence that
 * is wrong for it, and that is the moment to split them, not before.
 *
 * ## The vitals keep their names
 *
 * `insight` is understanding in a lesson and clarity in a coaching hour;
 * `distress` is pressure; `defenses` is guardedness. The fields are not
 * renamed per role, because the player never sees a vital: the fog of war
 * is the product, and `signals.ts` is the only thing that reads them out.
 * Four names in the source code against four sets of synonyms across four
 * roles is a worse trade than one name that is slightly wrong in three
 * rooms.
 */

export type RoleProfile = {
  id: Role;
  /** What the player is, when a screen has to say it. */
  you: string;
  /** What the other person is, in the singular. */
  them: string;
  /** The hour itself. */
  meeting: string;
  /** Its plural, because Hebrew does not form one by appending to the singular. */
  meetings: string;
  /**
   * The grammatical gender of `meeting`, because Hebrew ordinals agree with
   * their noun: פגישה is feminine and שיעור and מפגש are masculine, so "the
   * third one" is three different words depending on the room. The review
   * reads this; see `meetingOrdinal`.
   */
  meetingGender: 'm' | 'f';
  /**
   * What an ending that nobody wanted actually means, in this room.
   *
   * The therapist version is the point of the whole review screen and it
   * does not transfer: "a patient leaving is an outcome, not a failure" is
   * a true statement about therapy and a strange one about a lesson.
   */
  ended: string;
  /** The front of the card: what this job is, in one line. */
  blurb: string;
  /**
   * The moves this role may play.
   *
   * A case is held to this by `validateCase`: a lesson that offered an
   * interpretation would be offering a move its own job does not have, and
   * nothing else in the engine would have noticed.
   */
  techniques: TechniqueId[];
  /**
   * What running out of turns costs, in this room, for a patient addressed
   * as masculine and as feminine. Said on the first hour only; see
   * `turnsLine`.
   */
  stake: { m: string; f: string };
};

/** Listening is listening. These four belong to every job here. */
export const SHARED_TECHNIQUES: TechniqueId[] = [
  'reflection',
  'validation',
  'openQuestion',
  'silence',
  'boundary',
];

export const ROLES: Record<Role, RoleProfile> = {
  therapist: {
    id: 'therapist',
    you: 'מטפל',
    them: 'מטופל',
    meeting: 'פגישה',
    meetings: 'פגישות',
    meetingGender: 'f',
    ended:
      'עזיבה היא תוצאה, לא כישלון. היא אומרת משהו נכון על השעות האלה, ' +
      'וגם מטפלים מנוסים פוגשים אותה.',
    blurb: 'אדם נכנס לחדר. אתה לא יודע עדיין מה הוא בא להגיד.',
    techniques: [...SHARED_TECHNIQUES, 'psychoeducation', 'interpretation', 'confrontation'],
    stake: {
      m: 'אם הוא לא ירגיש בטוח עד אז, הוא לא יחזור.',
      f: 'אם היא לא תרגיש בטוחה עד אז, היא לא תחזור.',
    },
  },

  teacher: {
    id: 'teacher',
    you: 'מורה',
    them: 'תלמיד',
    meeting: 'שיעור',
    meetings: 'שיעורים',
    meetingGender: 'm',
    ended:
      'תלמיד שמפסיק לבוא לשיעורי העזר לא בהכרח ויתר עליך. לרוב הוא ויתר ' +
      'על עצמו, וזה קורה לפני שהוא יוצא מהחדר.',
    blurb: 'תלמיד נשאר אחרי השיעור. הוא טועה, ואתה עוד לא יודע במה.',
    techniques: [...SHARED_TECHNIQUES, 'elicit', 'probeReasoning', 'revoice', 'scaffold', 'checkUnderstanding'],
    stake: {
      m: 'אם הוא יצא מכאן בלי להבין, הוא יפסיק לנסות.',
      f: 'אם היא תצא מכאן בלי להבין, היא תפסיק לנסות.',
    },
  },

  coach: {
    id: 'coach',
    you: 'מאמן',
    them: 'מתאמן',
    meeting: 'מפגש',
    meetings: 'מפגשים',
    meetingGender: 'm',
    ended:
      'אימון שנפסק באמצע הוא לרוב סימן שהמפגשים הפכו לשיחה נעימה בלי ' +
      'מחויבות. זה נוח לשני הצדדים, ולכן קשה לראות את זה מבפנים.',
    blurb: 'מישהו שיודע מה הוא רוצה, ולא עושה את זה. השאלה היא למה.',
    techniques: [...SHARED_TECHNIQUES, 'goalFrame', 'challenge', 'commitment'],
    stake: {
      m: 'אם הוא יצא בלי צעד אחד שהוא לקח על עצמו, המפגש לא קרה.',
      f: 'אם היא תצא בלי צעד אחד שהיא לקחה על עצמה, המפגש לא קרה.',
    },
  },

  facilitator: {
    id: 'facilitator',
    you: 'מנחה',
    them: 'משתתף',
    meeting: 'מפגש',
    meetings: 'מפגשים',
    meetingGender: 'm',
    ended:
      'משתתף שנשר מקבוצה כמעט תמיד שתק לפני שהוא הלך. השתיקה היא מה ' +
      'שאפשר היה לראות, ולא העזיבה.',
    blurb: 'בחדר יש יותר מקול אחד, ואחד מהם תופס את כולו.',
    techniques: [...SHARED_TECHNIQUES, 'invite', 'surfaceConflict', 'commonGround'],
    stake: {
      m: 'אם הוא ייצא מרגיש שדרסו אותו, הוא לא ידבר במפגש הבא.',
      f: 'אם היא תצא מרגישה שדרסו אותה, היא לא תדבר במפגש הבא.',
    },
  },
};

export const ROLE_NAMES: Role[] = ['therapist', 'teacher', 'coach', 'facilitator'];

/** The profile for a case, with `therapist` as the default for the three
 *  cases that were written before any of this existed. */
export function roleOf(role: Role | undefined): RoleProfile {
  return ROLES[role ?? 'therapist'];
}

/* Hebrew ordinals, written out rather than interpolated, for the same
   reason `caseCountLine` spells its numbers: "פגישה 3" is a spreadsheet and
   "הפגישה השלישית" is a sentence. Two tables, because the ordinal agrees
   with the noun and the four roles do not share one. */
const ORDINAL_F = ['הראשונה', 'השנייה', 'השלישית', 'הרביעית', 'החמישית', 'השישית'];
const ORDINAL_M = ['הראשון', 'השני', 'השלישי', 'הרביעי', 'החמישי', 'השישי'];

/** "הפגישה השלישית", or "השיעור השלישי". Indexed 0-based, as `SessionRecord` is. */
export function meetingOrdinal(role: RoleProfile, index: number): string {
  const table = role.meetingGender === 'f' ? ORDINAL_F : ORDINAL_M;
  const word = table[index];
  return word ? `${definite(role.meeting)} ${word}` : `${role.meeting} מספר ${index + 1}`;
}

/** `פגישה` -> `הפגישה`. One place, so the review never writes "ה" itself. */
function definite(noun: string): string {
  return `ה${noun}`;
}
