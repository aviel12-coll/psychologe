import { describe, expect, it } from 'vitest';
import { applyEffect, clamp100 } from '../src/engine/effects';
import { initGame, reducer } from '../src/engine/reducer';
import type { GameState } from '../src/engine/types';
import { itay, noa } from '../src/content';

const atAlliance = (alliance: number): GameState => {
  const base = initGame(noa, 1);
  return { ...base, phase: 'in_session', vitals: { ...base.vitals, alliance } };
};

describe('an admission, once made, is not taken back', () => {
  /**
   * `discloseBinary` says of itself that a guarded patient saying "no" to a
   * plan tells you nothing, because that is also what a guarded patient with
   * a plan says. So a second ask at a lower alliance carries no information,
   * and writing its `false` over an earlier `true` is the engine forgetting
   * something the patient said out loud.
   */
  for (const [detail, field] of [
    ['means', 'disclosedMeans'],
    ['plan', 'disclosedPlan'],
    ['priorAttempt', 'disclosedPriorAttempt'],
  ] as const) {
    it(`keeps ${field} once the patient has admitted it`, () => {
      const truth = { ...noa.truth!, hasPlan: true, hasMeans: true, priorAttempt: true };
      const open = applyEffect(atAlliance(90), { kind: 'probeDetail', detail }, truth);
      expect(open.findings![field]).toBe(true);

      // The alliance collapses and the player asks again.
      const guarded = applyEffect(
        { ...open, vitals: { ...open.vitals, alliance: 20 } },
        { kind: 'probeDetail', detail },
        truth,
      );
      expect(guarded.findings![field]).toBe(true);
      expect(guarded.findings!.askedMeans || guarded.findings!.askedPlan || guarded.findings!.askedPriorAttempt).toBe(true);
    });

    it(`still lets ${field} be earned on a better alliance`, () => {
      const truth = { ...noa.truth!, hasPlan: true, hasMeans: true, priorAttempt: true };
      const guarded = applyEffect(atAlliance(20), { kind: 'probeDetail', detail }, truth);
      expect(guarded.findings![field]).toBe(false);

      const open = applyEffect(
        { ...guarded, vitals: { ...guarded.vitals, alliance: 90 } },
        { kind: 'probeDetail', detail },
        truth,
      );
      expect(open.findings![field]).toBe(true);
    });
  }

  it('never turns a true admission into a false one for a patient who has none', () => {
    const truth = { ...noa.truth!, hasPlan: false, hasMeans: false, priorAttempt: false };
    for (const detail of ['plan', 'means', 'priorAttempt'] as const) {
      const asked = applyEffect(atAlliance(95), { kind: 'probeDetail', detail }, truth);
      const field = (
        { plan: 'disclosedPlan', means: 'disclosedMeans', priorAttempt: 'disclosedPriorAttempt' } as const
      )[detail];
      expect(asked.findings![field]).toBe(false);
    }
  });

  /**
   * The graded functioning domains are deliberately not sticky: a lower answer
   * at a lower alliance is the patient minimizing, which is the thing that
   * axis exists to model. Admissions stick, estimates move.
   */
  it('lets a functioning estimate move with the alliance, unlike an admission', () => {
    const truth = noa.truth!;
    const open = applyEffect(atAlliance(95), { kind: 'probeFunction', domain: 'work' }, truth);
    const guarded = applyEffect(
      { ...open, vitals: { ...open.vitals, alliance: 10 } },
      { kind: 'probeFunction', domain: 'work' },
      truth,
    );
    expect(guarded.findings!.functioning.work).toBeLessThanOrEqual(
      open.findings!.functioning.work!,
    );
  });
});

describe('topic trust stays in range, whichever writer moved it', () => {
  it('is clamped when a technique pushes it over the top', () => {
    const base = initGame(itay, 1);
    const s: GameState = {
      ...base,
      phase: 'in_session',
      nodeId: 's1_shame',
      turnsRemaining: 5,
      vitals: { ...base.vitals, alliance: 40 },
      topicTrust: { ...base.topicTrust, shame: 99 },
      transcript: [],
    };
    // A validation tagged `shame`, which adds its alliance delta to the topic.
    const after = reducer(s, { type: 'CHOOSE', choiceId: 's1_shame_validate' }, itay);
    expect(after.topicTrust.shame).toBeLessThanOrEqual(100);
    expect(after.topicTrust.shame).toBeGreaterThan(99);
  });

  it('is clamped when a technique drives it under the floor', () => {
    const base = initGame(itay, 1);
    const s: GameState = {
      ...base,
      phase: 'in_session',
      nodeId: 's1_shame',
      turnsRemaining: 5,
      vitals: { ...base.vitals, alliance: 40 },
      topicTrust: { ...base.topicTrust, shame: 1 },
      transcript: [],
    };
    const after = reducer(s, { type: 'CHOOSE', choiceId: 's1_shame_confront' }, itay);
    expect(after.topicTrust.shame).toBeGreaterThanOrEqual(0);
  });

  it('is rounded like everything else, rather than accumulating float drift', () => {
    const base = initGame(itay, 1);
    let s: GameState = {
      ...base,
      phase: 'in_session',
      nodeId: 's1_shame',
      turnsRemaining: 9,
      transcript: [],
    };
    s = reducer(s, { type: 'CHOOSE', choiceId: 's1_shame_validate' }, itay);
    for (const v of Object.values(s.topicTrust)) {
      expect(Math.round(v * 100) / 100).toBe(v);
    }
  });

  it('is clamped by the effect writer too, which it always was', () => {
    const base = initGame(itay, 1);
    const s = { ...base, topicTrust: { ...base.topicTrust, work: 98 } };
    const up = applyEffect(s, { kind: 'topicTrust', topic: 'work', delta: 50 });
    expect(up.topicTrust.work).toBe(100);
    const down = applyEffect(s, { kind: 'topicTrust', topic: 'work', delta: -200 });
    expect(down.topicTrust.work).toBe(0);
  });

  it('clamps and rounds to two places', () => {
    expect(clamp100(150)).toBe(100);
    expect(clamp100(-5)).toBe(0);
    expect(clamp100(66.39999999999999)).toBe(66.4);
  });
});
