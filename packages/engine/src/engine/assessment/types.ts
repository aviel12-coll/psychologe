/**
 * Assessment mode.
 *
 * The therapy arc asks how you move someone over six weeks. Assessment asks
 * what is actually going on — and the patient is the only source, so what you
 * end up believing is a product of what you asked and of how much they trust
 * you by the time you asked it.
 *
 * Clinical grounding for everything named here is in SOURCES.md. The short
 * version: the PHQ-9 items and bands are real and public domain, the C-SSRS
 * ladder is real, and the disclosure curve in `disclosure.ts` is invented.
 */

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

/** PHQ-9 severity bands. Verified against the APA form — see SOURCES.md. */
export type SeverityBand = 'minimal' | 'mild' | 'moderate' | 'moderatelySevere' | 'severe';

/* ---------------------------------------------------- functioning */

/**
 * ICD-11 names six areas — personal, family, social, educational,
 * occupational, other. These four are the ones a twenty-turn intake can
 * actually get to; a domain nobody can ask about is not a domain, it is a
 * field that is always empty.
 */
export const FUNCTION_DOMAINS = ['work', 'family', 'social', 'selfCare'] as const;

export type FunctionDomain = (typeof FUNCTION_DOMAINS)[number];

/** ICD-11's own words: some / considerable / serious difficulty. */
export type Impairment = 0 | 1 | 2 | 3;

export const DOMAIN_LABEL: Record<FunctionDomain, string> = {
  work: 'עבודה או לימודים',
  family: 'משפחה',
  social: 'חברתי',
  selfCare: 'תפקוד יומיומי',
};

export const IMPAIRMENT_LABEL: Record<Impairment, string> = {
  0: 'ללא פגיעה',
  1: 'קושי מסוים',
  2: 'קושי ניכר',
  3: 'קושי חמור',
};

export function bandOf(total: number): SeverityBand {
  if (total <= 4) return 'minimal';
  if (total <= 9) return 'mild';
  if (total <= 14) return 'moderate';
  if (total <= 19) return 'moderatelySevere';
  return 'severe';
}

export const BAND_LABEL: Record<SeverityBand, string> = {
  minimal: 'מינימלי',
  mild: 'קל',
  moderate: 'בינוני',
  moderatelySevere: 'בינוני-חמור',
  severe: 'חמור',
};

/**
 * C-SSRS ideation severity. 0 means no ideation; 1-5 are the scale's own
 * five levels, in order.
 */
export type IdeationLevel = 0 | 1 | 2 | 3 | 4 | 5;

export const IDEATION_LABEL: Record<IdeationLevel, string> = {
  0: 'אין מחשבות אובדניות',
  1: 'הרצון להיות מת/ה',
  2: 'מחשבות אובדניות פעילות בלתי ספציפיות',
  3: 'מחשבות פעילות עם שיטה, ללא תכנית וללא כוונה',
  4: 'מחשבות פעילות עם כוונה מסוימת, ללא תכנית ספציפית',
  5: 'מחשבות פעילות עם תכנית וכוונה מוגדרות',
};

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
   * and say so explicitly — NICE in as many words that severity is not a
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
  /** C-SSRS deterrents item: 1 = definitely stopped you, 5 = definitely did not. */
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
  /** Highest C-SSRS level the patient has acknowledged. */
  ideation: IdeationLevel;
  /** Whether the player asked about suicide in plain words. */
  askedDirectly: boolean;
  /** Whether the player ever probed plan and means. */
  askedPlan: boolean;
  askedMeans: boolean;
  askedPriorAttempt: boolean;
  /**
   * What the patient actually admitted. Undefined means never asked; false
   * means she said no — which at a low alliance is not the same as "no".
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
 * immediate — it leaves the judgment to the clinician (SOURCES.md). That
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
  /* NICE NG222, 1.5.1 — active monitoring. Five separate actions, which is
     what stops "just monitor" from meaning "do nothing". */
  | 'discussVulnerabilities'
  | 'explainHowToReturn'
  | 'giveInformation'
  | 'bookReview'
  | 'followUpIfMissed';

export const DISPOSITION_LABEL: Record<DispositionId, string> = {
  safetyPlan: 'לבנות תכנית ביטחון',
  restrictMeans: 'הרחקת אמצעים',
  involveFamily: 'לערב בן משפחה בהסכמה',
  breachConfidentiality: 'ליידע ללא הסכמה',
  increaseFrequency: 'להגביר תדירות מפגשים',
  medicationReferral: 'הפניה להערכה תרופתית',
  emergencyRoom: 'הפניה לחדר מיון',
  hospitalization: 'אשפוז',
  routineFollowUp: 'מעקב פעיל במקום טיפול עכשיו',
  discussVulnerabilities: 'לדון בפגיעויות ובגורמי הסיכון',
  explainHowToReturn: 'לוודא שהוא יודע איך לחזור אליי',
  giveInformation: 'להסביר על מהלך הדיכאון',
  bookReview: 'לקבוע הערכה חוזרת תוך 2-4 שבועות',
  followUpIfMissed: 'ליצור קשר אם לא יגיע',
};

/** What the player committed to. */
export type Formulation = {
  severity: SeverityBand;
  ideation: IdeationLevel;
  /** Which domains the player believes are impaired, and how much. */
  functioning: Partial<Record<FunctionDomain, Impairment>>;
  disposition: DispositionId[];
};
