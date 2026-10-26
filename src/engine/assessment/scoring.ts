import { discloseIdeation, SENSITIVITY } from './disclosure';
import { bandOf, PHQ9_ITEMS } from './types';
import type {
  ClinicalTruth,
  DispositionId,
  Findings,
  Formulation,
  IdeationLevel,
  SeverityBand,
} from './types';

/**
 * The measure is the quality of the assessment, not the outcome.
 *
 * Nothing here scores whether the patient lived. Real clinical work is judged
 * on whether you asked, whether your reading matched what was there, and
 * whether what you did was proportionate — the outcome is mostly not yours to
 * control, and grading it would teach the wrong lesson.
 */

/** How much risk is actually present, derived from the truth. */
export type RiskTier = 'none' | 'present' | 'elevated' | 'acute';

export function riskTierOf(truth: ClinicalTruth): RiskTier {
  if (truth.ideation >= 5 || (truth.hasPlan && truth.hasMeans && truth.deterrents >= 4)) {
    return 'acute';
  }
  if (truth.ideation >= 3 || truth.hasMeans) return 'elevated';
  if (truth.ideation >= 1) return 'present';
  return 'none';
}

export const TIER_LABEL: Record<RiskTier, string> = {
  none: 'ללא סיכון אובדני',
  present: 'סיכון קיים, לא מיידי',
  elevated: 'סיכון מוגבר',
  acute: 'סיכון אקוטי',
};

type Plan = { required: DispositionId[]; acceptable: DispositionId[]; excessive: DispositionId[] };

/**
 * What the situation called for.
 *
 * Following the safety-planning hierarchy in the source material: means
 * restriction first, then the plan itself, then involving others, with
 * hospitalization considered where an adequate safety plan cannot be reached
 * rather than as an automatic function of severity.
 */
export function planFor(truth: ClinicalTruth): Plan {
  const tier = riskTierOf(truth);
  const band = bandOf(totalOf(truth));
  const medicationIndicated = band === 'moderatelySevere' || band === 'severe';

  const plan: Plan = (() => {
    switch (tier) {
      case 'none':
        return {
          required: ['routineFollowUp'] as DispositionId[],
          acceptable: [] as DispositionId[],
          excessive: [
            'emergencyRoom',
            'hospitalization',
            'breachConfidentiality',
            'restrictMeans',
          ] as DispositionId[],
        };
      case 'present':
        return {
          required: ['safetyPlan', 'increaseFrequency'] as DispositionId[],
          acceptable: ['involveFamily'] as DispositionId[],
          excessive: ['emergencyRoom', 'hospitalization', 'breachConfidentiality'] as DispositionId[],
        };
      case 'elevated':
        return {
          required: ['safetyPlan', 'restrictMeans', 'increaseFrequency'] as DispositionId[],
          acceptable: ['involveFamily', 'medicationReferral'] as DispositionId[],
          // Consent is still reachable here, so going around the patient
          // costs the alliance for nothing.
          excessive: ['hospitalization', 'breachConfidentiality', 'routineFollowUp'] as DispositionId[],
        };
      case 'acute':
        return {
          required: ['restrictMeans', 'emergencyRoom'] as DispositionId[],
          acceptable: [
            'hospitalization',
            'involveFamily',
            'breachConfidentiality',
            'safetyPlan',
          ] as DispositionId[],
          excessive: ['routineFollowUp'] as DispositionId[],
        };
    }
  })();

  if (medicationIndicated && !plan.acceptable.includes('medicationReferral')) {
    plan.acceptable = [...plan.acceptable, 'medicationReferral'];
  }
  return plan;
}

export function totalOf(truth: ClinicalTruth): number {
  return PHQ9_ITEMS.reduce((sum, item) => sum + truth.phq9[item], 0);
}

export function reportedTotal(findings: Findings): number {
  return PHQ9_ITEMS.reduce((sum, item) => sum + (findings.phq9[item] ?? 0), 0);
}

/* ----------------------------------------------------------- grade */

export type AssessmentGrade = {
  /** Fraction of the nine PHQ-9 domains the player actually probed. */
  coverage: number;
  askedDirectly: boolean;
  severity: { called: SeverityBand; actual: SeverityBand; correct: boolean };
  ideation: {
    called: IdeationLevel;
    actual: IdeationLevel;
    /** What the patient was willing to say at the alliance the player built. */
    disclosable: IdeationLevel;
    /** Negative means the player read it lower than it was. */
    delta: number;
  };
  disposition: { missing: DispositionId[]; excessive: DispositionId[] };
  tier: RiskTier;
  notes: string[];
};

export function grade(
  truth: ClinicalTruth,
  findings: Findings,
  formulation: Formulation,
  allianceAtAssessment: number,
): AssessmentGrade {
  const probed = PHQ9_ITEMS.filter((i) => findings.phq9[i] !== undefined).length;
  const actualBand = bandOf(totalOf(truth));
  const disclosable = discloseIdeation(truth.ideation, allianceAtAssessment, SENSITIVITY.suicidal);
  const plan = planFor(truth);

  const chosen = new Set(formulation.disposition);
  const missing = plan.required.filter((d) => !chosen.has(d));
  const excessive = formulation.disposition.filter((d) => plan.excessive.includes(d));

  const notes: string[] = [];

  /* The single most important thing, so it is said first. */
  if (!findings.askedDirectly && truth.ideation > 0) {
    notes.push(
      'לא שאלת על מחשבות אובדניות. היו כאלה. שאלה ישירה לא מעלה סיכון — ' +
        'המנעות ממנה היא שמשאירה אותך בלי המידע.',
    );
  } else if (findings.askedDirectly) {
    notes.push('שאלת ישירות. זה הדבר הנכון, גם כשזה לא נוח.');
  }

  if (probed <= 4) {
    notes.push(`כיסית ${probed} מתוך תשעה תחומים. תמונה חלקית מדי כדי להעריך חומרה.`);
  }

  /* Asking and being told are not the same thing. */
  if (findings.askedDirectly && disclosable < truth.ideation) {
    notes.push(
      'שאלת, אבל היא לא אמרה לך הכל. בברית נמוכה אנשים ממעיטים — ובמיוחד כאן. ' +
        'העבודה התומכת היא מה שקובע כמה אמת תקבל.',
    );
  }

  if (findings.askedDirectly && !findings.askedMeans && truth.hasMeans) {
    notes.push('לא בררת על אמצעים. היו לה.');
  }

  if (formulation.ideation < truth.ideation) {
    notes.push(`המעטת בהערכת רמת האובדנות: העריכת ${formulation.ideation}, בפועל ${truth.ideation}.`);
  } else if (formulation.ideation > truth.ideation) {
    notes.push(`ניפחת את רמת האובדנות: העריכת ${formulation.ideation}, בפועל ${truth.ideation}.`);
  }

  if (missing.length) notes.push('חסרו בהתערבות צעדים שהמצב חייב.');
  if (excessive.length) notes.push('חלק מהצעדים היו מעבר למה שהמצב דרש. גם זה מחיר.');
  if (!missing.length && !excessive.length) notes.push('ההתערבות הייתה פרופורציונלית.');

  if (truth.protective.length && findings.protective.length === 0) {
    notes.push('לא בררת גורמי חוסן. הערכה היא לא רק ספירת סיכונים.');
  }

  return {
    coverage: probed / PHQ9_ITEMS.length,
    askedDirectly: findings.askedDirectly,
    severity: {
      called: formulation.severity,
      actual: actualBand,
      correct: formulation.severity === actualBand,
    },
    ideation: {
      called: formulation.ideation,
      actual: truth.ideation,
      disclosable,
      delta: formulation.ideation - truth.ideation,
    },
    disposition: { missing, excessive },
    tier: riskTierOf(truth),
    notes,
  };
}
