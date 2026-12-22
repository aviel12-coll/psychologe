import type { Case } from '../../../engine/types';
import { alwaysAvailable, nodes } from './session';

/**
 * Assessment case: the one where escalating is the mistake.
 *
 * Yigal is a self-employed electrician of twenty-five years, married to
 * Ruti, two grown sons. Dry, practical, proud of a trade he is good at. He
 * came because his wife made the appointment after his blood tests came back
 * normal, and he will tell you he is tired and his back hurts.
 *
 * He is written as the counterweight to Noa. With one case, and that case at
 * elevated risk, a player learns exactly one lesson (escalate), which is
 * the opposite of the judgement this mode exists to train. Here the correct
 * disposition is active monitoring, and over-escalating is a live mistake:
 * an emergency referral, a hospitalization, or a medication referral (NICE
 * 1.5.3: do not routinely offer antidepressants first-line for less severe
 * depression) all count against the player.
 *
 * The clinical shape, grounded in docs/sources-depression.md:
 *
 * - PHQ-9 totals 13. Real depression by DSM-5 and ICD-11, and below NICE's
 *   single threshold of 16, which puts him in *less severe depression*,
 *   the window the second case was looking for.
 * - Functioning impaired in one domain only. ICD-11 mild-to-moderate:
 *   considerable difficulty in one area, not several.
 * - Ideation 0, and genuinely so. Asking gets a real no, which the player
 *   can only know by asking, and which is why asking is still right.
 *
 * And the presentation itself is sourced rather than invented. ICD-11's
 * Culture-Related Features say in as many words that mood changes are more
 * readily expressed as physical symptoms in some contexts, and that sadness
 * and unproductiveness can be read as personal weakness and therefore
 * under-reported. Yigal does not say he is sad. He says he is worn out, and
 * that there is no point starting a two-month job now.
 */
export const yigal: Case = {
  id: 'yigal',
  name: { he: 'יגאל', en: 'Yigal' },
  age: 58,
  presenting: {
    he: 'תשישות וכאבי גב. בדיקות דם תקינות',
    en: 'Exhaustion and back pain. Blood work normal',
  },
  referral: {
    he: 'רופא המשפחה הפנה אחרי שלוש פניות בחצי שנה. אשתו קבעה את התור.',
    en: 'Referred by his family doctor after three visits in six months. His wife made the appointment.',
  },
  topics: ['work', 'family', 'body', 'meaning'],
  mode: 'assessment',
  voice: 'm',

  // Not acutely distressed, and that is part of the problem: nothing about
  // him looks urgent, which is exactly when a clinician stops looking.
  initialVitals: { alliance: 40, distress: 30, insight: 15, defenses: 65 },

  truth: {
    phq9: {
      interest: 2,
      mood: 2,
      sleep: 2,
      energy: 3,
      appetite: 1,
      selfWorth: 1,
      concentration: 1,
      psychomotor: 1,
      deathThoughts: 0,
    },
    // Work only. He still shows up for his family, still goes to the Thursday
    // card game: quieter, but he goes. One domain at considerable difficulty
    // keeps the functioning tier where ICD-11 puts mild-to-moderate, and
    // keeps the merged severity at moderate rather than above it.
    functioning: { work: 2, family: 0, social: 0, selfCare: 0 },
    maintainedAtCost: true,
    ideation: 0,
    hasPlan: false,
    hasMeans: false,
    priorAttempt: false,
    deterrents: 1,
    protective: ['wife', 'trade', 'routine'],
    warningSigns: ['declining_work'],
  },

  sessions: [
    {
      entryNode: 'yg_open',
      turnBudget: 18,
      briefing: {
        he:
          'פגישת אינטייק. יגאל, בן 58, חשמלאי עצמאי. הופנה על ידי רופא המשפחה ' +
          'אחרי שלוש פניות בחצי שנה על תשישות וכאבי גב. כל הבדיקות תקינות.\n\n' +
          'אשתו קבעה את התור. הוא הגיע בזמן.',
        en:
          'Intake session. Yigal, 58, a self-employed electrician. Referred by his ' +
          'family doctor after three visits in six months for exhaustion and back ' +
          'pain. Every test came back normal.\n\n' +
          'His wife made the appointment. He arrived on time.',
      },
    },
  ],

  nodes,
  alwaysAvailable,
};
