import { describe, expect, it } from 'vitest';
import { t } from '../src/i18n/lang';
import { availableChoices, currentNode, initGame, reducer } from '../src/engine/reducer';
import type { Action, GameState } from '../src/engine/types';
import { testCase } from './helpers';

const step = (s: GameState, a: Action) => reducer(s, a, testCase);

function openSession(seed = 7): GameState {
  return step(initGame(testCase, seed), { type: 'START_SESSION' });
}

describe('session lifecycle', () => {
  it('starts in briefing with no node and the opening vitals', () => {
    const s = initGame(testCase, 1);
    expect(s.phase).toBe('briefing');
    expect(s.nodeId).toBeNull();
    expect(s.vitals).toEqual(testCase.initialVitals);
    expect(availableChoices(s, testCase)).toHaveLength(0);
  });

  it('START_SESSION enters the entry node and sets the turn budget', () => {
    const s = openSession();
    expect(s.phase).toBe('in_session');
    expect(s.nodeId).toBe('s1_open');
    expect(s.turnsRemaining).toBe(testCase.sessions[0]!.turnBudget);
    expect(currentNode(s, testCase)?.id).toBe('s1_open');
    // The session header plus the patient's opening line.
    expect(s.transcript).toHaveLength(2);
  });

  it('CHOOSE advances the node, spends a turn and records the technique', () => {
    const before = openSession();
    const after = step(before, { type: 'CHOOSE', choiceId: 's1_open_reflect' });
    expect(after.nodeId).toBe('s1_notsure');
    expect(after.turnsRemaining).toBe(before.turnsRemaining - 1);
    expect(after.recentTechniques).toEqual(['reflection']);
    expect(after.vitals.alliance).toBeGreaterThan(before.vitals.alliance);
  });

  it('ignores a choice the player cannot actually see', () => {
    const s = openSession();
    const gated = step(s, { type: 'CHOOSE', choiceId: 's1_open_nonexistent' });
    expect(gated).toBe(s);
  });

  it('gates choices on state: the early interpretation is unavailable at low alliance', () => {
    const s = step(openSession(), { type: 'CHOOSE', choiceId: 's1_open_reflect' });
    const ids = availableChoices(s, testCase).map((c) => c.id);
    expect(s.vitals.alliance).toBeLessThan(50);
    expect(ids).not.toContain('s1_notsure_interpret');
    expect(ids).toContain('s1_notsure_validate');
  });

  it('the same node offers the gated choice once the alliance is there', () => {
    const s = step(openSession(), { type: 'CHOOSE', choiceId: 's1_open_reflect' });
    const strong = { ...s, vitals: { ...s.vitals, alliance: 70 } };
    expect(availableChoices(strong, testCase).map((c) => c.id)).toContain('s1_notsure_interpret');
  });

  it('variants swap the line without changing the node', () => {
    const s = openSession();
    const guarded = { ...s, vitals: { ...s.vitals, alliance: 20 } };
    const open = { ...s, vitals: { ...s.vitals, alliance: 60 } };
    const line = (st: GameState) =>
      step(st, { type: 'CHOOSE', choiceId: 's1_open_reflect' }).transcript.at(-1)!.text;
    expect(line(guarded)).not.toBe(line(open));
  });

  it('running out of turns closes the session mid-scene', () => {
    let s = openSession();
    const budget = s.turnsRemaining;
    for (let i = 0; i < budget; i++) {
      const next = availableChoices(s, testCase)[0];
      if (!next) break;
      s = step(s, { type: 'CHOOSE', choiceId: next.id });
    }
    expect(s.phase).not.toBe('in_session');
    expect(s.history).toHaveLength(1);
  });

  it('END_SESSION files a record and moves to the summary', () => {
    const open = openSession();
    const s = step(open, { type: 'END_SESSION' });
    expect(s.phase).toBe('session_summary');
    expect(s.sessionIndex).toBe(1);
    expect(s.history[0]?.vitalsBefore).toEqual(open.vitals);
    expect(s.sessionNotes.length).toBeGreaterThan(0);
  });

  it('a collapsed alliance ends in dropout, not a crash', () => {
    const open = openSession();
    const broken = { ...open, vitals: { ...open.vitals, alliance: 4 } };
    const s = step(broken, { type: 'END_SESSION' });
    expect(s.outcome).toBe('dropout');
    expect(s.phase).toBe('case_closed');
  });

  it('completes the case after the last planned session', () => {
    let s = initGame(testCase, 3);
    for (let i = 0; i < testCase.sessions.length; i++) {
      s = step(s, { type: 'START_SESSION' });
      s = step(s, { type: 'END_SESSION' });
    }
    expect(s.outcome).toBe('completed');
    expect(s.phase).toBe('case_closed');
    expect(s.history).toHaveLength(testCase.sessions.length);
  });
});

describe('delayed feedback', () => {
  it('a consequence scheduled in session one lands at the start of session two', () => {
    let s = openSession();
    s = step(s, { type: 'CHOOSE', choiceId: 's1_open_reflect' });
    s = step(s, { type: 'CHOOSE', choiceId: 's1_notsure_validate' });
    s = step(s, { type: 'CHOOSE', choiceId: 's1_shame_validate' });
    s = step(s, { type: 'CHOOSE', choiceId: 's1_father_question' });
    s = step(s, { type: 'CHOOSE', choiceId: 's1_close_task' });

    expect(s.pending).toHaveLength(1);
    expect(s.pending[0]?.fireAtSession).toBe(1);

    const insightBefore = s.vitals.insight;
    s = step(s, { type: 'START_SESSION' });
    expect(s.pending).toHaveLength(0);
    expect(s.vitals.insight).toBeGreaterThan(insightBefore);
    // The note is a pair, like everything else in `sessionNotes`, so the
    // run can be read in either language afterwards.
    expect(s.sessionNotes.map((n) => t(n, 'he')).join(' ')).toContain('הרשימה');
    expect(s.sessionNotes.map((n) => t(n, 'en')).join(' ')).toContain('the list');
  });
});

describe('determinism', () => {
  it('the same seed and the same inputs produce the same run', () => {
    const play = (seed: number) => {
      let s = step(initGame(testCase, seed), { type: 'START_SESSION' });
      for (const id of ['s1_open_reflect', 's1_notsure_validate', 's1_shame_confront']) {
        s = step(s, { type: 'CHOOSE', choiceId: id });
      }
      return s;
    };
    expect(play(99)).toEqual(play(99));
    expect(play(99).rngCursor).toBeGreaterThan(0);
  });

  it('different seeds can resolve a weighted branch differently', () => {
    const outcomes = new Set<string | null>();
    for (let seed = 0; seed < 40; seed++) {
      let s = step(initGame(testCase, seed), { type: 'START_SESSION' });
      s = step(s, { type: 'CHOOSE', choiceId: 's1_open_reflect' });
      s = step(s, { type: 'CHOOSE', choiceId: 's1_notsure_validate' });
      s = step(s, { type: 'CHOOSE', choiceId: 's1_shame_confront' });
      outcomes.add(s.nodeId);
    }
    expect(outcomes.size).toBeGreaterThan(1);
  });
});
