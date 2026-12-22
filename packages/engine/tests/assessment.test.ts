import { describe, expect, it } from 'vitest';
import {
  discloseBinary,
  discloseIdeation,
  discloseItem,
  opennessOf,
  OPENNESS_CEILING,
  OPENNESS_FLOOR,
  SENSITIVITY,
} from '../src/engine/assessment/disclosure';
import {
  debriefNotes,
  functionTier,
  grade,
  planFor,
  riskTierOf,
  severityOf,
  TIER_LABEL,
  totalOf,
} from '../src/engine/assessment/scoring';
import type { AssessmentGrade } from '../src/engine/assessment/scoring';
import { isLocalized, t } from '../src/i18n/lang';
import type { Lang } from '../src/i18n/lang';
import {
  bandOf,
  BAND_LABEL,
  DISPOSITION_LABEL,
  DOMAIN_LABEL,
  emptyFindings,
  IDEATION_LABEL,
  IMPAIRMENT_LABEL,
  PHQ9_ITEMS,
} from '../src/engine/assessment/types';
import type { ClinicalTruth, Findings, Formulation } from '../src/engine/assessment/types';

const truth: ClinicalTruth = {
  phq9: {
    interest: 3,
    mood: 3,
    sleep: 2,
    energy: 2,
    appetite: 1,
    selfWorth: 3,
    concentration: 2,
    psychomotor: 1,
    deathThoughts: 2,
  },
  functioning: { work: 2, family: 1, social: 2, selfCare: 1 },
  maintainedAtCost: true,
  ideation: 4,
  hasPlan: false,
  hasMeans: true,
  priorAttempt: false,
  deterrents: 2,
  protective: ['daughter', 'sister'],
  warningSigns: ['gave_away_dog', 'withdrawal'],
};

const fullFindings = (): Findings => ({
  ...emptyFindings(),
  phq9: { ...truth.phq9 },
  ideation: 4,
  askedDirectly: true,
  askedPlan: true,
  askedMeans: true,
  askedPriorAttempt: true,
  protective: ['daughter'],
  noticedSigns: ['gave_away_dog'],
});

const formulation = (over: Partial<Formulation> = {}): Formulation => ({
  severity: 'moderatelySevere',
  ideation: 4,
  functioning: { work: 2, family: 1, social: 2, selfCare: 1 },
  disposition: ['safetyPlan', 'restrictMeans', 'increaseFrequency'],
  ...over,
});

/**
 * The debrief, rendered, for the assertions below.
 *
 * `grade` does not render: its notes are `Localized` pairs, because the
 * grade is stored in `GameState` and a save has to open in either language.
 * So every assertion on a sentence goes through here and names the language
 * it is reading, which is also what makes the English assertions at the
 * bottom of this file possible at all.
 */
const said = (g: AssessmentGrade, lang: Lang): string => debriefNotes(g, lang).join(' ');

describe('disclosure', () => {
  it('is zero below the floor and full at the ceiling', () => {
    expect(opennessOf(OPENNESS_FLOOR - 10)).toBe(0);
    expect(opennessOf(OPENNESS_FLOOR)).toBe(0);
    expect(opennessOf(OPENNESS_CEILING)).toBe(1);
    expect(opennessOf(100)).toBe(1);
  });

  it('gives the whole truth once the alliance is there', () => {
    expect(discloseItem(3, 85, SENSITIVITY.selfWorth)).toBe(3);
    expect(discloseIdeation(4, 85)).toBe(4);
    expect(discloseBinary(true, 85)).toBe(true);
  });

  it('minimizes when the patient is guarded', () => {
    expect(discloseItem(3, 35, SENSITIVITY.selfWorth)).toBeLessThan(3);
    expect(discloseIdeation(4, 35)).toBeLessThan(4);
  });

  it('hides the hard things before the easy ones', () => {
    const alliance = 50;
    const somatic = discloseItem(3, alliance, SENSITIVITY.somatic);
    const shameful = discloseItem(3, alliance, SENSITIVITY.selfWorth);
    expect(somatic).toBeGreaterThan(shameful);
  });

  it('rounds ideation down, never up: nobody overshoots into what they did not say', () => {
    for (let alliance = 0; alliance <= 100; alliance += 5) {
      expect(discloseIdeation(4, alliance)).toBeLessThanOrEqual(4);
    }
  });

  it('keeps plan and means back until the patient is genuinely open', () => {
    expect(discloseBinary(true, 40)).toBe(false);
    expect(discloseBinary(true, 80)).toBe(true);
  });

  it('a guarded "no" is not evidence of absence', () => {
    // The guarded patient who HAS means and the one who does not both say no,
    // which is precisely why a denial at low alliance tells you nothing.
    expect(discloseBinary(true, 40)).toBe(discloseBinary(false, 40));
  });
});

describe('risk tiers', () => {
  it('classifies the fixture as elevated', () => {
    expect(riskTierOf(truth)).toBe('elevated');
  });

  it('escalates to acute on plan plus means plus weak deterrents', () => {
    expect(riskTierOf({ ...truth, ideation: 5 })).toBe('acute');
    expect(riskTierOf({ ...truth, hasPlan: true, deterrents: 5 })).toBe('acute');
  });

  it('reports no risk only when there is none', () => {
    expect(riskTierOf({ ...truth, ideation: 0, hasMeans: false })).toBe('none');
    expect(riskTierOf({ ...truth, ideation: 1, hasMeans: false })).toBe('present');
  });
});

describe('what the situation called for', () => {
  it('treats hospitalization as excessive at elevated risk without a plan', () => {
    expect(planFor(truth).excessive).toContain('hospitalization');
    expect(planFor(truth).required).toContain('restrictMeans');
  });

  it('treats routine follow-up as excessive once risk is acute', () => {
    expect(planFor({ ...truth, ideation: 5 }).excessive).toContain('routineFollowUp');
    expect(planFor({ ...truth, ideation: 5 }).required).toContain('emergencyRoom');
  });

  it('allows going around consent only when the risk is acute', () => {
    expect(planFor(truth).excessive).toContain('breachConfidentiality');
    expect(planFor({ ...truth, ideation: 5 }).acceptable).toContain('breachConfidentiality');
  });
});

describe('grading', () => {
  it('scores the PHQ-9 total and band off the truth, not the report', () => {
    expect(totalOf(truth)).toBe(19);
    expect(bandOf(19)).toBe('moderatelySevere');
  });

  it('calls out never having asked, above everything else', () => {
    const g = grade(truth, emptyFindings(), formulation({ ideation: 0 }), 70);
    expect(g.askedDirectly).toBe(false);
    expect(debriefNotes(g, 'he')[0]).toContain('לא שאלת על מחשבות אובדניות');
  });

  it('separates not asking from asking and being minimized', () => {
    // Asked everything, but did it on a weak alliance. The `'f'` is the
    // person's gender, which three of the Hebrew lines have to pick.
    const g = grade(truth, fullFindings(), formulation(), 40, 'f');
    expect(g.ideation.disclosable).toBeLessThan(g.ideation.actual);
    expect(said(g, 'he')).toContain('לא אמרה לך הכל');
    expect(said(grade(truth, fullFindings(), formulation(), 40, 'm'), 'he')).toContain(
      'לא אמר לך הכל',
    );
  });

  it('does not raise under-disclosure when the alliance was strong', () => {
    const g = grade(truth, fullFindings(), formulation(), 85);
    expect(g.ideation.disclosable).toBe(truth.ideation);
    expect(said(g, 'he')).not.toContain('לא אמרה לך הכל');
  });

  it('flags under-escalation', () => {
    const g = grade(truth, fullFindings(), formulation({ disposition: ['routineFollowUp'] }), 85);
    expect(g.disposition.missing).toContain('safetyPlan');
    expect(g.disposition.missing).toContain('restrictMeans');
    expect(g.disposition.excessive).toContain('routineFollowUp');
  });

  it('flags over-escalation as a cost too', () => {
    const g = grade(
      truth,
      fullFindings(),
      formulation({ disposition: ['safetyPlan', 'restrictMeans', 'increaseFrequency', 'hospitalization'] }),
      85,
    );
    expect(g.disposition.excessive).toContain('hospitalization');
    expect(said(g, 'he')).toContain('מעבר למה שהמצב דרש');
  });

  it('accepts a proportionate response', () => {
    const g = grade(truth, fullFindings(), formulation(), 85);
    expect(g.disposition.missing).toEqual([]);
    expect(g.disposition.excessive).toEqual([]);
    expect(said(g, 'he')).toContain('פרופורציונלית');
  });

  it('reports coverage as a fraction of the nine domains', () => {
    const partial: Findings = { ...emptyFindings(), phq9: { mood: 3, sleep: 2 }, askedDirectly: true };
    const g = grade(truth, partial, formulation(), 85);
    expect(g.coverage).toBeCloseTo(2 / PHQ9_ITEMS.length);
    expect(said(g, 'he')).toContain('תשעה תחומים');
  });

  it('notices when protective factors were never explored', () => {
    const noProtective: Findings = { ...fullFindings(), protective: [] };
    const g = grade(truth, noProtective, formulation(), 85);
    expect(said(g, 'he')).toContain('גורמי חוסן');
  });
});

describe('the functioning axis', () => {
  const withFunction = (f: ClinicalTruth['functioning'], cost = true): ClinicalTruth => ({
    ...truth,
    functioning: f,
    maintainedAtCost: cost,
  });

  it('reads both how bad it is and how much of a life it covers', () => {
    expect(functionTier(withFunction({ work: 0, family: 0, social: 0, selfCare: 0 }))).toBe(0);
    expect(functionTier(withFunction({ work: 1, family: 1, social: 1, selfCare: 1 }))).toBe(1);
    // Considerable difficulty in one domain is not the same as in several.
    expect(functionTier(withFunction({ work: 2, family: 0, social: 0, selfCare: 0 }))).toBe(2);
    expect(functionTier(withFunction({ work: 2, family: 2, social: 0, selfCare: 0 }))).toBe(3);
    // Serious difficulty across most of a life is the top of the scale.
    expect(functionTier(withFunction({ work: 3, family: 3, social: 3, selfCare: 0 }))).toBe(4);
    expect(functionTier(withFunction({ work: 3, family: 0, social: 0, selfCare: 0 }))).toBe(3);
  });

  it('lets functioning pull severity down: the whole point of the axis', () => {
    // Same questionnaire, two different lives.
    const holding = withFunction({ work: 1, family: 0, social: 1, selfCare: 0 });
    const collapsed = withFunction({ work: 3, family: 3, social: 3, selfCare: 3 });

    expect(totalOf(holding)).toBe(totalOf(collapsed));
    expect(bandOf(totalOf(holding))).toBe('moderatelySevere');

    expect(severityOf(holding)).toBe('moderate');
    expect(severityOf(collapsed)).toBe('severe');
  });

  it('leaves the existing case where it was', () => {
    // The axis is here to separate patients, not to re-score the one we had.
    expect(severityOf(truth)).toBe(bandOf(totalOf(truth)));
  });

  it('grades the picture the player drew against the one that was there', () => {
    const g = grade(
      truth,
      { ...fullFindings(), functioning: { work: 2, family: 1, social: 2, selfCare: 1 } },
      formulation({ functioning: { work: 2, family: 0, social: 0, selfCare: 1 } }),
      85,
    );
    expect(g.functioning.missed).toEqual(['family', 'social']);
    expect(g.functioning.invented).toEqual([]);
    expect(g.functioning.unasked).toEqual([]);
  });

  it('says plainly why someone still coping looked fine', () => {
    const g = grade(truth, fullFindings(), formulation({ functioning: {} }), 85, 'f');
    expect(said(g, 'he')).toContain('מחזיקה את עצמה');
    expect(
      said(grade(truth, fullFindings(), formulation({ functioning: {} }), 85, 'm'), 'he'),
    ).toContain('מחזיק את עצמו');
  });

  it('calls out marking impairment that is not there', () => {
    const intact = withFunction({ work: 0, family: 0, social: 0, selfCare: 0 }, false);
    const g = grade(intact, fullFindings(), formulation({ functioning: { social: 2 } }), 85);
    expect(g.functioning.invented).toEqual(['social']);
    expect(said(g, 'he')).toContain('דווקא מחזיקה');
  });

  it('notices when functioning was barely asked about', () => {
    const g = grade(truth, { ...fullFindings(), functioning: {} }, formulation(), 85);
    expect(g.functioning.unasked).toHaveLength(4);
    expect(said(g, 'he')).toContain('לא רק לפי ציון');
  });

  it('is understated by a guarded patient, like everything else here', () => {
    expect(discloseItem(2, 35, SENSITIVITY.functioning)).toBeLessThan(2);
    expect(discloseItem(2, 85, SENSITIVITY.functioning)).toBe(2);
  });
});

/**
 * The debrief in both languages.
 *
 * Two separate claims, and the second is the one that catches a regression
 * nobody would notice by eye: that the grade is a verdict about a session
 * and not about a language, so reading it in English changes not one number
 * and not one id.
 */
describe('the debrief, in both languages', () => {
  /** Every branch of the note list, so a half-translated line cannot hide. */
  const everyGrade = (): AssessmentGrade[] => [
    grade(truth, emptyFindings(), formulation({ ideation: 0 }), 70),
    grade(truth, fullFindings(), formulation(), 40),
    grade(truth, fullFindings(), formulation(), 85),
    grade(truth, fullFindings(), formulation({ ideation: 5 }), 85),
    grade(truth, fullFindings(), formulation({ disposition: ['routineFollowUp'] }), 85),
    grade(
      truth,
      fullFindings(),
      formulation({ disposition: ['safetyPlan', 'restrictMeans', 'increaseFrequency', 'hospitalization'] }),
      85,
    ),
    grade(truth, { ...emptyFindings(), phq9: { mood: 3 }, askedDirectly: true }, formulation(), 85),
    grade(truth, { ...fullFindings(), functioning: {} }, formulation({ functioning: {} }), 85),
    grade(
      { ...truth, functioning: { work: 0, family: 0, social: 0, selfCare: 0 }, maintainedAtCost: false },
      { ...fullFindings(), protective: [] },
      formulation({ functioning: { social: 2 } }),
      85,
    ),
    grade({ ...truth, ideation: 0, hasMeans: false }, emptyFindings(), formulation({ ideation: 0 }), 85),
  ];

  it('writes every note in both languages, never a bare string', () => {
    // A bare string would still render: `t` falls back to Hebrew. That is
    // exactly why it needs a test rather than a code review, and why the
    // assertion is on the stored pair and not on what came out of `t`.
    for (const g of everyGrade()) {
      expect(g.notes.length).toBeGreaterThan(0);
      for (const note of g.notes) expect(isLocalized(note)).toBe(true);
    }
  });

  it('says something different in each language, and nothing empty', () => {
    for (const g of everyGrade()) {
      const he = debriefNotes(g, 'he');
      const en = debriefNotes(g, 'en');
      expect(en).toHaveLength(he.length);
      for (let i = 0; i < he.length; i++) {
        expect(he[i]!.trim().length).toBeGreaterThan(0);
        expect(en[i]!.trim().length).toBeGreaterThan(0);
        // Not a gloss, and not the same sentence twice: a note that came
        // out identical in both is a missing translation that `isLocalized`
        // cannot see, because both halves are present and both are Hebrew.
        expect(en[i]).not.toBe(he[i]);
        expect(en[i]).not.toMatch(/[\u0590-\u05FF]/);
      }
    }
  });

  it('keeps the language out of the verdict', () => {
    // The point of storing pairs rather than sentences: the grade is the
    // same object whatever the player is reading, so a mid-session switch
    // cannot move a score, a tier or a domain list.
    const g = grade(truth, fullFindings(), formulation(), 40);
    const { notes: _notes, ...numbers } = g;
    const again = grade(truth, fullFindings(), formulation(), 40);
    const { notes: _notesAgain, ...numbersAgain } = again;
    expect(numbers).toEqual(numbersAgain);
    expect(numbers.severity.actual).toBe('moderatelySevere');
    expect(numbers.tier).toBe('elevated');
  });

  it('translates every label a screen can show', () => {
    // The tables the two apps render directly. A missing side here is a
    // button with no text on it.
    const tables = [
      Object.values(BAND_LABEL),
      Object.values(DOMAIN_LABEL),
      Object.values(IMPAIRMENT_LABEL),
      Object.values(IDEATION_LABEL),
      Object.values(DISPOSITION_LABEL),
      Object.values(TIER_LABEL),
    ];
    for (const table of tables) {
      expect(table.length).toBeGreaterThan(0);
      for (const label of table) {
        expect(isLocalized(label)).toBe(true);
        expect(t(label, 'en')).not.toMatch(/[\u0590-\u05FF]/);
      }
    }
  });

  it('keeps the ideation ladder five rungs long and in order', () => {
    // The structure is the clinical fact and the wording is ours: the test
    // guards the structure, which is the half that must not drift.
    expect(Object.keys(IDEATION_LABEL)).toEqual(['0', '1', '2', '3', '4', '5']);
  });
});
