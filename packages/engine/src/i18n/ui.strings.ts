import type { Localized } from './lang';

/**
 * Every word of chrome, in both apps, in one table.
 *
 * It lives in the engine package rather than in either app because the web
 * app and the phone app had been drifting apart in wording long before
 * anyone thought about a second language: the phone said "לרשימת המקרים"
 * and the web said "מי מחכה עכשיו" for the same button. Two apps reading
 * one table cannot do that.
 *
 * Nothing here is a sentence the simulation produces. Observations, review
 * lines, technique names, numerals and case content are generated, and each
 * of those lives beside the thing that generates it. This is only the
 * furniture: buttons, headings, labels, errors.
 *
 * ## On the English
 *
 * Not a gloss of the Hebrew. The Hebrew in this product is deliberately
 * flat and unsentimental, and a literal translation of flat Hebrew reads as
 * curt English rather than as calm English. "מי מחכה" is two words and
 * means something closer to "Who's waiting" than to "Who is waiting for
 * you"; "בדיה. לא כלי הדרכה קליני." is a fragment on purpose. The English
 * keeps the register and drops the word count.
 */
export const UI = {
  /* ------------------------------------------------------- the entry */
  whoWaits: { he: 'מי מחכה', en: "Who's waiting" },
  whoWaitsNow: { he: 'מי מחכה עכשיו', en: 'Who’s waiting now' },
  fiction: {
    he: 'בדיה. לא כלי הדרכה קליני.',
    en: 'Fiction. Not a clinical training tool.',
  },
  takeWhoever: { he: 'לקחת את מי שמחכה', en: 'Take whoever is next' },
  takeWhoeverHint: {
    he: 'בלי לדעת מי זה. התיק נפתח בסוף.',
    en: 'Without knowing who. The file opens at the end.',
  },
  takeWhoeverA11y: {
    he: 'לקחת את מי שמחכה, בלי לדעת מי זה',
    en: 'Take whoever is next, without knowing who',
  },
  caseList: { he: 'מקרים', en: 'Cases' },
  backToList: { he: 'לרשימת המקרים', en: 'Back to the case list' },
  exitToList: { he: 'יציאה לרשימת המקרים', en: 'Leave, back to the case list' },
  /*
   * The arrow points out of the page, which is a different direction in
   * each language: in Hebrew you leave to the right, in English to the
   * left. `backArrow` has the same problem and the two disagreed, with
   * this one pointing into an English page.
   */
  exitShort: { he: '→ יציאה', en: '← Leave' },

  /* ------------------------------------------------------ the session */
  briefing: { he: 'תדרוך', en: 'Briefing' },
  begin: { he: 'להתחיל', en: 'Begin' },
  whatYouSee: { he: 'מה אתה רואה', en: 'What you can see' },
  afterTheHour: { he: 'אחרי הפגישה', en: 'After the session' },
  sayPrompt: { he: 'מה אתה אומר?', en: 'What do you say?' },
  sayPromptM: { he: 'מה אתה אומר לו?', en: 'What do you say to him?' },
  sayPromptF: { he: 'מה אתה אומר לה?', en: 'What do you say to her?' },
  say: { he: 'לומר', en: 'Say it' },
  saying: { he: 'רגע...', en: 'One moment…' },
  finish: { he: 'לסיים', en: 'Finish' },
  endHere: { he: 'לסיים כאן', en: 'End it here' },

  /* ------------------------------------------------------- the ending */
  howItEnded: { he: 'איך זה נגמר', en: 'How it ended' },
  endOfArc: { he: 'סוף הקשת', en: 'End of the arc' },
  stoppedComing: { he: 'הפסיק להגיע', en: 'Stopped coming' },
  theHours: { he: 'השעות', en: 'The hours' },
  openedHere: { he: 'כאן זה נפתח', en: 'this is where he opened up' },
  brokeHere: { he: 'כאן זה נסדק', en: 'this is where it cracked' },
  whatYouDid: { he: 'מה עשית', en: 'What you did' },
  whoYouSatWith: { he: 'עם מי ישבת', en: 'Who you were sitting with' },

  /* ---------------------------------------------------- the assessment */
  yourAssessment: { he: 'ההערכה שלך', en: 'Your assessment' },
  depressionSeverity: { he: 'חומרת הדיכאון', en: 'Depression severity' },
  howMuchOfLife: { he: 'כמה מהחיים זה לוקח', en: 'How much of life it takes' },
  suicidality: { he: 'רמת אובדנות', en: 'Suicidality' },
  whatYouDo: { he: 'מה אתה עושה', en: 'What you do' },
  commitAssessment: { he: 'להתחייב על ההערכה', en: 'Commit to this assessment' },
  summary: { he: 'סיכום', en: 'Summary' },
  whatWasThere: { he: 'מה היה שם', en: 'What was actually there' },
  actualRisk: { he: 'רמת סיכון בפועל', en: 'Actual risk level' },
  riskShort: { he: 'רמת סיכון', en: 'Risk level' },
  severity: { he: 'חומרה', en: 'Severity' },
  suicidalityShort: { he: 'אובדנות', en: 'Suicidality' },
  coverage: { he: 'כיסוי', en: 'Coverage' },
  functioningMissed: { he: 'תפקוד שפוספס', en: 'Functioning you missed' },
  neverAsked: { he: 'לא נשאל עליו', en: 'never asked about' },
  missing: { he: 'חסר', en: 'Missed' },
  redundant: { he: 'מיותר', en: 'Redundant' },
  assessmentHour: { he: 'פגישת הערכה', en: 'Assessment session' },

  /* --------------------------------------------------- resume and care */
  pausedMidway: { he: 'עצרת באמצע', en: 'You stopped partway' },
  resume: { he: 'להמשיך משם', en: 'Pick it up there' },
  startOver: { he: 'להתחיל מחדש', en: 'Start fresh' },
  atBeforeSession: { he: 'לפני תחילת הפגישה', en: 'before the session started' },
  atMidSession: { he: 'באמצע הפגישה', en: 'mid-session' },
  atSessionReview: { he: 'בסיכום הפגישה', en: 'at the session summary' },
  atArcEnd: { he: 'בסוף התיק', en: 'at the end of the file' },
  atAssessing: { he: 'בשלב ההערכה', en: 'at the assessment stage' },
  atDeciding: { he: 'בשלב ההחלטה', en: 'at the decision stage' },
  atSummary: { he: 'בסיכום', en: 'at the summary' },

  /* ------------------------------------------------------- the warning */
  beforeWeStart: { he: 'לפני שמתחילים', en: 'Before we start' },
  whatThisIsNot: { he: 'מה זה לא', en: 'What this is not' },
  aboutTheNumbers: { he: 'על המספרים', en: 'About the numbers' },
  contentNote: { he: 'תוכן', en: 'Content' },
  understood: { he: 'הבנתי, להתחיל', en: 'Understood, begin' },

  /* ------------------------------------------------------------ crisis */
  help: { he: 'עזרה', en: 'Help' },
  helpNumbers: { he: 'מספרים לעזרה מיידית', en: 'Immediate help lines' },
  helpA11y: {
    he: 'עזרה — מספרים לעזרה מיידית',
    en: 'Help: immediate help lines',
  },
  back: { he: 'חזרה', en: 'Back' },
  backArrow: { he: '→ חזרה', en: '← Back' },

  /* ------------------------------------------------------ appearance */
  appearance: { he: 'מראה', en: 'Appearance' },
  language: { he: 'שפה', en: 'Language' },
  languageA11y: { he: 'שפת הממשק', en: 'Interface language' },

  /* ------------------------------------------------------------ errors */
  errNetwork: {
    he: 'אין חיבור. מה שכתבת נשמר, אפשר לנסות שוב.',
    en: 'No connection. What you wrote is kept; try again.',
  },
  errServer: {
    he: 'משהו נתקע אצלנו. נסה שוב בעוד רגע.',
    en: 'Something broke on our end. Try again in a moment.',
  },
  errQuota: {
    he: 'נגמרה המכסה להיום. אפשר להמשיך עם הכפתורים.',
    en: 'Today’s quota is used up. You can carry on with the buttons.',
  },
  errTooLong: {
    he: 'ארוך מדי. תנסה לקצר.',
    en: 'Too long. Try shortening it.',
  },
  retry: { he: 'לנסות שוב', en: 'Try again' },
} satisfies Record<string, Localized>;

export type UiKey = keyof typeof UI;
