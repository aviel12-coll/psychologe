import { describe, expect, it } from 'vitest';
import {
  blindIntake,
  briefingFor,
  intakeReveal,
  intakeRevealed,
  pickCase,
  startBlindRun,
} from '../src/engine/intake';
import { initGame, reducer } from '../src/engine/reducer';
import { deserialize, serialize } from '../src/engine/save';
import { CASES, itay, noa, yigal } from '../src/content';
import type { Case } from '../src/engine/types';

/* Every shipped case, read from the registry rather than listed again, so
   that adding one makes the "reaches every case" test real instead of
   making it fail. */
const roster: Case[] = Object.values(CASES);

describe('pickCase', () => {
  it('draws from the roster and advances the cursor', () => {
    const { caseFile, cursor } = pickCase(roster, 7);
    expect(roster).toContain(caseFile);
    expect(cursor).toBe(1);
  });

  it('is a function of the seed, not of the order the roster arrived in', () => {
    const forwards = pickCase(roster, 99).caseFile.id;
    const backwards = pickCase([...roster].reverse(), 99).caseFile.id;
    expect(backwards).toBe(forwards);
  });

  it('gives the same patient for the same seed', () => {
    for (const seed of [1, 2, 3, 17, 4242]) {
      expect(pickCase(roster, seed).caseFile.id).toBe(pickCase(roster, seed).caseFile.id);
    }
  });

  it('reaches every case on the roster across seeds', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) seen.add(pickCase(roster, seed).caseFile.id);
    expect([...seen].sort()).toEqual(Object.keys(CASES).sort());
  });

  it('refuses an empty roster rather than returning undefined', () => {
    expect(() => pickCase([], 1)).toThrow(/no cases/);
  });
});

describe('startBlindRun', () => {
  it('opens the run marked blind, on the case it drew', () => {
    const { state, caseFile } = startBlindRun(roster, 7);
    expect(state.blind).toBe(true);
    expect(state.caseId).toBe(caseFile.id);
  });

  it('starts after the draw, so the pick is not replayed as the first branch', () => {
    const { state } = startBlindRun(roster, 7);
    expect(state.rngCursor).toBe(1);
  });

  it('a replay of the seed meets the same person', () => {
    const first = startBlindRun(roster, 31);
    const again = startBlindRun(roster, 31);
    expect(again.caseFile.id).toBe(first.caseFile.id);
    expect(again.state).toEqual(first.state);
  });

  it('a run entered from the picker is not blind', () => {
    expect(initGame(itay, 7).blind).toBe(false);
  });

  it('blindness survives a save and a reload', () => {
    const { state } = startBlindRun(roster, 7);
    expect(deserialize(serialize(state)).blind).toBe(true);
  });
});

describe('blindIntake', () => {
  const card = blindIntake(itay);

  it('shows what an intake form would say', () => {
    expect(card).toMatchObject({ caseId: 'itay', name: itay.name, age: itay.age, referral: itay.referral });
  });

  it('withholds the complaint and the sensitive areas', () => {
    const fields = Object.keys(card);
    expect(fields).not.toContain('presenting');
    expect(fields).not.toContain('topics');
    expect(JSON.stringify(card)).not.toContain(itay.presenting);
  });

  it('withholds the hidden model', () => {
    expect(Object.keys(card)).not.toContain('truth');
    expect(Object.keys(card)).not.toContain('initialVitals');
  });

  it('shows the turn budget, which is room to spend and not a secret', () => {
    expect(card.appointment).toEqual({
      mode: 'arc',
      sessions: itay.sessions.length,
      turnBudget: itay.sessions[0]!.turnBudget,
    });
  });

  it('calls an assessment case what it is', () => {
    expect(blindIntake(noa).appointment.mode).toBe('assessment');
  });

  it('quotes the patient when the scene opens on speech', () => {
    const opener = itay.nodes[itay.sessions[0]!.entryNode]!;
    expect(card.openingLine).toBe(opener.speaker === 'person' ? opener.text : null);
  });

  it('never puts a stage direction in the patient mouth', () => {
    for (const c of roster) {
      const opener = c.nodes[c.sessions[0]!.entryNode]!;
      if (opener.speaker !== 'person') expect(blindIntake(c).openingLine).toBeNull();
    }
  });
});

describe('briefingFor', () => {
  it('withholds the first briefing on a blind run', () => {
    const { state, caseFile } = startBlindRun(roster, 7);
    expect(briefingFor(state, caseFile)).toBeNull();
  });

  it('hands over the first briefing on a chosen run', () => {
    expect(briefingFor(initGame(itay, 7), itay)).toBe(itay.sessions[0]!.briefing);
  });

  it('gives later briefings even on a blind run: by then they have met', () => {
    const { state, caseFile } = startBlindRun(roster, 7);
    const later = { ...state, sessionIndex: 1 };
    expect(briefingFor(later, caseFile)).toBe(caseFile.sessions[1]?.briefing ?? null);
  });

  it('returns null past the end of the arc rather than throwing', () => {
    expect(briefingFor({ ...initGame(itay, 1), sessionIndex: 99 }, itay)).toBeNull();
  });
});

describe('the reveal', () => {
  it('is held back while a blind run is still open', () => {
    const { state } = startBlindRun(roster, 7);
    expect(intakeRevealed(state)).toBe(false);
    expect(intakeRevealed({ ...state, phase: 'in_session' })).toBe(false);
    expect(intakeRevealed({ ...state, phase: 'session_summary' })).toBe(false);
  });

  it('arrives at the end of the arc, and also when the patient walked out', () => {
    const { state } = startBlindRun(roster, 7);
    expect(intakeRevealed({ ...state, phase: 'case_closed' })).toBe(true);
    expect(intakeRevealed({ ...state, phase: 'case_closed', outcome: 'dropout' })).toBe(true);
    expect(intakeRevealed({ ...state, phase: 'debrief' })).toBe(true);
  });

  it('is not withheld at all from a player who chose the case', () => {
    expect(intakeRevealed(initGame(itay, 7))).toBe(true);
  });

  it('says what was held back', () => {
    expect(intakeReveal(itay)).toEqual({ presenting: itay.presenting, topics: itay.topics });
  });

  it('copies the topics rather than handing out the case own array', () => {
    const revealed = intakeReveal(yigal);
    revealed.topics.push('מומצא');
    expect(yigal.topics).not.toContain('מומצא');
  });
});

describe('a blind run plays', () => {
  it('reaches the session and keeps its own random stream', () => {
    const { state, caseFile } = startBlindRun(roster, 7);
    const started = reducer(state, { type: 'START_SESSION' }, caseFile);
    expect(started.phase).toBe('in_session');
    expect(started.blind).toBe(true);
  });
});
