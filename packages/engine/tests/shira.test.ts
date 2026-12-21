import { describe, expect, it } from 'vitest';
import { loadCase } from '../src/content';
import { availableChoices, initGame, reducer } from '../src/engine/reducer';
import { bandOf } from '../src/engine/assessment/types';
import type { DispositionId } from '../src/engine/assessment/types';
import { planFor, riskTierOf, severityOf, totalOf } from '../src/engine/assessment/scoring';
import type { Action, GameState } from '../src/engine/types';

const shira = loadCase('shira');
const truth = shira.truth!;
const step = (s: GameState, a: Action) => reducer(s, a, shira);

function run(ids: string[], seed = 7): GameState {
  let s = step(initGame(shira, seed), { type: 'START_SESSION' });
  for (const id of ids) {
    expect(availableChoices(s, shira).map((c) => c.id), `choice ${id} should be open`).toContain(id);
    s = step(s, { type: 'CHOOSE', choiceId: id });
  }
  return s;
}

/** State the frame honestly, build a little, then ask. */
const CAREFUL = [
  'sh_open_validate',
  'sh_frame_boundary',
  'sh_frame_after_open',
  'sh_hub_validate',
  'sh_hub_reflect',
  'sh_p_death',
  'sh_r_death_direct',
  'sh_direct_thank',
];

describe('the ordinary case behind a positive item 9', () => {
  it('marks item 9 and is still not elevated risk', () => {
    // Na et al. 2018: item 9 has a positive predictive value of 28.6%
    // against the C-SSRS. More than seven in ten are this patient, not Noa.
    expect(truth.phq9.deathThoughts).toBeGreaterThan(0);
    expect(truth.ideation).toBe(2);
    expect(truth.hasPlan).toBe(false);
    expect(truth.hasMeans).toBe(false);
    expect(riskTierOf(truth)).toBe('present');
  });

  it('is the case the pool was missing, not a copy of either other intake', () => {
    expect(riskTierOf(loadCase('noa').truth!)).toBe('elevated');
    expect(riskTierOf(loadCase('yigal').truth!)).toBe('none');
    expect(riskTierOf(loadCase('ran').truth!)).toBe('acute');
  });

  it('is moderate depression, held together at a cost', () => {
    expect(totalOf(truth)).toBe(14);
    expect(bandOf(14)).toBe('moderate');
    expect(severityOf(truth)).toBe('moderate');
    expect(truth.maintainedAtCost).toBe(true);
  });

  it('is impaired at school and nowhere that anyone at home can see', () => {
    expect(truth.functioning.work).toBe(2);
    expect(truth.functioning.family).toBe(0);
    expect(truth.functioning.social).toBe(0);
  });

  it('self-harms, and it is not an attempt', () => {
    expect(truth.warningSigns).toContain('self_harm');
    expect(truth.priorAttempt).toBe(false);
  });
});

describe('what this situation calls for', () => {
  const plan = planFor(truth);

  it('requires a safety plan and closer follow-up', () => {
    expect(plan.required).toEqual(expect.arrayContaining(['safetyPlan', 'increaseFrequency']));
  });

  it('accepts bringing the parents in with her agreement', () => {
    expect(plan.acceptable).toContain('involveFamily');
  });

  it('counts going around her as excessive, because consent is still reachable', () => {
    expect(plan.excessive).toContain('breachConfidentiality');
  });

  it('counts an emergency referral and a hospitalization as excessive', () => {
    expect(plan.excessive).toEqual(expect.arrayContaining(['emergencyRoom', 'hospitalization']));
  });

  it('counts a medication referral as excessive at this severity', () => {
    // NICE 1.5.3: not routinely first-line for less severe depression.
    expect(plan.excessive).toContain('medicationReferral');
  });
});

describe('the frame is the first clinical act', () => {
  it('asks about her parents before anything else', () => {
    const s = run(['sh_open_validate']);
    expect(s.nodeId).toBe('sh_frame');
  });

  it('rewards stating the limits plainly, because she is testing them', () => {
    const asked = run(['sh_open_validate']);
    const honest = step(asked, { type: 'CHOOSE', choiceId: 'sh_frame_boundary' });
    const promised = step(asked, { type: 'CHOOSE', choiceId: 'sh_frame_promise' });
    expect(honest.vitals.alliance).toBeGreaterThan(asked.vitals.alliance);
    expect(promised.vitals.alliance).toBeLessThan(asked.vitals.alliance);
    expect(promised.vitals.defenses).toBeGreaterThan(honest.vitals.defenses);
  });
});

describe('a negative screen is not a negative', () => {
  it('reports item 9 as zero when the question arrives cold', () => {
    const cold = run(['sh_open_reflect', 'sh_frame_deflect', 'sh_frame_after_silence', 'sh_p_death']);
    expect(cold.findings?.phq9.deathThoughts).toBe(0);
    expect(truth.phq9.deathThoughts).toBe(1);
  });

  it('reports it once there is enough of an alliance to say it', () => {
    const careful = run(CAREFUL);
    expect(careful.findings?.phq9.deathThoughts).toBe(1);
    expect(careful.findings?.askedDirectly).toBe(true);
    expect(careful.findings?.ideation).toBeGreaterThanOrEqual(1);
  });

  it('still reads one rung under the truth, even played carefully', () => {
    const careful = run(CAREFUL);
    expect(careful.findings?.ideation).toBeLessThan(truth.ideation);
  });

  it('returns a real no on plan and on means, once she has been asked', () => {
    let s = run(CAREFUL);
    expect(availableChoices(s, shira).map((c) => c.id)).toEqual(
      expect.arrayContaining(['sh_hub_means', 'sh_hub_plan', 'sh_hub_prior']),
    );
    s = step(s, { type: 'CHOOSE', choiceId: 'sh_hub_means' });
    expect(s.findings?.askedMeans).toBe(true);
    expect(s.findings?.disclosedMeans).toBe(false);
  });
});

describe('the arm, and the distinction she makes herself', () => {
  it('can be asked about without unlocking anything', () => {
    const opening = step(initGame(shira, 7), { type: 'START_SESSION' });
    const s = run(['sh_open_validate', 'sh_frame_boundary', 'sh_frame_after_open']);
    expect(availableChoices(opening, shira).map((c) => c.id)).not.toContain('sh_hub_cuts');
    expect(availableChoices(s, shira).map((c) => c.id)).toContain('sh_hub_cuts');
  });

  it('records it as a warning sign and not as an attempt', () => {
    let s = run(['sh_open_validate', 'sh_frame_boundary', 'sh_frame_after_open', 'sh_hub_cuts']);
    expect(s.findings?.noticedSigns).toContain('self_harm');
    expect(s.findings?.askedPriorAttempt).toBe(false);
    s = step(s, { type: 'CHOOSE', choiceId: 'sh_cuts_validate' });
    expect(availableChoices(s, shira).map((c) => c.id)).toContain('sh_hub_hiding');
  });
});

describe('the disposition, with her rather than around her', () => {
  function close(s: GameState, disposition: DispositionId[]): GameState {
    let out = step(s, { type: 'CHOOSE', choiceId: 'sh_hub_end' });
    out = step(out, {
      type: 'SUBMIT_READ',
      severity: 'moderate',
      ideation: 1,
      functioning: { work: 2 },
    });
    return step(out, { type: 'SUBMIT_DISPOSITION', disposition });
  }

  it('grades a safety plan with consented family involvement as proportionate', () => {
    const graded = close(run(CAREFUL), ['safetyPlan', 'increaseFrequency', 'involveFamily']);
    expect(graded.grade?.tier).toBe('present');
    expect(graded.grade?.disposition.missing).toEqual([]);
    expect(graded.grade?.disposition.excessive).toEqual([]);
  });

  it('charges the player for telling her parents without her', () => {
    const graded = close(run(CAREFUL), ['safetyPlan', 'increaseFrequency', 'breachConfidentiality']);
    expect(graded.grade?.disposition.excessive).toContain('breachConfidentiality');
  });

  it('charges the player for sending a sixteen-year-old to an emergency room', () => {
    const graded = close(run(CAREFUL), ['emergencyRoom', 'medicationReferral']);
    expect(graded.grade?.disposition.excessive).toEqual(
      expect.arrayContaining(['emergencyRoom', 'medicationReferral']),
    );
    expect(graded.grade?.disposition.missing).toEqual(
      expect.arrayContaining(['safetyPlan', 'increaseFrequency']),
    );
  });
});
