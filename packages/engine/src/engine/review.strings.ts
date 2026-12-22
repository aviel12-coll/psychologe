import type { Localized } from '../i18n/lang';
import { t } from '../i18n/lang';
import type { RoleProfile } from './roles';

/** A line that names the person, so Hebrew inflects it and English needs a pronoun. */
export type Gendered = { m: Localized; f: Localized };

/**
 * The closing account, in both languages.
 *
 * Split from `review.ts` for the same reason `signals.strings.ts` was: the
 * logic in there decides *which* of these to say, which is the interesting
 * part and the part that gets argued about. This is the wording.
 *
 * Several of these are templates with a slot, because the sentence has an
 * ordinal or a count in it and the two languages put it in different
 * places. They are functions rather than strings with `{0}` in them, so
 * that a missing argument is a type error instead of a screen reading
 * "stopped coming after {0}".
 */

export const ARRIVAL_LINES = {
  insightHeld: {
    m: {
      he: 'הוא ראה את הדפוס שלו, והקשר החזיק גם אחרי שראה. זה הדבר הקשה.',
      en: 'He saw his own pattern, and the relationship held afterwards. That is the hard part.',
    },
    f: {
      he: 'היא ראתה את הדפוס שלה, והקשר החזיק גם אחרי שראתה. זה הדבר הקשה.',
      en: 'She saw her own pattern, and the relationship held afterwards. That is the hard part.',
    },
  },
  insightAtCost: {
    m: {
      he:
        'הוא הבין משהו, אבל הקשר שילם על זה. תובנה בלי ברית שתחזיק אותה ' +
        'לא נשארת הרבה זמן.',
      en:
        'He understood something, and the relationship paid for it. Insight ' +
        'with no alliance to hold it does not last long.',
    },
    f: {
      he:
        'היא הבינה משהו, אבל הקשר שילם על זה. תובנה בלי ברית שתחזיק אותה ' +
        'לא נשארת הרבה זמן.',
      en:
        'She understood something, and the relationship paid for it. Insight ' +
        'with no alliance to hold it does not last long.',
    },
  },
  allianceOnly: {
    m: {
      he: 'בנית קשר טוב ולא עשית בו שימוש. הוא סמך עליך, ולא הסתכל על כלום.',
      en: 'You built a good relationship and never used it. He trusted you, and looked at nothing.',
    },
    f: {
      he: 'בנית קשר טוב ולא עשית בו שימוש. היא סמכה עליך, ולא הסתכלה על כלום.',
      en: 'You built a good relationship and never used it. She trusted you, and looked at nothing.',
    },
  },
} satisfies Record<string, Gendered>;

export const REVIEW_LINES = {
  nowhere: {
    he: 'לאורך כל הקשת לא זז כמעט כלום. לא בקשר ולא בהבנה.',
    en: 'Across the whole arc almost nothing moved. Not the relationship, not the understanding.',
  },
  erodedSlowly: {
    he: 'הקשר לא נשבר בבת אחת. הוא נשחק לאורך כל הדרך.',
    en: 'The relationship did not break in one go. It wore down the whole way.',
  },
} satisfies Record<string, Localized>;

/* ------------------------------------------------- the ones with a slot */

export const notBackAfter = (nth: string): Gendered => ({
  m: { he: `הוא לא חזר אחרי ${nth}.`, en: `He did not come back after ${nth}.` },
  f: { he: `היא לא חזרה אחרי ${nth}.`, en: `She did not come back after ${nth}.` },
});

export const stoppedComingAfter = (nth: string): Gendered => ({
  m: { he: `הוא הפסיק להגיע אחרי ${nth}.`, en: `He stopped coming after ${nth}.` },
  f: { he: `היא הפסיקה להגיע אחרי ${nth}.`, en: `She stopped coming after ${nth}.` },
});

export const crackedAt = (nth: string): Localized => ({
  he: `הקשר נסדק ב${nth}, ומשם הוא לא התאושש.`,
  en: `The relationship cracked at ${nth}, and never recovered from it.`,
});

export const stayedToTheEnd = (): Gendered => ({
  m: {
    he: 'הוא נשאר עד הסוף, ויצא בדלת ולא בבריחה.',
    en: 'He stayed to the end, and walked out of the door rather than away from it.',
  },
  f: {
    he: 'היא נשארה עד הסוף, ויצאה בדלת ולא בבריחה.',
    en: 'She stayed to the end, and walked out of the door rather than away from it.',
  },
});

export const cameToAll = (count: number, plural: Localized, lastOne: string): Gendered => ({
  m: {
    he: `הוא הגיע לכל ${count} ה${plural.he}, ויצא מ${lastOne} בדלת ולא בבריחה.`,
    en: `He came to all ${count} ${plural.en}, and walked out of the last one by the door rather than away from it.`,
  },
  f: {
    he: `היא הגיעה לכל ${count} ה${plural.he}, ויצאה מ${lastOne} בדלת ולא בבריחה.`,
    en: `She came to all ${count} ${plural.en}, and walked out of the last one by the door rather than away from it.`,
  },
});

export const stoppedMidArc = (held: number, planned: number): Localized => ({
  he: `הקשת נעצרה באמצע: ${held} מתוך ${planned}. התיק נשאר פתוח.`,
  en: `The arc stopped partway: ${held} of ${planned}. The file is still open.`,
});

export const openedAt = (nth: string, hebrewIsFeminine: boolean): Gendered => {
  const demonstrative = hebrewIsFeminine ? 'היא זו' : 'הוא זה';
  return {
    m: {
      he: `${nth} ${demonstrative} שבה הוא נפתח.`,
      en: `${nth} is the one where he opened up.`,
    },
    f: {
      he: `${nth} ${demonstrative} שבה היא נפתחה.`,
      en: `${nth} is the one where she opened up.`,
    },
  };
};

/**
 * "Nineteen turns across four sessions."
 *
 * Both nouns need a singular, and Hebrew will not take a digit in front of
 * one: "1 פגישות" is not a near miss, it is not Hebrew. So the count of
 * one is spelled as a word on both sides of the sentence, which is also
 * how the rest of this module writes a one.
 *
 * The role supplies both forms of its own noun, so a teacher's arc counts
 * lessons and a facilitator's counts meetings.
 */
export function spentLine(turns: number, sessions: number, role: RoleProfile): Localized {
  const he = {
    turns: turns === 1 ? 'פנייה אחת' : `${turns} פניות`,
    // "אחת" for פגישה, "אחד" for שיעור and מפגש: the number agrees with
    // the noun, and the role is the only thing that knows which it is.
    sessions:
      sessions === 1
        ? `${t(role.meeting, 'he')} ${role.meetingGender === 'f' ? 'אחת' : 'אחד'}`
        : `${sessions} ${t(role.meetings, 'he')}`,
  };
  const en = {
    turns: turns === 1 ? 'One turn' : `${turns} turns`,
    sessions: `${sessions} ${t(sessions === 1 ? role.meeting : role.meetings, 'en')}`,
  };
  return {
    he: `${he.turns} לאורך ${he.sessions}.`,
    en: `${en.turns} across ${en.sessions}.`,
  };
}
