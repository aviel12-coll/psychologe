import { describe, expect, it } from 'vitest';
import {
  ALLIANCE_HELD,
  INSIGHT_MOVED,
  MECHANIC_NOTE,
  reviewArc,
} from '../src/engine/review';
import { initGame } from '../src/engine/reducer';
import { itay, noa } from '../src/content';
import type { GameState, SessionRecord, Vitals } from '../src/engine/types';

const V = (v: Partial<Vitals> = {}): Vitals => ({
  alliance: 35,
  distress: 40,
  insight: 15,
  defenses: 60,
  ...v,
});

/** One session record, written as the move it made rather than as two vitals. */
function session(
  index: number,
  before: Partial<Vitals>,
  after: Partial<Vitals>,
  extra: Partial<SessionRecord> = {},
): SessionRecord {
  return {
    index,
    vitalsBefore: V(before),
    vitalsAfter: V(after),
    techniquesUsed: [],
    turnsUsed: 6,
    ...extra,
  };
}

/** An arc that has been played, with the history as given and vitals to match. */
function played(history: SessionRecord[], overrides: Partial<GameState> = {}): GameState {
  const last = history[history.length - 1];
  return {
    ...initGame(itay, 1),
    phase: 'case_closed',
    outcome: 'completed',
    history,
    vitals: last ? last.vitalsAfter : V(),
    sessionIndex: history.length,
    ...overrides,
  };
}

describe('reviewArc', () => {
  it('refuses an assessment case, which has a debrief of its own', () => {
    expect(reviewArc(played([session(0, {}, {})], { caseId: noa.id }), noa, 'he')).toBeNull();
  });

  it('reports the arc it was given, not the arc that was planned', () => {
    const r = reviewArc(played([session(0, {}, {}), session(1, {}, {})]), itay, 'he')!;
    expect(r.sessionsHeld).toBe(2);
    expect(r.sessionsPlanned).toBe(itay.sessions.length);
  });

  it('is safe mid-arc and says the run is still open', () => {
    const r = reviewArc(played([session(0, {}, {})], { phase: 'session_summary', outcome: 'ongoing' }), itay, 'he')!;
    expect(r.outcome).toBe('ongoing');
    expect(r.closing[0]).toContain('נעצרה באמצע');
  });

  it('adds up the turns spent across the arc', () => {
    const r = reviewArc(
      played([session(0, {}, {}, { turnsUsed: 6 }), session(1, {}, {}, { turnsUsed: 4 })]),
      itay,
      'he',
    )!;
    expect(r.turnsSpent).toBe(10);
  });
});

describe('where the arc arrived', () => {
  const arcEndingAt = (vitals: Partial<Vitals>, outcome: GameState['outcome'] = 'completed') =>
    reviewArc(
      played([session(0, { alliance: 35, insight: 15 }, vitals)], { outcome }),
      itay,
      'he',
    )!;

  it('insight held: they saw it and were still in the room', () => {
    const r = arcEndingAt({ alliance: ALLIANCE_HELD + 20, insight: 15 + INSIGHT_MOVED });
    expect(r.arrival).toBe('insightHeld');
  });

  it('insight at cost: they saw it and the relationship paid', () => {
    const r = arcEndingAt({ alliance: ALLIANCE_HELD - 20, insight: 15 + INSIGHT_MOVED });
    expect(r.arrival).toBe('insightAtCost');
  });

  it('alliance only: they trusted you and looked at nothing', () => {
    const r = arcEndingAt({ alliance: ALLIANCE_HELD + 20, insight: 15 });
    expect(r.arrival).toBe('allianceOnly');
  });

  it('nowhere: a pleasant hour in which nothing moved', () => {
    const r = arcEndingAt({ alliance: 35, insight: 15 });
    expect(r.arrival).toBe('nowhere');
  });

  it('a walkout is never counted as an alliance that held', () => {
    const r = arcEndingAt({ alliance: ALLIANCE_HELD + 20, insight: 15 + INSIGHT_MOVED }, 'dropout');
    expect(r.arrival).toBe('insightAtCost');
  });

  it('reads insight from where the run started, not from the case sheet', () => {
    // A restored save whose history opens at a higher insight than the case
    // does: the gain is measured against the hour that was actually played.
    const r = reviewArc(
      played([session(0, { insight: 60 }, { insight: 60 + INSIGHT_MOVED, alliance: 80 })]),
      itay,
      'he',
    )!;
    expect(r.arrival).toBe('insightHeld');
  });

  it('does not call arithmetic drift a gain', () => {
    const r = arcEndingAt({ alliance: 80, insight: 15 + INSIGHT_MOVED - 1 });
    expect(r.arrival).toBe('allianceOnly');
  });
});

describe('turning points', () => {
  it('names the session that opened them up', () => {
    const r = reviewArc(
      played([
        session(0, { alliance: 35 }, { alliance: 37 }),
        session(1, { alliance: 37 }, { alliance: 60 }),
        session(2, { alliance: 60 }, { alliance: 62 }),
      ]),
      itay,
      'he',
    )!;
    expect(r.turningPoints.opened).toBe(1);
    expect(r.turningPoints.cost).toBeNull();
  });

  it('names the session that cost you', () => {
    const r = reviewArc(
      played([
        session(0, { alliance: 60 }, { alliance: 58 }),
        session(1, { alliance: 58 }, { alliance: 20 }),
      ]),
      itay,
      'he',
    )!;
    expect(r.turningPoints.cost).toBe(1);
  });

  it('points at no session when the line was flat, rather than inventing one', () => {
    const r = reviewArc(
      played([session(0, { alliance: 40 }, { alliance: 43 }), session(1, { alliance: 43 }, { alliance: 45 })]),
      itay,
      'he',
    )!;
    expect(r.turningPoints).toEqual({ opened: null, cost: null });
  });

  it('gives a tie to the earlier session: the first one did the work', () => {
    const r = reviewArc(
      played([
        session(0, { alliance: 20 }, { alliance: 40 }),
        session(1, { alliance: 40 }, { alliance: 60 }),
      ]),
      itay,
      'he',
    )!;
    expect(r.turningPoints.opened).toBe(0);
  });

  it('can name both, when an arc opened and then broke', () => {
    const r = reviewArc(
      played([
        session(0, { alliance: 30 }, { alliance: 55 }),
        session(1, { alliance: 55 }, { alliance: 25 }),
      ]),
      itay,
      'he',
    )!;
    expect(r.turningPoints).toEqual({ opened: 0, cost: 1 });
  });
});

describe('the session list', () => {
  it('marks an hour where neither the relationship nor the understanding moved', () => {
    const r = reviewArc(
      played([
        session(0, { alliance: 40, insight: 20 }, { alliance: 42, insight: 22 }),
        session(1, { alliance: 42, insight: 22 }, { alliance: 70, insight: 22 }),
      ]),
      itay,
      'he',
    )!;
    expect(r.sessions[0]!.inert).toBe(true);
    expect(r.sessions[1]!.inert).toBe(false);
  });

  it('carries the movement for drawing a shape, and says what every count is', () => {
    const r = reviewArc(played([session(0, { alliance: 40 }, { alliance: 52 })]), itay, 'he')!;
    expect(r.sessions[0]!.delta.alliance).toBe(12);
    expect(MECHANIC_NOTE.he).toContain('לא מדד קליני');
    expect(MECHANIC_NOTE.en).toContain('Not a clinical measure');
    // The counts come with their own sentence now, in the role's word for
    // an hour, so the screen does not have to build it out of fragments.
    expect(r.spent).toContain('פגישה');
    expect(reviewArc(played([session(0, { alliance: 40 }, { alliance: 52 })]), itay, 'en')!.spent)
      .toContain('session');
  });

  it('writes a note for the hour rather than leaving it blank', () => {
    const r = reviewArc(played([session(0, { alliance: 40 }, { alliance: 70, insight: 40 })]), itay, 'he')!;
    expect(r.sessions[0]!.notes.length).toBeGreaterThan(0);
  });
});

describe('the tally of moves', () => {
  it('counts across the whole arc, most used first', () => {
    const r = reviewArc(
      played([
        session(0, {}, {}, { techniquesUsed: ['validation', 'openQuestion'] }),
        session(1, {}, {}, { techniquesUsed: ['openQuestion'] }),
      ]),
      itay,
      'he',
    )!;
    expect(r.tally.map((t) => [t.id, t.count])).toEqual([
      ['openQuestion', 2],
      ['validation', 1],
    ]);
  });

  it('labels each move, so the screen is not a list of identifiers', () => {
    const r = reviewArc(played([session(0, {}, {}, { techniquesUsed: ['validation'] })]), itay, 'he')!;
    expect(r.tally[0]!.label).not.toBe('validation');
    expect(r.tally[0]!.label.length).toBeGreaterThan(0);
  });

  it('is empty, not absent, for an arc where nothing was played', () => {
    expect(reviewArc(played([session(0, {}, {})]), itay, 'he')!.tally).toEqual([]);
  });
});

describe('the closing account', () => {
  it('opens with the ending and names the session they stopped after', () => {
    const r = reviewArc(
      played([session(0, { alliance: 40 }, { alliance: 42 }), session(1, { alliance: 42 }, { alliance: 12 })], {
        outcome: 'dropout',
      }),
      itay,
      'he',
    )!;
    expect(r.closing[0]).toContain('השנייה');
    expect(r.closing.join(' ')).toContain('עזיבה היא תוצאה');
  });

  it('says it plainly when they never came back at all', () => {
    const r = reviewArc(played([session(0, { alliance: 40 }, { alliance: 8 })], { outcome: 'dropout' }), itay, 'he')!;
    expect(r.closing[0]).toContain('הראשונה');
  });

  it('speaks of the patient in their own voice', () => {
    const feminine = reviewArc(
      played([session(0, { alliance: 40 }, { alliance: 8 })], { outcome: 'dropout', caseId: 'x' }),
      { ...itay, voice: 'f' },
    'he',
    )!;
    expect(feminine.closing[0]).toContain('היא לא חזרה');
  });

  it('counts the sessions the case planned when the arc completed', () => {
    const r = reviewArc(played([session(0, {}, {})]), itay, 'he')!;
    expect(r.closing[0]).toContain(String(itay.sessions.length));
  });

  it('never renders a vital as a figure', () => {
    const r = reviewArc(played([session(0, { alliance: 35 }, { alliance: 71, insight: 44 })]), itay, 'he')!;
    const prose = [...r.closing, ...r.sessions.flatMap((s) => s.notes)].join(' ');
    for (const n of ['71', '44', '35']) expect(prose).not.toContain(n);
  });
});
