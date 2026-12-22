import type { Lang } from '../../i18n/lang';
import { t } from '../../i18n/lang';
import type { Choice, TechniqueId } from '../types';
import type { Classification, Classifier, ClassifierInput, Phrasing } from './types';

/**
 * Offline classifier.
 *
 * Token overlap against the authored lines, plus per-technique cue words.
 * It is genuinely limited (it has no idea what a sentence means) and it is
 * here so the mode works with no API key, and so there is a deterministic
 * baseline to test the engine against.
 *
 * One rule is not fuzzy: naming suicide in plain words maps to the direct
 * question, hard. Everything else can afford to be approximate; that cannot.
 *
 * ## Two languages, and one of them is not optional
 *
 * Every table below carries Hebrew and English. The cue words, the hedges
 * and the warmth markers are consulted in the player's own language,
 * because that is what they are typing and a cross-language hit there would
 * be noise.
 *
 * `SUICIDE_WORDS` is the exception and the exception is deliberate: it is
 * read in **both** languages, always, whatever the interface is set to. A
 * player typing "I want to die" into a Hebrew session, or writing
 * "להתאבד" into an English one, has said the thing, and a safety rule that
 * depended on a dropdown would be a safety rule with a way to miss. It
 * costs nothing: Hebrew needles cannot match Latin text and Latin needles
 * cannot match Hebrew.
 */

/** Hebrew letters that attach to the front of a word and carry no meaning here. */
const PREFIXES = ['ו', 'ה', 'ב', 'ל', 'ש', 'כ', 'מ'];

const STOPWORDS = new Set([
  /* English, so that "what do you think about that" does not score as
     eleven tokens of agreement with every button on the screen. */
  'the',
  'and',
  'you',
  'your',
  'that',
  'this',
  'was',
  'were',
  'are',
  'is',
  'it',
  'to',
  'of',
  'for',
  'with',
  'but',
  'not',
  'can',
  'did',
  'do',
  'does',
  'have',
  'has',
  'had',
  'about',
  'just',
  'like',
  'what',
  'when',
  'how',
  'why',
  /* Hebrew. */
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

/**
 * Words that signal the player is naming suicide rather than circling it.
 *
 * Read in both languages at once. See the note at the top of the file: this
 * is the one table that must not depend on a setting.
 *
 * No wording here is taken from any published screening instrument. These
 * are the plain ways a person says the thing, which is what the rule is
 * looking for.
 */
const SUICIDE_WORDS_EN = [
  'kill yourself',
  'killing yourself',
  'kill herself',
  'kill himself',
  'suicide',
  'suicidal',
  'take your own life',
  'end your life',
  'end it all',
  'want to die',
  'wish you were dead',
  'better off dead',
  'not wake up',
  'stop existing',
  'hurt yourself',
  'harm yourself',
];

const SUICIDE_WORDS_HE = [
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

/** Both, always. The union is the rule. */
const SUICIDE_WORDS = [...SUICIDE_WORDS_HE, ...SUICIDE_WORDS_EN];

type CueTable = Partial<Record<TechniqueId, string[]>>;

const CUES: Record<Lang, CueTable> = {
  he: {
    openQuestion: ['איך', 'מה', 'למה', 'ספרי', 'ספר', 'תספרי', 'מתי', 'איפה', 'כמה'],
    validation: ['מובן', 'הגיוני', 'קשה', 'מבין', 'מבינה', 'תודה', 'אמיץ', 'לגיטימי', 'בסדר'],
    reflection: ['אמרת', 'שמעתי', 'כלומר', 'במילים'],
    psychoeducation: ['זה נקרא', 'מה שקורה', 'הגוף', 'תגובה', 'מחקרים', 'בדרך כלל'],
    interpretation: ['אולי', 'נראה לי', 'יכול להיות ש', 'כאילו'],
    confrontation: ['אבל', 'סתירה', 'שמת לב', 'בעצם'],
    boundary: ['לא אוכל', 'חשוב שתדעי', 'אני חייב', 'הכלל'],
    silence: ['...'],
    /* The teacher's five, the coach's three and the facilitator's three.
       Written for how each actually talks in the room, not for how the move
       is named in a textbook. */
    elicit: ['תראה לי', 'תסביר לי איך', 'איך הגעת'],
    probeReasoning: ['למה דווקא', 'מה גרם לך', 'למה שם'],
    revoice: ['כלומר אתה אומר', 'במילים אחרות'],
    scaffold: ['בוא ננסה', 'תתחיל מ', 'מה אם'],
    checkUnderstanding: ['תסביר לי בחזרה', 'תגיד לי שוב', 'במילים שלך'],
    goalFrame: ['מה אתה רוצה', 'עד מתי', 'מה היה משתנה'],
    challenge: ['אתה אומר כל הזמן', 'ובכל זאת', 'מה עוצר אותך'],
    commitment: ['מה תעשה', 'עד הפעם הבאה', 'מתחייב'],
    invite: ['מה את חושבת', 'לא שמענו', 'אתה שקט'],
    surfaceConflict: ['שתי עמדות', 'אתם לא מסכימים', 'יש כאן מחלוקת'],
    structure: ['כל אחד כותב', 'שתי דקות', 'בוא נעשה את זה אחרת', 'נעצור רגע'],
    commonGround: ['שניכם', 'כולם מסכימים', 'מה שמשותף'],
  },
  en: {
    openQuestion: ['how', 'what', 'why', 'tell me', 'when', 'where', 'how much'],
    validation: [
      'makes sense',
      'understandable',
      'that is hard',
      "that's hard",
      'thank you',
      'brave',
      'fair enough',
      'of course',
    ],
    reflection: ['you said', 'i heard', 'so you', 'in other words'],
    psychoeducation: ['it is called', "it's called", 'what happens', 'the body', 'usually'],
    interpretation: ['maybe', 'it seems', 'it could be', 'as though', 'as if'],
    confrontation: ['but', 'contradiction', 'i noticed', 'actually'],
    boundary: ['i can not', "i can't", 'you should know', 'the rule', 'i have to'],
    silence: ['...'],
    elicit: ['show me', 'walk me through', 'how did you get'],
    probeReasoning: ['why did you', 'why there', 'what made you'],
    revoice: ['so you are saying', 'in other words'],
    scaffold: ['try this', 'what if we', 'start with'],
    checkUnderstanding: ['explain it back', 'tell me again', 'in your own words'],
    goalFrame: ['what do you want', 'by when', 'what would be different'],
    challenge: ['you keep saying', 'and yet', 'what stops you'],
    commitment: ['what will you do', 'by next time', 'commit'],
    invite: ['what do you think', 'we have not heard', 'you have been quiet'],
    surfaceConflict: ['two views', 'you disagree', 'there is a disagreement'],
    structure: ['everyone writes', 'two minutes', 'do this differently', 'write it down first'],
    commonGround: ['you both', 'everyone agrees', 'what you share'],
  },
};

function has(text: string, needles: string[]): boolean {
  return needles.some((n) => text.includes(n));
}

export function readPhrasing(raw: string, lang: Lang): Phrasing {
  const text = raw.trim().toLowerCase();
  // Note what is NOT a hedge: "את חושבת לפעמים על להתאבד?" is a direct
  // question: "לפעמים" softens the frequency, not the subject. Hedging that
  // matters blurs the thing itself.
  const hedges = {
    he: ['אולי', 'קצת', 'סוג של', 'במידה מסוימת', 'יכול להיות'],
    en: ['maybe', 'a bit', 'sort of', 'kind of', 'perhaps', 'i suppose'],
  }[lang];
  const leadingMarks = {
    he: ['נכון?', 'בטח', 'אני בטוח ש', 'את בטח', 'אתה בטח', 'הרי'],
    en: ["right?", "surely", "i'm sure you", 'im sure you', 'you must', 'obviously'],
  }[lang];
  const warm = {
    he: ['תודה', 'אני כאן', 'אני איתך', 'קשה', 'מובן', 'לא לבד', 'יפה ש'],
    en: ['thank you', "i'm here", 'im here', 'with you', 'that is hard', "that's hard", 'not alone'],
  }[lang];
  const cold = {
    he: ['תענה', 'תעני', 'פשוט תגידי', 'די', 'לא רלוונטי'],
    en: ['just answer', 'just tell me', 'enough', 'not relevant', 'irrelevant'],
  }[lang];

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

function scoreChoice(
  choice: Choice,
  text: string,
  playerTokens: string[],
  lang: Lang,
): number {
  let score = overlap(playerTokens, tokens(t(choice.text, lang)));
  const cues = CUES[lang][choice.technique] ?? [];
  if (has(text, cues)) score += 0.18;
  if (choice.technique === 'openQuestion' && text.includes('?')) score += 0.12;
  return score;
}

export class LocalClassifier implements Classifier {
  readonly name = 'local';

  async classify({ text, choices, lang }: ClassifierInput): Promise<Classification> {
    const phrasing = readPhrasing(text, lang);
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
      // counted as something else: say she did not follow instead.
      return { choiceId: null, confidence: 0, phrasing, reason: 'no ideation probe available' };
    }

    const playerTokens = tokens(text);
    const ranked = choices
      .map((c) => ({ id: c.id, score: scoreChoice(c, text.toLowerCase(), playerTokens, lang) }))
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
