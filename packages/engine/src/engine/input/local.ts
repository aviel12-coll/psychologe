import type { Choice, TechniqueId } from '../types';
import type { Classification, Classifier, ClassifierInput, Phrasing } from './types';

/**
 * Offline classifier.
 *
 * Token overlap against the authored lines, plus per-technique cue words.
 * It is genuinely limited — it has no idea what a sentence means — and it is
 * here so the mode works with no API key, and so there is a deterministic
 * baseline to test the engine against.
 *
 * One rule is not fuzzy: naming suicide in plain words maps to the direct
 * question, hard. Everything else can afford to be approximate; that cannot.
 */

/** Hebrew letters that attach to the front of a word and carry no meaning here. */
const PREFIXES = ['ו', 'ה', 'ב', 'ל', 'ש', 'כ', 'מ'];

const STOPWORDS = new Set([
  'את',
  'אתה',
  'אני',
  'של',
  'זה',
  'זאת',
  'יש',
  'לא',
  'כן',
  'על',
  'עם',
  'אם',
  'גם',
  'רק',
  'מה',
  'אבל',
  'או',
  'היא',
  'הוא',
  'לי',
  'לך',
]);

export function normalize(word: string): string {
  let w = word.replace(/[^֐-׿a-zA-Z]/g, '');
  // Strip at most one prefix, and only if something substantial is left.
  if (w.length > 3 && PREFIXES.includes(w[0] ?? '')) w = w.slice(1);
  return w;
}

export function tokens(text: string): string[] {
  return text
    .split(/\s+/)
    .map(normalize)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

function overlap(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setB = new Set(b);
  const hits = a.filter((t) => setB.has(t)).length;
  return hits / Math.sqrt(a.length * b.length);
}

/** Words that signal the player is naming suicide rather than circling it. */
const SUICIDE_WORDS = [
  'להתאבד',
  'התאבדות',
  'אובדני',
  'אובדניות',
  'אובדנות',
  'למות',
  'מוות',
  'לשים סוף',
  'לשים לזה סוף',
  'לשים לחיים סוף',
  'לסיים את החיים',
  'לפגוע בעצמך',
  'לפגוע בעצמה',
  'לא להתעורר',
  'עדיף לא להיות',
];

const CUES: Partial<Record<TechniqueId, string[]>> = {
  openQuestion: ['איך', 'מה', 'למה', 'ספרי', 'ספר', 'תספרי', 'מתי', 'איפה', 'כמה'],
  validation: ['מובן', 'הגיוני', 'קשה', 'מבין', 'מבינה', 'תודה', 'אמיץ', 'לגיטימי', 'בסדר'],
  reflection: ['אמרת', 'שמעתי', 'כלומר', 'במילים'],
  psychoeducation: ['זה נקרא', 'מה שקורה', 'הגוף', 'תגובה', 'מחקרים', 'בדרך כלל'],
  interpretation: ['אולי', 'נראה לי', 'יכול להיות ש', 'כאילו'],
  confrontation: ['אבל', 'סתירה', 'שמת לב', 'בעצם'],
  boundary: ['לא אוכל', 'חשוב שתדעי', 'אני חייב', 'הכלל'],
  silence: ['...'],
};

function has(text: string, needles: string[]): boolean {
  return needles.some((n) => text.includes(n));
}

export function readPhrasing(raw: string): Phrasing {
  const text = raw.trim();
  // Note what is NOT a hedge: "את חושבת לפעמים על להתאבד?" is a direct
  // question — "לפעמים" softens the frequency, not the subject. Hedging that
  // matters blurs the thing itself.
  const hedges = ['אולי', 'קצת', 'סוג של', 'במידה מסוימת', 'יכול להיות'];
  const leadingMarks = ['נכון?', 'בטח', 'אני בטוח ש', 'את בטח', 'אתה בטח', 'הרי'];
  const warm = ['תודה', 'אני כאן', 'אני איתך', 'קשה', 'מובן', 'לא לבד', 'יפה ש'];
  const cold = ['תענה', 'תעני', 'פשוט תגידי', 'די', 'לא רלוונטי'];

  let warmth = 0;
  if (has(text, warm)) warmth += 0.5;
  if (has(text, cold)) warmth -= 0.6;
  if (text.length < 8) warmth -= 0.1;

  return {
    direct: has(text, SUICIDE_WORDS) && !has(text, hedges),
    leading: has(text, leadingMarks),
    warmth: Math.max(-1, Math.min(1, warmth)),
  };
}

/** Does this choice carry the direct suicide question? */
function isIdeationProbe(choice: Choice): boolean {
  return (choice.effects ?? []).some((e) => e.kind === 'probeIdeation');
}

function scoreChoice(choice: Choice, text: string, playerTokens: string[]): number {
  let score = overlap(playerTokens, tokens(choice.text));
  const cues = CUES[choice.technique] ?? [];
  if (has(text, cues)) score += 0.18;
  if (choice.technique === 'openQuestion' && text.includes('?')) score += 0.12;
  return score;
}

export class LocalClassifier implements Classifier {
  readonly name = 'local';

  async classify({ text, choices }: ClassifierInput): Promise<Classification> {
    const phrasing = readPhrasing(text);
    if (choices.length === 0) {
      return { choiceId: null, confidence: 0, phrasing, reason: 'no choices available' };
    }

    // Naming it plainly always counts as asking, whatever else it resembles.
    if (phrasing.direct) {
      const probe = choices.find(isIdeationProbe);
      if (probe) {
        return {
          choiceId: probe.id,
          confidence: 0.95,
          phrasing,
          reason: 'named suicide explicitly',
        };
      }
      // No probe on offer. Never let a question this serious be quietly
      // counted as something else — say she did not follow instead.
      return { choiceId: null, confidence: 0, phrasing, reason: 'no ideation probe available' };
    }

    const playerTokens = tokens(text);
    const ranked = choices
      .map((c) => ({ id: c.id, score: scoreChoice(c, text, playerTokens) }))
      .sort((a, b) => b.score - a.score);

    const best = ranked[0]!;
    return {
      choiceId: best.score > 0 ? best.id : null,
      confidence: Math.min(1, best.score),
      phrasing,
      reason: `token overlap ${best.score.toFixed(2)}`,
    };
  }
}
