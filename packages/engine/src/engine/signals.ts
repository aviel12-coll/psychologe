import type { GameState, SummaryLineId, Vitals } from './types';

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
  /**
   * How the patient is sitting, when this observation is about that.
   *
   * Present only on the bands that describe a posture. It exists so the
   * apps can *draw* the observation instead of only printing it, and it
   * lives on the band rather than being recomputed from `alliance` for one
   * reason: a second copy of these thresholds somewhere in a UI could drift
   * out of step with the sentence, and the figure would then be sitting one
   * way while the line underneath it said another. Same fact, one source.
   */
  posture?: Posture;
};

/**
 * The postures a patient can be drawn in.
 *
 * Named for what the body is doing rather than for the number behind it,
 * because the drawing has no business knowing there is a number. They are
 * exhaustive over `alliance`: every value falls in exactly one band below,
 * so a patient always has a posture.
 */
export type Posture = 'leaving' | 'edge' | 'settled' | 'forward';

/**
 * Hebrew has no neutral third person, so every observation has to be written
 * twice. Cheaper than the alternative, which is a patient the game keeps
 * misgendering.
 */
export type Voice = 'm' | 'f';

type Band = {
  when: (v: Vitals) => boolean;
  channel: Signal['channel'];
  posture?: Posture;
  m: string;
  f: string;
};

const BANDS: Band[] = [
  // alliance
  {
    when: (v) => v.alliance <= 20,
    channel: 'frame',
    posture: 'leaving',
    m: 'בודק את השעון. מעיל עדיין עליו.',
    f: 'בודקת את השעון. מעיל עדיין עליה.',
  },
  {
    when: (v) => v.alliance > 20 && v.alliance <= 45,
    channel: 'body',
    posture: 'edge',
    m: 'יושב בקצה הכיסא, מסיט מבט.',
    f: 'יושבת בקצה הכיסא, מסיטה מבט.',
  },
  {
    when: (v) => v.alliance > 45 && v.alliance <= 70,
    channel: 'body',
    posture: 'settled',
    m: 'נינוח יחסית, לפעמים פוגש את המבט שלך.',
    f: 'נינוחה יחסית, לפעמים פוגשת את המבט שלך.',
  },
  {
    when: (v) => v.alliance > 70,
    channel: 'body',
    posture: 'forward',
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
    ...(b.posture ? { posture: b.posture } : {}),
  }));
}

/**
 * How to draw the patient.
 *
 * Reads the same `BANDS` the sentences come from, so the figure and the
 * line underneath it are the same fact rather than two computations that
 * happen to agree today. A UI that derived a posture from `alliance` on
 * its own would be a second copy of these thresholds, and the failure mode
 * is silent: the figure leaning forward over a line saying he is checking
 * his watch.
 *
 * The alliance bands are exhaustive, so a posture is always found. The
 * fallback is for the case that is unreachable today and would otherwise
 * be a crash later, and it is the opening posture of all three authored
 * cases.
 */
export function postureFor(vitals: Vitals): Posture {
  return BANDS.find((b) => b.posture && b.when(vitals))?.posture ?? 'edge';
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
export function summarize(
  before: Vitals,
  after: Vitals,
  voice: Voice = 'm',
  lines: Partial<Record<SummaryLineId, string>> = {},
): string[] {
  const notes: string[] = [];
  const d = (k: keyof Vitals) => after[k] - before[k];
  // A case's own line wins; otherwise the default in the patient's gender.
  const say = (id: SummaryLineId, m: string, f: string) =>
    notes.push(lines[id] ?? (voice === 'f' ? f : m));

  if (d('alliance') >= 8) {
    say('opened', 'הוא יצא מהחדר פחות לבד משנכנס.', 'היא יצאה מהחדר פחות לבד משנכנסה.');
  }
  if (d('alliance') <= -8) {
    say('ruptured', 'משהו נסדק בקשר. הוא נסגר לקראת הסוף.', 'משהו נסדק בקשר. היא נסגרה לקראת הסוף.');
  }
  if (d('insight') >= 10) {
    say('insight', 'נגעת במשהו. הוא ראה את זה.', 'נגעת במשהו. היא ראתה את זה.');
  }
  // Not inflected: it describes the hour, not the patient.
  if (d('insight') <= 0 && d('alliance') > 0) {
    say('pleasantNothing', 'פגישה נעימה. לא קרה בה כלום.', 'פגישה נעימה. לא קרה בה כלום.');
  }
  if (d('defenses') >= 12) {
    say('guarded', 'הוא מגונן יותר מבתחילת הפגישה.', 'היא מגוננת יותר מבתחילת הפגישה.');
  }
  if (after.distress >= 75) {
    say(
      'overwhelmed',
      'הוא יוצא כשהוא מוצף. זה ילווה אותו השבוע.',
      'היא יוצאת כשהיא מוצפת. זה ילווה אותה השבוע.',
    );
  }

  return notes.length ? notes : [lines.quiet ?? 'פגישה שקטה.'];
}
