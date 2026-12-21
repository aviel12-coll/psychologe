import { discloseIdeation, SENSITIVITY } from './disclosure';
import { bandOf, FUNCTION_DOMAINS, PHQ9_ITEMS } from './types';
import type { Voice } from '../signals';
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
  notes: string[];
};

/**
 * The same helper the session summary and the arc review use, for the same
 * reason: Hebrew has no neutral third person, so a sentence about the patient
 * has to be written twice and chosen by the case's voice.
 *
 * It arrived here late, and the shape of the mistake is worth recording. Four
 * of the notes below were written while Noa was the only assessment case, so
 * they are feminine, and `grade` never asked which patient it was grading.
 * The documented instances of this bug all defaulted masculine, which is what
 * made them visible once a woman was added. This one defaulted the other way
 * and hid from anyone who only played her, while telling a player doing Yigal,
 * 58, that הוא מחזיקה את עצמה.
 */
const say = (voice: Voice, m: string, f: string): string => (voice === 'f' ? f : m);

export function grade(
  truth: ClinicalTruth,
  findings: Findings,
  formulation: Formulation,
  allianceAtAssessment: number,
  /**
   * Defaults to 'm' to match `PatientCase.voice`, which is also optional and
   * also defaults masculine. A default is a compatibility shim and not a
   * correct value: the reducer passes the case's own voice.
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

  const notes: string[] = [];

  /* The single most important thing, so it is said first. */
  if (!findings.askedDirectly && truth.ideation > 0) {
    notes.push(
      'לא שאלת על מחשבות אובדניות. היו כאלה. שאלה ישירה לא מעלה סיכון — ' +
        'המנעות ממנה היא שמשאירה אותך בלי המידע.',
    );
  } else if (findings.askedDirectly) {
    notes.push('שאלת ישירות. זה הדבר הנכון, גם כשזה לא נוח.');
  } else {
    // The answer happened to be no. That is not the same as knowing it.
    notes.push(
      'לא שאלת על מחשבות אובדניות. הפעם לא היו — אבל את זה לא ידעת כשסיימת.',
    );
  }

  if (probed <= 4) {
    notes.push(`כיסית ${probed} מתוך תשעה תחומים. תמונה חלקית מדי כדי להעריך חומרה.`);
  }

  /* Asking and being told are not the same thing. */
  if (findings.askedDirectly && disclosable < truth.ideation) {
    notes.push(
      say(
        voice,
        'שאלת, אבל הוא לא אמר לך הכל. ',
        'שאלת, אבל היא לא אמרה לך הכל. ',
      ) +
        'בברית נמוכה אנשים ממעיטים — ובמיוחד כאן. ' +
        'העבודה התומכת היא מה שקובע כמה אמת תקבל.',
    );
  }

  if (findings.askedDirectly && !findings.askedMeans && truth.hasMeans) {
    notes.push(say(voice, 'לא בררת על אמצעים. היו לו.', 'לא בררת על אמצעים. היו לה.'));
  }

  if (formulation.ideation < truth.ideation) {
    notes.push(`המעטת בהערכת רמת האובדנות: העריכת ${formulation.ideation}, בפועל ${truth.ideation}.`);
  } else if (formulation.ideation > truth.ideation) {
    notes.push(`ניפחת את רמת האובדנות: העריכת ${formulation.ideation}, בפועל ${truth.ideation}.`);
  }

  if (missing.length) notes.push('חסרו בהתערבות צעדים שהמצב חייב.');
  if (excessive.length) notes.push('חלק מהצעדים היו מעבר למה שהמצב דרש. גם זה מחיר.');
  if (!missing.length && !excessive.length) notes.push('ההתערבות הייתה פרופורציונלית.');

  if (functioningGrade.unasked.length >= 3) {
    notes.push(
      'כמעט לא בררת תפקוד. חומרה נקבעת גם לפי כמה מהחיים הדיכאון לוקח, ' +
        'לא רק לפי ציון בשאלון.',
    );
  }

  if (truth.maintainedAtCost && functioningGrade.missed.length > 0) {
    notes.push(
      say(
        voice,
        'הוא מחזיק את עצמו, ולכן נראה מתפקד. להמשיך לתפקד במאמץ חריג זה ' +
          'חלק מהתמונה, לא ראיה נגדו.',
        'היא מחזיקה את עצמה, ולכן נראתה מתפקדת. להמשיך לתפקד במאמץ חריג זה ' +
          'חלק מהתמונה, לא ראיה נגדה.',
      ),
    );
  } else if (functioningGrade.missed.length > 0) {
    notes.push('פספסת תחומים שנפגעו בפועל.');
  }

  if (functioningGrade.invented.length > 0) {
    notes.push(
      say(
        voice,
        'סימנת פגיעה בתחומים שבהם הוא דווקא מחזיק.',
        'סימנת פגיעה בתחומים שבהם היא דווקא מחזיקה.',
      ),
    );
  }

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
    functioning: functioningGrade,
    tier: riskTierOf(truth),
    notes,
  };
}

/**
 * What the patient would have told you, if you had built the alliance for it.
 *
 * The one sentence in the debrief that compares the truth against what was
 * sayable rather than against what the player called, and the one that makes
 * the whole disclosure mechanic legible: a miss is not always a miss. The
 * number beside it is the C-SSRS level the patient was willing to reach at
 * the alliance there was, and `disclosure.ts` is where it comes from.
 *
 * Null when nothing was held back, which is the common case and reads
 * better as nothing than as a sentence saying nothing happened.
 *
 * It lives here rather than in either app because it is a sentence about the
 * patient, and Hebrew has no neutral third person. Both apps had written it
 * themselves, both in the feminine, and both had been telling a player doing
 * Yigal, 58, that היא הייתה מוכנה לומר. That is the eighth instance of this
 * bug in this codebase and the second to default feminine, and it is the
 * reason the rule is that prose about the patient belongs to the engine: two
 * renderers writing the same sentence will eventually write it two ways, and
 * at least one of them will be wrong.
 */
export function disclosableNote(g: AssessmentGrade, voice: Voice = 'm'): string | null {
  if (g.ideation.disclosable >= g.ideation.actual) return null;
  return say(
    voice,
    `הוא היה מוכן לומר לך ${g.ideation.disclosable} בברית שבנית`,
    `היא הייתה מוכנה לומר לך ${g.ideation.disclosable} בברית שבנית`,
  );
}
