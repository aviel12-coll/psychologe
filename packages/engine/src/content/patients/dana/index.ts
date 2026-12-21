import type { PatientCase } from '../../../engine/types';
import { alwaysAvailable, nodes } from './session';

/**
 * Assessment case: the one with an innocent explanation for everything.
 *
 * Dana is thirty-one, her daughter is four months old, and every symptom she
 * has is also a normal consequence of having a four-month-old. She is not
 * hiding anything cleverly; she has simply already filed it all under
 * tiredness, and so has everyone around her. The nurse's questionnaire is
 * the only reason she is in the room.
 *
 * What makes her worth playing is that she is the first patient on the
 * roster who is doing everything right. The baby is fed on time, logged in a
 * notebook, immaculate. Functioning looks preserved from the outside, and it
 * is preserved at an enormous cost, which is exactly the case the functioning
 * axis exists to tell apart from the score.
 *
 * Her risk sits at ideation 3 with no plan and no means, which `riskTierOf`
 * reads as elevated. Note that means restriction is required at that tier
 * even though she has no particular means, and the hour has a scene for it:
 * the box of medicines in the high cupboard and her mother's offer to come
 * for a week. That is what proportionate looks like here. Hospitalisation
 * and going behind her back are both counted as excessive.
 *
 * The thought she is most frightened of is that the baby would be better off
 * without her, and the case keeps that distinct, in her own words, from a
 * thought of harming the baby. A player has to ask both and hear the
 * difference. Writing it any other way would teach the wrong thing about the
 * commonest serious complication of childbirth.
 */
export const dana: PatientCase = {
  id: 'dana',
  name: 'דנה',
  age: 31,
  presenting: 'בכי, עייפות קיצונית, קושי בשינה גם כשהתינוקת ישנה',
  referral: 'אחות טיפת חלב הפנתה אחרי שאלון בביקורת של ארבעה חודשים.',
  topics: ['baby', 'husband', 'body', 'work'],
  mode: 'assessment',
  voice: 'f',

  /**
   * High distress from the first second, and close to the line where an
   * explanation stops helping: above 70 the engine turns psychoeducation
   * into a rupture. Reassure her too early and she stops talking.
   */
  initialVitals: { alliance: 45, distress: 68, insight: 30, defenses: 50 },

  truth: {
    phq9: {
      interest: 2,
      mood: 3,
      sleep: 2,
      energy: 3,
      appetite: 1,
      selfWorth: 3,
      concentration: 2,
      psychomotor: 1,
      deathThoughts: 2,
    },
    // Considerable difficulty with the day and with people, less at home,
    // and the baby still gets everything on time. Maintained, at a cost.
    functioning: { work: 2, family: 1, social: 2, selfCare: 1 },
    maintainedAtCost: true,
    ideation: 3,
    hasPlan: false,
    hasMeans: false,
    priorAttempt: false,
    deterrents: 2,
    protective: ['husband', 'baby', 'mother'],
    warningSigns: ['intrusive_thoughts', 'no_sleep', 'hiding'],
  },

  sessions: [
    {
      entryNode: 'dn_open',
      turnBudget: 20,
      briefing:
        'פגישת אינטייק. דנה, בת 31, בחופשת לידה. בתה אלה בת ארבעה חודשים ' +
        'ומתפתחת כרגיל.\n\n' +
        'אחות טיפת חלב הפנתה אחרי שאלון. דנה הגיעה עם העגלה.',
    },
  ],

  nodes,
  alwaysAvailable,
};
