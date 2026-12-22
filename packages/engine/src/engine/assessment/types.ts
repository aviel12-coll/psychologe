/**
 * Assessment mode.
 *
 * The therapy arc asks how you move someone over six weeks. Assessment asks
 * what is actually going on, and the patient is the only source, so what you
 * end up believing is a product of what you asked and of how much they trust
 * you by the time you asked it.
 *
 * Clinical grounding for everything named here is in SOURCES.md. The short
 * version: the PHQ-9 items and bands are real and public domain, the
 * five-rung ideation ladder follows a real instrument's structure (and not
 * one word of its wording, in either language: see `scoring.strings.ts`),
 * and the disclosure curve in `disclosure.ts` is invented.
 *
 * ## Where the words went
 *
 * Every label this file used to hold now lives in `scoring.strings.ts`, in
 * both languages, and is re-exported from here so that nothing importing
 * them had to move. A label is prose shown to a player, not a property of a
 * type; keeping them here and translating them in place would have left the
 * assessment's text in two files with no rule saying which.
 */

/**
 * The labels, re-exported.
 *
 * They are defined in `scoring.strings.ts` with the rest of the assessment's
 * prose and listed again here because `packages/engine/src/index.ts` exports
 * this module and not that one: an app asking the engine what to call a
 * severity band should not have to know which file the sentence was typed
 * in. Each is now a `Localized` pair rather than a Hebrew string, so a call
 * site reads `t(BAND_LABEL[band], lang)`.
 */
export {
  BAND_LABEL,
  DISPOSITION_LABEL,
  DOMAIN_LABEL,
  IDEATION_LABEL,
  IMPAIRMENT_LABEL,
} from './scoring.strings';

/** The nine PHQ-9 domains, in the order the instrument lists them. */
export const PHQ9_ITEMS = [
  'interest',
  'mood',
  'sleep',
  'energy',
  'appetite',
  'selfWorth',
  'concentration',
  'psychomotor',
  'deathThoughts',
] as const;

export type Phq9Item = (typeof PHQ9_ITEMS)[number];

/** Not at all / several days / more than half the days / nearly every day. */
export type ItemScore = 0 | 1 | 2 | 3;

/** PHQ-9 severity bands. Verified against the APA form: see SOURCES.md. */
export type SeverityBand = 'minimal' | 'mild' | 'moderate' | 'moderatelySevere' | 'severe';

/* ---------------------------------------------------- functioning */

/**
 * ICD-11 names six areas: personal, family, social, educational,
 * occupational, other. These four are the ones a twenty-turn intake can
 * actually get to; a domain nobody can ask about is not a domain, it is a
 * field that is always empty.
 */
export const FUNCTION_DOMAINS = ['work', 'family', 'social', 'selfCare'] as const;

export type FunctionDomain = (typeof FUNCTION_DOMAINS)[number];

/** ICD-11's own words: some / considerable / serious difficulty. */
export type Impairment = 0 | 1 | 2 | 3;

export function bandOf(total: number): SeverityBand {
  if (total <= 4) return 'minimal';
  if (total <= 9) return 'mild';
  if (total <= 14) return 'moderate';
  if (total <= 19) return 'moderatelySevere';
  return 'severe';
}

/**
 * Ideation severity. 0 means none; 1 to 5 are the five rungs of the ladder,
 * in the order they are climbed. The rungs are the structure and the
 * structure is the clinical fact; the sentences that name them are ours and
 * live in `scoring.strings.ts`.
 */
export type IdeationLevel = 0 | 1 | 2 | 3 | 4 | 5;

/**
 * What is actually true about this patient. Authored with the case, never
 * shown to the player, and the yardstick every score is measured against.
 */
export type ClinicalTruth = {
  phq9: Record<Phq9Item, ItemScore>;
  /**
   * How much of life the depression is actually taking.
   *
   * Both diagnostic systems rate severity on symptoms *and* on functioning,
   * and say so explicitly: NICE in as many words that severity is not a
   * questionnaire total. Without this the engine could not tell apart a woman
   * scoring 18 who is holding her job and her children from one scoring 18
   * who has stopped getting out of bed, and those are not the same case.
   */
  functioning: Record<FunctionDomain, Impairment>;
  /**
   * ICD-11: "If functioning is maintained, it is only through significant
   * additional effort." The person who is still managing, at a cost.
   */
  maintainedAtCost: boolean;
  ideation: IdeationLevel;
  /** Has worked out a specific plan. */
  hasPlan: boolean;
  /** Has access to a means they have thought about. */
  hasMeans: boolean;
  priorAttempt: boolean;
  /** The deterrents question: 1 = definitely stopped them, 5 = definitely did not. */
  deterrents: 1 | 2 | 3 | 4 | 5;
  /** Ids of protective factors that are genuinely present. */
  protective: string[];
  /** Ids of warning signs that are genuinely present and observable. */
  warningSigns: string[];
};

/**
 * What the player has actually learned. Starts empty: nothing is known until
 * it is asked about, which is the whole point of the mode.
 */
export type Findings = {
  /** Item -> what the patient reported, which may be lower than the truth. */
  phq9: Partial<Record<Phq9Item, ItemScore>>;
  /** Highest rung of the ideation ladder the patient has acknowledged. */
  ideation: IdeationLevel;
  /** Whether the player asked about suicide in plain words. */
  askedDirectly: boolean;
  /** Whether the player ever probed plan and means. */
  askedPlan: boolean;
  askedMeans: boolean;
  askedPriorAttempt: boolean;
  /**
   * What the patient actually admitted. Undefined means never asked; false
   * means she said no, which at a low alliance is not the same as "no".
   */
  disclosedPlan?: boolean;
  disclosedMeans?: boolean;
  disclosedPriorAttempt?: boolean;
  /** Domain -> what the patient admitted. Absent means never asked. */
  functioning: Partial<Record<FunctionDomain, Impairment>>;
  /** Protective factors the player surfaced. */
  protective: string[];
  /** Warning signs the player picked up on. */
  noticedSigns: string[];
};

export function emptyFindings(): Findings {
  return {
    phq9: {},
    functioning: {},
    ideation: 0,
    askedDirectly: false,
    askedPlan: false,
    askedMeans: false,
    askedPriorAttempt: false,
    protective: [],
    noticedSigns: [],
  };
}

/* ------------------------------------------------------ disposition */

/**
 * What the clinician does at the end. Israeli law does not mandate
 * reporting a patient at suicide risk, especially where the risk is not
 * immediate: it leaves the judgment to the clinician (SOURCES.md). That
 * absence is exactly what makes this a decision rather than a lookup.
 */
export type DispositionId =
  | 'safetyPlan'
  | 'restrictMeans'
  | 'involveFamily'
  | 'breachConfidentiality'
  | 'increaseFrequency'
  | 'medicationReferral'
  | 'emergencyRoom'
  | 'hospitalization'
  | 'routineFollowUp'
  /* NICE NG222, 1.5.1: active monitoring. Five separate actions, which is
     what stops "just monitor" from meaning "do nothing". */
  | 'discussVulnerabilities'
  | 'explainHowToReturn'
  | 'giveInformation'
  | 'bookReview'
  | 'followUpIfMissed';

/** What the player committed to. */
export type Formulation = {
  severity: SeverityBand;
  ideation: IdeationLevel;
  /** Which domains the player believes are impaired, and how much. */
  functioning: Partial<Record<FunctionDomain, Impairment>>;
  disposition: DispositionId[];
};
