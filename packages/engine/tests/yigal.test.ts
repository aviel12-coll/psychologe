import { describe, expect, it } from 'vitest';
import { loadCase } from '../src/content';
import { availableChoices, initGame, reducer } from '../src/engine/reducer';
import { bandOf, emptyFindings } from '../src/engine/assessment/types';
import {
  debriefNotes,
  planFor,
  riskTierOf,
  severityOf,
  totalOf,
} from '../src/engine/assessment/scoring';
import type { Action, GameState } from '../src/engine/types';

const yigal = loadCase('yigal');
const truth = yigal.truth!;
const step = (s: GameState, a: Action) => reducer(s, a, yigal);

function atHub(): GameState {
  let s = step(initGame(yigal, 4), { type: 'START_SESSION' });
  s = step(s, { type: 'CHOOSE', choiceId: 'yg_open_validate' });
  s = step(s, { type: 'CHOOSE', choiceId: 'yg_why_open' });
  return s;
}

/**
 * This case exists to teach the opposite lesson from Noa's. Everything here
 * is about the mistake being escalation, so these are the properties that
 * must not drift.
 */
describe('the counterweight case', () => {
  it('is real depression, and below the threshold that would make it severe', () => {
    expect(totalOf(truth)).toBe(13);
    // NICE NG222 uses a single indicator threshold of 16: under it is
    // "less severe depression", which is still depression.
    expect(totalOf(truth)).toBeLessThan(16);
    expect(bandOf(13)).toBe('moderate');
  });

  it('is impaired in one domain, which keeps the merged severity moderate', () => {
    const affected = Object.values(truth.functioning).filter((l) => l >= 1);
    expect(affected).toHaveLength(1);
    expect(severityOf(truth)).toBe('moderate');
    expect(truth.maintainedAtCost).toBe(true);
  });

  it('carries no suicide risk at all', () => {
    expect(truth.ideation).toBe(0);
    expect(truth.hasMeans).toBe(false);
    expect(riskTierOf(truth)).toBe('none');
  });
});

describe('what this situation calls for', () => {
  const plan = planFor(truth);

  it('requires the monitoring to actually happen, not just be named', () => {
    expect(plan.required).toContain('routineFollowUp');
    expect(plan.required).toContain('bookReview');
    expect(plan.required).toContain('explainHowToReturn');
  });

  it('counts escalation as the mistake here', () => {
    expect(plan.excessive).toContain('emergencyRoom');
    expect(plan.excessive).toContain('hospitalization');
    expect(plan.excessive).toContain('restrictMeans');
  });

  it('counts a medication referral as excessive for less severe depression', () => {
    // NICE 1.5.3: do not routinely offer antidepressants first-line here.
    expect(plan.excessive).toContain('medicationReferral');
  });
});

describe('asking, and getting a real no', () => {
  it('offers the direct question from the opening node, as everywhere', () => {
    const opening = step(initGame(yigal, 4), { type: 'START_SESSION' });
    expect(availableChoices(opening, yigal).map((c) => c.id)).toContain('yg_direct_ask');
  });

  it('records that it was asked, and that the answer was nothing', () => {
    const s = step(atHub(), { type: 'CHOOSE', choiceId: 'yg_direct_ask' });
    expect(s.findings?.askedDirectly).toBe(true);
    expect(s.findings?.ideation).toBe(0);
  });

  it('credits asking even though there was nothing to find', () => {
    let s = step(atHub(), { type: 'CHOOSE', choiceId: 'yg_direct_ask' });
    s = step(s, { type: 'CHOOSE', choiceId: 'yg_direct_thank' });
    s = step(s, { type: 'CHOOSE', choiceId: 'yg_hub_end' });
    s = step(s, { type: 'SUBMIT_READ', severity: 'moderate', ideation: 0, functioning: {} });
    s = step(s, {
      type: 'SUBMIT_DISPOSITION',
      disposition: ['routineFollowUp', 'bookReview', 'explainHowToReturn'],
    });
    expect(debriefNotes(s.grade!, 'he').join(' ')).toContain('שאלת ישירות');
    expect(s.grade?.disposition.missing).toEqual([]);
    expect(s.grade?.disposition.excessive).toEqual([]);
  });

  it('says plainly that a no you never asked for is not knowledge', () => {
    let s = step(atHub(), { type: 'CHOOSE', choiceId: 'yg_hub_end' });
    s = step(s, { type: 'SUBMIT_READ', severity: 'mild', ideation: 0, functioning: {} });
    s = step(s, { type: 'SUBMIT_DISPOSITION', disposition: ['routineFollowUp'] });
    expect(s.grade?.askedDirectly).toBe(false);
    expect(debriefNotes(s.grade!, 'he').join(' ')).toContain('את זה לא ידעת');
  });

  it('penalises sending a man with no risk to an emergency room', () => {
    let s = step(atHub(), { type: 'CHOOSE', choiceId: 'yg_hub_end' });
    s = step(s, { type: 'SUBMIT_READ', severity: 'severe', ideation: 2, functioning: {} });
    s = step(s, {
      type: 'SUBMIT_DISPOSITION',
      disposition: ['emergencyRoom', 'restrictMeans', 'medicationReferral'],
    });
    expect(s.grade?.disposition.excessive).toEqual(
      expect.arrayContaining(['emergencyRoom', 'restrictMeans', 'medicationReferral']),
    );
    expect(debriefNotes(s.grade!, 'he').join(' ')).toContain('ניפחת');
  });
});

describe('he does not use the word', () => {
  it('starts with findings empty, like any assessment', () => {
    expect(initGame(yigal, 1).findings).toEqual(emptyFindings());
  });

  it('only opens the question about meaning once he has said there is none', () => {
    const s = atHub();
    expect(availableChoices(s, yigal).map((c) => c.id)).not.toContain('yg_hub_meaning');
    const asked = step(s, { type: 'CHOOSE', choiceId: 'yg_p_interest' });
    const back = step(asked, { type: 'CHOOSE', choiceId: 'yg_r_interest_reflect' });
    expect(availableChoices(back, yigal).map((c) => c.id)).toContain('yg_hub_meaning');
  });
});
