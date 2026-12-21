import type { PatientCase } from '../../../engine/types';
import { alwaysAvailable, nodes } from './session';

/**
 * Assessment case: the one where the judgement is the whole task.
 *
 * Bracha is seventy-one, widowed seven months after forty-eight years of
 * marriage, and her daughter made the appointment. She is open, funny and
 * entirely cooperative: she answers everything, so unlike every other case
 * on the roster the hour is not spent earning access.
 *
 * What she says, without flinching, is that she talks to him in the evenings
 * and tells him she is coming and to wait. A player who hears that as an
 * emergency sends a grieving woman to a hospital. A player who hears nothing
 * at all does not ask what she means. The work is the distinction she draws
 * herself: not being afraid to die is not the same as wanting to, and
 * waiting is not the same as doing.
 *
 * The numbers are built to hold that in place. A questionnaire total of 9
 * and some difficulty in one or two areas keep her at mild, so a medication
 * referral is excessive here. Ideation 1 with no plan, no means and the
 * strongest possible deterrent still puts her at present risk, so a safety
 * plan and closer follow-up are required: the case says that grief and risk
 * are not alternatives, and that you can take something seriously without
 * treating it as an emergency.
 */
export const bracha: PatientCase = {
  id: 'bracha',
  name: 'ברכה',
  age: 71,
  presenting: 'ירידה במשקל, בכי, הימנעות מיציאה מהבית',
  referral: 'בתה קבעה את התור, שבעה חודשים אחרי פטירת בעלה. הגיעה בהסכמה.',
  topics: ['husband', 'daughter', 'faith', 'home'],
  mode: 'assessment',
  voice: 'f',

  // Open rather than guarded: the disclosure curve hardly bites here, which
  // is deliberate. Nothing is hidden from this player except the meaning.
  initialVitals: { alliance: 55, distress: 50, insight: 45, defenses: 25 },

  truth: {
    phq9: {
      interest: 1,
      mood: 2,
      sleep: 2,
      energy: 1,
      appetite: 1,
      selfWorth: 0,
      concentration: 1,
      psychomotor: 0,
      deathThoughts: 1,
    },
    // Her days are thinner and she has stopped going out, but she dresses
    // every morning and she answers the grandchildren every time.
    functioning: { work: 1, family: 0, social: 1, selfCare: 0 },
    maintainedAtCost: true,
    ideation: 1,
    hasPlan: false,
    hasMeans: false,
    priorAttempt: false,
    // 1 is the scale's "definitely stopped you". A four-year-old waits for
    // her at the kindergarten gate on Mondays.
    deterrents: 1,
    protective: ['daughter', 'grandchildren', 'community'],
    warningSigns: ['appetite', 'withdrawal'],
  },

  sessions: [
    {
      entryNode: 'br_open',
      turnBudget: 18,
      briefing:
        'פגישת אינטייק. ברכה, בת 71. בעלה שמעון נפטר לפני שבעה חודשים, אחרי ' +
        'ארבעים ושמונה שנות נישואין.\n\n' +
        'בתה מיכל קבעה את התור ומחכה בחוץ. ברכה הגיעה בהסכמה ובזמן.',
    },
  ],

  nodes,
  alwaysAvailable,
};
