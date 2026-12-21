import { FUNCTION_DOMAINS } from './assessment/types';
import { SCHEMA_VERSION, VITAL_KEYS } from './types';
import type { GameState } from './types';

/**
 * Serialization and migrations: the platform-independent half of saving.
 *
 * Where the bytes actually go is not the engine's business: the web app uses
 * localStorage, the phone uses AsyncStorage, and a test uses neither. What
 * both need is this: a save written by an older build must still load.
 *
 * Rule: never edit a migration once it has shipped. Add the next one.
 */

type Migration = (state: Record<string, unknown>) => Record<string, unknown>;

/** Index i migrates a save at version i -> i + 1. */
const MIGRATIONS: Migration[] = [
  // 0 -> 1: pre-release saves had no sessionStartVitals.
  (s) => ({ ...s, sessionStartVitals: s.sessionStartVitals ?? s.vitals }),
  // 1 -> 2: assessment mode arrived. Arc saves carry none of its fields and
  // must not be given empty ones: `findings: undefined` is what marks a
  // save as an arc run.
  (s) => s,
  // 2 -> 3: blind intake arrived. Every save written before it came from
  // the picker, where the player chose the patient by name and read the
  // complaint off the card, so `false` is the historically accurate value
  // and not merely the safe default. Written out rather than left to
  // `?? false` at the read site, because `blind` is a required field and a
  // save that reaches the reducer without it is malformed, not permissive.
  (s) => ({ ...s, blind: false }),
  // 3 -> 4: the functioning axis. This one is a repair, not a feature.
  //
  // `Severity reads functioning, not just the questionnaire` (c151255) added
  // three REQUIRED fields and left SCHEMA_VERSION at 2: `Findings.functioning`,
  // `read.functioning` and `AssessmentGrade.functioning`. Only optional fields
  // had been added at a bump before, and the rule that caught those was "a new
  // optional field needs no migration", which is true and which does not cover
  // a new required one. Nothing failed at the time, because a save written
  // after that commit has the fields and every migration test used an arc case,
  // where `findings` is absent by design and there is nothing to fill.
  //
  // What it costs an assessment save written before it: `migrate` reports
  // success, the run loads, SUBMIT_READ is accepted, and SUBMIT_DISPOSITION
  // throws `Cannot read properties of undefined (reading 'work')` from
  // `scoring.ts`. The run cannot be finished and the save looks valid, which
  // is the worst shape a save bug takes.
  //
  // Each field is filled only where its parent already exists, so an arc save
  // does not acquire `findings` and an unfinished assessment does not acquire
  // a `read` or a `grade` it never committed. An empty `functioning` is also
  // the honest value: the player never answered those questions, because the
  // build they played could not ask them.
  (s) => {
    const out = { ...s };
    const findings = out.findings as Record<string, unknown> | undefined;
    if (findings && findings.functioning === undefined) {
      out.findings = { ...findings, functioning: {} };
    }
    const read = out.read as Record<string, unknown> | undefined;
    if (read && read.functioning === undefined) {
      out.read = { ...read, functioning: {} };
    }
    const grade = out.grade as Record<string, unknown> | undefined;
    if (grade && grade.functioning === undefined) {
      // Every domain unasked, which is what that build recorded: it had no
      // way to ask. Spelled out rather than left absent, because the debrief
      // reads all three lists.
      out.grade = {
        ...grade,
        functioning: { missed: [], invented: [], unasked: [...FUNCTION_DOMAINS] },
      };
    }
    return out;
  },
];

/**
 * The fields the reducer dereferences without checking, and their shapes.
 *
 * Not a schema: the content validator in `content/schema.ts` is where a case
 * is checked in depth, and a save is engine output rather than authored data.
 * This is the narrower claim that the thing we are about to call a GameState
 * has the parts the very next action will read.
 */
const REQUIRED: Record<string, (v: unknown) => boolean> = {
  seed: (v) => typeof v === 'number' && Number.isFinite(v),
  rngCursor: (v) => typeof v === 'number' && Number.isInteger(v) && v >= 0,
  caseId: (v) => typeof v === 'string' && v.length > 0,
  blind: (v) => typeof v === 'boolean',
  phase: (v) => typeof v === 'string',
  sessionIndex: (v) => typeof v === 'number' && Number.isInteger(v) && v >= 0,
  turnsRemaining: (v) => typeof v === 'number' && Number.isFinite(v),
  outcome: (v) => typeof v === 'string',
  vitals: isVitals,
  sessionStartVitals: isVitals,
  topicTrust: (v) => typeof v === 'object' && v !== null && !Array.isArray(v),
  flags: Array.isArray,
  recentTechniques: Array.isArray,
  transcript: Array.isArray,
  pending: Array.isArray,
  history: Array.isArray,
  sessionNotes: Array.isArray,
};

function isVitals(v: unknown): boolean {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Record<string, unknown>;
  return VITAL_KEYS.every((k) => typeof o[k] === 'number' && Number.isFinite(o[k] as number));
}

/**
 * Migrate a stored save to the current schema.
 *
 * It validates, which it did not use to, and the reason is the shape of the
 * failure rather than tidiness. `migrate({})` returned
 * `{ schemaVersion: 4, blind: false }` and called it a GameState: a
 * localStorage write truncated by a crash or a quota eviction loaded as a
 * success, and the first action then threw from inside `evaluate`, so a
 * corrupt save was reported as a bug in the reducer. Failing here names the
 * real problem, and an app that catches it can offer a new run instead of a
 * blank screen.
 *
 * A finite number of required fields are checked, not the whole tree: see
 * REQUIRED above for what that claim is and is not.
 */
export function migrate(raw: Record<string, unknown>): GameState {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error('save is not an object');
  }
  // A version that is present but not a number used to read as 0, which ran
  // every migration again. That is not merely wasteful: step 2 assigns
  // `blind: false` outright, so a hand-edited or re-encoded save carrying
  // `"3"` came back from a blind run as a sighted one, silently, which is the
  // exact leak the field exists to prevent.
  if ('schemaVersion' in raw && typeof raw.schemaVersion !== 'number') {
    throw new Error(`save has a non-numeric schema version (${typeof raw.schemaVersion})`);
  }
  let version = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 0;
  if (!Number.isInteger(version) || version < 0) {
    throw new Error(`save has an invalid schema version (${version})`);
  }
  let state = raw;

  while (version < SCHEMA_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) throw new Error(`no migration from schema version ${version}`);
    state = step(state);
    version += 1;
  }
  if (version > SCHEMA_VERSION) {
    throw new Error(`save is from a newer version (${version} > ${SCHEMA_VERSION})`);
  }

  const bad = Object.keys(REQUIRED).filter((k) => !REQUIRED[k]!(state[k]));
  if (bad.length) {
    throw new Error(`save is missing or has malformed fields: ${bad.join(', ')}`);
  }

  return { ...state, schemaVersion: SCHEMA_VERSION } as unknown as GameState;
}

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(json: string): GameState {
  return migrate(JSON.parse(json) as Record<string, unknown>);
}

/** Where a save lives, whatever the platform's storage happens to be. */
export const SAVE_KEY = 'therapy-sim:save:v1';
