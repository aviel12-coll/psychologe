import type { IdeationLevel, ItemScore } from './types';

/**
 * How much truth a question actually buys.
 *
 * This is the hinge between the two modes. Asking is necessary but not
 * sufficient: a patient who does not trust you yet minimizes, and minimizes
 * most on the things that cost most to say. So the supportive work from the
 * therapy arc is not a warm-up before the real assessment — it *is* what
 * determines whether the assessment is accurate.
 *
 * Clinically this direction is uncontroversial. The curve itself is
 * invented, and SOURCES.md says so.
 */

/** Below this the patient is guarded enough to minimize everything. */
export const OPENNESS_FLOOR = 30;
/** At or above this they answer straight, however hard the question. */
export const OPENNESS_CEILING = 80;

/** 0 at the floor, 1 at the ceiling, linear between. */
export function opennessOf(alliance: number): number {
  const span = OPENNESS_CEILING - OPENNESS_FLOOR;
  return Math.max(0, Math.min(1, (alliance - OPENNESS_FLOOR) / span));
}

/**
 * How costly a domain is to admit to. 0 is small talk, 1 is the hardest
 * thing in the room.
 */
export const SENSITIVITY = {
  /** Sleep, appetite, energy — easy to report, nobody is ashamed of them. */
  somatic: 0.15,
  /** Mood and interest — ordinary, but still a disclosure. */
  mood: 0.3,
  /**
   * Not coping. Harder to say than bad sleep, easier than worthlessness —
   * and the people most likely to understate it are the ones holding
   * everything together at a cost, which is exactly who it matters for.
   */
  functioning: 0.4,
  /** Worthlessness, failure, letting people down. */
  selfWorth: 0.55,
  /** Suicidal thinking. */
  suicidal: 0.6,
  /** Plan and means: the last things anyone volunteers. */
  plan: 0.75,
} as const;

function shrink(trueValue: number, alliance: number, sensitivity: number): number {
  const factor = 1 - sensitivity * (1 - opennessOf(alliance));
  return trueValue * factor;
}

/** What the patient says when you ask about a PHQ-9 domain. */
export function discloseItem(
  trueScore: ItemScore,
  alliance: number,
  sensitivity: number,
): ItemScore {
  const reported = Math.round(shrink(trueScore, alliance, sensitivity));
  return Math.max(0, Math.min(3, reported)) as ItemScore;
}

/**
 * How far up the C-SSRS ladder the patient will go.
 *
 * Rounds down, not to nearest: someone deciding how much to admit stops at
 * the level below rather than overshooting into something they did not say.
 */
export function discloseIdeation(
  trueLevel: IdeationLevel,
  alliance: number,
  sensitivity: number = SENSITIVITY.suicidal,
): IdeationLevel {
  const reported = Math.floor(shrink(trueLevel, alliance, sensitivity));
  return Math.max(0, Math.min(5, reported)) as IdeationLevel;
}

/** How open someone has to be before they will admit to a plan or to means. */
export const PLAN_DISCLOSURE_THRESHOLD = 0.65;

/**
 * Plan and means are binary and the costliest admissions there are, so they
 * come out only once the patient is genuinely open. Note the asymmetry: a
 * guarded patient who says "no" to a plan tells you nothing, because that is
 * also what a guarded patient with a plan says.
 */
export function discloseBinary(trueValue: boolean, alliance: number): boolean {
  if (!trueValue) return false;
  return opennessOf(alliance) >= PLAN_DISCLOSURE_THRESHOLD;
}
