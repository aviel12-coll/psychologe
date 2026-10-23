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

type Band = { when: (v: Vitals) => boolean; signal: Signal };

const BANDS: Band[] = [
  // alliance
  { when: (v) => v.alliance <= 20, signal: { channel: 'frame', text: 'בודק את השעון. מעיל עדיין עליו.' } },
  { when: (v) => v.alliance > 20 && v.alliance <= 45, signal: { channel: 'body', text: 'יושב בקצה הכיסא, מסיט מבט.' } },
  { when: (v) => v.alliance > 45 && v.alliance <= 70, signal: { channel: 'body', text: 'נינוח יחסית, לפעמים פוגש את המבט שלך.' } },
  { when: (v) => v.alliance > 70, signal: { channel: 'body', text: 'נשען קדימה. מחכה לראות מה תגיד.' } },

  // distress
  { when: (v) => v.distress >= 75, signal: { channel: 'voice', text: 'הקול נסדק. נושם רדוד ומהר.' } },
  { when: (v) => v.distress >= 50 && v.distress < 75, signal: { channel: 'body', text: 'מסובב את הטבעת סביב האצבע בלי הפסקה.' } },
  { when: (v) => v.distress < 25, signal: { channel: 'voice', text: 'מדבר בטון שטוח, כמעט משועמם.' } },

  // defenses
  { when: (v) => v.defenses >= 70, signal: { channel: 'content', text: 'תשובות של שתיים-שלוש מילים. "בסדר." "לא יודע."' } },
  { when: (v) => v.defenses >= 45 && v.defenses < 70, signal: { channel: 'content', text: 'עונה לשאלה אחרת מזו ששאלת.' } },
  { when: (v) => v.defenses < 25, signal: { channel: 'content', text: 'מדבר בלי לסנן. דברים נשפכים.' } },

  // insight
  { when: (v) => v.insight >= 70, signal: { channel: 'content', text: 'עוצר באמצע משפט. "רגע — אני עושה את זה שוב, נכון?"' } },
  { when: (v) => v.insight >= 45 && v.insight < 70, signal: { channel: 'content', text: 'מתאר את הדפוס, אבל כאילו הוא קורה למישהו אחר.' } },
];

export function readSignals(state: GameState): Signal[] {
  return BANDS.filter((b) => b.when(state.vitals)).map((b) => b.signal);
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
