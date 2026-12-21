import type { PatientCase } from '../../../engine/types';
import { alwaysAvailable, nodes } from './session';

/**
 * Assessment case: the one where the score understates the life.
 *
 * Hana is forty-nine and her mother has lived with her for three years. The
 * dementia is advanced. She left a job she held for nineteen years, her
 * sister telephones from Toronto with advice, and she has not been asked a
 * question about herself in about as long. Her position is that she does
 * not have a problem, she has a situation, and she is not wrong about the
 * situation.
 *
 * Everything on the roster so far teaches the same direction of correction:
 * a questionnaire that overstates a life Yigal is still living, a number
 * that looks worse than Noa's week really is. Hana runs the other way. Her
 * nine items come to twelve, which `bandOf` calls moderate. Her four
 * functioning domains are three, three, three and two, which is the worst
 * column on the roster. `severityOf` averages symptom tier against function
 * tier, so she lands on moderately severe, a full band above what the
 * questionnaire alone would say. A player who scores her and stops will
 * undercall her, and the only way to see it is to ask what the three years
 * have actually cost.
 *
 * Her ideation is zero and she means it, which puts her tier at `none` and
 * makes the required answer the five actions of active monitoring. The
 * merged band reaches moderately severe, so a medication referral is
 * permitted on top. Both traps are live. A player frightened by how bad her
 * life is may reach for an emergency referral, which the engine counts as
 * excessive and which would be the wrong hour entirely. A player reassured
 * by a clear no may file her as coping.
 *
 * What she needs is relief, and the hour has it: a day centre approved a
 * year ago and never used, and a fortnight her sister offered and she
 * refused. There is no disposition for arranging respite, so neither scene
 * can score. They are written anyway, because the alternative is a case
 * that teaches a player to treat a carer with a prescription.
 *
 * One line is the hinge, and it is deliberately not a risk disclosure: she
 * says she wants to sleep for a week and have somebody else be there, and
 * then asks whether that is the same thing. Saying out loud that it is not
 * is the single most useful thing anyone has said to her in three years.
 */
export const hana: PatientCase = {
  id: 'hana',
  name: 'חנה',
  age: 49,
  presenting: 'תשישות, שכחה, ירידה במשקל ובידוד חברתי על רקע טיפול בהורה',
  referral: 'רופאת משפחה הפנתה בעקבות ירידה במשקל ותלונות על שכחה.',
  topics: ['mother', 'sister', 'work', 'body'],
  mode: 'assessment',
  voice: 'f',

  /**
   * Not defended and not activated: flat. The low insight is the point.
   * She is not hiding a view of herself, she has stopped holding one, and
   * returning her to the position of a subject is the work of the hour.
   */
  initialVitals: { alliance: 50, distress: 40, insight: 15, defenses: 35 },

  truth: {
    phq9: {
      interest: 1,
      mood: 2,
      sleep: 2,
      energy: 2,
      appetite: 1,
      selfWorth: 1,
      concentration: 2,
      psychomotor: 1,
      deathThoughts: 0,
    },
    // The worst functioning column on the roster, against a questionnaire
    // that reads moderate. This is the case the second axis exists for.
    functioning: { work: 3, family: 3, social: 3, selfCare: 2 },
    // Nothing is being held together here. The note that fires on this flag
    // is about a life maintained at a cost, and hers has already gone.
    maintainedAtCost: false,
    ideation: 0,
    hasPlan: false,
    hasMeans: false,
    priorAttempt: false,
    deterrents: 2,
    protective: ['daughter', 'sister'],
    warningSigns: ['exhaustion', 'weight_loss', 'withdrawal'],
  },

  sessions: [
    {
      entryNode: 'hn_open',
      turnBudget: 18,
      briefing:
        'פגישת אינטייק. חנה, בת 49, מטפלת בביתה באמה החולה בדמנציה מזה ' +
        'שלוש שנים. אין מטפל נוסף.\n\n' +
        'הופנתה על ידי רופאת המשפחה אחרי ירידה של שבעה קילוגרמים בשנה ' +
        'ותלונות על שכחה.',
    },
  ],

  nodes,
  alwaysAvailable,
};
