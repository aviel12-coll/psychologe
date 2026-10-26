import type { GameState, Vitals } from './types';

/**
 * The fog of war.
 *
 * The player must never see the vitals. They see behaviour and infer state —
 * learning to read a person is the actual skill the game teaches. Every
 * number in `Vitals` must have an observable channel here, or it is invisible
 * and therefore unfair to balance around.
 */
export type Signal = {
  channel: 'body' | 'voice' | 'content' | 'frame';
  text: string;
};

/**
 * Hebrew has no neutral third person, so every observation has to be written
 * twice. Cheaper than the alternative, which is a patient the game keeps
 * misgendering.
 */
export type Voice = 'm' | 'f';

type Band = {
  when: (v: Vitals) => boolean;
  channel: Signal['channel'];
  m: string;
  f: string;
};

const BANDS: Band[] = [
  // alliance
  {
    when: (v) => v.alliance <= 20,
    channel: 'frame',
    m: 'בודק את השעון. מעיל עדיין עליו.',
    f: 'בודקת את השעון. מעיל עדיין עליה.',
  },
  {
    when: (v) => v.alliance > 20 && v.alliance <= 45,
    channel: 'body',
    m: 'יושב בקצה הכיסא, מסיט מבט.',
    f: 'יושבת בקצה הכיסא, מסיטה מבט.',
  },
  {
    when: (v) => v.alliance > 45 && v.alliance <= 70,
    channel: 'body',
    m: 'נינוח יחסית, לפעמים פוגש את המבט שלך.',
    f: 'נינוחה יחסית, לפעמים פוגשת את המבט שלך.',
  },
  {
    when: (v) => v.alliance > 70,
    channel: 'body',
    m: 'נשען קדימה. מחכה לראות מה תגיד.',
    f: 'נשענת קדימה. מחכה לראות מה תגיד.',
  },

  // distress
  {
    when: (v) => v.distress >= 75,
    channel: 'voice',
    m: 'הקול נסדק. נושם רדוד ומהר.',
    f: 'הקול נסדק. נושמת רדוד ומהר.',
  },
  {
    when: (v) => v.distress >= 50 && v.distress < 75,
    channel: 'body',
    m: 'מסובב את הטבעת סביב האצבע בלי הפסקה.',
    f: 'מסובבת את הטבעת סביב האצבע בלי הפסקה.',
  },
  {
    when: (v) => v.distress < 25,
    channel: 'voice',
    m: 'מדבר בטון שטוח, כמעט משועמם.',
    f: 'מדברת בטון שטוח, כמעט משועממת.',
  },

  // defenses
  {
    when: (v) => v.defenses >= 70,
    channel: 'content',
    m: 'תשובות של שתיים-שלוש מילים. "בסדר." "לא יודע."',
    f: 'תשובות של שתיים-שלוש מילים. "בסדר." "לא יודעת."',
  },
  {
    when: (v) => v.defenses >= 45 && v.defenses < 70,
    channel: 'content',
    m: 'עונה לשאלה אחרת מזו ששאלת.',
    f: 'עונה לשאלה אחרת מזו ששאלת.',
  },
  {
    when: (v) => v.defenses < 25,
    channel: 'content',
    m: 'מדבר בלי לסנן. דברים נשפכים.',
    f: 'מדברת בלי לסנן. דברים נשפכים.',
  },

  // insight
  {
    when: (v) => v.insight >= 70,
    channel: 'content',
    m: 'עוצר באמצע משפט. "רגע — אני עושה את זה שוב, נכון?"',
    f: 'עוצרת באמצע משפט. "רגע — אני עושה את זה שוב, נכון?"',
  },
  {
    when: (v) => v.insight >= 45 && v.insight < 70,
    channel: 'content',
    m: 'מתאר את הדפוס, אבל כאילו הוא קורה למישהו אחר.',
    f: 'מתארת את הדפוס, אבל כאילו הוא קורה למישהי אחרת.',
  },
];

export function readSignals(state: GameState, voice: Voice = 'm'): Signal[] {
  return BANDS.filter((b) => b.when(state.vitals)).map((b) => ({
    channel: b.channel,
    text: b[voice],
  }));
}

/** One-line gist for the session summary. */
export function summarize(before: Vitals, after: Vitals): string[] {
  const notes: string[] = [];
  const d = (k: keyof Vitals) => after[k] - before[k];

  if (d('alliance') >= 8) notes.push('הוא יצא מהחדר פחות לבד משנכנס.');
  if (d('alliance') <= -8) notes.push('משהו נסדק בקשר. הוא נסגר לקראת הסוף.');
  if (d('insight') >= 10) notes.push('נגעת במשהו. הוא ראה את זה.');
  if (d('insight') <= 0 && d('alliance') > 0) notes.push('פגישה נעימה. לא קרה בה כלום.');
  if (d('defenses') >= 12) notes.push('הוא מגונן יותר מבתחילת הפגישה.');
  if (after.distress >= 75) notes.push('הוא יוצא כשהוא מוצף. זה ילווה אותו השבוע.');

  return notes.length ? notes : ['פגישה שקטה.'];
}
