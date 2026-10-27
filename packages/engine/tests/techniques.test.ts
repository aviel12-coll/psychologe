import { describe, expect, it } from 'vitest';
import { resolveTechnique } from '../src/engine/techniques';
import { stateWith } from './helpers';

/**
 * These are the design-pillar tests. If one of them starts passing for the
 * wrong reason, the game has quietly become a quiz with correct answers.
 */
describe('state-dependent interventions', () => {
  it('interpretation builds insight when the alliance can carry it', () => {
    const d = resolveTechnique('interpretation', stateWith({ alliance: 75 }));
    expect(d.insight).toBeGreaterThan(0);
    expect(d.alliance ?? 0).toBeGreaterThan(0);
  });

  it('the same interpretation ruptures when the alliance cannot', () => {
    const d = resolveTechnique('interpretation', stateWith({ alliance: 30 }));
    expect(d.insight).toBe(0);
    expect(d.alliance ?? 0).toBeLessThan(0);
    expect(d.defenses ?? 0).toBeGreaterThan(0);
  });

  it('confrontation flips sign across its alliance threshold', () => {
    const low = resolveTechnique('confrontation', stateWith({ alliance: 50, defenses: 30 }));
    const high = resolveTechnique('confrontation', stateWith({ alliance: 80, defenses: 30 }));
    expect(low.insight).toBe(0);
    expect(high.insight ?? 0).toBeGreaterThan(0);
    expect(high.alliance ?? 0).toBeGreaterThan(low.alliance ?? 0);
  });

  it('psychoeducation lands badly on someone who is flooded', () => {
    const calm = resolveTechnique('psychoeducation', stateWith({ distress: 30 }));
    const flooded = resolveTechnique('psychoeducation', stateWith({ distress: 85 }));
    expect(calm.alliance ?? 0).toBeGreaterThan(0);
    expect(flooded.alliance ?? 0).toBeLessThan(0);
  });

  it('boundary-setting reads as care when the patient is testing the frame', () => {
    const plain = resolveTechnique('boundary', stateWith({}));
    const testing = resolveTechnique('boundary', stateWith({}, { flags: ['testing_limits'] }));
    expect(plain.alliance ?? 0).toBeLessThan(0);
    expect(testing.alliance ?? 0).toBeGreaterThan(0);
  });
});

describe('no dominant strategy', () => {
  it('the safe move stops paying once rapport is already high', () => {
    const early = resolveTechnique('validation', stateWith({ alliance: 40 }));
    const late = resolveTechnique('validation', stateWith({ alliance: 90 }));
    expect((late.alliance ?? 0)).toBeLessThan(early.alliance ?? 0);
  });

  it('repetition has diminishing returns', () => {
    const first = resolveTechnique('validation', stateWith({ alliance: 40 }));
    const second = resolveTechnique(
      'validation',
      stateWith({ alliance: 40 }, { recentTechniques: ['validation'] }),
    );
    expect(second.alliance ?? 0).toBeLessThan(first.alliance ?? 0);
    expect(second.alliance ?? 0).toBeGreaterThan(0);
  });

  it('spamming one technique becomes actively harmful', () => {
    const spammed = resolveTechnique(
      'validation',
      stateWith({ alliance: 40 }, { recentTechniques: ['validation', 'validation', 'validation'] }),
    );
    expect(spammed.alliance ?? 0).toBeLessThan(0);
    expect(spammed.defenses ?? 0).toBeGreaterThan(0);
  });

  it('insight gets harder to win as there is more of it', () => {
    const early = resolveTechnique('interpretation', stateWith({ alliance: 75, insight: 10 }));
    const late = resolveTechnique('interpretation', stateWith({ alliance: 75, insight: 85 }));
    expect(late.insight ?? 0).toBeGreaterThan(0);
    expect(late.insight ?? 0).toBeLessThan((early.insight ?? 0) / 2);
  });

  it('losing ground is never discounted, only gaining it', () => {
    // The backfire costs the same at any level of insight.
    const low = resolveTechnique('confrontation', stateWith({ alliance: 30, insight: 10 }));
    const high = resolveTechnique('confrontation', stateWith({ alliance: 30, insight: 90 }));
    expect(low.alliance).toBe(high.alliance);
    expect(low.defenses).toBe(high.defenses);
  });

  it('fatigue only looks at the recent window, so varying your moves resets it', () => {
    const varied = resolveTechnique(
      'validation',
      stateWith(
        { alliance: 40 },
        { recentTechniques: ['validation', 'reflection', 'silence', 'openQuestion', 'reflection'] },
      ),
    );
    const first = resolveTechnique('validation', stateWith({ alliance: 40 }));
    expect(varied.alliance).toBe(first.alliance);
  });
});
