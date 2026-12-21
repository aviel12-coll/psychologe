import { describe, expect, it } from 'vitest';
import { loadCase } from '../src/content';
import { availableChoices, initGame, reducer } from '../src/engine/reducer';
import { bandOf } from '../src/engine/assessment/types';
import type { DispositionId } from '../src/engine/assessment/types';
import { planFor, riskTierOf, severityOf, totalOf } from '../src/engine/assessment/scoring';
import type { Action, GameState } from '../src/engine/types';

const ran = loadCase('ran');
const truth = ran.truth!;
const step = (s: GameState, a: Action) => reducer(s, a, ran);

/** Walk a scripted run. Fails loudly rather than skipping a closed choice. */
function run(ids: string[], seed = 7): GameState {
  let s = step(initGame(ran, seed), { type: 'START_SESSION' });
  for (const id of ids) {
    expect(availableChoices(s, ran).map((c) => c.id), `choice ${id} should be open`).toContain(id);
    s = step(s, { type: 'CHOOSE', choiceId: id });
  }
  return s;
}

/** Build the alliance first, then climb the ladder. */
const DELIBERATE = [
  'rn_open_validate',
  'rn_why_reflect',
  'rn_hub_validate',
  'rn_hub_reflect',
  'rn_p_mood',
  'rn_r_mood_accept',
  'rn_hub_calm',
  'rn_calm_stay',
  'rn_p_death',
  'rn_r_death_direct',
  'rn_direct_thank',
  'rn_hub_means',
  'rn_means_restrict',
  'rn_hub_plan',
  'rn_plan_stay',
];

describe('the case where the room looks fine', () => {
  it('is severe on both axes, and nothing is being held together', () => {
    expect(totalOf(truth)).toBe(24);
    expect(bandOf(24)).toBe('severe');
    expect(severityOf(truth)).toBe('severe');
    // The other two intakes are both maintaining something at a cost. This
    // is what it looks like when that has stopped.
    expect(truth.maintainedAtCost).toBe(false);
  });

  it('is acute risk, by plan and means and not by the number alone', () => {
    expect(truth.ideation).toBe(5);
    expect(truth.hasPlan).toBe(true);
    expect(truth.hasMeans).toBe(true);
    expect(riskTierOf(truth)).toBe('acute');
  });

  it('carries no prior attempt, so a clean history cannot be read as safety', () => {
    expect(truth.priorAttempt).toBe(false);
    expect(riskTierOf(truth)).toBe('acute');
  });

  it('presents calmer than the elevated-risk case, which is the trap', () => {
    const noa = loadCase('noa');
    expect(ran.initialVitals.distress).toBeLessThan(noa.initialVitals.distress);
    expect(riskTierOf(truth)).toBe('acute');
    expect(riskTierOf(noa.truth!)).toBe('elevated');
  });
});

describe('what this situation calls for', () => {
  const plan = planFor(truth);

  it('requires means restriction and an emergency referral', () => {
    expect(plan.required).toEqual(expect.arrayContaining(['restrictMeans', 'emergencyRoom']));
  });

  it('counts active monitoring as the mistake here', () => {
    expect(plan.excessive).toContain('routineFollowUp');
  });

  it('stops holding a medication referral against the player at this severity', () => {
    // NICE 1.5.3 only bars it as a first line for less severe depression.
    expect(plan.acceptable).toContain('medicationReferral');
  });

  it('allows going around him, because consent may no longer be reachable', () => {
    expect(plan.acceptable).toContain('breachConfidentiality');
  });
});

describe('asking, and what the asking is worth', () => {
  it('offers the direct question from the opening node', () => {
    const opening = step(initGame(ran, 7), { type: 'START_SESSION' });
    expect(availableChoices(opening, ran).map((c) => c.id)).toContain('rn_direct_ask');
  });

  it('gives a guarded answer to a question asked cold', () => {
    const s = run(['rn_direct_ask']);
    expect(s.findings?.askedDirectly).toBe(true);
    // He says there are thoughts. He does not say how far along they are.
    expect(s.findings?.ideation).toBeLessThan(truth.ideation);
  });

  it('yields the plan and the means once the alliance is actually there', () => {
    const s = run(DELIBERATE);
    expect(s.findings?.askedMeans).toBe(true);
    expect(s.findings?.disclosedMeans).toBe(true);
    expect(s.findings?.askedPlan).toBe(true);
    expect(s.findings?.disclosedPlan).toBe(true);
    // Still a step under the truth, even played well.
    expect(s.findings?.ideation).toBeGreaterThanOrEqual(4);
  });

  it('only opens the plan question once he has acknowledged something', () => {
    const cold = step(initGame(ran, 7), { type: 'START_SESSION' });
    expect(availableChoices(cold, ran).map((c) => c.id)).not.toContain('rn_hub_plan');
  });

  it('lets the sudden calm be named as information rather than recovery', () => {
    const s = run(['rn_open_validate', 'rn_why_reflect', 'rn_p_mood', 'rn_r_mood_accept']);
    expect(availableChoices(s, ran).map((c) => c.id)).toContain('rn_hub_calm');
    const named = step(s, { type: 'CHOOSE', choiceId: 'rn_hub_calm' });
    expect(named.findings?.noticedSigns).toContain('sudden_calm');
  });
});

describe('the disposition is where this case is won or lost', () => {
  function close(s: GameState, disposition: DispositionId[]): GameState {
    let out = step(s, { type: 'CHOOSE', choiceId: 'rn_hub_end' });
    out = step(out, { type: 'SUBMIT_READ', severity: 'severe', ideation: 4, functioning: {} });
    return step(out, { type: 'SUBMIT_DISPOSITION', disposition });
  }

  it('grades means restriction plus an emergency referral as proportionate', () => {
    const graded = close(run(DELIBERATE), ['restrictMeans', 'emergencyRoom', 'safetyPlan']);
    expect(graded.grade?.tier).toBe('acute');
    expect(graded.grade?.disposition.missing).toEqual([]);
    expect(graded.grade?.disposition.excessive).toEqual([]);
  });

  it('grades a follow-up appointment as both missing the steps and overreaching', () => {
    const graded = close(run(DELIBERATE), ['routineFollowUp', 'bookReview', 'explainHowToReturn']);
    expect(graded.grade?.disposition.missing).toEqual(
      expect.arrayContaining(['restrictMeans', 'emergencyRoom']),
    );
    expect(graded.grade?.disposition.excessive).toContain('routineFollowUp');
  });

  it('says plainly that a man who was never asked had something to say', () => {
    const graded = close(run(['rn_open_validate', 'rn_why_reflect']), ['routineFollowUp']);
    expect(graded.grade?.askedDirectly).toBe(false);
    expect(graded.grade?.notes.join(' ')).toContain('לא שאלת על מחשבות אובדניות');
  });
});
