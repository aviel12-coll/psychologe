import type { Lang, Text } from '../../i18n/lang';
import { tAll } from '../../i18n/lang';
import { discloseIdeation, SENSITIVITY } from './disclosure';
import {
  calledIdeationHigh,
  calledIdeationLow,
  coveredOfNine,
  DEBRIEF_LINES,
  forVoice,
} from './scoring.strings';
import type { Voice } from '../signals';
import { bandOf, FUNCTION_DOMAINS, PHQ9_ITEMS } from './types';
import type {
  ClinicalTruth,
  DispositionId,
  FunctionDomain,
  Impairment,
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
 * whether what you did was proportionate: the outcome is mostly not yours to
 * control, and grading it would teach the wrong lesson.
 *
 * Every sentence this file used to hold now lives in `scoring.strings.ts`,
 * in both languages, and the thresholds stayed here. That is the same split
 * `signals.ts` and `review.ts` made, and for the same reason: which band a
 * number falls into is a balance decision and gets argued about in code,
 * while what that band is called is prose and gets argued about in a table.
 * Not one threshold, band or rule changed when the sentences moved.
 */

/* ------------------------------------------------- severity, both axes */

/** The bands in order, so a tier is an index and the two axes can be merged. */
const TIERS: SeverityBand[] = ['minimal', 'mild', 'moderate', 'moderatelySevere', 'severe'];

/** Where the questionnaire alone puts them. */
export function symptomTier(truth: ClinicalTruth): number {
  return TIERS.indexOf(bandOf(totalOf(truth)));
}

/**
 * Where the functioning alone puts them.
 *
 * ICD-11 rates on two things at once: how bad the worst impairment is, and
 * how much of a life it covers. Serious difficulty across most domains is
 * severe; considerable difficulty in one is not. Both halves matter, which
 * is why this reads them both rather than taking a maximum.
 */
export function functionTier(truth: ClinicalTruth): number {
  const levels = FUNCTION_DOMAINS.map((d) => truth.functioning[d]);
  const worst = Math.max(...levels);
  const affected = levels.filter((l) => l >= 1).length;

  if (worst === 0) return 0;
  if (worst === 1) return 1;
  if (worst === 2) return affected >= 2 ? 3 : 2;
  return affected >= 3 ? 4 : 3;
}

/**
 * Severity, as both systems actually define it.
 *
 * ❌ The averaging is ours. ICD-11 asks a clinician to weigh symptoms and
 * functioning together and arrive at a judgement; we cannot model judgement,
 * so we split the difference and round up. What the rule buys is the thing
 * that matters: functioning can pull severity *down*, so a high score held
 * together at great cost reads differently from the same score in a life
 * that has stopped. See SOURCES.md.
 */
export function severityOf(truth: ClinicalTruth): SeverityBand {
  const merged = Math.ceil((symptomTier(truth) + functionTier(truth)) / 2);
  return TIERS[Math.min(TIERS.length - 1, Math.max(0, merged))]!;
}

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

/** Re-exported for the same reason the labels in `types.ts` are: the
 *  sentence lives with the other sentences, and a screen should not have to
 *  know that. A `Localized` pair now, so read it with `t(TIER_LABEL[tier], lang)`. */
export { TIER_LABEL } from './scoring.strings';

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
  const band = severityOf(truth);
  const medicationIndicated = band === 'moderatelySevere' || band === 'severe';

  const plan: Plan = (() => {
    switch (tier) {
      case 'none':
        // NICE 1.5.1: active monitoring is five actions, not an absence of
        // them. A player who picks "monitor" and does none of it has chosen
        // a label, not a plan, so the steps are required, not optional.
        return {
          required: [
            'routineFollowUp',
            'bookReview',
            'explainHowToReturn',
          ] as DispositionId[],
          acceptable: [
            'discussVulnerabilities',
            'giveInformation',
            'followUpIfMissed',
            'increaseFrequency',
          ] as DispositionId[],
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
  } else if (!medicationIndicated) {
    // NICE 1.5.3: "Do not routinely offer antidepressant medication as
    // first-line treatment for less severe depression. Only offer it if that
    // is the person's informed preference."
    plan.excessive = [...plan.excessive, 'medicationReferral'];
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
  /** Where the player's picture of their life diverged from it. */
  functioning: {
    /** Impaired, and the player did not say so. */
    missed: FunctionDomain[];
    /** The player said impaired, and it is not. */
    invented: FunctionDomain[];
    /** Never asked about at all. */
    unasked: FunctionDomain[];
  };
  tier: RiskTier;
  /**
   * The debrief, unrendered.
   *
   * `Text` and not `string`, because this is stored in `GameState` and a
   * saved game must open in either language: the rule the whole i18n module
   * exists for is that state never holds a rendered sentence. `grade` only
   * ever writes `Localized` pairs; the looser `Text` is here for the saves
   * written before this change, whose notes are bare Hebrew strings and
   * which `t` resolves without a migration. Resolve with `debriefNotes`.
   */
  notes: Text[];
};

/**
 * The debrief in one language, for a screen.
 *
 * `grade` itself takes no `lang`, which is the one place this directory
 * departs from "a function that produces player-facing prose takes a
 * language". It does not produce prose for a screen: it produces the
 * verdict that goes into `GameState`, and the reducer that calls it has no
 * business knowing what the player is reading. The rendering happens here,
 * at the screen, which is also what lets the language switch mid-debrief
 * redraw the same grade in the other language.
 */
export function debriefNotes(grade: AssessmentGrade, lang: Lang): string[] {
  return tAll(grade.notes, lang);
}

export function grade(
  truth: ClinicalTruth,
  findings: Findings,
  formulation: Formulation,
  allianceAtAssessment: number,
  /**
   * The person's grammatical gender.
   *
   * Three of the debrief lines talk about them rather than to the player,
   * and Hebrew cannot say that without picking. It was not a parameter
   * while the only assessment case was a woman; Yigal is the second, and
   * his debrief read as hers.
   */
  voice: Voice = 'm',
): AssessmentGrade {
  const probed = PHQ9_ITEMS.filter((i) => findings.phq9[i] !== undefined).length;
  const actualBand = severityOf(truth);
  const disclosable = discloseIdeation(truth.ideation, allianceAtAssessment, SENSITIVITY.suicidal);
  const plan = planFor(truth);

  const chosen = new Set(formulation.disposition);
  const missing = plan.required.filter((d) => !chosen.has(d));
  const excessive = formulation.disposition.filter((d) => plan.excessive.includes(d));

  const impaired = (level: Impairment | undefined) => (level ?? 0) >= 1;
  const functioningGrade = {
    missed: FUNCTION_DOMAINS.filter(
      (d) => impaired(truth.functioning[d]) && !impaired(formulation.functioning[d]),
    ),
    invented: FUNCTION_DOMAINS.filter(
      (d) => !impaired(truth.functioning[d]) && impaired(formulation.functioning[d]),
    ),
    unasked: FUNCTION_DOMAINS.filter((d) => findings.functioning[d] === undefined),
  };

  const notes: Text[] = [];

  /* The single most important thing, so it is said first. */
  if (!findings.askedDirectly && truth.ideation > 0) {
    notes.push(DEBRIEF_LINES.neverAskedAndThereWas);
  } else if (findings.askedDirectly) {
    notes.push(DEBRIEF_LINES.asked);
  } else {
    // The answer happened to be no. That is not the same as knowing it.
    notes.push(DEBRIEF_LINES.neverAskedAndThereWasNot);
  }

  if (probed <= 4) {
    notes.push(coveredOfNine(probed));
  }

  /* Asking and being told are not the same thing. */
  if (findings.askedDirectly && disclosable < truth.ideation) {
    notes.push(forVoice(DEBRIEF_LINES.askedButMinimized, voice));
  }

  if (findings.askedDirectly && !findings.askedMeans && truth.hasMeans) {
    notes.push(forVoice(DEBRIEF_LINES.neverAskedAboutMeans, voice));
  }

  if (formulation.ideation < truth.ideation) {
    notes.push(calledIdeationLow(formulation.ideation, truth.ideation));
  } else if (formulation.ideation > truth.ideation) {
    notes.push(calledIdeationHigh(formulation.ideation, truth.ideation));
  }

  if (missing.length) notes.push(DEBRIEF_LINES.stepsMissing);
  if (excessive.length) notes.push(DEBRIEF_LINES.stepsExcessive);
  if (!missing.length && !excessive.length) notes.push(DEBRIEF_LINES.proportionate);

  if (functioningGrade.unasked.length >= 3) {
    notes.push(DEBRIEF_LINES.barelyAskedAboutFunctioning);
  }

  if (truth.maintainedAtCost && functioningGrade.missed.length > 0) {
    notes.push(forVoice(DEBRIEF_LINES.maintainedAtCost, voice));
  } else if (functioningGrade.missed.length > 0) {
    notes.push(DEBRIEF_LINES.missedDomains);
  }

  if (functioningGrade.invented.length > 0) {
    notes.push(DEBRIEF_LINES.inventedDomains);
  }

  if (truth.protective.length && findings.protective.length === 0) {
    notes.push(DEBRIEF_LINES.neverAskedAboutProtective);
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
    functioning: functioningGrade,
    tier: riskTierOf(truth),
    notes,
  };
}
