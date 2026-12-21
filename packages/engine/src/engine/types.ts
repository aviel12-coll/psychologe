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

export const SCHEMA_VERSION = 4;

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

export type TechniqueId =
  | 'reflection'
  | 'validation'
  | 'openQuestion'
  | 'psychoeducation'
  | 'interpretation'
  | 'confrontation'
  | 'silence'
  | 'boundary';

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
  | { kind: 'delayed'; afterSessions: number; effects: Effect[]; note?: string }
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
  /** What the therapist says. */
  text: string;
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
  speaker: 'patient' | 'narration';
  text: string;
  /** First matching variant replaces `text`. Lets one node serve many states. */
  variants?: { when: Condition; text: string }[];
  choices: Choice[];
};

export type SessionPlan = {
  entryNode: string;
  turnBudget: number;
  briefing: string;
};

export type CaseMode = 'arc' | 'assessment';

/**
 * Which practitioner the player is playing: 'therapist', 'teacher', ...
 *
 * A string rather than a union so a new role is a new entry in the content
 * registry (`content/roles.ts`) and never an engine change. A case without
 * one is a therapist's case, which is every case written before roles
 * existed.
 */
export type RoleId = string;

/**
 * One observable line, gated on state. The data form of the bands in
 * `signals.ts`, for a case whose person is not a patient in a chair: a
 * fifteen-year-old at the back of a classroom does not turn a ring around
 * his finger.
 */
export type SignalBand = {
  when: Condition;
  channel: 'body' | 'voice' | 'content' | 'frame';
  text: string;
};

/**
 * One line of end-of-run feedback, shown when `when` holds on the final
 * state. Written by the case author, keyed mostly on flags the choices set,
 * so the feedback is about what the player actually did rather than about
 * four hidden numbers.
 *
 *  - `strength`: something that worked, and why.
 *  - `growth`:   something worth doing differently, said as an alternative,
 *                not as a verdict.
 *  - `insight`:  what was going on for the other person, which the player
 *                may or may not have found out.
 */
export type DebriefRule = {
  when: Condition;
  kind: 'strength' | 'growth' | 'insight';
  text: string;
};

/**
 * How a case speaks, for roles other than the therapist's.
 *
 * Every field is optional and every absent field falls back to the wording
 * the engine always used, so a therapy case carries none of this and plays
 * exactly as before. Strings, not functions: a case is data and has to stay
 * JSON-serializable like everything else in this file.
 */
/** The situations `summarize()` reports on. See signals.ts. */
export type SummaryLineId =
  | 'opened'
  | 'ruptured'
  | 'insight'
  | 'pleasantNothing'
  | 'guarded'
  | 'overwhelmed'
  | 'quiet';

/**
 * The lines `reviewArc()` writes. See review.ts.
 *
 * One id per sentence the account can contain, so a case can replace any of
 * them without replacing the logic that decides which ones apply. The names
 * follow the branch that produces them: the four `arrival*` lines are the
 * four situations an arc can end in, and `opened` is the turning point.
 */
export type ReviewLineId =
  | 'dropoutAfterFirst'
  | 'dropoutAfter'
  | 'dropoutCracked'
  | 'dropoutWoreThrough'
  | 'dropoutNotAFailure'
  | 'completed'
  | 'ongoing'
  | 'arrivalInsightHeld'
  | 'arrivalInsightAtCost'
  | 'arrivalAllianceOnly'
  | 'arrivalNowhere'
  | 'opened';

export type CasePresentation = {
  /** Narration opening each session. `{n}` is the 1-based session number. */
  sessionMarker?: string;
  /** Session note when the turn budget runs out mid-scene. */
  timeUpNote?: string;
  /** Session note when the alliance falls to the dropout line. */
  dropoutNote?: string;
  /** What the other person says when nothing authored fits the player's words. */
  didNotFollow?: string;
  /** The role's own names for the eight moves ("פסיכואדוקציה" is not a teacher's word). */
  techniqueLabels?: Partial<Record<TechniqueId, string>>;
  /** Replaces the default observation bands entirely. */
  signals?: SignalBand[];
  /**
   * The case's own wording for the end-of-session gist. Same triggers as
   * `summarize()` in signals.ts (the hidden deltas across the hour), only the
   * sentences differ: "הוא יצא מהחדר פחות לבד" is a therapy room, not a
   * classroom. Any line left out keeps the default.
   */
  summaryLines?: Partial<Record<SummaryLineId, string>>;
  /**
   * The case's own wording for the arc's closing account.
   *
   * Same branches as `closingLines()` in review.ts, only the sentences
   * differ. The defaults are a therapy room: they say "הפגישה", they call
   * the six hours "הקשת", and the line about dropout not being a failure
   * ends by mentioning experienced therapists, which is the wrong comfort
   * to offer someone practising to teach. Any line left out keeps the
   * default, so a case can replace one sentence and inherit the rest.
   *
   * Placeholders, replaced where they appear: `{session}` is an ordinal
   * from `sessionOrdinals`, `{held}` is how many meetings happened and
   * `{planned}` how many were scheduled. Both counts are digits, which do
   * not inflect; an ordinal does, which is what `sessionOrdinals` is for.
   */
  reviewLines?: Partial<Record<ReviewLineId, string>>;
  /**
   * Ordinals for `{session}`, first to last.
   *
   * The defaults are feminine, because a therapist's meeting is a פגישה. A
   * teacher's is a מפגש, which is masculine, so a case that renames the
   * noun in `reviewLines` and keeps these would produce "המפגש השלישית":
   * the right noun with the wrong ordinal, which is the same Hebrew bug
   * this codebase keeps finding, one axis over. Past the end of the list
   * the review falls back to a plain number rather than guessing.
   */
  sessionOrdinals?: string[];
  /** End-of-run feedback. Absent means the case has none beyond the arc review. */
  debrief?: {
    /** Headline when every session was held. */
    completed: string;
    /** Headline when the alliance fell to the dropout line. */
    dropout: string;
    rules: DebriefRule[];
  };
};

export type PatientCase = {
  id: string;
  name: string;
  age: number;
  presenting: string;
  referral: string;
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
  /** Absent means 'therapist'. See `RoleId`. */
  role?: RoleId;
  /** Role-specific wording, signals and feedback. See `CasePresentation`. */
  presentation?: CasePresentation;
};

/* ----------------------------------------------------------- state */

export type TranscriptEntry =
  | { who: 'patient' | 'narration'; text: string }
  /**
   * `technique` is null when the turn matched nothing the case authors wrote.
   *
   * Null rather than optional, so that both renderers have to say what they
   * do about it. The reducer used to label these 'openQuestion', which meant
   * the transcript asserted a technique in the one case where the whole point
   * is that nobody could name one: the patient says she did not understand
   * the question, and directly above it the game calls it an open question.
   */
  | { who: 'therapist'; text: string; technique: TechniqueId | null };

export type DelayedEffect = { fireAtSession: number; effects: Effect[]; note?: string };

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
  /** Notes surfaced to the player at the session summary. */
  sessionNotes: string[];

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
  | { type: 'REPHRASE'; index: number; text: string }
  | {
      type: 'SUBMIT_READ';
      severity: SeverityBand;
      ideation: IdeationLevel;
      functioning: Partial<Record<FunctionDomain, Impairment>>;
    }
  | { type: 'SUBMIT_DISPOSITION'; disposition: DispositionId[] };
