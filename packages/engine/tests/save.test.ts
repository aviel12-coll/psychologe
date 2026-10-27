import { describe, expect, it } from 'vitest';
import { deserialize, migrate, serialize } from '../src/engine/save';
import { initGame, reducer } from '../src/engine/reducer';
import { SCHEMA_VERSION } from '../src/engine/types';
import { testCase } from './helpers';

describe('saves', () => {
  it('round-trips a mid-run state exactly', () => {
    let s = reducer(initGame(testCase, 11), { type: 'START_SESSION' }, testCase);
    s = reducer(s, { type: 'CHOOSE', choiceId: 's1_open_question' }, testCase);
    expect(deserialize(serialize(s))).toEqual(s);
  });

  it('a restored save continues the run identically', () => {
    let s = reducer(initGame(testCase, 11), { type: 'START_SESSION' }, testCase);
    s = reducer(s, { type: 'CHOOSE', choiceId: 's1_open_question' }, testCase);

    const direct = reducer(s, { type: 'CHOOSE', choiceId: 's1_notsure_validate' }, testCase);
    const restored = reducer(
      deserialize(serialize(s)),
      { type: 'CHOOSE', choiceId: 's1_notsure_validate' },
      testCase,
    );
    expect(restored).toEqual(direct);
  });

  it('migrates a pre-versioned save instead of discarding it', () => {
    const old = { ...initGame(testCase, 1) } as Record<string, unknown>;
    delete old.sessionStartVitals;
    old.schemaVersion = 0;

    const migrated = migrate(old);
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.sessionStartVitals).toEqual(migrated.vitals);
  });

  it('refuses a save from a future version rather than corrupting it', () => {
    const future = { ...initGame(testCase, 1), schemaVersion: SCHEMA_VERSION + 1 };
    expect(() => migrate(future as unknown as Record<string, unknown>)).toThrow(/newer version/);
  });
});
