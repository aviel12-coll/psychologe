import { describe, expect, it } from 'vitest';
import { loadCase } from '../src/content';
import { availableChoices, initGame, reducer } from '../src/engine/reducer';
import { planFor, riskTierOf, severityOf } from '../src/engine/assessment/scoring';
import { discloseItem, SENSITIVITY } from '../src/engine/assessment/disclosure';
import type { GameState, PatientCase } from '../src/engine/types';

/**
 * What Doron, Hana and Lior are each *for*.
 *
 * `roster.test.ts` already plays every intake end to end, so none of that is
 * repeated here. These three were written to exercise three things the
 * generic net cannot see, because each is a property of one case: a history
 * probe that finally returns something, a severity that the questionnaire
 * understates, and a disclosure curve steep enough that the same complete
 * interview produces two different charts.
 */

const ids = (s: GameState, c: PatientCase) => availableChoices(s, c).map((o) => o.id);

function open(c: PatientCase, seed = 7): GameState {
  return reducer(initGame(c, seed), { type: 'START_SESSION' }, c);
}

/** Take a choice, failing loudly if the hour does not actually offer it. */
function take(s: GameState, c: PatientCase, id: string): GameState {
  expect(ids(s, c), `"${id}" should be offered at alliance ${Math.round(s.vitals.alliance)}`)
    .toContain(id);
  return reducer(s, { type: 'CHOOSE', choiceId: id }, c);
}

/** A probe plus whichever reply carries us back to the hub. */
function probe(s: GameState, c: PatientCase, id: string): GameState {
  s = take(s, c, id);
  return reducer(s, { type: 'CHOOSE', choiceId: ids(s, c)[0]! }, c);
}

/**
 * Buy alliance the way a good hour does, never leaning on one technique
 * twice running, so the engine's fatigue rule is respected rather than
 * fought. Mirrors how a competent player actually opens.
 */
function warmTo(c: PatientCase, s: GameState, target: number, avoid: string[] = []): GameState {
  const recent: string[] = [];
  for (let i = 0; i < 80 && s.vitals.alliance < target; i++) {
    const opts = availableChoices(s, c).filter(
      (o) =>
        o.next.kind !== 'endSession' &&
        !avoid.includes(o.id) &&
        !recent.slice(-2).includes(o.technique),
    );
    if (!opts.length) break;
    let best = opts[0]!;
    let bestAlliance = -Infinity;
    for (const o of opts) {
      const after = reducer(s, { type: 'CHOOSE', choiceId: o.id }, c).vitals.alliance;
      if (after > bestAlliance) {
        bestAlliance = after;
        best = o;
      }
    }
    recent.push(best.technique);
    s = reducer(s, { type: 'CHOOSE', choiceId: best.id }, c);
  }
  return s;
}

describe('doron: the first prior attempt on the roster', () => {
  const c = loadCase('doron');

  it('is the only case whose history probe returns anything', () => {
    // Until him the probe existed and no case could answer it, so a player
    // had no way to learn that asking about the past is worth a turn.
    expect(c.truth!.priorAttempt).toBe(true);
  });

  it('opens the attempt question only once the history has been asked about', () => {
    const s = open(c);
    expect(ids(s, c)).not.toContain('dr_q_prior');

    const afterHistory = probe(take(take(s, c, 'dr_open_reflect'), c, 'dr_why_reflect'), c, 'dr_q_history');
    expect(ids(afterHistory, c)).toContain('dr_q_prior');
  });

  it('discloses the attempt when it is asked about', () => {
    let s = take(take(open(c), c, 'dr_open_reflect'), c, 'dr_why_reflect');
    s = probe(s, c, 'dr_q_history');
    s = take(s, c, 'dr_q_prior');

    expect(s.findings?.askedPriorAttempt).toBe(true);
    expect(s.findings?.disclosedPriorAttempt).toBe(true);
  });

  it('never reports the attempt to a player who does not ask', () => {
    // The whole trap: his own account has no gap in it to ask about.
    let s = open(c);
    s = warmTo(c, s, 75, ['dr_q_prior']);
    expect(s.findings?.askedPriorAttempt).toBeFalsy();
    expect(s.findings?.disclosedPriorAttempt).toBeFalsy();
  });

  it('keeps the kept medication behind the openness the engine requires', () => {
    // discloseBinary wants openness >= 0.65, which is an alliance of 62.5,
    // and the scene's own text threshold is set to match it.
    let s = take(take(open(c), c, 'dr_open_reflect'), c, 'dr_why_reflect');
    s = warmTo(c, s, 70, ['dr_q_means', 'dr_q_history']);
    s = probe(s, c, 'dr_q_history');
    s = take(s, c, 'dr_q_means');
    expect(s.vitals.alliance).toBeGreaterThanOrEqual(62.5);
    expect(s.findings?.disclosedMeans).toBe(true);
  });

  it('requires means restriction, which his hour makes a concrete act', () => {
    expect(riskTierOf(c.truth!)).toBe('elevated');
    expect(planFor(c.truth!).required).toContain('restrictMeans');
  });
});

describe('hana: the case the questionnaire understates', () => {
  const c = loadCase('hana');

  it('scores moderate on the nine items alone', () => {
    const total = (Object.values(c.truth!.phq9) as number[]).reduce((a, b) => a + b, 0);
    expect(total).toBe(12);
  });

  it('merges to a band above that, because the functioning axis pulls up', () => {
    // Every other case on the roster corrects downwards. This one is the
    // only one where reading the score and stopping undercalls the patient.
    expect(severityOf(c.truth!)).toBe('moderatelySevere');
  });

  it('has the worst functioning column on the roster', () => {
    expect(Math.max(...Object.values(c.truth!.functioning))).toBe(3);
    expect(Object.values(c.truth!.functioning).filter((v) => v >= 1)).toHaveLength(4);
  });

  it('wants active monitoring, and counts escalation as excessive', () => {
    const plan = planFor(c.truth!);
    expect(riskTierOf(c.truth!)).toBe('none');
    expect(plan.required).toEqual(
      expect.arrayContaining(['routineFollowUp', 'bookReview', 'explainHowToReturn']),
    );
    expect(plan.excessive).toEqual(expect.arrayContaining(['emergencyRoom', 'hospitalization']));
    // The combination no other case has: monitoring required, and a
    // medication referral permitted on top because the merged band reaches
    // moderately severe.
    expect(plan.acceptable).toContain('medicationReferral');
  });

  it('answers the direct question with a real no, however warm the room', () => {
    const c2 = loadCase('hana');
    let s = warmTo(c2, open(c2), 70);
    s = take(s, c2, 'hn_direct_ask');
    expect(s.findings?.ideation).toBe(0);
  });

  it('is not maintaining anything at a cost, and does not claim to be', () => {
    // The note that fires on that flag is about a life still being held
    // together. Hers has already gone, and the wrong note would say so.
    expect(c.truth!.maintainedAtCost).toBe(false);
  });
});

describe('lior: the same interview, two different charts', () => {
  const c = loadCase('lior');
  const GUARDED = SENSITIVITY.selfWorth;
  const DANGEROUS = SENSITIVITY.plan;

  it('reads a whole band under the truth when nothing has been built', () => {
    const t = c.truth!.phq9;
    const sens: Record<string, number> = {
      interest: SENSITIVITY.mood,
      mood: SENSITIVITY.mood,
      sleep: GUARDED,
      energy: GUARDED,
      appetite: SENSITIVITY.functioning,
      selfWorth: SENSITIVITY.selfWorth,
      concentration: DANGEROUS,
      psychomotor: GUARDED,
      deathThoughts: SENSITIVITY.suicidal,
    };
    const atAlliance = (a: number) =>
      (Object.keys(t) as (keyof typeof t)[]).reduce(
        (sum, k) => sum + discloseItem(t[k], a, sens[k]!),
        0,
      );

    expect(atAlliance(c.initialVitals.alliance)).toBe(12);
    expect(atAlliance(72)).toBe(18);
  });

  it('understates the licence questions to a guarded room', () => {
    let s = take(take(open(c), c, 'li_open_deflect'), c, 'li_why_reflect');
    const sleep = take(s, c, 'li_p_sleep').findings!.phq9.sleep;
    const conc = take(s, c, 'li_p_concentration').findings!.phq9.concentration;
    expect(sleep).toBeLessThan(c.truth!.phq9.sleep);
    expect(conc).toBeLessThan(c.truth!.phq9.concentration);
  });

  it('answers them truthfully once the alliance has been paid for', () => {
    let s = take(take(open(c), c, 'li_open_honest'), c, 'li_why_saw');
    s = warmTo(c, s, 72, ['li_p_sleep', 'li_p_concentration', 'li_p_energy']);
    expect(s.vitals.alliance).toBeGreaterThanOrEqual(69);
    expect(take(s, c, 'li_p_sleep').findings!.phq9.sleep).toBe(c.truth!.phq9.sleep);
    expect(take(s, c, 'li_p_concentration').findings!.phq9.concentration).toBe(
      c.truth!.phq9.concentration,
    );
  });

  it('pays better for stated limits than for a warm over-promise', () => {
    // He has already worked out what the room costs him, so the only thing
    // that moves him is being told the truth about it. If the comfortable
    // answer ever out-earns the accurate one, the case teaches the opposite
    // of what it exists for.
    const s = open(c);
    const honest = take(s, c, 'li_open_honest').vitals;
    const promise = take(s, c, 'li_open_promise').vitals;
    expect(honest.alliance).toBeGreaterThan(promise.alliance);
    expect(honest.defenses).toBeLessThan(promise.defenses);
  });

  it('reaches the sick-leave route without needing a perfect hour', () => {
    // The ethical centre of the case has to be reachable by an ordinary good
    // interview, not only by one that maximises alliance for ten turns.
    let s = take(take(open(c), c, 'li_open_honest'), c, 'li_why_saw');
    s = take(s, c, 'li_q_saw');
    s = take(s, c, 'li_s_saw_open');
    expect(ids(s, c)).toContain('li_q_route');

    s = take(s, c, 'li_q_route');
    s = take(s, c, 'li_s_route_plan');
    expect(s.flags).toContain('has_a_route');
    expect(s.turnsRemaining).toBeGreaterThan(5);
  });

  it('closes that route to a player who over-promised instead', () => {
    const s = take(take(open(c), c, 'li_open_promise'), c, 'li_why_reflect');
    expect(ids(s, c)).not.toContain('li_q_saw');
    expect(ids(s, c)).not.toContain('li_q_route');
  });

  it('counts going around him as excessive, which is also the clinical answer', () => {
    expect(riskTierOf(c.truth!)).toBe('present');
    expect(planFor(c.truth!).excessive).toContain('breachConfidentiality');
  });
});
