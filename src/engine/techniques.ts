import { all, atLeast, atMost, vital } from './conditions';
import { evaluate } from './conditions';
import type { Condition, GameState, TechniqueId, VitalsDelta } from './types';

/**
 * The design pillar lives here.
 *
 * An intervention is not a fixed number of points — it is a function of the
 * patient's current state. The same interpretation that produces insight at
 * high alliance produces a rupture at low alliance. That conditionality is
 * the whole game: the player is learning *timing*, not a lookup table.
 *
 * Two rules keep it honest:
 *  1. `modifiers` with `replace: true` are backfires — a wrong-moment move
 *     does not merely give less, it gives something else.
 *  2. `fatigue` kills spam. Without it the dominant strategy is to repeat
 *     the safest supportive move forever.
 */
export type TechniqueProfile = {
  id: TechniqueId;
  label: string;
  blurb: string;
  base: VitalsDelta;
  modifiers: { when: Condition; delta: VitalsDelta; replace?: boolean }[];
  /** 0..1 — how fast repeated use within the window loses value. */
  fatigue: number;
};

/** How many recent turns the fatigue rule looks back over. */
export const FATIGUE_WINDOW = 4;

/**
 * How much harder the last realization is than the first.
 *
 * Over a six-session arc every technique grants a little insight, and across
 * forty turns that compounds until insight is free and the only real
 * constraint left is the alliance — which collapses the game to one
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
    label: 'שיקוף',
    blurb: 'להחזיר למטופל את מה שאמר, במילים שלו.',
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
    label: 'תיקוף',
    blurb: 'להכיר ברגש כלגיטימי ומובן.',
    base: { alliance: 5, distress: -6, defenses: -4 },
    modifiers: [{ when: atLeast(alliance, 80), delta: { alliance: -3 } }],
    fatigue: 0.35,
  },

  openQuestion: {
    id: 'openQuestion',
    label: 'שאלה פתוחה',
    blurb: 'להזמין את המטופל להרחיב.',
    base: { insight: 3, distress: 3, defenses: 2 },
    modifiers: [
      { when: atLeast(alliance, 55), delta: { insight: 4, defenses: -4, distress: -2 } },
      { when: atMost(alliance, 34), delta: { defenses: 8, alliance: -4 } },
    ],
    fatigue: 0.25,
  },

  psychoeducation: {
    id: 'psychoeducation',
    label: 'פסיכואדוקציה',
    blurb: 'להסביר מה קורה לו, במונחים מקצועיים נגישים.',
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
    label: 'פרשנות',
    blurb: 'להציע קשר שהמטופל עוד לא עשה בעצמו.',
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
    label: 'עימות',
    blurb: 'להצביע על סתירה בין מה שהוא אומר למה שהוא עושה.',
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
    label: 'שתיקה',
    blurb: 'לא למלא את החלל. לתת לו לעבוד.',
    base: { distress: 4, insight: 2, defenses: -2 },
    modifiers: [
      { when: atLeast(alliance, 65), delta: { alliance: 3, insight: 4 } },
      { when: atMost(alliance, 39), delta: { alliance: -5, defenses: 6 } },
    ],
    fatigue: 0.35,
  },

  boundary: {
    id: 'boundary',
    label: 'הצבת גבול',
    blurb: 'להגיד בבירור מה אפשר ומה לא, בלי להתנצל.',
    base: { alliance: -3, defenses: 4, insight: 3 },
    modifiers: [
      // When the patient is testing the frame, holding it is the alliance
      // move, not the cold one.
      { when: { op: 'flag', flag: 'testing_limits' }, delta: { alliance: 8, defenses: -8 } },
    ],
    fatigue: 0.2,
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

export function techniqueLabel(id: TechniqueId): string {
  return TECHNIQUES[id].label;
}
