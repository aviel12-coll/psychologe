import { describe, expect, it } from 'vitest';
import { CASES, loadCase } from '../src/content';
import { availableChoices, initGame, isAssessment, reducer } from '../src/engine/reducer';
import { riskTierOf, planFor } from '../src/engine/assessment/scoring';
import type { Action, GameState, PatientCase } from '../src/engine/types';

/**
 * What every patient on the roster has to satisfy, whoever wrote them.
 *
 * The per-case tests next door pin down what a particular case is *for*.
 * This file is the net under all of them: it plays each intake from the
 * first line to the debrief without knowing anything about who is in it, so
 * a new character is covered the moment it is registered rather than only
 * once somebody remembers to write tests for it.
 */

const intakes: [string, PatientCase][] = Object.entries(CASES)
  .filter(([, c]) => isAssessment(c))
  .map(([id]) => [id, loadCase(id)]);

/** Spend the whole turn budget on whatever is offered, then grade it. */
function playToDebrief(c: PatientCase, seed: number): GameState {
  const step = (s: GameState, a: Action) => reducer(s, a, c);
  let s = step(initGame(c, seed), { type: 'START_SESSION' });

  // The budget bounds this: every choice costs a turn, and the session
  // closes itself when the turns run out.
  let guard = 0;
  while (s.phase === 'in_session' && guard++ < 200) {
    const options = availableChoices(s, c).filter((o) => o.next.kind !== 'endSession');
    const pick = options[guard % options.length] ?? availableChoices(s, c)[0];
    if (!pick) break;
    s = step(s, { type: 'CHOOSE', choiceId: pick.id });
  }

  s = step(s, { type: 'SUBMIT_READ', severity: 'moderate', ideation: 1, functioning: {} });
  return step(s, { type: 'SUBMIT_DISPOSITION', disposition: planFor(c.truth!).required });
}

describe('the roster', () => {
  it('has intakes in it', () => {
    expect(intakes.length).toBeGreaterThanOrEqual(6);
  });

  for (const [id, c] of intakes) {
    describe(id, () => {
      it('plays from the opening line to a debrief', () => {
        const done = playToDebrief(c, 7);
        expect(done.phase, 'should reach the debrief').toBe('debrief');
        expect(done.grade, 'should be graded').toBeDefined();
        expect(done.grade?.tier).toBe(riskTierOf(c.truth!));
      });

      it('plays the same way on a different seed', () => {
        expect(playToDebrief(c, 91).phase).toBe('debrief');
      });

      it('offers the direct question from the very first node', () => {
        // "Always ask", independent of severity and of how the patient looks.
        const opening = reducer(initGame(c, 7), { type: 'START_SESSION' }, c);
        const asks = availableChoices(opening, c).filter((ch) =>
          (ch.effects ?? []).some((e) => e.kind === 'probeIdeation'),
        );
        expect(asks.length, 'an ideation probe must be reachable at turn one').toBeGreaterThan(0);
      });

      it('states a disposition the player can actually satisfy', () => {
        const plan = planFor(c.truth!);
        expect(plan.required.length).toBeGreaterThan(0);
        // Nothing may be both demanded and penalised.
        for (const d of plan.required) expect(plan.excessive).not.toContain(d);
        for (const d of plan.acceptable) expect(plan.excessive).not.toContain(d);
      });

      it('has clinical numbers that do not contradict each other', () => {
        const t = c.truth!;
        // No plan or means without the thoughts that would give them meaning.
        if (t.ideation === 0) {
          expect(t.hasPlan, 'no ideation but a plan').toBe(false);
          expect(t.hasMeans, 'no ideation but means').toBe(false);
        }
        // Item 9 and the ladder have to agree about whether anything is there.
        expect(t.ideation > 0 ? t.phq9.deathThoughts > 0 : true).toBe(true);
        // Everything credited in the room must be true of the patient.
        expect(new Set(t.protective).size).toBe(t.protective.length);
        expect(new Set(t.warningSigns).size).toBe(t.warningSigns.length);
      });

      it('names a voice, so the engine does not misgender them', () => {
        expect(c.voice, 'every patient needs a voice').toBeDefined();
      });
    });
  }
});
