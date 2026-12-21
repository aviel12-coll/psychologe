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
import { deserialize, migrate, serialize } from '../src/engine/save';
import { SCHEMA_VERSION } from '../src/engine/types';
import type { GameState, PatientCase } from '../src/engine/types';
import { CASES, itay, noa, yigal } from '../src/content';

const ROSTER: PatientCase[] = [itay, noa, yigal];

/**
 * Seeds are written out rather than searched for at run time, because a test
 * that hunts for a seed asserts only that one exists. These come from the
 * roster sorted by id (itay, noa, yigal) under a uniform draw, and if the
 * draw or the sort changes these numbers are supposed to fail.
 */
const SEED_ITAY = 7;
const SEED_NOA = 1;
const SEED_YIGAL = 2;

describe('drawing the patient', () => {
  it('picks the same person for the same seed, every time', () => {
    for (const seed of [SEED_ITAY, SEED_NOA, SEED_YIGAL, 99, 1234]) {
      const a = pickCase(ROSTER, seed);
      const b = pickCase(ROSTER, seed);
      expect(a.patientCase.id).toBe(b.patientCase.id);
    }
  });

  it('maps these seeds to these people', () => {
    expect(pickCase(ROSTER, SEED_ITAY).patientCase.id).toBe('itay');
    expect(pickCase(ROSTER, SEED_NOA).patientCase.id).toBe('noa');
    expect(pickCase(ROSTER, SEED_YIGAL).patientCase.id).toBe('yigal');
  });

  it('does not depend on the order the roster was declared in', () => {
    const shuffled = [yigal, itay, noa];
    const reversed = [...ROSTER].reverse();
    for (let seed = 1; seed <= 60; seed++) {
      const canonical = pickCase(ROSTER, seed).patientCase.id;
      expect(pickCase(shuffled, seed).patientCase.id).toBe(canonical);
      expect(pickCase(reversed, seed).patientCase.id).toBe(canonical);
    }
  });

  it('advances the cursor by exactly the one draw it made', () => {
    expect(pickCase(ROSTER, SEED_ITAY).cursor).toBe(1);
    expect(pickCase(ROSTER, SEED_ITAY, 5).cursor).toBe(6);
  });

  it('can reach every person on the roster', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) seen.add(pickCase(ROSTER, seed).patientCase.id);
    expect([...seen].sort()).toEqual(['itay', 'noa', 'yigal']);
  });

  it('refuses an empty roster rather than returning undefined', () => {
    expect(() => pickCase([], 1)).toThrow(/no cases/);
  });
});

describe('starting a run blind', () => {
  it('marks the run blind and names the case it drew', () => {
    const { state, patientCase } = startBlindRun(ROSTER, SEED_ITAY);
    expect(state.blind).toBe(true);
    expect(patientCase.id).toBe('itay');
    expect(state.caseId).toBe('itay');
    expect(state.phase).toBe('briefing');
  });

  it('hands the game the cursor after the draw, not zero', () => {
    const { state } = startBlindRun(ROSTER, SEED_ITAY);
    expect(state.rngCursor).toBe(1);
  });

  /**
   * The reason the cursor is handed over at all. Seed 9 draws Itay and is
   * one of the seeds where his only weighted branch resolves differently at
   * cursor 0 and cursor 1, so a blind run that started the session at zero
   * would replay the patient draw as the session's first branch and land
   * somewhere else. This is that bug, written as an assertion.
   */
  it('does not replay the draw as the session first weighted branch', () => {
    const toConfront = (s: GameState): GameState => {
      let next = reducer(s, { type: 'START_SESSION' }, itay);
      next = reducer(next, { type: 'CHOOSE', choiceId: 's1_open_question' }, itay);
      next = reducer(next, { type: 'CHOOSE', choiceId: 's1_notsure_validate' }, itay);
      return reducer(next, { type: 'CHOOSE', choiceId: 's1_shame_confront' }, itay);
    };

    const blind = toConfront(startBlindRun(ROSTER, 9).state);
    const chosen = toConfront(initGame(itay, 9));

    expect(blind.nodeId).toBe('s1_insight');
    expect(chosen.nodeId).toBe('s1_rupture');
  });

  /**
   * Drawing somebody and withholding their formulation are two different
   * things, and the rule that decides the second one lives in `content`
   * beside the roles, which the engine must not import. Hence a predicate
   * over the case that was drawn: the caller cannot know which case that is
   * until the draw has happened.
   */
  describe('the blind predicate', () => {
    it('asks about the case it drew, and follows the answer', () => {
      const seen: string[] = [];
      const { state, patientCase } = startBlindRun(ROSTER, SEED_ITAY, {
        blind: (c) => {
          seen.push(c.id);
          return false;
        },
      });
      expect(seen).toEqual([patientCase.id]);
      expect(state.blind).toBe(false);
    });

    it('still starts after the draw, blind or not', () => {
      const sighted = startBlindRun(ROSTER, SEED_ITAY, { blind: () => false });
      const blind = startBlindRun(ROSTER, SEED_ITAY);
      expect(sighted.patientCase.id).toBe(blind.patientCase.id);
      expect(sighted.state.rngCursor).toBe(blind.state.rngCursor);
    });

    it('is a blind run when nobody says otherwise, which is what the name says', () => {
      expect(startBlindRun(ROSTER, SEED_ITAY, {}).state.blind).toBe(true);
    });
  });

  it('replays identically from the seed alone', () => {
    const a = startBlindRun(ROSTER, 9);
    const b = startBlindRun(ROSTER, 9);
    expect(b.patientCase.id).toBe(a.patientCase.id);
    expect(b.state).toEqual(a.state);
  });

  it('survives a save and keeps being blind', () => {
    const { state } = startBlindRun(ROSTER, SEED_ITAY);
    const played = reducer(state, { type: 'START_SESSION' }, itay);
    const restored = deserialize(serialize(played));
    expect(restored.blind).toBe(true);
    expect(restored).toEqual(played);
  });

  it('continues a restored blind run identically', () => {
    const { state } = startBlindRun(ROSTER, 9);
    let played = reducer(state, { type: 'START_SESSION' }, itay);
    played = reducer(played, { type: 'CHOOSE', choiceId: 's1_open_question' }, itay);
    played = reducer(played, { type: 'CHOOSE', choiceId: 's1_notsure_validate' }, itay);

    const direct = reducer(played, { type: 'CHOOSE', choiceId: 's1_shame_confront' }, itay);
    const restored = reducer(
      deserialize(serialize(played)),
      { type: 'CHOOSE', choiceId: 's1_shame_confront' },
      itay,
    );
    expect(restored).toEqual(direct);
  });

  it('a run from the picker is not blind', () => {
    expect(initGame(itay, 1).blind).toBe(false);
  });
});

describe('migrating a save written before blind intake', () => {
  it('calls a version 2 save a sighted run', () => {
    const old = { ...initGame(itay, 1) } as Record<string, unknown>;
    delete old.blind;
    old.schemaVersion = 2;

    const migrated = migrate(old);
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.blind).toBe(false);
  });

  it('carries a pre-versioned save all the way to a sighted run', () => {
    const old = { ...initGame(itay, 1) } as Record<string, unknown>;
    delete old.blind;
    delete old.sessionStartVitals;
    old.schemaVersion = 0;

    const migrated = migrate(old);
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.blind).toBe(false);
    expect(migrated.sessionStartVitals).toEqual(migrated.vitals);
  });

  it('leaves a blind run blind when there is nothing to migrate', () => {
    const { state } = startBlindRun(ROSTER, SEED_ITAY);
    expect(migrate({ ...state } as unknown as Record<string, unknown>).blind).toBe(true);
  });

  it('does not quietly turn a migrated save into an assessment run', () => {
    const old = { ...initGame(itay, 1) } as Record<string, unknown>;
    delete old.blind;
    old.schemaVersion = 2;
    expect(migrate(old).findings).toBeUndefined();
  });
});

describe('what the blind card is allowed to say', () => {
  it('withholds the complaint for every case on the roster', () => {
    for (const c of Object.values(CASES)) {
      const card = JSON.stringify(blindIntake(c));
      expect(card).not.toContain(c.presenting);
    }
  });

  it('withholds the sensitive-topic list for every case on the roster', () => {
    for (const c of Object.values(CASES)) {
      const card = JSON.stringify(blindIntake(c));
      for (const topic of c.topics) expect(card).not.toContain(topic);
    }
  });

  it('carries no field the card is not entitled to', () => {
    expect(Object.keys(blindIntake(itay)).sort()).toEqual([
      'appointment',
      'age',
      'caseId',
      'name',
      'openingLine',
      'referral',
    ].sort());
  });

  it('never carries the ground truth of an assessment case', () => {
    for (const c of [noa, yigal]) {
      expect(blindIntake(c)).not.toHaveProperty('truth');
      expect(JSON.stringify(blindIntake(c))).not.toContain('phq9');
    }
  });

  it('shows the administrative facts: who, how old, who booked it', () => {
    const card = blindIntake(yigal);
    expect(card.caseId).toBe('yigal');
    expect(card.name).toBe(yigal.name);
    expect(card.age).toBe(yigal.age);
    expect(card.referral).toBe(yigal.referral);
  });

  it('shows what was booked, including the room the hour has', () => {
    expect(blindIntake(itay).appointment).toEqual({
      mode: 'arc',
      sessions: 6,
      turnBudget: itay.sessions[0]!.turnBudget,
    });
    expect(blindIntake(noa).appointment).toEqual({
      mode: 'assessment',
      sessions: 1,
      turnBudget: noa.sessions[0]!.turnBudget,
    });
  });

  it('quotes the patient, in their own words, when the scene opens on speech', () => {
    expect(blindIntake(itay).openingLine).toBe(itay.nodes[itay.sessions[0]!.entryNode]!.text);
  });

  it('quotes nobody when the scene opens on a stage direction', () => {
    const narrated: PatientCase = {
      ...itay,
      nodes: {
        ...itay.nodes,
        [itay.sessions[0]!.entryNode]: {
          ...itay.nodes[itay.sessions[0]!.entryNode]!,
          speaker: 'narration',
        },
      },
    };
    expect(blindIntake(narrated).openingLine).toBeNull();
  });
});

describe('the briefing', () => {
  const blindAt = (sessionIndex: number): GameState => ({
    ...startBlindRun(ROSTER, SEED_ITAY).state,
    sessionIndex,
  });

  it('is withheld entirely for the first hour of a blind run', () => {
    expect(briefingFor(blindAt(0), itay)).toBeNull();
  });

  /**
   * The leak this withholding exists for. If the first briefing is ever
   * trimmed instead of withheld, this is the assertion that should decide
   * whether the trimming worked.
   */
  it('is the thing that would have named the complaint', () => {
    expect(itay.sessions[0]!.briefing).toContain('התקף חרדה');
    expect(briefingFor(blindAt(0), itay) ?? '').not.toContain('התקף חרדה');
  });

  it('arrives from the second hour on, once he has been met', () => {
    expect(briefingFor(blindAt(1), itay)).toBe(itay.sessions[1]!.briefing);
    expect(briefingFor(blindAt(3), itay)).toBe(itay.sessions[3]!.briefing);
  });

  it('is never withheld from a run that came from the picker', () => {
    const chosen: GameState = { ...initGame(itay, 1), sessionIndex: 0 };
    expect(briefingFor(chosen, itay)).toBe(itay.sessions[0]!.briefing);
  });

  it('is null past the end of the arc rather than undefined', () => {
    expect(briefingFor(blindAt(99), itay)).toBeNull();
  });
});

describe('the reveal', () => {
  it('is what the card held back, and nothing more', () => {
    expect(intakeReveal(itay)).toEqual({ presenting: itay.presenting, topics: itay.topics });
  });

  it('hands out a copy, so a renderer cannot edit the case', () => {
    const reveal = intakeReveal(itay);
    reveal.topics.push('invented');
    expect(itay.topics).not.toContain('invented');
  });

  it('is withheld while a blind run is still going', () => {
    const { state } = startBlindRun(ROSTER, SEED_ITAY);
    expect(intakeRevealed(state)).toBe(false);
    expect(intakeRevealed({ ...state, phase: 'in_session' })).toBe(false);
    expect(intakeRevealed({ ...state, phase: 'session_summary' })).toBe(false);
  });

  it('arrives when the case closes, however it closed', () => {
    const { state } = startBlindRun(ROSTER, SEED_ITAY);
    expect(intakeRevealed({ ...state, phase: 'case_closed', outcome: 'completed' })).toBe(true);
    expect(intakeRevealed({ ...state, phase: 'case_closed', outcome: 'dropout' })).toBe(true);
    expect(intakeRevealed({ ...state, phase: 'debrief' })).toBe(true);
  });

  it('was never withheld from a run that chose its patient', () => {
    expect(intakeRevealed(initGame(itay, 1))).toBe(true);
  });
});
