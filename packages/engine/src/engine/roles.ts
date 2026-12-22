import type { Lang, Localized } from '../i18n/lang';
import { t } from '../i18n/lang';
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
  you: Localized;
  /** What the other person is, in the singular. */
  them: Localized;
  /** The hour itself. */
  meeting: Localized;
  /** Its plural, because neither language forms one by appending. */
  meetings: Localized;
  /**
   * The grammatical gender of the Hebrew `meeting`, because Hebrew ordinals
   * agree with their noun: פגישה is feminine and שיעור and מפגש are
   * masculine, so "the third one" is three different words depending on the
   * room. English has no such problem and ignores this. See `meetingOrdinal`.
   */
  meetingGender: 'm' | 'f';
  /** The front of the card: what this job is, in one line. */
  blurb: Localized;
  /**
   * The moves this role may play.
   *
   * A case is held to this by `validateCase`: a lesson that offered an
   * interpretation would be offering a move its own job does not have, and
   * nothing else in the engine would have noticed.
   */
  techniques: TechniqueId[];
  /**
   * What an ending that nobody wanted actually means, in this room.
   *
   * The therapist version is the point of the whole review screen and it
   * does not transfer: "a patient leaving is an outcome, not a failure" is
   * a true statement about therapy and a strange one about a lesson.
   */
  ended: Localized;
  /**
   * What running out of turns costs, in this room, for a person addressed
   * as masculine and as feminine. Said on the first hour only; see
   * `turnsLine`. English carries the split too, because the pronoun is the
   * whole point of the sentence.
   */
  stake: { m: Localized; f: Localized };
};

/** Listening is listening. These five belong to every job here. */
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
    you: { he: 'מטפל', en: 'therapist' },
    them: { he: 'מטופל', en: 'patient' },
    meeting: { he: 'פגישה', en: 'session' },
    meetings: { he: 'פגישות', en: 'sessions' },
    meetingGender: 'f',
    blurb: {
      he: 'אדם נכנס לחדר. אתה לא יודע עדיין מה הוא בא להגיד.',
      en: 'Someone walks in. You do not yet know what they came to say.',
    },
    techniques: [...SHARED_TECHNIQUES, 'psychoeducation', 'interpretation', 'confrontation'],
    ended: {
      he:
        'עזיבה היא תוצאה, לא כישלון. היא אומרת משהו נכון על השעות האלה, ' +
        'וגם מטפלים מנוסים פוגשים אותה.',
      en:
        'Someone leaving is an outcome, not a failure. It says something true ' +
        'about these hours, and experienced therapists meet it too.',
    },
    stake: {
      m: {
        he: 'אם הוא לא ירגיש בטוח עד אז, הוא לא יחזור.',
        en: 'If he does not feel safe by then, he will not come back.',
      },
      f: {
        he: 'אם היא לא תרגיש בטוחה עד אז, היא לא תחזור.',
        en: 'If she does not feel safe by then, she will not come back.',
      },
    },
  },

  teacher: {
    id: 'teacher',
    you: { he: 'מורה', en: 'teacher' },
    them: { he: 'תלמיד', en: 'student' },
    meeting: { he: 'שיעור', en: 'lesson' },
    meetings: { he: 'שיעורים', en: 'lessons' },
    meetingGender: 'm',
    blurb: {
      he: 'תלמיד נשאר אחרי השיעור. הוא טועה, ואתה עוד לא יודע במה.',
      en: 'A student stayed behind. He has something wrong, and you do not yet know what.',
    },
    techniques: [
      ...SHARED_TECHNIQUES,
      'elicit',
      'probeReasoning',
      'revoice',
      'scaffold',
      'checkUnderstanding',
    ],
    ended: {
      he:
        'תלמיד שמפסיק לבוא לשיעורי העזר לא בהכרח ויתר עליך. לרוב הוא ויתר ' +
        'על עצמו, וזה קורה לפני שהוא יוצא מהחדר.',
      en:
        'A student who stops coming has not usually given up on you. He has ' +
        'given up on himself, and that happens before he leaves the room.',
    },
    stake: {
      m: {
        he: 'אם הוא יצא מכאן בלי להבין, הוא יפסיק לנסות.',
        en: 'If he walks out of here without understanding, he will stop trying.',
      },
      f: {
        he: 'אם היא תצא מכאן בלי להבין, היא תפסיק לנסות.',
        en: 'If she walks out of here without understanding, she will stop trying.',
      },
    },
  },

  coach: {
    id: 'coach',
    you: { he: 'מאמן', en: 'coach' },
    them: { he: 'מתאמן', en: 'client' },
    meeting: { he: 'מפגש', en: 'session' },
    meetings: { he: 'מפגשים', en: 'sessions' },
    meetingGender: 'm',
    blurb: {
      he: 'מישהו שיודע מה הוא רוצה, ולא עושה את זה. השאלה היא למה.',
      en: 'Someone who knows what they want and is not doing it. The question is why.',
    },
    techniques: [...SHARED_TECHNIQUES, 'goalFrame', 'challenge', 'commitment'],
    ended: {
      he:
        'אימון שנפסק באמצע הוא לרוב סימן שהמפגשים הפכו לשיחה נעימה בלי ' +
        'מחויבות. זה נוח לשני הצדדים, ולכן קשה לראות את זה מבפנים.',
      en:
        'Coaching that stops partway usually means the sessions had become a ' +
        'pleasant conversation with nothing riding on it. That suits both ' +
        'sides, which is why it is hard to see from the inside.',
    },
    stake: {
      m: {
        he: 'אם הוא יצא בלי צעד אחד שהוא לקח על עצמו, המפגש לא קרה.',
        en: 'If he leaves without one step he has taken on, the session did not happen.',
      },
      f: {
        he: 'אם היא תצא בלי צעד אחד שהיא לקחה על עצמה, המפגש לא קרה.',
        en: 'If she leaves without one step she has taken on, the session did not happen.',
      },
    },
  },

  facilitator: {
    id: 'facilitator',
    you: { he: 'מנחה', en: 'facilitator' },
    them: { he: 'משתתף', en: 'participant' },
    meeting: { he: 'מפגש', en: 'session' },
    meetings: { he: 'מפגשים', en: 'sessions' },
    meetingGender: 'm',
    blurb: {
      he: 'בחדר יש יותר מקול אחד, ואחד מהם תופס את כולו.',
      en: 'There is more than one voice in the room, and one of them is taking all of it.',
    },
    techniques: [...SHARED_TECHNIQUES, 'invite', 'surfaceConflict', 'structure', 'commonGround'],
    ended: {
      he:
        'משתתף שנשר מקבוצה כמעט תמיד שתק לפני שהוא הלך. השתיקה היא מה ' +
        'שאפשר היה לראות, ולא העזיבה.',
      en:
        'A participant who drops out of a group almost always went quiet first. ' +
        'The silence is the part you could have seen; the leaving is not.',
    },
    stake: {
      m: {
        he: 'אם הוא ייצא מרגיש שדרסו אותו, הוא לא ידבר במפגש הבא.',
        en: 'If he leaves feeling steamrolled, he will not speak at the next session.',
      },
      f: {
        he: 'אם היא תצא מרגישה שדרסו אותה, היא לא תדבר במפגש הבא.',
        en: 'If she leaves feeling steamrolled, she will not speak at the next session.',
      },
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
   "הפגישה השלישית" is a sentence. Two tables, because the Hebrew ordinal
   agrees with the noun and the four roles do not share one. English needs
   only the one. */
const ORDINAL_HE_F = ['הראשונה', 'השנייה', 'השלישית', 'הרביעית', 'החמישית', 'השישית'];
const ORDINAL_HE_M = ['הראשון', 'השני', 'השלישי', 'הרביעי', 'החמישי', 'השישי'];
const ORDINAL_EN = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];

/**
 * "הפגישה השלישית", or "השיעור השלישי", or "the third session".
 * Indexed 0-based, as `SessionRecord` is.
 */
export function meetingOrdinal(role: RoleProfile, index: number, lang: Lang): string {
  const noun = t(role.meeting, lang);
  if (lang === 'en') {
    const word = ORDINAL_EN[index];
    return word ? `the ${word} ${noun}` : `${noun} ${index + 1}`;
  }
  const table = role.meetingGender === 'f' ? ORDINAL_HE_F : ORDINAL_HE_M;
  const word = table[index];
  return word ? `ה${noun} ${word}` : `${noun} מספר ${index + 1}`;
}
