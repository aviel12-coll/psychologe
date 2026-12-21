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
  functionTier,
  grade,
  planFor,
  riskTierOf,
  severityOf,
  totalOf,
} from '../src/engine/assessment/scoring';
import { bandOf, emptyFindings, PHQ9_ITEMS } from '../src/engine/assessment/types';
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
    expect(g.notes[0]).toContain('לא שאלת על מחשבות אובדניות');
  });

  it('separates not asking from asking and being minimized', () => {
    // Asked everything, but did it on a weak alliance.
    const g = grade(truth, fullFindings(), formulation(), 40, 'f');
    expect(g.ideation.disclosable).toBeLessThan(g.ideation.actual);
    expect(g.notes.join(' ')).toContain('לא אמרה לך הכל');
  });

  it('does not raise under-disclosure when the alliance was strong', () => {
    const g = grade(truth, fullFindings(), formulation(), 85, 'f');
    expect(g.ideation.disclosable).toBe(truth.ideation);
    expect(g.notes.join(' ')).not.toContain('לא אמרה לך הכל');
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
    expect(g.notes.join(' ')).toContain('מעבר למה שהמצב דרש');
  });

  it('accepts a proportionate response', () => {
    const g = grade(truth, fullFindings(), formulation(), 85);
    expect(g.disposition.missing).toEqual([]);
    expect(g.disposition.excessive).toEqual([]);
    expect(g.notes.join(' ')).toContain('פרופורציונלית');
  });

  it('reports coverage as a fraction of the nine domains', () => {
    const partial: Findings = { ...emptyFindings(), phq9: { mood: 3, sleep: 2 }, askedDirectly: true };
    const g = grade(truth, partial, formulation(), 85);
    expect(g.coverage).toBeCloseTo(2 / PHQ9_ITEMS.length);
    expect(g.notes.join(' ')).toContain('תשעה תחומים');
  });

  it('notices when protective factors were never explored', () => {
    const noProtective: Findings = { ...fullFindings(), protective: [] };
    const g = grade(truth, noProtective, formulation(), 85);
    expect(g.notes.join(' ')).toContain('גורמי חוסן');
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
    const g = grade(
      truth,
      fullFindings(),
      formulation({ functioning: {} }),
      85,
      'f',
    );
    expect(g.notes.join(' ')).toContain('מחזיקה את עצמה');
  });

  it('calls out marking impairment that is not there', () => {
    const intact = withFunction({ work: 0, family: 0, social: 0, selfCare: 0 }, false);
    const g = grade(intact, fullFindings(), formulation({ functioning: { social: 2 } }), 85, 'f');
    expect(g.functioning.invented).toEqual(['social']);
    expect(g.notes.join(' ')).toContain('דווקא מחזיקה');
  });

  it('notices when functioning was barely asked about', () => {
    const g = grade(truth, { ...fullFindings(), functioning: {} }, formulation(), 85);
    expect(g.functioning.unasked).toHaveLength(4);
    expect(g.notes.join(' ')).toContain('לא רק לפי ציון');
  });

  it('is understated by a guarded patient, like everything else here', () => {
    expect(discloseItem(2, 35, SENSITIVITY.functioning)).toBeLessThan(2);
    expect(discloseItem(2, 85, SENSITIVITY.functioning)).toBe(2);
  });
});
