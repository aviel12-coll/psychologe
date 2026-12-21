import { describe, expect, it } from 'vitest';
import { ALLIANCE_HELD, INSIGHT_MOVED, MECHANIC_NOTE, reviewArc } from '../src/engine/review';
import { initGame, reducer } from '../src/engine/reducer';
import type {
  GameState,
  Outcome,
  PatientCase,
  SessionRecord,
  TechniqueId,
  Vitals,
} from '../src/engine/types';
import { itay, noa, validateCase, yigal } from '../src/content';

/* ------------------------------------------------------- scaffolding */

const vitals = (v: Partial<Vitals> = {}): Vitals => ({
  alliance: 40,
  distress: 40,
  insight: 20,
  defenses: 50,
  ...v,
});

type Hour = {
  index?: number;
  before?: Partial<Vitals>;
  after?: Partial<Vitals>;
  turnsUsed?: number;
  techniques?: TechniqueId[];
};

/** A finished arc, described by what each hour did to the hidden model. */
function arc(
  hours: Hour[],
  opts: { outcome?: Outcome; vitals?: Partial<Vitals>; patientCase?: PatientCase } = {},
): { state: GameState; patientCase: PatientCase } {
  const patientCase = opts.patientCase ?? itay;
  const history: SessionRecord[] = hours.map((h, i) => ({
    index: h.index ?? i,
    vitalsBefore: vitals(h.before),
    vitalsAfter: vitals(h.after ?? h.before),
    techniquesUsed: h.techniques ?? [],
    turnsUsed: h.turnsUsed ?? 0,
  }));

  const last = history[history.length - 1];
  return {
    patientCase,
    state: {
      ...initGame(patientCase, 1),
      phase: 'case_closed',
      outcome: opts.outcome ?? 'completed',
      history,
      vitals: opts.vitals ? vitals(opts.vitals) : (last?.vitalsAfter ?? vitals()),
    },
  };
}

const review = (hours: Hour[], opts: Parameters<typeof arc>[1] = {}) => {
  const { state, patientCase } = arc(hours, opts);
  const r = reviewArc(state, patientCase);
  if (!r) throw new Error('expected an arc review');
  return r;
};

/** An hour that moved the relationship by exactly this much. */
const moved = (by: number, from = 40): Hour => ({
  before: { alliance: from },
  after: { alliance: from + by },
});

/* ------------------------------------------------------- which cases */

describe('which cases get an arc ending', () => {
  it('gives an assessment case none, because it already has a debrief', () => {
    for (const c of [noa, yigal]) {
      expect(reviewArc({ ...initGame(c, 1), phase: 'debrief' }, c)).toBeNull();
    }
  });

  it('gives the arc case one', () => {
    expect(reviewArc(initGame(itay, 1), itay)).not.toBeNull();
  });

  it('survives being asked before a single hour has been held', () => {
    const r = reviewArc(initGame(itay, 1), itay);
    expect(r!.sessions).toEqual([]);
    expect(r!.sessionsHeld).toBe(0);
    expect(r!.turningPoints).toEqual({ opened: null, cost: null });
    expect(r!.closing.length).toBeGreaterThan(0);
  });
});

/* ------------------------------------------------------ not a grade */

describe('the rule about numbers', () => {
  /**
   * The one failure that would make this dishonest. The vitals below are
   * deliberately distinctive two-digit values, so that a figure reaching the
   * prose would show up as itself rather than hiding behind a session count.
   */
  it('prints no hidden vital anywhere in the account', () => {
    const r = review(
      [
        { before: { alliance: 31, insight: 14 }, after: { alliance: 73, insight: 81 } },
        { before: { alliance: 73, insight: 81 }, after: { alliance: 67, insight: 81 } },
      ],
      { vitals: { alliance: 67, insight: 81, distress: 29, defenses: 53 } },
    );

    const prose = r.closing.join(' ');
    for (const figure of ['31', '14', '73', '81', '67', '29', '53']) {
      expect(prose).not.toContain(figure);
    }
  });

  it('prints no score, percentage or mark out of anything', () => {
    const r = review([moved(12), moved(-14)], { outcome: 'dropout' });
    const prose = r.closing.join(' ');
    expect(prose).not.toContain('%');
    expect(prose).not.toMatch(/\d+\s*\/\s*\d+/);
    expect(prose).not.toMatch(/ציון|ניקוד|דירוג/);
  });

  it('has no score field to read', () => {
    const r = review([moved(12)]);
    expect(r).not.toHaveProperty('score');
    expect(r).not.toHaveProperty('grade');
    expect(r).not.toHaveProperty('rating');
  });

  it('still hands a UI the shape of the relationship to draw', () => {
    const r = review([{ before: { alliance: 30 }, after: { alliance: 48 } }]);
    expect(r.sessions[0]!.delta.alliance).toBe(18);
  });

  it('labels its counts as game mechanics', () => {
    expect(MECHANIC_NOTE).toMatch(/לא מדד קליני/);
  });
});

/* --------------------------------------------------------- dropout */

describe('dropout reads as an outcome with a cause', () => {
  it('names the hour he stopped after', () => {
    const r = review([moved(2), moved(-20), moved(-4)], { outcome: 'dropout' });
    expect(r.outcome).toBe('dropout');
    expect(r.closing[0]).toContain('הפסיק להגיע אחרי הפגישה השלישית');
  });

  it('has a different sentence for the one who never came back', () => {
    const r = review([moved(-20)], { outcome: 'dropout' });
    expect(r.closing[0]).toBe('הוא לא חזר אחרי הפגישה הראשונה.');
  });

  it('says where the relationship broke', () => {
    const r = review([moved(2), moved(-20), moved(-4)], { outcome: 'dropout' });
    expect(r.closing[1]).toContain('נסדק בפגישה השנייה');
  });

  it('says so when it wore through instead of breaking', () => {
    const r = review([moved(-3), moved(-4), moved(-5)], { outcome: 'dropout' });
    expect(r.closing[1]).toContain('נשחק לאורך כל הדרך');
  });

  it('refuses to call it a failure', () => {
    const r = review([moved(-20)], { outcome: 'dropout' });
    const prose = r.closing.join(' ');
    expect(prose).toContain('עזיבה היא תוצאה, לא כישלון');
    expect(prose).not.toMatch(/נכשלת|הפסדת/);
  });

  it('gets as much of an account as an arc that finished', () => {
    const left = review([moved(2), moved(-20)], { outcome: 'dropout' });
    const stayed = review([moved(2), moved(12)], { outcome: 'completed' });
    expect(left.closing.length).toBeGreaterThanOrEqual(stayed.closing.length);
  });

  it('is never called a working alliance just for surviving', () => {
    const r = review([moved(2)], { outcome: 'dropout', vitals: { alliance: 60 } });
    expect(r.arrival).not.toBe('allianceOnly');
    expect(r.arrival).not.toBe('insightHeld');
  });

  it('speaks about a woman as a woman', () => {
    const her: PatientCase = { ...itay, voice: 'f' };
    const r = review([moved(2), moved(-20)], { outcome: 'dropout', patientCase: her });
    expect(r.closing[0]).toContain('הפסיקה להגיע');
    expect(r.closing[0]).not.toContain('הפסיק להגיע אחרי');
  });
});

/* -------------------------------------------------- the other endings */

describe('the endings that are not dropout', () => {
  it('says he came to all of them', () => {
    const r = review([moved(12)], { outcome: 'completed' });
    expect(r.closing[0]).toContain(`לכל ${itay.sessions.length} הפגישות`);
  });

  it('says the file is still open mid-arc', () => {
    const r = review([moved(12)], { outcome: 'ongoing' });
    expect(r.closing[0]).toContain('התיק נשאר פתוח');
  });

  it('counts the hours held against the hours planned', () => {
    const r = review([moved(4), moved(4)], { outcome: 'ongoing' });
    expect(r.sessionsHeld).toBe(2);
    expect(r.sessionsPlanned).toBe(itay.sessions.length);
  });
});

/* --------------------------------------------------------- arrival */

describe('where the arc arrived', () => {
  const withInsight = (gain: number, finalAlliance: number, outcome: Outcome = 'completed') =>
    review([{ before: { insight: 10, alliance: 40 }, after: { insight: 10 + gain } }], {
      outcome,
      vitals: { insight: 10 + gain, alliance: finalAlliance },
    });

  it('insightHeld: he saw it and stayed in the room', () => {
    expect(withInsight(INSIGHT_MOVED, ALLIANCE_HELD + 1).arrival).toBe('insightHeld');
  });

  it('insightAtCost: he saw it and the relationship paid', () => {
    expect(withInsight(INSIGHT_MOVED, ALLIANCE_HELD).arrival).toBe('insightAtCost');
  });

  it('allianceOnly: he trusted you and looked at nothing', () => {
    expect(withInsight(INSIGHT_MOVED - 1, ALLIANCE_HELD + 1).arrival).toBe('allianceOnly');
  });

  it('nowhere: nothing shifted either way', () => {
    expect(withInsight(0, ALLIANCE_HELD).arrival).toBe('nowhere');
  });

  it('measures insight across the arc, not within one hour', () => {
    const r = review(
      [
        { before: { insight: 10 }, after: { insight: 16 } },
        { before: { insight: 16 }, after: { insight: 22 } },
      ],
      { vitals: { insight: 22, alliance: ALLIANCE_HELD + 1 } },
    );
    expect(r.arrival).toBe('insightHeld');
  });

  it('says the right sentence for each arrival', () => {
    expect(withInsight(INSIGHT_MOVED, ALLIANCE_HELD + 1).closing.join(' ')).toContain(
      'הקשר החזיק גם אחרי שראה',
    );
    expect(withInsight(INSIGHT_MOVED, ALLIANCE_HELD).closing.join(' ')).toContain(
      'הקשר שילם על זה',
    );
    expect(withInsight(0, ALLIANCE_HELD + 1).closing.join(' ')).toContain(
      'בנית קשר טוב ולא עשית בו שימוש',
    );
    expect(withInsight(0, ALLIANCE_HELD).closing.join(' ')).toContain('לא זז כמעט כלום');
  });
});

/* -------------------------------------------------- turning points */

describe('the turning points', () => {
  it('points at the hour that opened him up', () => {
    const r = review([moved(2), moved(9), moved(20), moved(1)]);
    expect(r.turningPoints.opened).toBe(2);
    expect(r.closing.join(' ')).toContain('הפגישה השלישית היא זו שבה הוא נפתח');
  });

  it('points at the hour that cost you', () => {
    const r = review([moved(2), moved(-9), moved(-20)], { outcome: 'dropout' });
    expect(r.turningPoints.cost).toBe(2);
  });

  it('points at nothing when the line is flat', () => {
    const r = review([moved(1), moved(-2), moved(3)]);
    expect(r.turningPoints).toEqual({ opened: null, cost: null });
    expect(r.closing.join(' ')).not.toContain('נפתח');
  });

  it('gives a tie to the earlier hour, which did the work', () => {
    const r = review([moved(2), moved(15), moved(15)]);
    expect(r.turningPoints.opened).toBe(1);
  });

  it('ignores a session that moved less than the threshold', () => {
    const r = review([moved(7), moved(-7)]);
    expect(r.turningPoints).toEqual({ opened: null, cost: null });
  });

  /**
   * The turning point is a session number, because that is what the closing
   * line says out loud, and `history` is an array. They are the same slot
   * today and a comparison that confuses the two would still pass on an
   * ordinary run. This is a save whose history does not start at zero.
   */
  it('reads the right hour when the history does not start at session one', () => {
    const r = review([
      { index: 3, before: { alliance: 40 }, after: { alliance: 52 } },
      { index: 4, before: { alliance: 52 }, after: { alliance: 82 } },
    ]);
    expect(r.turningPoints.opened).toBe(4);
    expect(r.sessions.map((s) => s.index)).toEqual([3, 4]);
  });

  it('names an hour past the written ordinals rather than crashing', () => {
    const r = review([{ index: 9, before: { alliance: 40 }, after: { alliance: 60 } }]);
    expect(r.turningPoints.opened).toBe(9);
    expect(r.closing.join(' ')).toContain('מספר 10');
  });
});

/* ------------------------------------------------------ the mechanics */

describe('the counts, which are mechanics and say so', () => {
  it('tallies every move played across the whole arc', () => {
    const r = review([
      { techniques: ['reflection', 'validation', 'reflection'] },
      { techniques: ['reflection', 'silence'] },
    ]);
    expect(r.tally.find((t) => t.id === 'reflection')!.count).toBe(3);
    expect(r.tally.find((t) => t.id === 'validation')!.count).toBe(1);
    expect(r.tally.find((t) => t.id === 'silence')!.count).toBe(1);
  });

  it('puts the most used first', () => {
    const r = review([{ techniques: ['silence', 'reflection', 'reflection'] }]);
    expect(r.tally[0]!.id).toBe('reflection');
  });

  it('breaks a tie by id, so the order does not depend on play order', () => {
    const a = review([{ techniques: ['silence', 'boundary'] }]);
    const b = review([{ techniques: ['boundary', 'silence'] }]);
    expect(a.tally.map((t) => t.id)).toEqual(b.tally.map((t) => t.id));
    expect(a.tally.map((t) => t.id)).toEqual(['boundary', 'silence']);
  });

  it('gives every move the label the rest of the game uses', () => {
    const r = review([{ techniques: ['reflection'] }]);
    expect(r.tally[0]!.label).toBeTruthy();
    expect(r.tally[0]!.label).not.toBe('reflection');
  });

  it('adds up the turns spent', () => {
    const r = review([{ turnsUsed: 6 }, { turnsUsed: 4 }]);
    expect(r.turnsSpent).toBe(10);
  });

  it('marks an hour where neither the relationship nor the understanding moved', () => {
    const r = review([moved(1), moved(20)]);
    expect(r.sessions[0]!.inert).toBe(true);
    expect(r.sessions[1]!.inert).toBe(false);
  });

  it('keeps what the summary said at the time', () => {
    const r = review([{ before: { alliance: 30 }, after: { alliance: 50 } }]);
    expect(r.sessions[0]!.notes.length).toBeGreaterThan(0);
  });
});

/* -------------------------------------------------------- end to end */

describe('on a run the reducer actually produced', () => {
  const play = (seed: number, mutate?: (s: GameState) => GameState): GameState => {
    let s = reducer(initGame(itay, seed), { type: 'START_SESSION' }, itay);
    s = reducer(s, { type: 'CHOOSE', choiceId: 's1_open_question' }, itay);
    s = reducer(s, { type: 'CHOOSE', choiceId: 's1_notsure_validate' }, itay);
    if (mutate) s = mutate(s);
    return reducer(s, { type: 'END_SESSION' }, itay);
  };

  it('describes the first hour of a real session', () => {
    const closed = play(7);
    const r = reviewArc(closed, itay)!;
    expect(r.sessionsHeld).toBe(1);
    expect(r.sessionsPlanned).toBe(6);
    expect(r.outcome).toBe('ongoing');
    expect(r.turnsSpent).toBe(closed.history[0]!.turnsUsed);
    expect(r.tally.map((t) => t.id).sort()).toEqual(['openQuestion', 'validation']);
  });

  it('reports a real dropout as an outcome with a cause', () => {
    const closed = play(7, (s) => ({ ...s, vitals: { ...s.vitals, alliance: 4 } }));
    expect(closed.outcome).toBe('dropout');

    const r = reviewArc(closed, itay)!;
    expect(r.outcome).toBe('dropout');
    expect(r.closing[0]).toContain('לא חזר אחרי הפגישה הראשונה');
    expect(r.closing.join(' ')).toContain('עזיבה היא תוצאה, לא כישלון');
  });

  it('always has something to say about an hour, so no renderer needs an empty state', () => {
    // Both apps render `sessions[i].notes` straight into a list, with no
    // fallback, on the strength of this. `summarize` reports the quiet hour
    // as a quiet hour rather than as nothing, which is the right place for
    // that sentence: a renderer writing its own would be a second sentence
    // for the same situation, and the two would drift.
    const flat = review([moved(0), moved(0), moved(0), moved(0), moved(0), moved(0)]);
    for (const hour of flat.sessions) expect(hour.notes.length).toBeGreaterThan(0);

    const mixed = review([moved(20), moved(-20), moved(0)]);
    for (const hour of mixed.sessions) expect(hour.notes.length).toBeGreaterThan(0);
  });

  it('is a pure function of a state that was already being saved', () => {
    const closed = play(7);
    expect(reviewArc(closed, itay)).toEqual(reviewArc({ ...closed }, itay));
    expect(closed).not.toHaveProperty('review');
  });
});

/* --------------------------------------------- another role's words */

/**
 * The review was written when a therapist was the only thing to be.
 *
 * Roles landed afterwards, and `reviewArc` was not part of that change, so
 * everything it says is a therapy room: the meeting is a פגישה, the six
 * hours are הקשת, the moves are named in `techniques.ts`, and the line
 * about dropout not being a failure ends by mentioning experienced
 * therapists. All of it is right for the therapist and none of it is right
 * for the teacher whose case landed in the same merge.
 *
 * Three of those were plain bugs and are fixed rather than configured: the
 * tally now reads the case's own names for the moves, and the per-session
 * notes read its own summary lines, both of which the authored debrief next
 * door was already doing. The prose needs the case to say what it wants
 * instead, which is what `reviewLines` is.
 *
 * The ordinals are the subtle one, and they are the reason this is two
 * fields rather than one. Hebrew ordinals agree with the noun: a פגישה is
 * feminine and takes השלישית, a מפגש is masculine and takes השלישי. A case
 * that renamed the noun and inherited the ordinals would read
 * "המפגש השלישית", which is the same mistake this codebase has now made
 * seven times in a row with a person's gender, one axis over.
 */
describe('a case written for another role', () => {
  const withPresentation = (presentation: PatientCase['presentation']): PatientCase => ({
    ...structuredClone(itay),
    presentation,
  });

  const TEACHER_ORDINALS = ['הראשון', 'השני', 'השלישי'];

  it('uses its own closing lines, with the ordinal it declared', () => {
    const patientCase = withPresentation({
      sessionOrdinals: TEACHER_ORDINALS,
      reviewLines: {
        dropoutAfter: 'הוא הפסיק לדבר איתך אחרי המפגש {session}.',
        dropoutNotAFailure: 'תלמיד שנסגר הוא תוצאה, לא ציון.',
      },
    });
    const r = review([moved(0), moved(-20)], { outcome: 'dropout', patientCase });

    expect(r.closing[0]).toBe('הוא הפסיק לדבר איתך אחרי המפגש השני.');
    expect(r.closing.join(' ')).toContain('תלמיד שנסגר הוא תוצאה, לא ציון');
    // The sentence it did not override is still the default.
    expect(r.closing.join(' ')).toContain('הקשר');
  });

  it('fills {held} and {planned} with digits, which do not inflect', () => {
    const patientCase = withPresentation({
      reviewLines: { ongoing: 'התרחיש נעצר: {held} מתוך {planned} מפגשים.' },
    });
    const r = review([moved(0)], { outcome: 'ongoing', patientCase });
    expect(r.closing[0]).toBe(`התרחיש נעצר: 1 מתוך ${itay.sessions.length} מפגשים.`);
  });

  it('falls back to a plain number past the end of its ordinals', () => {
    // Rather than reaching into the feminine defaults, which would be the
    // wrong gender, or printing "{session}", which would be worse.
    const patientCase = withPresentation({
      sessionOrdinals: ['הראשון'],
      reviewLines: { opened: 'במפגש {session} הוא נפתח.' },
    });
    const r = review([moved(0), moved(0), moved(30)], { patientCase });
    expect(r.closing.join(' ')).toContain('במפגש מספר 3 הוא נפתח.');
  });

  it('leaves an unfilled placeholder visible rather than blanking it', () => {
    // Unreachable through `validateCase`, which refuses this at authoring
    // time, so the behaviour is only observable here: a case built in a
    // test, or one that reached the engine without being validated.
    //
    // It is still worth a test, because the two ways to handle it are not
    // equally bad. A visible "{planned}" on an ending screen is obviously
    // broken and gets reported. Substituting nothing would produce a
    // grammatical Hebrew sentence that is quietly missing a word, which
    // nobody reports and which the player reads as the truth.
    const patientCase = withPresentation({
      reviewLines: { arrivalNowhere: 'לא זז כלום ב{planned} מפגשים.' },
    });
    const r = review([moved(0)], { patientCase });
    expect(r.closing.join(' ')).toContain('לא זז כלום ב{planned} מפגשים.');
  });

  it('names the moves the way the case names them', () => {
    const patientCase = withPresentation({
      techniqueLabels: { validation: 'להכיר במה שקרה' },
    });
    const r = review([{ techniques: ['validation', 'openQuestion'] }], { patientCase });
    const labels = Object.fromEntries(r.tally.map((t) => [t.id, t.label]));
    expect(labels.validation).toBe('להכיר במה שקרה');
    // Untouched moves keep the engine's name, so a case overrides one word
    // without having to restate all eight.
    expect(labels.openQuestion).toBeTruthy();
    expect(labels.openQuestion).not.toBe('להכיר במה שקרה');
  });

  it('describes each hour in the summary lines the case wrote', () => {
    const patientCase = withPresentation({
      summaryLines: { opened: 'הוא דיבר איתך יותר מהרגיל.' },
    });
    const r = review([moved(20)], { patientCase });
    expect(r.sessions[0]!.notes).toContain('הוא דיבר איתך יותר מהרגיל.');
  });

  it('leaves a case with no presentation exactly as it was', () => {
    // The regression that matters most: every therapy case carries none of
    // this, and none of their endings may have moved a character.
    const plain = review([moved(0), moved(-20)], { outcome: 'dropout' });
    const same = review([moved(0), moved(-20)], {
      outcome: 'dropout',
      patientCase: withPresentation(undefined),
    });
    expect(same).toEqual(plain);
    expect(plain.closing[0]).toContain('הפגישה השנייה');
  });
});

/* ------------------------------------- what the validator refuses */

/**
 * The two ways an authored review line goes wrong, both caught before a
 * player sees them.
 *
 * `validateCase` runs over every shipped case in `content.test.ts`, so a
 * mistake in either of these fails the build rather than printing braces
 * on an ending screen or reaching for the wrong ordinal.
 */
describe('authoring a review line', () => {
  const caseWith = (presentation: PatientCase['presentation']): PatientCase => ({
    ...structuredClone(itay),
    presentation,
  });

  it('is refused when it uses a placeholder its branch is not given', () => {
    expect(() =>
      validateCase(caseWith({ reviewLines: { dropoutNotAFailure: 'אחרי {session}.' } })),
    ).toThrow(/uses \{session\}, which it is not given/);
    expect(() =>
      validateCase(caseWith({ reviewLines: { arrivalNowhere: 'כלום, ב{planned} מפגשים.' } })),
    ).toThrow(/uses \{planned\}/);
  });

  it('is refused when it names a placeholder that does not exist', () => {
    expect(() =>
      validateCase(caseWith({ reviewLines: { arrivalNowhere: 'כלום, {alliance}.' } })),
    ).toThrow(/uses \{alliance\}/);
  });

  it('is refused when it asks for an ordinal the case never declared', () => {
    expect(() =>
      validateCase(caseWith({ reviewLines: { opened: 'במפגש {session}.' } })),
    ).toThrow(/declares no sessionOrdinals/);
  });

  it('is accepted when the ordinals are there, and says so about a short list', () => {
    const ok = caseWith({
      sessionOrdinals: ['הראשון', 'השני'],
      reviewLines: { opened: 'במפגש {session} הוא נפתח.' },
    });
    const { warnings } = validateCase(ok);
    expect(warnings.join(' ')).toMatch(/2 entries for 6 sessions/);
  });

  it('says so when ordinals are declared and nothing uses them', () => {
    const { warnings } = validateCase(caseWith({ sessionOrdinals: ['הראשון'] }));
    expect(warnings.join(' ')).toMatch(/no review line uses/);
  });

  it('is refused when the id is not a line the review has', () => {
    const bogus = caseWith({ reviewLines: {} });
    (bogus.presentation!.reviewLines as Record<string, string>).arrivalSomewhere = 'משהו.';
    expect(() => validateCase(bogus)).toThrow();
  });
});
