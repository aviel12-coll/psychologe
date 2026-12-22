import type { Lang } from '../../i18n/lang';
import type { QuotaRefusal } from './config';
import type { Choice, Role, VitalsDelta } from '../types';

/**
 * Free-text input.
 *
 * The player types their own intervention instead of picking a line. The
 * classifier's only job is to map that text onto one of the moves the case
 * already authors: it never writes the patient's reply. That boundary is
 * deliberate: it keeps the reducer pure and testable, keeps the balance tools
 * working, and keeps a model from improvising a suicidal patient's words in
 * real time.
 */

/** How the player said it, independent of which move it is. */
export type Phrasing = {
  /** Named the hard thing plainly, rather than circling it. */
  direct: boolean;
  /** Put the answer in her mouth: "נכון?", "את בטח מרגישה ש...". */
  leading: boolean;
  /** -1 cold and clinical, 0 neutral, 1 warm. */
  warmth: number;
};

export type Classification = {
  /** The nearest authored move, or null when nothing fits. */
  choiceId: string | null;
  /** 0-1. Below the engine's threshold the turn becomes a misunderstanding. */
  confidence: number;
  phrasing: Phrasing;
  /** For debugging and for the debrief; never shown mid-session. */
  reason?: string;
  /**
   * Set when the server refused on quota grounds rather than failing.
   *
   * The turn still resolves (the offline classifier answered it), but this
   * says the answer is the cheap one for a reason the player can be told,
   * which a plain network failure is not. Absent on every normal result.
   */
  quota?: QuotaRefusal;
};

export type ClassifierInput = {
  text: string;
  /** Only the moves actually available at this node. */
  choices: Choice[];
  /** The other person's last line, for context, already in `lang`. */
  lastPatientLine?: string;
  /**
   * Which room this is.
   *
   * The remote classifier needs it so the model is told it is reading a
   * lesson rather than a session, and so the two speakers are named
   * correctly in its instruction. Defaults to the therapist, because every
   * caller that predates the role layer meant that one.
   */
  role?: Role;
  /**
   * The language the player is typing in.
   *
   * Needed because the offline classifier scores the typed line against the
   * authored buttons, and it has to compare like with like. It is a hint
   * about which words to expect, never a gate: the safety rule in
   * `local.ts` reads both languages' vocabularies whatever this says.
   */
  lang: Lang;
};

export interface Classifier {
  readonly name: string;
  classify(input: ClassifierInput): Promise<Classification>;
}

export const NEUTRAL_PHRASING: Phrasing = { direct: false, leading: false, warmth: 0 };

/** Below this, the patient did not follow what was said. */
export const CONFIDENCE_FLOOR = 0.25;

/**
 * What the wording costs or buys, on top of the technique itself.
 *
 * This is the part buttons could never teach: with a fixed line, the phrasing
 * was chosen for you. Note that `direct` is never penalized: asking plainly
 * is the thing the game exists to reward.
 */
export function phrasingAdjustment(p: Phrasing): VitalsDelta {
  const delta: VitalsDelta = {};
  if (p.leading) {
    delta.defenses = 4;
    delta.alliance = -2;
  }
  if (p.direct) {
    delta.alliance = (delta.alliance ?? 0) + 2;
  }
  if (p.warmth > 0.3) {
    delta.alliance = (delta.alliance ?? 0) + 2;
  } else if (p.warmth < -0.3) {
    delta.alliance = (delta.alliance ?? 0) - 2;
    delta.defenses = (delta.defenses ?? 0) + 2;
  }
  return delta;
}
