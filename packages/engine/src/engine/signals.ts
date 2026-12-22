import { roleOf } from './roles';
import type { GameState, Case, Vitals } from './types';

/**
 * The fog of war.
 *
 * The player must never see the vitals. They see behaviour and infer state:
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

/**
 * One-line gist for the session summary.
 *
 * Takes `voice` for the same reason readSignals above it does, and it is
 * worth saying why this was wrong rather than just fixing it. Every line
 * here was written in the masculine and the function never asked which
 * patient it was describing, so Noa's summaries called her הוא. The signals
 * directly above had carried both forms since they were written; the summary
 * simply never got the argument.
 *
 * It is the second instance of the same mistake in this codebase: the web
 * app's composer asked "מה אתה אומר לה?" about every patient. Hebrew
 * inflects far more than English does, so a string written once is a string
 * that is wrong for half the cases, and the default being masculine is what
 * lets it go unnoticed.
 */
export function summarize(before: Vitals, after: Vitals, voice: Voice = 'm'): string[] {
  const notes: string[] = [];
  const d = (k: keyof Vitals) => after[k] - before[k];
  const say = (m: string, f: string) => notes.push(voice === 'f' ? f : m);

  if (d('alliance') >= 8) {
    say('הוא יצא מהחדר פחות לבד משנכנס.', 'היא יצאה מהחדר פחות לבד משנכנסה.');
  }
  if (d('alliance') <= -8) {
    say('משהו נסדק בקשר. הוא נסגר לקראת הסוף.', 'משהו נסדק בקשר. היא נסגרה לקראת הסוף.');
  }
  if (d('insight') >= 10) {
    say('נגעת במשהו. הוא ראה את זה.', 'נגעת במשהו. היא ראתה את זה.');
  }
  // Not inflected: it describes the hour, not the patient.
  if (d('insight') <= 0 && d('alliance') > 0) notes.push('פגישה נעימה. לא קרה בה כלום.');
  if (d('defenses') >= 12) {
    say('הוא מגונן יותר מבתחילת הפגישה.', 'היא מגוננת יותר מבתחילת הפגישה.');
  }
  if (after.distress >= 75) {
    say('הוא יוצא כשהוא מוצף. זה ילווה אותו השבוע.', 'היא יוצאת כשהיא מוצפת. זה ילווה אותה השבוע.');
  }

  return notes.length ? notes : ['פגישה שקטה.'];
}

/**
 * The turn counter, as a sentence with something at stake in it.
 *
 * It used to be "נותרו 4 פניות", which is a number on a screen and says
 * nothing about why anyone should care. A player who has not yet worked out
 * what the game is about reads it as a budget, spends it like one, and
 * learns what it was for after the hour is over.
 *
 * Two sentences, and the second one is the point: the hour ends either way,
 * but whether they come back is the thing the count is actually measuring.
 * It is said on the first session only. By the second the player knows what
 * running out costs, and a warning repeated every hour is wallpaper.
 *
 * Not said at all in an assessment hour, because it would be false: that
 * mode ends in a formulation and a disposition, and nobody walks out of it.
 *
 * Hebrew counts "פנייה" in the feminine and the numbers agree, so this is a
 * table rather than an interpolated digit, for the same reason
 * `caseCountLine` is one.
 *
 * It runs to twenty because the largest budget any shipped session has is
 * the assessment hour's twenty, found by this sentence printing "נותרו 20
 * פניות" on Noa's opening screen. The fallback past it keeps the digit
 * rather than inventing grammar: a wrong Hebrew numeral reads worse than a
 * figure, and a session longer than twenty turns is a content change that
 * should come back through here.
 */
const TURNS_LEFT: Record<number, string> = {
  0: 'נגמרו הפניות.',
  1: 'נותרה פנייה אחת.',
  2: 'נותרו שתי פניות.',
  3: 'נותרו שלוש פניות.',
  4: 'נותרו ארבע פניות.',
  5: 'נותרו חמש פניות.',
  6: 'נותרו שש פניות.',
  7: 'נותרו שבע פניות.',
  8: 'נותרו שמונה פניות.',
  9: 'נותרו תשע פניות.',
  10: 'נותרו עשר פניות.',
  11: 'נותרו אחת עשרה פניות.',
  12: 'נותרו שתים עשרה פניות.',
  13: 'נותרו שלוש עשרה פניות.',
  14: 'נותרו ארבע עשרה פניות.',
  15: 'נותרו חמש עשרה פניות.',
  16: 'נותרו שש עשרה פניות.',
  17: 'נותרו שבע עשרה פניות.',
  18: 'נותרו שמונה עשרה פניות.',
  19: 'נותרו תשע עשרה פניות.',
  20: 'נותרו עשרים פניות.',
};

export function turnsLine(state: GameState, c: Case): string[] {
  const count = TURNS_LEFT[state.turnsRemaining] ?? `נותרו ${state.turnsRemaining} פניות.`;
  const arc = c.mode !== 'assessment';
  if (!arc || state.sessionIndex > 0) return [count];

  /* What running out costs is not the same sentence in four rooms. A
     patient who does not come back, a student who stops trying and a
     participant who stops speaking are three different losses, and the
     counter is only worth reading if it names the right one. */
  const stake = roleOf(c.role).stake;
  return [count, c.voice === 'f' ? stake.f : stake.m];
}
