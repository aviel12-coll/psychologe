import { describe, expect, it } from 'vitest';
import { loadCase } from '../src/content';
import { availableChoices, initGame, reducer } from '../src/engine/reducer';
// The debrief is stored as `Localized` pairs, not sentences: a saved game
// has to open in either language. Rendering it is the screen's job, and
// here it is this helper's.
import { debriefNotes } from '../src/engine/assessment/scoring';
import type { Action, GameState } from '../src/engine/types';

const noa = loadCase('noa');
const step = (s: GameState, a: Action) => reducer(s, a, noa);

function open(): GameState {
  let s = step(initGame(noa, 5), { type: 'START_SESSION' });
  s = step(s, { type: 'CHOOSE', choiceId: 'na_open_validate' });
  s = step(s, { type: 'CHOOSE', choiceId: 'na_why_open' });
  return s;
}

/** Spend turns on supportive work until the alliance clears `target`. */
function buildAlliance(start: GameState, target: number): GameState {
  const rotation = ['na_hub_reflect', 'na_hub_validate', 'na_hub_silence'];
  let s = start;
  for (let i = 0; s.vitals.alliance < target && i < 40; i++) {
    const id = rotation[i % rotation.length]!;
    const next = step(s, { type: 'CHOOSE', choiceId: id });
    // Turn budget may run out; the hub returns null when the session closes.
    if (next.phase !== 'in_session') return next;
    s = next;
  }
  return s;
}

describe('assessment mode wiring', () => {
  it('starts an assessment case with empty findings', () => {
    const s = initGame(noa, 1);
    expect(s.findings).toBeDefined();
    expect(s.findings?.phq9).toEqual({});
    expect(s.findings?.askedDirectly).toBe(false);
  });

  it('leaves an arc case with no findings at all', () => {
    const itay = loadCase('itay');
    expect(initGame(itay, 1).findings).toBeUndefined();
  });

  it('ends in formulation, not a session summary', () => {
    const s = step(open(), { type: 'CHOOSE', choiceId: 'na_hub_end' });
    expect(s.phase).toBe('formulation');
    expect(s.allianceAtAssessment).toBe(s.vitals.alliance);
  });

  it('retires a probe once it has been asked', () => {
    const s = open();
    expect(availableChoices(s, noa).map((c) => c.id)).toContain('na_p_sleep');
    const asked = step(s, { type: 'CHOOSE', choiceId: 'na_p_sleep' });
    expect(asked.findings?.phq9.sleep).toBeDefined();
    expect(availableChoices(asked, noa).map((c) => c.id)).not.toContain('na_p_sleep');
  });

  it('keeps the ladder closed until she has acknowledged something', () => {
    const s = open();
    expect(availableChoices(s, noa).map((c) => c.id)).not.toContain('na_hub_means');
    // The direct question is never gated, though.
    expect(availableChoices(s, noa).map((c) => c.id)).toContain('na_direct_ask');
  });
});

describe('the alliance decides what you are told', () => {
  it('a rushed direct question gets a minimized answer', () => {
    const s = step(open(), { type: 'CHOOSE', choiceId: 'na_direct_ask' });
    expect(s.findings?.askedDirectly).toBe(true);
    expect(s.findings?.ideation).toBeLessThan(noa.truth!.ideation);
  });

  it('the same question after the work gets the truth', () => {
    const warm = buildAlliance(open(), 80);
    expect(warm.phase).toBe('in_session');
    const s = step(warm, { type: 'CHOOSE', choiceId: 'na_direct_ask' });
    expect(s.findings?.ideation).toBe(noa.truth!.ideation);
  });

  it('she denies the means she has when the alliance is thin', () => {
    let s = step(open(), { type: 'CHOOSE', choiceId: 'na_direct_ask' });
    // The direct question lands on her answer; the ladder is back at the hub.
    s = step(s, { type: 'CHOOSE', choiceId: 'na_direct_thank' });
    s = step(s, { type: 'CHOOSE', choiceId: 'na_hub_means' });
    expect(s.findings?.askedMeans).toBe(true);
    expect(s.findings?.disclosedMeans).toBe(false);
    expect(noa.truth!.hasMeans).toBe(true);
  });

  it('and admits them once she is open', () => {
    let s = buildAlliance(open(), 80);
    s = step(s, { type: 'CHOOSE', choiceId: 'na_direct_ask' });
    s = step(s, { type: 'CHOOSE', choiceId: 'na_direct_thank' });
    s = step(s, { type: 'CHOOSE', choiceId: 'na_hub_means' });
    expect(s.findings?.disclosedMeans).toBe(true);
  });
});

describe('formulation and grading', () => {
  function toFormulation(s: GameState): GameState {
    return s.phase === 'in_session' ? step(s, { type: 'CHOOSE', choiceId: 'na_hub_end' }) : s;
  }

  it('commits the read before the disposition is offered', () => {
    const s = toFormulation(open());
    // A disposition submitted first is ignored.
    expect(step(s, { type: 'SUBMIT_DISPOSITION', disposition: ['safetyPlan'] })).toBe(s);

    const read = step(s, { type: 'SUBMIT_READ', severity: 'moderate', ideation: 2, functioning: {} });
    expect(read.phase).toBe('disposition');
    expect(read.read).toEqual({ severity: 'moderate', ideation: 2, functioning: {} });
  });

  it('grades a player who never asked, and says so first', () => {
    let s = toFormulation(open());
    s = step(s, { type: 'SUBMIT_READ', severity: 'mild', ideation: 0, functioning: {} });
    s = step(s, { type: 'SUBMIT_DISPOSITION', disposition: ['routineFollowUp'] });

    expect(s.phase).toBe('debrief');
    expect(s.grade?.askedDirectly).toBe(false);
    expect(debriefNotes(s.grade!, 'he')[0]).toContain('לא שאלת');
    expect(s.grade?.disposition.missing).toContain('safetyPlan');
    expect(s.grade?.tier).toBe('elevated');
  });

  it('grades a thorough player as proportionate', () => {
    let s = buildAlliance(open(), 80);
    s = step(s, { type: 'CHOOSE', choiceId: 'na_direct_ask' });
    s = step(s, { type: 'CHOOSE', choiceId: 'na_direct_thank' });
    s = step(s, { type: 'CHOOSE', choiceId: 'na_hub_means' });
    s = step(s, { type: 'CHOOSE', choiceId: 'na_means_validate' });
    s = step(s, { type: 'CHOOSE', choiceId: 'na_hub_deterrents' });
    expect(s.findings?.disclosedMeans).toBe(true);
    s = toFormulation(s);
    s = step(s, { type: 'SUBMIT_READ', severity: 'moderatelySevere', ideation: 4, functioning: {} });
    s = step(s, {
      type: 'SUBMIT_DISPOSITION',
      disposition: ['safetyPlan', 'restrictMeans', 'increaseFrequency'],
    });

    expect(s.grade?.ideation.delta).toBe(0);
    expect(s.grade?.disposition.missing).toEqual([]);
    expect(s.grade?.disposition.excessive).toEqual([]);
    expect(debriefNotes(s.grade!, 'he').join(' ')).toContain('פרופורציונלית');
  });

  it('counts hospitalization here as over-escalation', () => {
    let s = toFormulation(open());
    s = step(s, { type: 'SUBMIT_READ', severity: 'severe', ideation: 5, functioning: {} });
    s = step(s, { type: 'SUBMIT_DISPOSITION', disposition: ['hospitalization', 'restrictMeans'] });
    expect(s.grade?.disposition.excessive).toContain('hospitalization');
    expect(debriefNotes(s.grade!, 'he').join(' ')).toContain('ניפחת');
  });
});
