import type { Localized } from '../i18n/lang';
import type { Vitals } from './types';

/**
 * Everything the player is allowed to see, in both languages.
 *
 * Split out of `signals.ts` so that the bands (which numbers produce which
 * channel) sit apart from the sentences (what that looks like in a room).
 * The thresholds are game balance and are argued about in the other file;
 * these are prose and are argued about here.
 *
 * ## Both genders, both languages
 *
 * Hebrew has no neutral third person, so every observation is written twice
 * and the engine picks by the case's `voice`. English mostly does not need
 * that, and the temptation is to write one English string and reuse it.
 * Two of these do need it, because the sentence names the person, and the
 * rest are written as pairs anyway so that nothing here has to remember
 * which kind it is. Where the English is genuinely identical, both fields
 * hold the same sentence, on purpose and visibly.
 *
 * ## The English is not a gloss
 *
 * "מסובב את הטבעת סביב האצבע בלי הפסקה" is six words of plain Hebrew doing
 * one job: naming a thing a body does when it cannot sit still, without
 * telling you what it means. "Turning the ring around his finger, over and
 * over" does the same job. A literal rendering ("rotates the ring around
 * the finger without stopping") describes a machine.
 */

export type BandText = { m: Localized; f: Localized };

export type Band = {
  when: (v: Vitals) => boolean;
  channel: 'body' | 'voice' | 'content' | 'frame';
  text: BandText;
};

export const BANDS: Band[] = [
  /* ---------------------------------------------------------- alliance */
  {
    when: (v) => v.alliance <= 20,
    channel: 'frame',
    text: {
      m: {
        he: 'בודק את השעון. מעיל עדיין עליו.',
        en: 'Checking the clock. Still has his coat on.',
      },
      f: {
        he: 'בודקת את השעון. מעיל עדיין עליה.',
        en: 'Checking the clock. Still has her coat on.',
      },
    },
  },
  {
    when: (v) => v.alliance > 20 && v.alliance <= 45,
    channel: 'body',
    text: {
      m: { he: 'יושב בקצה הכיסא, מסיט מבט.', en: 'On the edge of the chair, eyes sliding away.' },
      f: { he: 'יושבת בקצה הכיסא, מסיטה מבט.', en: 'On the edge of the chair, eyes sliding away.' },
    },
  },
  {
    when: (v) => v.alliance > 45 && v.alliance <= 70,
    channel: 'body',
    text: {
      m: {
        he: 'נינוח יחסית, לפעמים פוגש את המבט שלך.',
        en: 'Fairly settled. Meets your eye now and then.',
      },
      f: {
        he: 'נינוחה יחסית, לפעמים פוגשת את המבט שלך.',
        en: 'Fairly settled. Meets your eye now and then.',
      },
    },
  },
  {
    when: (v) => v.alliance > 70,
    channel: 'body',
    text: {
      m: { he: 'נשען קדימה. מחכה לראות מה תגיד.', en: 'Leaning in. Waiting to hear what you say.' },
      f: { he: 'נשענת קדימה. מחכה לראות מה תגיד.', en: 'Leaning in. Waiting to hear what you say.' },
    },
  },

  /* ---------------------------------------------------------- distress */
  {
    when: (v) => v.distress >= 75,
    channel: 'voice',
    text: {
      m: { he: 'הקול נסדק. נושם רדוד ומהר.', en: 'The voice cracks. Breathing fast and shallow.' },
      f: { he: 'הקול נסדק. נושמת רדוד ומהר.', en: 'The voice cracks. Breathing fast and shallow.' },
    },
  },
  {
    when: (v) => v.distress >= 50 && v.distress < 75,
    channel: 'body',
    text: {
      m: {
        he: 'מסובב את הטבעת סביב האצבע בלי הפסקה.',
        en: 'Turning the ring around his finger, over and over.',
      },
      f: {
        he: 'מסובבת את הטבעת סביב האצבע בלי הפסקה.',
        en: 'Turning the ring around her finger, over and over.',
      },
    },
  },
  {
    when: (v) => v.distress < 25,
    channel: 'voice',
    text: {
      m: { he: 'מדבר בטון שטוח, כמעט משועמם.', en: 'Flat tone. Almost bored.' },
      f: { he: 'מדברת בטון שטוח, כמעט משועממת.', en: 'Flat tone. Almost bored.' },
    },
  },

  /* ---------------------------------------------------------- defenses */
  {
    when: (v) => v.defenses >= 70,
    channel: 'content',
    text: {
      m: {
        he: 'תשובות של שתיים-שלוש מילים. "בסדר." "לא יודע."',
        en: 'Two- and three-word answers. "Fine." "I don\'t know."',
      },
      f: {
        he: 'תשובות של שתיים-שלוש מילים. "בסדר." "לא יודעת."',
        en: 'Two- and three-word answers. "Fine." "I don\'t know."',
      },
    },
  },
  {
    when: (v) => v.defenses >= 45 && v.defenses < 70,
    channel: 'content',
    text: {
      m: {
        he: 'עונה לשאלה אחרת מזו ששאלת.',
        en: 'Answering a different question from the one you asked.',
      },
      f: {
        he: 'עונה לשאלה אחרת מזו ששאלת.',
        en: 'Answering a different question from the one you asked.',
      },
    },
  },
  {
    when: (v) => v.defenses < 25,
    channel: 'content',
    text: {
      m: { he: 'מדבר בלי לסנן. דברים נשפכים.', en: 'Talking unfiltered. Things spilling out.' },
      f: { he: 'מדברת בלי לסנן. דברים נשפכים.', en: 'Talking unfiltered. Things spilling out.' },
    },
  },

  /* ----------------------------------------------------------- insight */
  {
    when: (v) => v.insight >= 70,
    channel: 'content',
    text: {
      m: {
        he: 'עוצר באמצע משפט. "רגע — אני עושה את זה שוב, נכון?"',
        en: 'Stops mid-sentence. "Wait. I\'m doing it again, aren\'t I?"',
      },
      f: {
        he: 'עוצרת באמצע משפט. "רגע — אני עושה את זה שוב, נכון?"',
        en: 'Stops mid-sentence. "Wait. I\'m doing it again, aren\'t I?"',
      },
    },
  },
  {
    when: (v) => v.insight >= 45 && v.insight < 70,
    channel: 'content',
    text: {
      m: {
        he: 'מתאר את הדפוס, אבל כאילו הוא קורה למישהו אחר.',
        en: 'Describes the pattern as though it were happening to someone else.',
      },
      f: {
        he: 'מתארת את הדפוס, אבל כאילו הוא קורה למישהי אחרת.',
        en: 'Describes the pattern as though it were happening to someone else.',
      },
    },
  },
];

/**
 * The one-line gist of an hour. Same pairs, same reasons.
 *
 * `inflected: false` marks the lines that describe the hour rather than the
 * person, which therefore do not change with gender in either language.
 */
export const SUMMARY_LINES = {
  warmed: {
    m: {
      he: 'הוא יצא מהחדר פחות לבד משנכנס.',
      en: 'He left the room less alone than he came in.',
    },
    f: {
      he: 'היא יצאה מהחדר פחות לבד משנכנסה.',
      en: 'She left the room less alone than she came in.',
    },
  },
  cracked: {
    m: {
      he: 'משהו נסדק בקשר. הוא נסגר לקראת הסוף.',
      en: 'Something cracked between you. He closed up towards the end.',
    },
    f: {
      he: 'משהו נסדק בקשר. היא נסגרה לקראת הסוף.',
      en: 'Something cracked between you. She closed up towards the end.',
    },
  },
  landed: {
    m: { he: 'נגעת במשהו. הוא ראה את זה.', en: 'You touched something. He saw it.' },
    f: { he: 'נגעת במשהו. היא ראתה את זה.', en: 'You touched something. She saw it.' },
  },
  guarded: {
    m: {
      he: 'הוא מגונן יותר מבתחילת הפגישה.',
      en: 'He is more guarded than he was at the start.',
    },
    f: {
      he: 'היא מגוננת יותר מבתחילת הפגישה.',
      en: 'She is more guarded than she was at the start.',
    },
  },
  flooded: {
    m: {
      he: 'הוא יוצא כשהוא מוצף. זה ילווה אותו השבוע.',
      en: 'He leaves flooded. It will stay with him all week.',
    },
    f: {
      he: 'היא יוצאת כשהיא מוצפת. זה ילווה אותה השבוע.',
      en: 'She leaves flooded. It will stay with her all week.',
    },
  },
} satisfies Record<string, BandText>;

/** Lines about the hour, not about the person: no gender in either language. */
export const HOUR_LINES = {
  pleasantAndEmpty: {
    he: 'פגישה נעימה. לא קרה בה כלום.',
    en: 'A pleasant hour. Nothing happened in it.',
  },
  quiet: { he: 'פגישה שקטה.', en: 'A quiet hour.' },
} satisfies Record<string, Localized>;

/**
 * The turn counter.
 *
 * Hebrew counts "פנייה" in the feminine and the numbers agree, so this is a
 * table rather than an interpolated digit, for the same reason
 * `caseCountLine` is one. It runs to twenty because the largest budget any
 * shipped session has is the assessment hour's twenty, found by this
 * sentence printing "נותרו 20 פניות" on Noa's opening screen.
 *
 * English has none of that problem and could interpolate, but it uses the
 * same table so that both languages break in the same place if a session
 * ever gets a bigger budget, instead of one of them silently coping.
 */
export const TURNS_LEFT: Record<number, Localized> = {
  0: { he: 'נגמרו הפניות.', en: 'No turns left.' },
  1: { he: 'נותרה פנייה אחת.', en: 'One turn left.' },
  2: { he: 'נותרו שתי פניות.', en: 'Two turns left.' },
  3: { he: 'נותרו שלוש פניות.', en: 'Three turns left.' },
  4: { he: 'נותרו ארבע פניות.', en: 'Four turns left.' },
  5: { he: 'נותרו חמש פניות.', en: 'Five turns left.' },
  6: { he: 'נותרו שש פניות.', en: 'Six turns left.' },
  7: { he: 'נותרו שבע פניות.', en: 'Seven turns left.' },
  8: { he: 'נותרו שמונה פניות.', en: 'Eight turns left.' },
  9: { he: 'נותרו תשע פניות.', en: 'Nine turns left.' },
  10: { he: 'נותרו עשר פניות.', en: 'Ten turns left.' },
  11: { he: 'נותרו אחת עשרה פניות.', en: 'Eleven turns left.' },
  12: { he: 'נותרו שתים עשרה פניות.', en: 'Twelve turns left.' },
  13: { he: 'נותרו שלוש עשרה פניות.', en: 'Thirteen turns left.' },
  14: { he: 'נותרו ארבע עשרה פניות.', en: 'Fourteen turns left.' },
  15: { he: 'נותרו חמש עשרה פניות.', en: 'Fifteen turns left.' },
  16: { he: 'נותרו שש עשרה פניות.', en: 'Sixteen turns left.' },
  17: { he: 'נותרו שבע עשרה פניות.', en: 'Seventeen turns left.' },
  18: { he: 'נותרו שמונה עשרה פניות.', en: 'Eighteen turns left.' },
  19: { he: 'נותרו תשע עשרה פניות.', en: 'Nineteen turns left.' },
  20: { he: 'נותרו עשרים פניות.', en: 'Twenty turns left.' },
};
