import { describe, expect, it } from 'vitest';
import { all, any, atLeast, atMost, evaluate, hasFlag, noFlag, readStat, vital } from '../src/engine/conditions';
import { stateWith } from './helpers';

describe('conditions', () => {
  it('reads a vital', () => {
    const s = stateWith({ alliance: 72 });
    expect(readStat(vital('alliance'), s)).toBe(72);
  });

  it('defaults unknown topic trust to 50 rather than 0', () => {
    const s = stateWith({});
    expect(readStat({ of: 'topicTrust', topic: 'nope' }, s)).toBe(50);
  });

  it('treats a missing condition as always true', () => {
    expect(evaluate(undefined, stateWith({}))).toBe(true);
  });

  it('evaluates gte and lte at the boundary inclusively', () => {
    const s = stateWith({ alliance: 50 });
    expect(evaluate(atLeast(vital('alliance'), 50), s)).toBe(true);
    expect(evaluate(atMost(vital('alliance'), 50), s)).toBe(true);
    expect(evaluate(atLeast(vital('alliance'), 51), s)).toBe(false);
  });

  it('composes and / or / not', () => {
    const s = stateWith({ alliance: 60, defenses: 30 }, { flags: ['ruptured'] });
    expect(evaluate(all(atLeast(vital('alliance'), 55), atMost(vital('defenses'), 40)), s)).toBe(true);
    expect(evaluate(all(atLeast(vital('alliance'), 80), atMost(vital('defenses'), 40)), s)).toBe(false);
    expect(evaluate(any(atLeast(vital('alliance'), 80), hasFlag('ruptured')), s)).toBe(true);
    expect(evaluate(noFlag('ruptured'), s)).toBe(false);
    expect(evaluate(noFlag('saw_pattern'), s)).toBe(true);
  });
});
