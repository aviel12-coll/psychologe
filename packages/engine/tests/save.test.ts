import { describe, expect, it } from 'vitest';
import { deserialize, migrate, serialize } from '../src/engine/save';
import { initGame, reducer } from '../src/engine/reducer';
import { SCHEMA_VERSION } from '../src/engine/types';
import { t } from '../src/i18n/lang';
import type { Lang } from '../src/i18n/lang';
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

describe('a save written before the second language', () => {
  /**
   * The compatibility requirement, as a test.
   *
   * `Text` is `string | { he, en }` and the bare string means Hebrew
   * precisely so this works: a save written when the game had one language
   * holds rendered Hebrew in its transcript and its session notes, and it
   * has to keep loading and keep rendering. The alternative was a migration
   * that invented an English half for sentences nobody translated, which
   * would have been worse than leaving them in Hebrew.
   */
  const legacy = () => {
    let s = reducer(initGame(testCase, 4), { type: 'START_SESSION' }, testCase);
    s = reducer(s, { type: 'CHOOSE', choiceId: 's1_open_question' }, testCase);
    // Flatten it the way the old engine would have written it.
    return {
      ...s,
      transcript: s.transcript.map((e) => ({ ...e, text: t(e.text, 'he') })),
      sessionNotes: s.sessionNotes.map((n) => t(n, 'he')),
    };
  };

  it('loads, with its Hebrew intact', () => {
    const loaded = deserialize(serialize(legacy()));
    expect(loaded).not.toBeNull();
    for (const entry of loaded!.transcript) {
      expect(typeof entry.text).toBe('string');
    }
  });

  it('still renders, in either language, without inventing a translation', () => {
    const loaded = deserialize(serialize(legacy()))!;
    const lines = (lang: Lang) => loaded.transcript.map((e) => t(e.text, lang));
    // The old sentences stay Hebrew in both, because that is all the save
    // has. Showing the player Hebrew is honest; showing them `undefined`
    // or an empty line would not be.
    expect(lines('en')).toEqual(lines('he'));
    expect(lines('en').join(' ')).toMatch(/[א-ת]/);
  });

  it('keeps playing from where it was', () => {
    const loaded = deserialize(serialize(legacy()))!;
    const next = reducer(loaded, { type: 'CHOOSE', choiceId: 's1_notsure_validate' }, testCase);
    expect(next.turnsRemaining).toBe(loaded.turnsRemaining - 1);
    // And anything written after the load is a pair again, so the rest of
    // the run switches language properly even though its start cannot.
    const fresh = next.transcript.slice(loaded.transcript.length);
    expect(fresh.length).toBeGreaterThan(0);
  });
});
