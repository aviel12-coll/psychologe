import type { Lang, Localized } from '../i18n/lang';
import { t } from '../i18n/lang';
import { all, atLeast, atMost, vital } from './conditions';
import { evaluate } from './conditions';
import type { Condition, GameState, TechniqueId, VitalsDelta } from './types';

/**
 * The design pillar lives here.
 *
 * An intervention is not a fixed number of points: it is a function of the
 * patient's current state. The same interpretation that produces insight at
 * high alliance produces a rupture at low alliance. That conditionality is
 * the whole game: the player is learning *timing*, not a lookup table.
 *
 * Two rules keep it honest:
 *  1. `modifiers` with `replace: true` are backfires: a wrong-moment move
 *     does not merely give less, it gives something else.
 *  2. `fatigue` kills spam. Without it the dominant strategy is to repeat
 *     the safest supportive move forever.
 */
export type TechniqueProfile = {
  id: TechniqueId;
  /** The move's name on the button. */
  label: Localized;
  /** One line under it: what playing it actually means. */
  blurb: Localized;
  base: VitalsDelta;
  modifiers: { when: Condition; delta: VitalsDelta; replace?: boolean }[];
  /** 0..1: how fast repeated use within the window loses value. */
  fatigue: number;
};

/** How many recent turns the fatigue rule looks back over. */
export const FATIGUE_WINDOW = 4;

/**
 * How much harder the last realization is than the first.
 *
 * Over a six-session arc every technique grants a little insight, and across
 * forty turns that compounds until insight is free and the only real
 * constraint left is the alliance, which collapses the game to one
 * dimension. Later insight costs more, both because it is true and because
 * it keeps both axes live to the end of the arc.
 *
 * Gains only: losing ground is never discounted.
 */
export const INSIGHT_RESISTANCE = 0.7;

function insightScale(current: number): number {
  return 1 - (current / 100) * INSIGHT_RESISTANCE;
}

const alliance = vital('alliance');
const distress = vital('distress');
const defenses = vital('defenses');

export const TECHNIQUES: Record<TechniqueId, TechniqueProfile> = {
  reflection: {
    id: 'reflection',
    label: { he: 'שיקוף', en: 'Reflection' },
    blurb: { he: 'להחזיר למטופל את מה שאמר, במילים שלו.', en: 'Give back what they said, in their own words.' },
    base: { alliance: 4, defenses: -3, distress: -2 },
    modifiers: [
      // Safe, but it buys nothing once rapport is already there: the cost of
      // the safe move is that the hour goes nowhere.
      { when: atLeast(alliance, 75), delta: { alliance: -3 } },
    ],
    fatigue: 0.3,
  },

  validation: {
    id: 'validation',
    label: { he: 'תיקוף', en: 'Validation' },
    blurb: { he: 'להכיר ברגש כלגיטימי ומובן.', en: 'Name the feeling as legitimate and understandable.' },
    base: { alliance: 5, distress: -6, defenses: -4 },
    modifiers: [{ when: atLeast(alliance, 80), delta: { alliance: -3 } }],
    fatigue: 0.35,
  },

  openQuestion: {
    id: 'openQuestion',
    label: { he: 'שאלה פתוחה', en: 'Open question' },
    blurb: { he: 'להזמין את המטופל להרחיב.', en: 'Invite them to say more.' },
    base: { insight: 3, distress: 3, defenses: 2 },
    modifiers: [
      { when: atLeast(alliance, 55), delta: { insight: 4, defenses: -4, distress: -2 } },
      { when: atMost(alliance, 34), delta: { defenses: 8, alliance: -4 } },
    ],
    fatigue: 0.25,
  },

  psychoeducation: {
    id: 'psychoeducation',
    label: { he: 'פסיכואדוקציה', en: 'Psychoeducation' },
    blurb: { he: 'להסביר מה קורה לו, במונחים מקצועיים נגישים.', en: 'Explain what is happening to them, in plain professional terms.' },
    base: { insight: 5, distress: -4, alliance: 1, defenses: -1 },
    modifiers: [
      // Explaining the nervous system to someone mid-panic reads as not
      // being heard.
      {
        when: atLeast(distress, 70),
        delta: { alliance: -5, distress: 4, insight: 0, defenses: 3 },
        replace: true,
      },
    ],
    fatigue: 0.4,
  },

  interpretation: {
    id: 'interpretation',
    label: { he: 'פרשנות', en: 'Interpretation' },
    blurb: { he: 'להציע קשר שהמטופל עוד לא עשה בעצמו.', en: 'Offer a connection they have not made themselves yet.' },
    base: { insight: 8, defenses: 5, distress: 4 },
    modifiers: [
      {
        when: atMost(alliance, 49),
        delta: { alliance: -8, defenses: 14, distress: 8, insight: 0 },
        replace: true,
      },
      { when: atLeast(alliance, 70), delta: { defenses: -6, alliance: 3 } },
    ],
    fatigue: 0.3,
  },

  confrontation: {
    id: 'confrontation',
    label: { he: 'עימות', en: 'Confrontation' },
    blurb: { he: 'להצביע על סתירה בין מה שהוא אומר למה שהוא עושה.', en: 'Point at the gap between what he says and what he does.' },
    base: { insight: 10, defenses: 10, distress: 8, alliance: -4 },
    modifiers: [
      {
        when: atMost(alliance, 59),
        delta: { alliance: -12, defenses: 18, distress: 12, insight: 0 },
        replace: true,
      },
      { when: all(atLeast(alliance, 75), atMost(defenses, 40)), delta: { alliance: 4, defenses: -8 } },
    ],
    fatigue: 0.5,
  },

  silence: {
    id: 'silence',
    label: { he: 'שתיקה', en: 'Silence' },
    blurb: { he: 'לא למלא את החלל. לתת לו לעבוד.', en: 'Do not fill the gap. Let it do the work.' },
    base: { distress: 4, insight: 2, defenses: -2 },
    modifiers: [
      { when: atLeast(alliance, 65), delta: { alliance: 3, insight: 4 } },
      { when: atMost(alliance, 39), delta: { alliance: -5, defenses: 6 } },
    ],
    fatigue: 0.35,
  },

  boundary: {
    id: 'boundary',
    label: { he: 'הצבת גבול', en: 'Holding the frame' },
    blurb: { he: 'להגיד בבירור מה אפשר ומה לא, בלי להתנצל.', en: 'Say plainly what is and is not possible, without apologising.' },
    base: { alliance: -3, defenses: 4, insight: 3 },
    modifiers: [
      // When the patient is testing the frame, holding it is the alliance
      // move, not the cold one.
      { when: { op: 'flag', flag: 'testing_limits' }, delta: { alliance: 8, defenses: -8 } },
    ],
    fatigue: 0.2,
  },

  /* ----------------------------------------------------- the teacher
   *
   * The same design pillar, in a classroom: a move is a function of where
   * the student already is. Telling someone the answer when they were two
   * steps from it is not a small gain, it is a loss, and the engine says so
   * with `replace`.
   *
   * These numbers are invented, like every number in `techniques.ts`, and
   * `SOURCES.md` marks them ❌.
   *
   * `docs/research/teacher-eval.md` is the survey of what is actually
   * validated in this literature, and it is less than anyone would guess.
   * Three things in it bear directly on the moves below:
   *
   *  - Feedback is the one place with a large, hard finding, and it points
   *    the wrong way for a game: Kluger and DeNisi, 607 effect sizes, mean
   *    d = .41, and **over a third of feedback interventions made
   *    performance worse**. `scaffold` and `checkUnderstanding` both carry
   *    a branch where the move costs something, and that is why.
   *  - Wait time is the most-cited questioning finding there is, and it
   *    cannot exist in a turn-based text interface at all. There is
   *    deliberately no `wait` move here. `silence` is shared from the
   *    therapist and means something else: choosing not to fill the gap.
   *  - The Danielson framework is licence-blocked for software the same way
   *    DSM-5 and C-SSRS are. Structure may inform this; wording may not,
   *    and none is reproduced.
   */

  elicit: {
    id: 'elicit',
    label: { he: 'הזמנה להסביר', en: 'Ask him to explain' },
    blurb: { he: 'לבקש ממנו להראות איך הוא הגיע לזה, לפני שאתה מתקן.', en: 'Get him to show how he got there, before you correct anything.' },
    base: { insight: 5, defenses: -2, alliance: 2 },
    modifiers: [
      // A student who is sure you think they are stupid hears "show me your
      // working" as "prove it". Lowering the guard has to come first.
      { when: atLeast(defenses, 70), delta: { insight: -3, defenses: 4, alliance: -3 }, replace: true },
      { when: atLeast(alliance, 55), delta: { insight: 4 } },
    ],
    fatigue: 0.25,
  },

  probeReasoning: {
    id: 'probeReasoning',
    label: { he: 'חקירת הנמקה', en: 'Probe the reasoning' },
    blurb: { he: 'לשאול למה דווקא שם, על הצעד שהוא עשה ולא על התשובה.', en: 'Ask why that step, not whether the answer is right.' },
    base: { insight: 6, distress: 3, defenses: 1 },
    modifiers: [
      { when: atLeast(alliance, 55), delta: { insight: 3, distress: -3, defenses: -3 } },
      // Pressing on the reasoning of someone who is already sure they are
      // failing is an interrogation.
      { when: atLeast(distress, 70), delta: { alliance: -5, distress: 5, defenses: 6 }, replace: true },
    ],
    fatigue: 0.3,
  },

  revoice: {
    id: 'revoice',
    label: { he: 'ניסוח מחדש', en: 'Revoice' },
    blurb: { he: 'להחזיר את מה שאמר במילים מדויקות יותר, ולהשאיר את זה שלו.', en: 'Give back what he said in sharper words, and leave it his.' },
    base: { alliance: 4, insight: 3, defenses: -3 },
    modifiers: [
      // The move's whole value is that the idea stays the student's. Used on
      // someone who said almost nothing, there is nothing to give back and
      // it reads as putting words in their mouth.
      { when: atMost(alliance, 30), delta: { alliance: -2, insight: 0 } },
    ],
    fatigue: 0.3,
  },

  scaffold: {
    id: 'scaffold',
    label: { he: 'פיגום', en: 'Scaffold' },
    blurb: { he: 'לתת את הצעד החסר, לא את התשובה.', en: 'Hand him the missing step, not the answer.' },
    base: { insight: 6, distress: -5, defenses: -2 },
    modifiers: [
      // Handed to someone who was already nearly there, it takes the
      // arriving away from them. The understanding arrives; the belief that
      // they can get there does not.
      { when: atLeast(vital('insight'), 65), delta: { insight: 2, alliance: -4 }, replace: true },
    ],
    fatigue: 0.35,
  },

  checkUnderstanding: {
    id: 'checkUnderstanding',
    label: { he: 'בדיקת הבנה', en: 'Check understanding' },
    blurb: { he: 'לבקש ממנו להסביר בחזרה, במקום לשאול אם הבין.', en: 'Ask him to explain it back, instead of asking whether he understood.' },
    base: { insight: 4, defenses: 2, distress: 2 },
    modifiers: [
      // The point of the move is that it can fail. Asked of a student who
      // has not got there, it tells you so, which is worth more than the
      // nod it replaces, and costs something.
      { when: atMost(vital('insight'), 40), delta: { distress: 6, defenses: 4, insight: 2 } },
      { when: atLeast(alliance, 55), delta: { distress: -3, defenses: -3 } },
    ],
    fatigue: 0.3,
  },

  /* ------------------------------------------------------- the coach */

  goalFrame: {
    id: 'goalFrame',
    label: { he: 'מיקוד במטרה', en: 'Frame the goal' },
    blurb: { he: 'לשאול מה הוא רוצה שיהיה שונה, ולהישאר שם.', en: 'Ask what he wants to be different, and stay there.' },
    base: { insight: 4, distress: -3, alliance: 2 },
    modifiers: [
      // Steering someone towards an outcome while they are still describing
      // the problem is the commonest coaching failure, and it reads as not
      // listening.
      { when: atLeast(distress, 65), delta: { alliance: -5, defenses: 5, insight: 0 }, replace: true },
    ],
    fatigue: 0.3,
  },

  challenge: {
    id: 'challenge',
    label: { he: 'אתגור', en: 'Challenge' },
    blurb: { he: 'לשים מול העיניים את הפער בין מה שהוא אומר למה שהוא עושה.', en: 'Put the gap between what he says and what he does in front of him.' },
    base: { insight: 8, alliance: -4, defenses: 4 },
    modifiers: [
      { when: atLeast(alliance, 70), delta: { alliance: 4, defenses: -8, insight: 4 } },
      { when: atMost(alliance, 45), delta: { alliance: -8, defenses: 10, insight: -4 }, replace: true },
    ],
    fatigue: 0.4,
  },

  commitment: {
    id: 'commitment',
    label: { he: 'מחויבות לצעד', en: 'Commit to a step' },
    blurb: { he: 'לסגור על דבר אחד שהוא עושה עד הפעם הבאה.', en: 'Settle on one thing he does before next time.' },
    base: { insight: 3, alliance: 3, distress: -2 },
    modifiers: [
      // Asked for before anything has been worked out, it produces a
      // sentence nobody believes, including him.
      { when: atMost(vital('insight'), 35), delta: { alliance: -4, insight: 0, defenses: 3 }, replace: true },
    ],
    fatigue: 0.45,
  },

  /* -------------------------------------------------- the facilitator */

  invite: {
    id: 'invite',
    label: { he: 'הזמנת קול', en: 'Invite a voice' },
    blurb: { he: 'לפנות למי שלא דיבר, בלי להעמיד אותו.', en: 'Turn to the one who has not spoken, without putting them on the spot.' },
    base: { alliance: 5, insight: 3, defenses: -3 },
    modifiers: [
      // Turning to someone who is not ready, in front of everyone, is the
      // move that makes them never speak again.
      { when: atLeast(defenses, 70), delta: { alliance: -4, defenses: 6, distress: 6 }, replace: true },
    ],
    fatigue: 0.3,
  },

  surfaceConflict: {
    id: 'surfaceConflict',
    label: { he: 'הצפת מחלוקת', en: 'Name the disagreement' },
    blurb: { he: 'להגיד בקול שיש כאן שתי עמדות, במקום להחליק.', en: 'Say out loud that there are two positions here, instead of smoothing it over.' },
    base: { insight: 7, distress: 5, alliance: -2 },
    modifiers: [
      { when: atLeast(alliance, 65), delta: { alliance: 5, distress: -4, defenses: -5 } },
      { when: atMost(alliance, 40), delta: { alliance: -7, distress: 9, defenses: 8 }, replace: true },
    ],
    fatigue: 0.4,
  },

  structure: {
    id: 'structure',
    label: { he: 'שינוי הצורה', en: 'Change the form' },
    blurb: {
      he: 'לעצור את הדיבור ולתת לכולם לכתוב, לפני שמישהו שוב מדבר ראשון.',
      en: 'Stop the talking and have everyone write, before anyone speaks first again.',
    },
    /*
     * The one thing a facilitator can do that none of the other three can.
     *
     * A therapist, a teacher and a coach are all in a conversation and can
     * only change what is said in it. A facilitator owns the shape of the
     * room, and can decide that for the next two minutes nobody talks at
     * all. That is why this move drops guard hardest of anything in the
     * file: the quiet person is not being addressed, which is precisely
     * what makes them able to answer.
     *
     * Invented, like every number here, and marked as such in SOURCES.md
     * beside the other eleven. The thing it is modelled on is real and
     * old (writing before discussion, so the room does not simply hear
     * from whoever is quickest), but the figures are game balance.
     */
    base: { defenses: -9, insight: 4, alliance: 2 },
    modifiers: [
      // Stopping a room to do an exercise while something urgent is live
      // reads as hiding behind process, and it is.
      { when: atLeast(distress, 70), delta: { alliance: -5, distress: 4, insight: 0 }, replace: true },
    ],
    fatigue: 0.5,
  },

  commonGround: {
    id: 'commonGround',
    label: { he: 'סימון מה משותף', en: 'Name the common ground' },
    blurb: { he: 'לומר מה כולם כבר מסכימים עליו, ולבנות משם.', en: 'Say what everyone already agrees on, and build from there.' },
    base: { alliance: 5, distress: -4, defenses: -3 },
    modifiers: [
      // Reaching for what everyone agrees on while the disagreement is live
      // is how a group learns that this room does not hold difficulty.
      { when: atLeast(distress, 70), delta: { alliance: -3, insight: -2 }, replace: true },
    ],
    fatigue: 0.35,
  },
};

const VITALS: (keyof VitalsDelta)[] = ['alliance', 'distress', 'insight', 'defenses'];

function add(a: VitalsDelta, b: VitalsDelta): VitalsDelta {
  const out: VitalsDelta = { ...a };
  for (const k of VITALS) {
    if (b[k] !== undefined) out[k] = (out[k] ?? 0) + (b[k] as number);
  }
  return out;
}

function scale(d: VitalsDelta, f: number): VitalsDelta {
  const out: VitalsDelta = {};
  for (const k of VITALS) {
    if (d[k] !== undefined) out[k] = round2((d[k] as number) * f);
  }
  return out;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** How many times this technique appears in the recent window. */
export function repeatsOf(id: TechniqueId, recent: TechniqueId[]): number {
  return recent.slice(-FATIGUE_WINDOW).filter((t) => t === id).length;
}

/**
 * Resolve an intervention against the live state.
 * Pure: same state in, same delta out.
 */
export function resolveTechnique(id: TechniqueId, state: GameState): VitalsDelta {
  const profile = TECHNIQUES[id];
  let delta: VitalsDelta = { ...profile.base };

  for (const mod of profile.modifiers) {
    if (!evaluate(mod.when, state)) continue;
    delta = mod.replace ? { ...mod.delta } : add(delta, mod.delta);
  }

  const repeats = repeatsOf(id, state.recentTechniques);
  if (repeats > 0) {
    delta = scale(delta, Math.max(0, 1 - profile.fatigue * repeats));
  }
  // Beyond diminishing returns: hammering one move actively costs you.
  if (repeats >= 2) {
    delta = add(delta, { defenses: 3 * (repeats - 1), alliance: -2 * (repeats - 1) });
  }

  if (delta.insight !== undefined && delta.insight > 0) {
    delta = { ...delta, insight: delta.insight * insightScale(state.vitals.insight) };
  }

  return scale(delta, 1); // normalize rounding
}

export function techniqueLabel(id: TechniqueId, lang: Lang): string {
  return t(TECHNIQUES[id].label, lang);
}

export function techniqueBlurb(id: TechniqueId, lang: Lang): string {
  return t(TECHNIQUES[id].blurb, lang);
}
