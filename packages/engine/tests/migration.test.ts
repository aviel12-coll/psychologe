import { describe, expect, it } from 'vitest';
import { deserialize, migrate, serialize } from '../src/engine/save';
import { initGame, reducer } from '../src/engine/reducer';
import { SCHEMA_VERSION } from '../src/engine/types';
import { itay, noa } from '../src/content';

/**
 * Old saves, frozen as literals.
 *
 * `save.test.ts` builds its old saves by taking a current `initGame` and
 * deleting a field. That tests the migration against today's shape of the
 * state, which is the one shape guaranteed not to be the problem: the whole
 * risk is that `GameState` has moved since the save was written. A literal
 * cannot drift. If a required field is added without a migration, these stop
 * loading, which is exactly what did not happen when the functioning axis
 * arrived and left three required fields unmigrated behind a schema that
 * still said 2.
 *
 * Never edit a fixture. Add the next one.
 */

/** An arc run mid-session, as schema 1 wrote it: no assessment fields at all. */
const V1_ARC = {
  schemaVersion: 1,
  seed: 11,
  rngCursor: 0,
  caseId: 'itay',
  phase: 'in_session',
  sessionIndex: 0,
  nodeId: 's1_notsure',
  turnsRemaining: 4,
  vitals: { alliance: 38, distress: 44, insight: 15, defenses: 58 },
  sessionStartVitals: { alliance: 35, distress: 40, insight: 15, defenses: 60 },
  topicTrust: { work: 50, father: 50, shame: 50, avoidance: 50 },
  flags: [],
  recentTechniques: ['reflection', 'validation'],
  transcript: [
    { who: 'narration', text: '— פגישה 1 —' },
    { who: 'patient', text: 'אני לא ממש יודע למה אני פה, האמת.' },
    { who: 'therapist', text: 'ומה אתה חושב?', technique: 'openQuestion' },
  ],
  pending: [],
  history: [],
  outcome: 'ongoing',
  sessionNotes: [],
} as const;

/**
 * An assessment run at the disposition step, as a build before the functioning
 * axis wrote it. `findings` has no `functioning` and `read` has only severity
 * and ideation, and the schema said 2 because that commit did not bump it.
 *
 * This is the save that migrated clean and then threw
 * `Cannot read properties of undefined (reading 'work')` out of `grade`,
 * leaving the run permanently unfinishable.
 */
const V2_ASSESSMENT_PRE_FUNCTIONING = {
  schemaVersion: 2,
  seed: 5,
  rngCursor: 0,
  caseId: 'noa',
  phase: 'disposition',
  sessionIndex: 0,
  nodeId: null,
  turnsRemaining: 0,
  vitals: { alliance: 64, distress: 50, insight: 30, defenses: 40 },
  sessionStartVitals: { alliance: 45, distress: 55, insight: 25, defenses: 50 },
  topicTrust: { divorce: 55, daughter: 60, work: 50, body: 48 },
  flags: ['acknowledgedIdeation'],
  recentTechniques: ['validation', 'openQuestion'],
  transcript: [{ who: 'narration', text: '— אינטייק —' }],
  pending: [],
  history: [
    {
      index: 0,
      vitalsBefore: { alliance: 45, distress: 55, insight: 25, defenses: 50 },
      vitalsAfter: { alliance: 64, distress: 50, insight: 30, defenses: 40 },
      techniquesUsed: ['validation', 'openQuestion'],
      turnsUsed: 20,
    },
  ],
  outcome: 'ongoing',
  sessionNotes: [],
  allianceAtAssessment: 64,
  findings: {
    phq9: { mood: 3, sleep: 2 },
    ideation: 3,
    askedDirectly: true,
    askedPlan: false,
    askedMeans: false,
    askedPriorAttempt: false,
    protective: ['daughter'],
    noticedSigns: ['sleep'],
  },
  read: { severity: 'moderate', ideation: 3 },
} as const;

const asRaw = (o: unknown) => JSON.parse(JSON.stringify(o)) as Record<string, unknown>;

describe('saves written by builds that no longer exist', () => {
  it('loads a schema 1 arc run and keeps it an arc run', () => {
    const s = migrate(asRaw(V1_ARC));
    expect(s.schemaVersion).toBe(SCHEMA_VERSION);
    expect(s.caseId).toBe('itay');
    expect(s.blind).toBe(false);
    expect(s.findings).toBeUndefined();
    expect(s.vitals).toEqual(V1_ARC.vitals);
  });

  it('carries on playing a schema 1 arc run', () => {
    const s = migrate(asRaw(V1_ARC));
    const after = reducer(s, { type: 'CHOOSE', choiceId: 's1_notsure_validate' }, itay);
    expect(after.nodeId).toBe('s1_shame');
    expect(after.turnsRemaining).toBe(3);
  });

  it('repairs the assessment save that used to be unfinishable', () => {
    const s = migrate(asRaw(V2_ASSESSMENT_PRE_FUNCTIONING));
    expect(s.schemaVersion).toBe(SCHEMA_VERSION);
    expect(s.findings?.functioning).toEqual({});
    expect(s.read?.functioning).toEqual({});
  });

  it('lets that run reach its debrief instead of throwing', () => {
    const s = migrate(asRaw(V2_ASSESSMENT_PRE_FUNCTIONING));
    const after = reducer(s, { type: 'SUBMIT_DISPOSITION', disposition: ['safetyPlan'] }, noa);
    expect(after.phase).toBe('debrief');
    expect(after.grade).toBeDefined();
    // Never asked, because the build it was played on could not ask.
    expect(after.grade!.functioning.unasked.sort()).toEqual(
      ['family', 'selfCare', 'social', 'work'],
    );
  });

  it('does not invent assessment state for an arc save', () => {
    const s = migrate(asRaw(V1_ARC));
    expect(s.findings).toBeUndefined();
    expect(s.read).toBeUndefined();
    expect(s.grade).toBeUndefined();
  });

  it('does not invent a read for an assessment that never committed one', () => {
    const raw = asRaw(V2_ASSESSMENT_PRE_FUNCTIONING);
    delete raw.read;
    raw.phase = 'formulation';
    const s = migrate(raw);
    expect(s.read).toBeUndefined();
    expect(s.findings?.functioning).toEqual({});
  });

  it('fills a stored grade so an old debrief still renders', () => {
    const raw = asRaw(V2_ASSESSMENT_PRE_FUNCTIONING);
    raw.phase = 'debrief';
    raw.grade = { severity: {}, ideation: {}, disposition: { missing: [], excessive: [] }, tier: 'low', notes: [] };
    const s = migrate(raw);
    expect(s.grade!.functioning).toEqual({ missed: [], invented: [], unasked: ['work', 'family', 'social', 'selfCare'] });
  });

  it('still round-trips a current save unchanged', () => {
    const s = initGame(noa, 2);
    expect(deserialize(serialize(s))).toEqual(s);
  });
});

describe('saves that are not saves', () => {
  it('refuses an empty object instead of calling it a game', () => {
    expect(() => deserialize('{}')).toThrow(/missing or has malformed fields/);
  });

  it('refuses a truncated save rather than failing later inside the reducer', () => {
    const half = asRaw(V1_ARC);
    delete half.vitals;
    delete half.flags;
    expect(() => migrate(half)).toThrow(/vitals/);
  });

  it('refuses things that are not objects', () => {
    for (const json of ['5', '[]', '"hi"', 'null']) {
      expect(() => deserialize(json), json).toThrow();
    }
  });

  it('refuses a save whose vitals are not numbers', () => {
    const bad = asRaw(V1_ARC);
    bad.vitals = { alliance: 'high', distress: 1, insight: 1, defenses: 1 };
    expect(() => migrate(bad)).toThrow(/vitals/);
  });

  it('refuses NaN in the vitals, which would disable every gate silently', () => {
    const bad = asRaw(V1_ARC);
    bad.vitals = { alliance: NaN, distress: 1, insight: 1, defenses: 1 };
    expect(() => migrate(bad)).toThrow(/vitals/);
  });

  /**
   * The one that matters most: a non-numeric version used to read as 0, so
   * every migration ran again, and the step that adds `blind` assigns false
   * outright. A blind run came back sighted, silently.
   */
  it('refuses a non-numeric schema version rather than un-blinding the run', () => {
    const odd = { ...asRaw(V1_ARC), schemaVersion: '1', blind: true };
    expect(() => migrate(odd)).toThrow(/non-numeric schema version/);
  });

  it('refuses a fractional or negative version', () => {
    expect(() => migrate({ ...asRaw(V1_ARC), schemaVersion: 2.5 })).toThrow();
    expect(() => migrate({ ...asRaw(V1_ARC), schemaVersion: -1 })).toThrow();
  });

  it('still refuses a save from a newer build', () => {
    expect(() => migrate({ ...asRaw(V1_ARC), schemaVersion: SCHEMA_VERSION + 1 })).toThrow(
      /newer version/,
    );
  });
});
