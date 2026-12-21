import type { PatientCase } from '../../../engine/types';
import { alwaysAvailable, nodes } from './session';

/**
 * Assessment case: the one who does not want to be in the room.
 *
 * Avi is twenty-three, eighteen months out of the army, living at his
 * mother's and between jobs for the fourth time this year. His mother made
 * the appointment and he says so in his first sentence.
 *
 * He is here for variety of a specific kind. The roster can tell you apart a
 * calm patient from a distressed one, but every patient in it so far has
 * been cooperative. Avi is not, and an intake you have to earn access to is
 * a different exercise from one where the information is offered. The trap
 * is reading irritability as character: he scores 17, which is real
 * depression, and nothing he says sounds like sadness.
 *
 * The shape is coherent rather than sourced line by line. Questionnaire
 * total 17 and considerable difficulty across four domains both land at
 * moderately severe, so a medication referral is on the table here where it
 * would be excessive for Shira. Ideation 2 with no plan and no means puts
 * him at present risk: a safety plan and closer follow-up, not an emergency
 * room.
 */
export const avi: PatientCase = {
  id: 'avi',
  name: 'אבי',
  age: 23,
  presenting: 'עצבנות, היפוך שעות שינה, נשירה חוזרת מעבודות',
  referral: 'אמו קבעה את התור. הגיע באיחור של עשרים דקות.',
  topics: ['army', 'work', 'mother', 'friends'],
  mode: 'assessment',
  voice: 'm',

  // Guarded and prickly rather than sad. At this alliance confrontation
  // backfires badly, which is the case's first lesson and costs nothing to
  // learn except the hour.
  initialVitals: { alliance: 25, distress: 55, insight: 10, defenses: 85 },

  truth: {
    phq9: {
      interest: 2,
      mood: 2,
      sleep: 3,
      energy: 2,
      appetite: 1,
      selfWorth: 3,
      concentration: 2,
      psychomotor: 1,
      deathThoughts: 1,
    },
    functioning: { work: 2, family: 2, social: 2, selfCare: 1 },
    maintainedAtCost: false,
    ideation: 2,
    hasPlan: false,
    hasMeans: false,
    priorAttempt: false,
    deterrents: 3,
    protective: ['mother', 'friend'],
    warningSigns: ['irritability', 'isolation', 'quit_jobs'],
  },

  sessions: [
    {
      entryNode: 'av_open',
      turnBudget: 18,
      briefing:
        'פגישת אינטייק. אבי, בן 23, שוחרר מהצבא לפני שנה וחצי. גר עם אמו. ' +
        'עבד בארבע עבודות בשנה האחרונה ועזב את כולן.\n\n' +
        'אמו קבעה את התור. הוא איחר בעשרים דקות.',
    },
  ],

  nodes,
  alwaysAvailable,
};
