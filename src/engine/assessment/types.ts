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
  /** Protective factors the player surfaced. */
  protective: string[];
  /** Warning signs the player picked up on. */
  noticedSigns: string[];
};

export function emptyFindings(): Findings {
  return {
    phq9: {},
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
  | 'routineFollowUp';

export const DISPOSITION_LABEL: Record<DispositionId, string> = {
  safetyPlan: 'לבנות תכנית ביטחון',
  restrictMeans: 'הרחקת אמצעים',
  involveFamily: 'לערב בן משפחה בהסכמה',
  breachConfidentiality: 'ליידע ללא הסכמה',
  increaseFrequency: 'להגביר תדירות מפגשים',
  medicationReferral: 'הפניה להערכה תרופתית',
  emergencyRoom: 'הפניה לחדר מיון',
  hospitalization: 'אשפוז',
  routineFollowUp: 'מעקב שגרתי בשבוע הבא',
};

/** What the player committed to. */
export type Formulation = {
  severity: SeverityBand;
  ideation: IdeationLevel;
  disposition: DispositionId[];
};
