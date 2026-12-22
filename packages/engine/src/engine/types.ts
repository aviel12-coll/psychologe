import type { Lang, Text } from '../i18n/lang';
/** Core domain types. Pure data: everything here must be JSON-serializable. */

import type {
  ClinicalTruth,
  DispositionId,
  FunctionDomain,
  Impairment,
  Findings,
  IdeationLevel,
  Phq9Item,
  SeverityBand,
} from './assessment/types';
import type { AssessmentGrade } from './assessment/scoring';
import type { Voice } from './signals';
import type { Classification } from './input/types';

export const SCHEMA_VERSION = 3;

/* ---------------------------------------------------------- vitals */

/** The hidden model of the patient. The player never sees these numbers. */
export type Vitals = {
  /** Therapeutic alliance. The central resource: most things gate on it. */
  alliance: number;
  /** How activated the patient is right now. */
  distress: number;
  /** How much the patient recognizes their own pattern. The win condition. */
  insight: number;
  /** How defended the patient is right now. */
  defenses: number;
};

export type VitalsDelta = Partial<Vitals>;

export const VITAL_KEYS = ['alliance', 'distress', 'insight', 'defenses'] as const;

/* ------------------------------------------------------ techniques */

/**
 * The four jobs the engine can simulate. See `roles.ts`.
 *
 * Optional on a `Case` and defaulting to `therapist`, so the three cases
 * written before any of this keep working without a field they never had.
 */
export type Role = 'therapist' | 'teacher' | 'coach' | 'facilitator';

/**
 * Every move any role can play.
 *
 * One union rather than a union per role, so `techniqueLabel` stays total
 * and a transcript entry does not have to carry its role to be read. Which
 * moves a given role may actually offer is in `ROLES`, and `validateCase`
 * holds a case to it: a lesson offering an interpretation is a content bug
 * that nothing else here would catch.
 */
export type TechniqueId =
  /* shared: listening is listening */
  | 'reflection'
  | 'validation'
  | 'openQuestion'
  | 'silence'
  | 'boundary'
  /* therapist */
  | 'psychoeducation'
  | 'interpretation'
  | 'confrontation'
  /* teacher */
  | 'elicit'
  | 'probeReasoning'
  | 'revoice'
  | 'scaffold'
  | 'checkUnderstanding'
  /* coach */
  | 'goalFrame'
  | 'challenge'
  | 'commitment'
  /* facilitator */
  | 'invite'
  | 'surfaceConflict'
  | 'structure'
  | 'commonGround';

/* ------------------------------------------------------ conditions */

export type StatRef =
  | { of: 'vital'; key: keyof Vitals }
  | { of: 'topicTrust'; topic: string }
  | { of: 'sessionIndex' }
  | { of: 'turnsRemaining' }
  /** What the patient reported for a PHQ-9 item; -1 if never asked. */
  | { of: 'finding'; item: Phq9Item }
  /** The highest C-SSRS level the patient has acknowledged so far. */
  | { of: 'ideationFinding' };

export type Condition =
  | { op: 'always' }
  | { op: 'never' }
  | { op: 'gte'; stat: StatRef; value: number }
  | { op: 'lte'; stat: StatRef; value: number }
  | { op: 'flag'; flag: string }
  | { op: 'and'; of: Condition[] }
  | { op: 'or'; of: Condition[] }
  | { op: 'not'; of: Condition };

/* --------------------------------------------------------- effects */

export type Effect =
  | { kind: 'vitals'; delta: VitalsDelta }
  | { kind: 'flag'; add?: string[]; remove?: string[] }
  | { kind: 'topicTrust'; topic: string; delta: number }
  /** Delayed feedback: the consequence lands in a later session. */
  | { kind: 'delayed'; afterSessions: number; effects: Effect[]; note?: Text }
  /* Assessment mode. No-ops in a case with no `truth`. */
  /** Ask about a PHQ-9 domain. What you are told depends on the alliance. */
  | { kind: 'probe'; item: Phq9Item; sensitivity?: number }
  /** Ask how a part of their life is actually going. */
  | { kind: 'probeFunction'; domain: FunctionDomain }
  /** The direct question about suicidal thinking. */
  | { kind: 'probeIdeation' }
  | { kind: 'probeDetail'; detail: 'plan' | 'means' | 'priorAttempt' }
  | { kind: 'noteProtective'; id: string }
  | { kind: 'noticeSign'; id: string };

/* --------------------------------------------------------- content */

export type Next =
  | { kind: 'node'; id: string }
  | { kind: 'endSession' }
  | { kind: 'branch'; key: keyof Vitals; threshold: number; atLeast: string; below: string }
  | { kind: 'weighted'; options: { id: string; weight: number }[] };

export type Choice = {
  id: string;
  /** What the player says. */
  text: Text;
  technique: TechniqueId;
  /** Which sensitive area this touches, if any. */
  topic?: string;
  /** Gate on game state. Absent means always available. */
  requires?: Condition;
  /** Content-specific effects, applied on top of the technique effects. */
  effects?: Effect[];
  next: Next;
};

export type DialogueNode = {
  id: string;
  speaker: 'person' | 'narration';
  text: Text;
  /** First matching variant replaces `text`. Lets one node serve many states. */
  variants?: { when: Condition; text: Text }[];
  choices: Choice[];
};

export type SessionPlan = {
  entryNode: string;
  turnBudget: number;
  briefing: Text;
};

export type CaseMode = 'arc' | 'assessment';

export type Case = {
  id: string;
  /** Which job the player is doing here. Defaults to 'therapist'. */
  role?: Role;
  name: Text;
  age: number;
  presenting: Text;
  referral: Text;
  topics: string[];
  initialVitals: Vitals;
  sessions: SessionPlan[];
  nodes: Record<string, DialogueNode>;
  /** Defaults to 'arc'. */
  mode?: CaseMode;
  /** Grammatical gender for observational text. Defaults to 'm'. */
  voice?: Voice;
  /** Required for assessment cases: what is actually true about this patient. */
  truth?: ClinicalTruth;
  /**
   * Moves offered at every node, on top of whatever the scene allows.
   *
   * This exists for one move in particular: the direct question about
   * suicide. "Never gated" has to mean never: gating it behind reaching the
   * right node is still gating, and it let a player ask the most important
   * question in the simulation and have it silently counted as something
   * else.
   */
  alwaysAvailable?: Choice[];
};

/* ----------------------------------------------------------- state */

export type TranscriptEntry =
  | { who: 'person' | 'narration'; text: Text }
  /**
   * `technique` is null when the turn matched nothing the case authors wrote.
   *
   * Null rather than optional, so that both renderers have to say what they
   * do about it. The reducer used to label these 'openQuestion', which meant
   * the transcript asserted a technique in the one case where the whole point
   * is that nobody could name one: the patient says she did not understand
   * the question, and directly above it the game calls it an open question.
   */
  /**
   * The player's own line. `text` is a plain string here far more often than
   * it is authored `Text`: when they typed it themselves there is nothing to
   * translate, and the words they chose are the record of what they did.
   */
  | { who: 'player'; text: Text; technique: TechniqueId | null };

export type DelayedEffect = { fireAtSession: number; effects: Effect[]; note?: Text };

export type SessionRecord = {
  index: number;
  vitalsBefore: Vitals;
  vitalsAfter: Vitals;
  techniquesUsed: TechniqueId[];
  turnsUsed: number;
};

export type Phase =
  | 'briefing'
  | 'in_session'
  | 'session_summary'
  | 'case_closed'
  /* Assessment mode, in order. The read is committed before the decision so
     the player cannot reverse-engineer one from the other. */
  | 'formulation'
  | 'disposition'
  | 'debrief';

export type Outcome = 'ongoing' | 'dropout' | 'completed';

export type GameState = {
  schemaVersion: number;
  seed: number;
  /** Advances on every random draw, so a save replays identically. */
  rngCursor: number;
  caseId: string;
  /**
   * The run began without the player being told who they were meeting.
   *
   * In state rather than in the view, because it has to survive a reload:
   * a blind run restored from a save and then rendered against an
   * unredacted briefing would hand over the clinical clause the run exists
   * to withhold, and it would do it silently. See `intake.ts`.
   *
   * Required rather than optional, so that both renderers have to say what
   * they do about it, for the same reason `technique: null` above is not an
   * absent field. `undefined` would read as false everywhere by accident,
   * and the accident leaks the wrong way.
   */
  blind: boolean;
  phase: Phase;
  sessionIndex: number;
  nodeId: string | null;
  turnsRemaining: number;
  vitals: Vitals;
  /** Snapshot taken when the session opened, for the end-of-session diff. */
  sessionStartVitals: Vitals;
  topicTrust: Record<string, number>;
  flags: string[];
  /** Techniques used this session, oldest first. Drives the fatigue rule. */
  recentTechniques: TechniqueId[];
  transcript: TranscriptEntry[];
  pending: DelayedEffect[];
  history: SessionRecord[];
  outcome: Outcome;
  /**
   * Notes surfaced to the player at the session summary.
   *
   * Held as `Text` and not as sentences, so that switching language mid-arc
   * repaints the earlier hours too instead of leaving a trail of the old
   * one. See the note on `summarize`. A save from before the second language
   * holds plain strings and still renders.
   */
  sessionNotes: Text[];

  /* Assessment mode. Undefined in an arc case. */
  findings?: Findings;
  /** The alliance when the session ended: what the patient was willing to say. */
  allianceAtAssessment?: number;
  /** The player's committed read, before they choose what to do. */
  read?: {
    severity: SeverityBand;
    ideation: IdeationLevel;
    functioning: Partial<Record<FunctionDomain, Impairment>>;
  };
  grade?: AssessmentGrade;
};

export type Action =
  | { type: 'START_SESSION' }
  | { type: 'CHOOSE'; choiceId: string }
  | { type: 'END_SESSION' }
  | { type: 'SAY'; text: string; classification: Classification }
  /** Replace a patient line with one worded to fit what was actually asked. */
  | {
      type: 'REPHRASE';
      index: number;
      text: string;
      /**
       * The language the rewrite is in.
       *
       * Required, because a rewrite is a better version of the authored
       * line in one language and says nothing about the other. Without
       * this the reducer would have to overwrite the pair with a single
       * sentence, and a player who switched afterwards would be reading
       * the wrong language for the rest of the run, and in their save.
       */
      lang: Lang;
    }
  | {
      type: 'SUBMIT_READ';
      severity: SeverityBand;
      ideation: IdeationLevel;
      functioning: Partial<Record<FunctionDomain, Impairment>>;
    }
  | { type: 'SUBMIT_DISPOSITION'; disposition: DispositionId[] };
