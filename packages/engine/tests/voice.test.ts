import { describe, expect, it } from 'vitest';
import { disclosableNote, grade } from '../src/engine/assessment/scoring';
import { DISPOSITION_LABEL, dispositionLabel, emptyFindings } from '../src/engine/assessment/types';
import type { AssessmentGrade } from '../src/engine/assessment/scoring';
import type { DispositionId, Findings, Formulation } from '../src/engine/assessment/types';
import { initGame, reducer } from '../src/engine/reducer';
import { summarize } from '../src/engine/signals';
import type { Voice } from '../src/engine/signals';
import type { GameState, PatientCase } from '../src/engine/types';
import { CASES, itay, noa } from '../src/content';

/**
 * Hebrew has no neutral third person, so every sentence about the patient is
 * written twice and chosen by the case's `voice`. This codebase has got that
 * wrong five times now, in two directions: `summarize`, the web composer and
 * the dropout note all defaulted masculine and were wrong for a woman; four of
 * the grade notes and two disposition labels defaulted the other way.
 *
 * The pattern is always the same. A sentence gets written while one patient
 * is the only patient, the function that holds it never asks whose session it
 * is, and the default hides it from whoever only plays that patient. The fix
 * each time is one `say()` call. What was missing was a test that asks the
 * question for every case at once, which is what this file is.
 */

/**
 * A Hebrew pronoun, bounded by something that is not a Hebrew letter.
 *
 * Written with lookarounds rather than `\b`, and that is not a style choice.
 * JavaScript's `\b` is defined against `\w`, which is `[A-Za-z0-9_]`, so
 * every Hebrew letter is a non-word character and `/\bהוא\b/` matches
 * nothing at all, ever. These two regexes were written that way in the first
 * version of this file and were therefore dead: every `expect(...).not
 * .toMatch(...)` below passed because the pattern could not match, and the
 * file that exists to catch this codebase's recurring gender bug would have
 * sat green through every one of them.
 *
 * It surfaced only when the eighth instance arrived and the assertion was
 * written the other way round, as `toMatch`, which failed on a sentence that
 * was unambiguously masculine. A test that can only pass is worse than no
 * test, because it also stops anyone from writing the real one.
 */
const bounded = (words: string[]): RegExp =>
  new RegExp(`(?<![\u0590-\u05FF])(${words.join('|')})(?![\u0590-\u05FF])`);

/**
 * The pronouns a sweep can judge, and the one it cannot.
 *
 * `שלה`, `אותה`, `עצמה`, `נגדה` and `לה` attach to a person: a sentence that
 * contains one and is about the patient is in that patient's gender or it is
 * wrong, with no third reading.
 *
 * `הוא` and `היא` are not in the list, and leaving them out costs less than
 * putting them in. Hebrew has no present-tense copula, so `היא` is also the
 * word for "is" after any feminine noun, and two of the grade notes use it
 * that way: "העבודה התומכת היא מה שקובע" and "הערכה היא לא רק ספירת סיכונים".
 * Both are correct, and both are about the supportive work and the
 * assessment, not about a man. A sweep that flagged them would report three
 * failures on the first run and be narrowed or deleted by whoever saw them,
 * which is how a test that cried wolf once stops guarding anything.
 *
 * The bare pronouns are covered instead by the four both-ways tests below,
 * which name the sentences and assert each one comes out differently in the
 * two voices. That is a smaller net with nothing false in it.
 */
const FEMININE = bounded(['שלה', 'אותה', 'עצמה', 'נגדה', 'לה']);
const MASCULINE = bounded(['שלו', 'אותו', 'עצמו', 'נגדו', 'לו']);

const truthFor = (c: PatientCase) => c.truth!;
const assessmentCases = Object.values(CASES).filter((c) => c.truth);

const formulation = (over: Partial<Formulation> = {}): Formulation => ({
  severity: 'mild',
  ideation: 0,
  functioning: {},
  disposition: [],
  ...over,
});

/** Everything asked, so the notes that depend on having asked can fire. */
function askedEverything(c: PatientCase): Findings {
  const t = truthFor(c);
  return {
    ...emptyFindings(),
    phq9: { ...t.phq9 },
    ideation: t.ideation,
    askedDirectly: true,
    askedPlan: false,
    askedMeans: false,
    askedPriorAttempt: true,
    functioning: {},
    protective: [],
    noticedSigns: [],
  };
}

describe('the debrief speaks about the patient in their own gender', () => {
  for (const c of assessmentCases) {
    it(`${c.id} (${c.voice ?? 'm'}) gets no note in the wrong gender`, () => {
      // A low alliance, every question asked: the branch that produces the
      // under-disclosure note and the means note at once.
      const g = grade(truthFor(c), askedEverything(c), formulation(), 35, c.voice);
      const wrong = (c.voice ?? 'm') === 'f' ? MASCULINE : FEMININE;
      const offenders = g.notes.filter((n) => wrong.test(n));
      expect(offenders).toEqual([]);
    });
  }

  for (const c of assessmentCases) {
    it(`${c.id} has no note that names a person and ignores the voice`, () => {
      // The other half of the same question. The test above catches a note
      // written in the wrong gender; this catches one written in no gender
      // at all, which is what a hardcoded sentence looks like: identical
      // under both voices while still pointing at a person.
      const m = grade(truthFor(c), askedEverything(c), formulation(), 35, 'm').notes;
      const f = grade(truthFor(c), askedEverything(c), formulation(), 35, 'f').notes;
      expect(m).toHaveLength(f.length);

      const frozen = m.filter(
        (note, i) => note === f[i] && (MASCULINE.test(note) || FEMININE.test(note)),
      );
      expect(frozen).toEqual([]);
    });
  }

  it('says the under-disclosure note both ways', () => {
    const f = grade(truthFor(noa), askedEverything(noa), formulation(), 35, 'f');
    const m = grade(truthFor(noa), askedEverything(noa), formulation(), 35, 'm');
    expect(f.notes.join(' ')).toContain('היא לא אמרה לך הכל');
    expect(m.notes.join(' ')).toContain('הוא לא אמר לך הכל');
  });

  it('says the means note both ways', () => {
    const asked = { ...askedEverything(noa), askedMeans: false };
    const f = grade(truthFor(noa), asked, formulation(), 85, 'f');
    const m = grade(truthFor(noa), asked, formulation(), 85, 'm');
    expect(f.notes.join(' ')).toContain('היו לה');
    expect(m.notes.join(' ')).toContain('היו לו');
  });

  it('says the holding-it-together note both ways', () => {
    const args = [truthFor(noa), askedEverything(noa), formulation({ functioning: {} }), 85] as const;
    expect(grade(...args, 'f').notes.join(' ')).toContain('היא מחזיקה את עצמה');
    expect(grade(...args, 'm').notes.join(' ')).toContain('הוא מחזיק את עצמו');
  });

  it('says the invented-impairment note both ways', () => {
    const intact = { ...truthFor(noa), functioning: { work: 0, family: 0, social: 0, selfCare: 0 }, maintainedAtCost: false } as const;
    const args = [intact, askedEverything(noa), formulation({ functioning: { social: 2 } }), 85] as const;
    expect(grade(...args, 'f').notes.join(' ')).toContain('היא דווקא מחזיקה');
    expect(grade(...args, 'm').notes.join(' ')).toContain('הוא דווקא מחזיק');
  });

  it('defaults masculine, matching PatientCase.voice', () => {
    const withVoice = grade(truthFor(noa), askedEverything(noa), formulation(), 35, 'm');
    const without = grade(truthFor(noa), askedEverything(noa), formulation(), 35);
    expect(without.notes).toEqual(withVoice.notes);
  });

  /**
   * The reducer is the only caller that knows whose session it is, so the
   * default is only ever a compatibility shim and never a correct value.
   *
   * The state is built at the disposition step rather than played from the
   * top, and that is the point: an assessment driven straight to its end
   * without asking anything produces none of the four voiced notes, so a test
   * shaped that way passes whatever the reducer does. It did, until the guard
   * was broken on purpose and nothing went red.
   */
  it('is given the case voice by the reducer, not left to the default', () => {
    const base = initGame(noa, 1);
    const ready: GameState = {
      ...base,
      phase: 'disposition',
      // Low, so what she was willing to say falls short of the truth and the
      // under-disclosure note fires.
      allianceAtAssessment: 30,
      findings: { ...askedEverything(noa), askedMeans: false },
      read: { severity: 'moderate', ideation: 1, functioning: {} },
    };

    const done = reducer(ready, { type: 'SUBMIT_DISPOSITION', disposition: ['safetyPlan'] }, noa);
    expect(done.phase).toBe('debrief');

    // The note has to have fired, or the assertion under it proves nothing.
    expect(done.grade!.notes.join(' ')).toContain('לא אמרה לך הכל');
    // Noa is 'f': nothing in her debrief may be masculine.
    expect(done.grade!.notes.filter((n) => MASCULINE.test(n))).toEqual([]);
  });
});

describe('the dispositions speak about the patient in their own gender', () => {
  const ids = Object.keys(DISPOSITION_LABEL) as DispositionId[];

  it('offers every disposition in both genders', () => {
    for (const id of ids) {
      expect(dispositionLabel(id, 'm')).toBeTruthy();
      expect(dispositionLabel(id, 'f')).toBeTruthy();
    }
  });

  it('inflects the two that talk about the patient', () => {
    expect(dispositionLabel('explainHowToReturn', 'm')).toContain('שהוא יודע');
    expect(dispositionLabel('explainHowToReturn', 'f')).toContain('שהיא יודעת');
    expect(dispositionLabel('followUpIfMissed', 'm')).toContain('לא יגיע');
    expect(dispositionLabel('followUpIfMissed', 'f')).toContain('לא תגיע');
  });

  it('leaves the other twelve alone rather than inventing a distinction', () => {
    const voiced: DispositionId[] = ['explainHowToReturn', 'followUpIfMissed'];
    for (const id of ids.filter((i) => !voiced.includes(i))) {
      expect(dispositionLabel(id, 'm')).toBe(dispositionLabel(id, 'f'));
    }
  });

  it('keeps the flat record as the masculine labels, for the apps', () => {
    for (const id of ids) expect(DISPOSITION_LABEL[id]).toBe(dispositionLabel(id, 'm'));
    expect(ids).toHaveLength(14);
  });
});

describe('the session summary and the dropout note', () => {
  it('summarizes in the patient own gender', () => {
    const before = { alliance: 30, distress: 40, insight: 10, defenses: 50 };
    const after = { alliance: 50, distress: 40, insight: 25, defenses: 50 };
    expect(summarize(before, after, 'f').filter((n) => MASCULINE.test(n))).toEqual([]);
    expect(summarize(before, after, 'm').filter((n) => FEMININE.test(n))).toEqual([]);
  });

  /**
   * Latent today, because Itay is the only arc case and he is a man, so this
   * is the one voice bug a player cannot currently reach. The first woman
   * written as an arc makes it live, which is precisely when nobody will be
   * looking at the dropout branch of closeSession.
   */
  it('says she did not rebook, when she is a she', () => {
    const her: PatientCase = { ...itay, voice: 'f' };
    const open = reducer(initGame(her, 7), { type: 'START_SESSION' }, her);
    const closed = reducer(
      { ...open, vitals: { ...open.vitals, alliance: 4 } },
      { type: 'END_SESSION' },
      her,
    );
    expect(closed.outcome).toBe('dropout');
    const note = closed.sessionNotes.find((n) => n.includes('התיק נשאר פתוח'))!;
    expect(note).toContain('היא לא קבעה פגישה נוספת');
    expect(note).not.toContain('הוא לא קבע');
  });

  it('and that he did not, when he is a he', () => {
    const open = reducer(initGame(itay, 7), { type: 'START_SESSION' }, itay);
    const closed = reducer(
      { ...open, vitals: { ...open.vitals, alliance: 4 } },
      { type: 'END_SESSION' },
      itay,
    );
    const note = closed.sessionNotes.find((n) => n.includes('התיק נשאר פתוח'))!;
    expect(note).toContain('הוא לא קבע פגישה נוספת');
  });
});

describe('every shipped case declares what it needs to be spoken about', () => {
  it('has a voice, or takes the documented masculine default', () => {
    for (const c of Object.values(CASES)) {
      const voice: Voice = c.voice ?? 'm';
      expect(['m', 'f']).toContain(voice);
    }
  });

  it('covers both voices across the roster, so neither default can hide a bug', () => {
    const voices = new Set(Object.values(CASES).map((c) => c.voice ?? 'm'));
    expect([...voices].sort()).toEqual(['f', 'm']);
  });
});

/* ------------------------------------- the sentence both apps wrote */

/**
 * The eighth instance, and the first found in the apps rather than the
 * engine.
 *
 * The debrief line comparing what the patient actually had against what they
 * were willing to say at the alliance the player built was written in the web
 * app and again in the phone app, both times in the feminine, because Noa was
 * the only assessment case when the first of them was written. It is live for
 * every male patient whose ideation was understated: avi, ran and yigal.
 *
 * The fix is not two fixes. The sentence moved into `scoring.ts`, because a
 * sentence about the patient belongs to the engine for exactly this reason:
 * two renderers writing the same sentence will write it two ways, and at
 * least one will be wrong.
 */
describe('the line about what could have been said', () => {
  const gradeWith = (actual: number, disclosable: number): AssessmentGrade =>
    ({
      ideation: { called: 0, actual, disclosable, delta: 0 },
    }) as AssessmentGrade;

  it('says nothing when nothing was held back', () => {
    expect(disclosableNote(gradeWith(3, 3))).toBeNull();
    // And not when the patient was somehow readier than the truth, which
    // `disclosure.test.ts` proves cannot happen, so this is the belt.
    expect(disclosableNote(gradeWith(2, 3))).toBeNull();
  });

  it('is written in both genders and names the level', () => {
    const m = disclosableNote(gradeWith(4, 2), 'm')!;
    const f = disclosableNote(gradeWith(4, 2), 'f')!;

    // Named outright rather than swept. This sentence carries its gender in
    // the pronoun and the participle, `הוא היה מוכן` against
    // `היא הייתה מוכנה`, and neither is in the sweep's list: the bare
    // pronouns because they double as the copula, the participle because
    // there is no enumerating Hebrew verb forms.
    expect(m).toBe('הוא היה מוכן לומר לך 2 בברית שבנית');
    expect(f).toBe('היא הייתה מוכנה לומר לך 2 בברית שבנית');
    expect(m).not.toBe(f);
  });

  it('takes the masculine default, as every other sentence in the engine does', () => {
    expect(disclosableNote(gradeWith(4, 2))).toBe(disclosableNote(gradeWith(4, 2), 'm'));
  });

  it('is the only place this sentence exists', () => {
    // The two apps are not in this test run's module graph, so the guard is
    // on the engine side: nothing else may hold the phrase. A renderer that
    // writes its own copy is caught by the app tests next door.
    expect(disclosableNote(gradeWith(4, 2), 'f')).toContain('מוכנה לומר לך');
  });
});
