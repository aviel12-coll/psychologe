import { describe, expect, it } from 'vitest';
import { CASES, itay, noa, validateCase } from '../src/content';
import {
  ROLES,
  THERAPIST_ROLE,
  casesForRole,
  getRole,
  roleDrawLabel,
  roleForCase,
  roleOf,
  roleCountLine,
  roleReady,
} from '../src/content/roles';
import { caseCountLine } from '../src/content/picker';
import { hasFlag } from '../src/engine/conditions';
import {
  caseDebrief,
  didNotFollowLine,
  dropoutNote,
  readCaseSignals,
  sessionMarker,
  techniqueLabelFor,
  timeUpNote,
} from '../src/engine/presentation';
import { initGame, reducer } from '../src/engine/reducer';
import { readSignals, summarize } from '../src/engine/signals';
import { techniqueLabel } from '../src/engine/techniques';
import type { GameState, PatientCase } from '../src/engine/types';

/**
 * A two-scene case built only to exercise the role seam. Small on purpose:
 * what is under test is that the engine reads the case's words and the
 * case's feedback, not any particular scenario.
 */
const probe: PatientCase = {
  id: 'role_probe',
  name: 'בדיקה',
  age: 15,
  presenting: 'בדיקה',
  referral: 'בדיקה',
  topics: [],
  role: 'teacher',
  initialVitals: { alliance: 40, distress: 40, insight: 20, defenses: 50 },
  sessions: [
    { entryNode: 'a', turnBudget: 1, briefing: 'סצנה ראשונה' },
    { entryNode: 'b', turnBudget: 2, briefing: 'סצנה שנייה' },
  ],
  nodes: {
    a: {
      id: 'a',
      speaker: 'patient',
      text: 'מה?',
      choices: [
        {
          id: 'a_kind',
          text: 'בוא נדבר אחרי השיעור.',
          technique: 'boundary',
          effects: [{ kind: 'flag', add: ['deferred_privately'] }],
          next: { kind: 'node', id: 'a' },
        },
        {
          id: 'a_harsh',
          text: 'החוצה.',
          technique: 'confrontation',
          effects: [{ kind: 'flag', add: ['sent_out'] }, { kind: 'vitals', delta: { alliance: -60 } }],
          next: { kind: 'endSession' },
        },
      ],
    },
    b: {
      id: 'b',
      speaker: 'patient',
      text: 'טוב.',
      choices: [{ id: 'b_end', text: 'תודה.', technique: 'validation', next: { kind: 'endSession' } }],
    },
  },
  presentation: {
    sessionMarker: '— מפגש {n} —',
    timeUpNote: 'הצלצול קטע אתכם.',
    dropoutNote: 'הוא ביקש לעבור כיתה.',
    didNotFollow: 'מה? לא הבנתי.',
    techniqueLabels: { psychoeducation: 'הסבר', boundary: 'גבול' },
    signals: [
      { when: { op: 'always' }, channel: 'body', text: 'יושב בשורה האחרונה.' },
      { when: hasFlag('deferred_privately'), channel: 'frame', text: 'מחכה ליד הדלת.' },
    ],
    debrief: {
      completed: 'נשארתם בקשר.',
      dropout: 'הקשר נקטע.',
      rules: [
        { when: hasFlag('deferred_privately'), kind: 'strength', text: 'דחית לשיחה פרטית.' },
        { when: hasFlag('sent_out'), kind: 'growth', text: 'אפשר היה לא להוציא.' },
        { when: { op: 'always' }, kind: 'insight', text: 'הוא לא ישן בלילות.' },
      ],
    },
  },
};

const play = (c: PatientCase, choiceIds: string[]): GameState => {
  let s = reducer(initGame(c, 7), { type: 'START_SESSION' }, c);
  for (const id of choiceIds) {
    if (s.phase === 'session_summary') s = reducer(s, { type: 'START_SESSION' }, c);
    s = reducer(s, { type: 'CHOOSE', choiceId: id }, c);
  }
  return s;
};

describe('roles registry', () => {
  it('lists the four roles the product offers, therapist first', () => {
    expect(ROLES.map((r) => r.id)).toEqual(['therapist', 'teacher', 'coach', 'facilitator']);
    expect(new Set(ROLES.map((r) => r.id)).size).toBe(ROLES.length);
  });

  it('every role has every piece of wording filled in', () => {
    for (const r of ROLES) {
      for (const [k, v] of Object.entries(r)) expect(v, `${r.id}.${k}`).toBeTruthy();
    }
  });

  /**
   * The draw button's label is derived and its sentence is not, which is the
   * whole of the split: an infinitive does not agree with the noun after
   * it, so "להתחיל" + the role's singular is correct in every room, while
   * who is in the room has to be written out.
   */
  it('names the draw in each role\'s own words', () => {
    for (const r of ROLES) {
      expect(roleDrawLabel(r)).toBe(`להתחיל ${r.sessionNoun}`);
      expect(r.drawNote.length, `${r.id}.drawNote`).toBeGreaterThan(10);
    }
    expect(roleDrawLabel(getRole(THERAPIST_ROLE))).toBe('להתחיל פגישה');
    expect(roleDrawLabel(getRole('teacher'))).toBe('להתחיל מפגש');
  });

  it('a case with no role is a therapist case, so every existing case stays where it was', () => {
    expect(roleOf(itay)).toBe(THERAPIST_ROLE);
    expect(roleOf(noa)).toBe(THERAPIST_ROLE);
    const therapy = casesForRole(CASES, THERAPIST_ROLE).map((c) => c.id);
    expect(therapy).toEqual(expect.arrayContaining(['itay', 'noa', 'yigal']));
  });

  it('filters by role and reports readiness', () => {
    const roster = { itay, role_probe: probe };
    expect(casesForRole(roster, 'teacher')).toEqual([probe]);
    expect(casesForRole(roster, 'therapist')).toEqual([itay]);
    expect(roleReady(roster, 'teacher')).toBe(true);
    expect(roleReady(roster, 'facilitator')).toBe(false);
  });

  it('resolves a case to its role, and refuses an unknown role id', () => {
    expect(roleForCase(probe).id).toBe('teacher');
    expect(roleForCase(itay).id).toBe('therapist');
    expect(() => getRole('astronaut')).toThrow(/unknown role/);
  });
});

describe('presentation falls back to the therapist wording', () => {
  it('a therapy case reads exactly as before roles existed', () => {
    expect(sessionMarker(itay, 2)).toBe('— פגישה 3 —');
    expect(timeUpNote(itay)).toBe('השעה נגמרה באמצע משהו.');
    expect(dropoutNote(itay)).toBe('הוא לא קבע פגישה נוספת. התיק נשאר פתוח.');
    expect(didNotFollowLine(noa)).toContain('לא בטוחה');
    expect(techniqueLabelFor('psychoeducation', itay)).toBe(techniqueLabel('psychoeducation'));
    const s = { ...initGame(itay, 1), phase: 'in_session' as const };
    expect(readCaseSignals(s, itay)).toEqual(readSignals(s, 'm'));
  });

  it('the reducer still writes the old session marker for a therapy case', () => {
    const s = reducer(initGame(itay, 1), { type: 'START_SESSION' }, itay);
    expect(s.transcript[0]).toEqual({ who: 'narration', text: '— פגישה 1 —' });
  });
});

describe('presentation in a role case', () => {
  it('validates, including the flag cross-check', () => {
    expect(validateCase(probe).warnings).toEqual([]);
  });

  it('uses the case wording for markers, labels and the did-not-follow line', () => {
    expect(techniqueLabelFor('boundary', probe)).toBe('גבול');
    // A label the case did not override keeps the engine's.
    expect(techniqueLabelFor('reflection', probe)).toBe(techniqueLabel('reflection'));

    let s = reducer(initGame(probe, 1), { type: 'START_SESSION' }, probe);
    expect(s.transcript[0]?.text).toBe('— מפגש 1 —');
    s = reducer(
      s,
      {
        type: 'SAY',
        text: 'בננה',
        classification: {
          choiceId: null,
          confidence: 0,
          phrasing: { direct: false, leading: false, warmth: 0 },
        },
      },
      probe,
    );
    expect(s.transcript.at(-1)).toEqual({ who: 'patient', text: 'מה? לא הבנתי.' });
  });

  it('a time-up note in the case wording', () => {
    const s = play(probe, ['a_kind']);
    expect(s.phase).toBe('session_summary');
    expect(s.sessionNotes).toContain('הצלצול קטע אתכם.');
  });

  it('signal bands are data, gated on flags as well as vitals', () => {
    let s = reducer(initGame(probe, 1), { type: 'START_SESSION' }, probe);
    expect(readCaseSignals(s, probe).map((x) => x.text)).toEqual(['יושב בשורה האחרונה.']);
    s = { ...s, flags: ['deferred_privately'] };
    expect(readCaseSignals(s, probe).map((x) => x.text)).toContain('מחכה ליד הדלת.');
  });

  it('the dropout note is the case’s', () => {
    const s = play(probe, ['a_harsh']);
    expect(s.outcome).toBe('dropout');
    expect(s.sessionNotes).toContain('הוא ביקש לעבור כיתה.');
  });
});

describe('caseDebrief', () => {
  it('is null for a therapy case, and before the run is over', () => {
    expect(caseDebrief({ ...initGame(itay, 1), phase: 'case_closed' }, itay)).toBeNull();
    expect(caseDebrief(initGame(probe, 1), probe)).toBeNull();
  });

  it('picks the lines whose conditions hold, by kind', () => {
    const done = play(probe, ['a_kind', 'b_end']);
    expect(done.phase).toBe('case_closed');
    expect(done.outcome).toBe('completed');
    const d = caseDebrief(done, probe)!;
    expect(d.headline).toBe('נשארתם בקשר.');
    expect(d.strengths).toEqual(['דחית לשיחה פרטית.']);
    expect(d.growth).toEqual([]);
    expect(d.insights).toEqual(['הוא לא ישן בלילות.']);
    expect(d.sessions).toHaveLength(2);
  });

  it('says the dropout headline, and labels the tally in the role’s words', () => {
    const out = play(probe, ['a_harsh']);
    const d = caseDebrief(out, probe)!;
    expect(d.headline).toBe('הקשר נקטע.');
    expect(d.growth).toEqual(['אפשר היה לא להוציא.']);
    expect(d.tally).toEqual([
      { id: 'confrontation', label: techniqueLabel('confrontation'), count: 1 },
    ]);
  });

  it('is a pure function of the save', () => {
    const done = play(probe, ['a_kind', 'b_end']);
    expect(caseDebrief(structuredClone(done), probe)).toEqual(caseDebrief(done, probe));
  });
});

describe('schema checks on presentation', () => {
  it('rejects a debrief rule keyed on a flag no choice sets', () => {
    const broken = structuredClone(probe);
    broken.presentation!.debrief!.rules.push({
      when: hasFlag('defered_privately'),
      kind: 'strength',
      text: 'טעות הקלדה',
    });
    expect(() => validateCase(broken)).toThrow(/flag "defered_privately" that no choice sets/);
  });

  it('rejects a signal band keyed on an unset flag', () => {
    const broken = structuredClone(probe);
    broken.presentation!.signals!.push({ when: hasFlag('ghost'), channel: 'body', text: 'x' });
    expect(() => validateCase(broken)).toThrow(/signal band reads flag "ghost"/);
  });

  it('rejects an unknown technique in the label map, and stray presentation keys', () => {
    const a = structuredClone(probe) as unknown as { presentation: Record<string, unknown> };
    a.presentation.techniqueLabels = { lecturing: 'הרצאה' };
    expect(() => validateCase(a)).toThrow();
    const b = structuredClone(probe) as unknown as { presentation: Record<string, unknown> };
    b.presentation.colour = 'red';
    expect(() => validateCase(b)).toThrow();
  });
});

describe('summary lines', () => {
  it('a case may reword the end-of-session gist; unset lines keep the default', () => {
    const withLines = structuredClone(probe);
    withLines.presentation!.summaryLines = { quiet: 'מפגש שקט.' };
    expect(validateCase(withLines).warnings).toEqual([]);
    const before = { alliance: 40, distress: 40, insight: 20, defenses: 50 };
    expect(summarize(before, before, 'm', { quiet: 'מפגש שקט.' })).toEqual(['מפגש שקט.']);
    expect(summarize(before, { ...before, alliance: 50 }, 'm', { quiet: 'x' })).toEqual([
      'הוא יצא מהחדר פחות לבד משנכנס.',
      'פגישה נעימה. לא קרה בה כלום.',
    ]);
    expect(summarize(before, { ...before, alliance: 50 }, 'm', { opened: 'נפתח.' })[0]).toBe('נפתח.');
  });

  it('the reducer and the debrief both use them', () => {
    const c = structuredClone(probe);
    c.presentation!.summaryLines = { quiet: 'מפגש שקט.', pleasantNothing: 'נעים, ולא זז.' };
    const done = play(c, ['a_kind', 'b_end']);
    const all = caseDebrief(done, c)!.sessions.flat();
    expect(all.some((l) => l.includes('פגישה'))).toBe(false);
  });
});

describe('roleCountLine', () => {
  it('keeps the therapist sentences and gives the teacher its own', () => {
    expect(roleCountLine(getRole('therapist'), 3)).toBe(caseCountLine(3));
    expect(roleCountLine(getRole('teacher'), 1)).not.toContain('מחכה');
    expect(roleCountLine(getRole('teacher'), 7)).not.toMatch(/\d/);
  });
});
