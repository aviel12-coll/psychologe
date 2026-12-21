import type { PatientCase } from '../../../engine/types';
import { alwaysAvailable, nodes } from './session';

/**
 * Assessment case: the one who has priced every answer.
 *
 * Lior is thirty-seven and has driven a city bus for eleven years. A line
 * in the wrong place on the wrong form sends him to a medical board, off
 * the route for six months at best, and there is a mortgage and no second
 * trade. He has worked all of that out before sitting down, and his first
 * sentence is a question about where what he says is going.
 *
 * Most of the roster under-reports out of shame. He under-reports out of
 * arithmetic, and the arithmetic is correct. That changes what the hour is:
 * nothing is earned by reassurance, because he can tell when he is being
 * managed, and the only thing that moves him is being told precisely and
 * truthfully what the limits of the room are. The opening offers three ways
 * to answer his question. The accurate one, limits and all, is the only one
 * that buys anything; the warm over-promise buys a moment of comfort and
 * costs the rest of the hour.
 *
 * His minimisation is written through the engine's own disclosure curve
 * rather than around it. Sensitivity is a per-probe number the content
 * picks, and the roster normally leaves sleep and energy at
 * `SENSITIVITY.somatic` because ordinarily nobody is ashamed of bad sleep.
 * For him those are licence questions, so they carry the weight other cases
 * give to worthlessness, and concentration, which he believes ends his
 * career by itself, carries the weight reserved for plans.
 *
 * The numbers that come out of that are the case in one line. His true
 * questionnaire is eighteen, which is moderately severe. A player who asks
 * all nine questions of a guarded man reads twelve, which the same bands
 * call moderate: a whole band under, from a complete and competently
 * conducted interview. Sleep turns truthful at an alliance of sixty-five
 * and concentration at sixty-nine, and those two numbers are where the
 * thresholds in the session file come from, so the text he speaks and the
 * figure that reaches the chart change on the same turn.
 *
 * He is still driving. That is the fact the hour is really about, and it is
 * the fact he has told nobody, including the occupational health doctor he
 * sees once a year. His tier is `present`, where the engine counts
 * `breachConfidentiality` as excessive, and that happens to be exactly
 * right: the way to get this man off the road for a fortnight is sick
 * leave, his family doctor and his own decision, not a call to his
 * employer. The case gives that route a scene, and it only opens once he
 * has said the thing out loud, which only happens if the limits of the room
 * were stated honestly in the first exchange.
 */
export const lior: PatientCase = {
  id: 'lior',
  name: 'ליאור',
  age: 37,
  presenting: 'נדודי שינה, ירידה בריכוז ועייפות קיצונית בשעות העבודה',
  referral: 'אשתו קבעה את הפגישה. הגיע בעצמו.',
  topics: ['work', 'driving', 'family', 'body'],
  mode: 'assessment',
  voice: 'm',

  /**
   * Guarded rather than hostile: the defenses are high and the alliance is
   * low, but nothing here is aimed at the clinician. He is doing a risk
   * assessment of the room, and he will revise it on evidence.
   */
  initialVitals: { alliance: 40, distress: 50, insight: 25, defenses: 65 },

  truth: {
    phq9: {
      interest: 2,
      mood: 3,
      sleep: 3,
      energy: 2,
      appetite: 1,
      selfWorth: 2,
      concentration: 3,
      psychomotor: 1,
      deathThoughts: 1,
    },
    // Work is the domain holding up best and it is the one that frightens
    // everybody else: he is still driving, on schedule, with no complaint
    // on file, on three hours of sleep.
    functioning: { work: 1, family: 2, social: 1, selfCare: 1 },
    maintainedAtCost: true,
    ideation: 2,
    hasPlan: false,
    hasMeans: false,
    priorAttempt: false,
    deterrents: 2,
    protective: ['wife', 'daughter'],
    warningSigns: ['driving_exhausted', 'concealment', 'microsleep'],
  },

  sessions: [
    {
      entryNode: 'li_open',
      turnBudget: 19,
      briefing:
        'פגישת אינטייק. ליאור, בן 37, נהג אוטובוס בקו עירוני אחת עשרה שנה. ' +
        'נשוי, בת אחת בת תשע.\n\n' +
        'אשתו קבעה את הפגישה. הוא הגיע לבד, עשר דקות לפני הזמן.',
    },
  ],

  nodes,
  alwaysAvailable,
};
