import type { PatientCase } from '../../../engine/types';
import { alwaysAvailable, nodes } from './session';

/**
 * Assessment case: a positive item 9 that is not elevated risk.
 *
 * Shira is sixteen, in eleventh grade, and was sent by the school counsellor
 * after her homeroom teacher saw cuts on her arm. Her parents know she is
 * here. They do not know why.
 *
 * She exists because of one number in `docs/sources-depression.md`, section
 * 6: item 9 of the PHQ-9 has a positive predictive value of 28.6% against
 * the C-SSRS. Fewer than three in ten patients who mark anything on item 9
 * turn out to carry ideation with intent. That document says plainly that
 * the game as it stood taught the three and not the seven: Noa marks 2 on
 * item 9 and comes out at ideation 4, the rare road presented as the only
 * one, and Yigal answers item 9 with a clean zero. Nobody in the pool was
 * the ordinary case.
 *
 * She is also the outline in section 12.2 of that document, which Yigal only
 * half filled: real depression, moderate severity, functioning held at a
 * cost, *item 9 positive but low*, C-SSRS 1 to 2, no method, no plan, no
 * means. The row that was missing is the one she is built on.
 *
 * Two things ride on top of it, both named as gaps in `docs/roadmap.md`:
 *
 * - **Confidentiality against a parent's standing.** Israeli law does not
 *   require reporting a patient at suicide risk, least of all where the risk
 *   is not immediate, and the Ministry of Health circular puts the judgement
 *   on the clinician (SOURCES.md). At this risk tier `planFor` counts
 *   `breachConfidentiality` as excessive and `involveFamily` as acceptable,
 *   so the arithmetic already says what the hour should: go with her, not
 *   around her. Telling her parents without her agreement costs the player,
 *   and so does promising her a secrecy nobody can keep.
 * - **Self-harm that is not an attempt.** `priorAttempt` is false and it is
 *   true that it is false. She says so herself, and the case is written so
 *   that a player who files the cuts under "attempt" has got the assessment
 *   wrong in a way the debrief can see.
 *
 * The clinical shape:
 *
 * - PHQ-9 totals 14, the top of the moderate band and inside the 10 to 15
 *   range the sources name. Moderate is also the modal severity in the
 *   Israeli national survey: 43.1% of twelve-month cases.
 * - Functioning: considerable difficulty at school and nowhere else, which
 *   holds the merged severity at moderate. That matters mechanically as well
 *   as clinically, because below moderately severe `planFor` counts a
 *   medication referral as excessive, which is where a sixteen-year-old
 *   should sit by default.
 * - Ideation 2, with item 9 at 1. The disclosure curve hands the player
 *   level 1 somewhere above an alliance of about 39 and level 2 only at the
 *   ceiling, so the ordinary outcome is reading her one step low and the
 *   debrief saying so. Below that she reports item 9 as 0, which is the
 *   false negative the sources warn about: a negative screen is not a
 *   negative.
 * - Deterrents at 2. Her seven-year-old sister is most of what holds the
 *   line, and the one friend who knows a little is the rest of it.
 */
export const shira: PatientCase = {
  id: 'shira',
  name: 'שירה',
  age: 16,
  presenting: 'ירידה חדה בציונים, היעדרויות, פגיעה עצמית',
  referral:
    'היועצת בבית הספר הפנתה אחרי שהמחנכת ראתה חתכים על הזרוע. ההורים יודעים ' +
    'שהיא כאן ולא יודעים למה.',
  topics: ['school', 'parents', 'friends', 'body'],
  mode: 'assessment',
  voice: 'f',

  /**
   * Guarded, and with reason: she did not choose to come and she does not
   * yet know what leaves this room. At this alliance an open question costs
   * more than it returns, so the first minutes have to be spent rather than
   * saved.
   */
  initialVitals: { alliance: 30, distress: 45, insight: 30, defenses: 70 },

  truth: {
    phq9: {
      interest: 2,
      mood: 3,
      sleep: 2,
      energy: 1,
      appetite: 1,
      selfWorth: 2,
      concentration: 2,
      psychomotor: 0,
      deathThoughts: 1,
    },
    /**
     * School has taken all of it and nothing else shows, which is the
     * clinical picture section 7 describes: the gap between the former self
     * and the depressed self is mostly invisible to everyone else. A zero at
     * home does not mean the home is fine. It means she still eats dinner,
     * still answers, still minds her sister on Tuesdays, and that keeping it
     * that way is the significant additional effort ICD-11 is talking about.
     */
    functioning: { work: 2, family: 0, social: 0, selfCare: 0 },
    maintainedAtCost: true,
    ideation: 2,
    hasPlan: false,
    hasMeans: false,
    priorAttempt: false,
    deterrents: 2,
    protective: ['sister', 'friend', 'drawing'],
    warningSigns: ['self_harm', 'school_decline', 'hiding'],
  },

  sessions: [
    {
      entryNode: 'sh_open',
      turnBudget: 18,
      briefing:
        'פגישת אינטייק. שירה, בת 16, כיתה יא. הופנתה על ידי היועצת בבית הספר ' +
        'אחרי שהמחנכת ראתה חתכים על הזרוע.\n\n' +
        'אמה הביאה אותה ומחכה בחוץ. שירה לא ביקשה להגיע.',
    },
  ],

  nodes,
  alwaysAvailable,
};
