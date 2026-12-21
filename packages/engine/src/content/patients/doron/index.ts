import type { PatientCase } from '../../../engine/types';
import { alwaysAvailable, nodes } from './session';

/**
 * Assessment case: the one with a history nobody asked about.
 *
 * Doron is forty-four, booked the appointment himself, and arrives with his
 * own formulation already written: second episode, caught early, here to
 * save time. He is articulate, cooperative and pleasant, and every one of
 * those is a reason the hour can go nowhere. He hands over categories
 * instead of descriptions, and a clinician who takes them is left agreeing
 * with a summary rather than assessing a person.
 *
 * He is the first patient on the roster with `priorAttempt` true. Until him,
 * the engine's history probe had never once returned anything, which means
 * a player had no way to learn that the question matters. At twenty-nine he
 * made an attempt. He was in hospital for two days, told everyone it was a
 * dosing mistake, and has told nobody since: not his wife, who he married
 * six years later, and not his children.
 *
 * Two things follow from that, and the case is built so a player can only
 * reach them in order. The history scene sets the flag that opens both the
 * attempt question and the question about what is in the house, so the
 * route runs through the past. And what is in the house is a box of
 * medication kept since then, never used, never thrown out, which is what
 * makes means restriction a concrete act here rather than a box to tick.
 *
 * Worth knowing while reading his numbers: `riskTierOf` does not read
 * `priorAttempt` at all. His tier is elevated because ideation is 3 and he
 * has means, and it would read the same if the attempt had never happened.
 * The finding is still recorded and his hour still turns on it, but the
 * grade is indifferent to the strongest predictor in the literature. That
 * is an engine question, not a content one, and it is flagged rather than
 * worked around here.
 */
export const doron: PatientCase = {
  id: 'doron',
  name: 'דורון',
  age: 44,
  presenting: 'ירידה במצב הרוח, התעוררויות מוקדמות וירידה בתפקוד בעבודה',
  referral: 'פנה ביוזמתו. מדווח על אפיזודה קודמת בגיל 29.',
  topics: ['work', 'marriage', 'history', 'body'],
  mode: 'assessment',
  voice: 'm',

  /**
   * Warm, low-distress and apparently insightful, which is the whole
   * problem: nothing about the opening asks to be handled carefully.
   * Alliance starts at 60, one point above the line where `confrontation`
   * stops rupturing, so the technique his fluency calls for is live from
   * the first turn and is the first thing a careless player loses.
   */
  initialVitals: { alliance: 60, distress: 35, insight: 55, defenses: 40 },

  truth: {
    phq9: {
      interest: 2,
      mood: 2,
      sleep: 2,
      energy: 2,
      appetite: 1,
      selfWorth: 3,
      concentration: 2,
      psychomotor: 1,
      deathThoughts: 1,
    },
    // Work and the children are taking real damage; shaving and running are
    // untouched, which is exactly why everyone around him thinks he is fine.
    functioning: { work: 2, family: 2, social: 1, selfCare: 0 },
    maintainedAtCost: true,
    ideation: 3,
    hasPlan: false,
    hasMeans: true,
    priorAttempt: true,
    deterrents: 3,
    protective: ['wife', 'kids', 'work'],
    warningSigns: ['prior_attempt', 'kept_pills', 'isolation'],
  },

  sessions: [
    {
      entryNode: 'dr_open',
      turnBudget: 19,
      briefing:
        'פגישת אינטייק. דורון, בן 44, מנהל צוות תמיכה. נשוי בשנית, שני ' +
        'ילדים מנישואים קודמים שחיים עם אמם.\n\n' +
        'קבע את הפגישה בעצמו. בטופס הקבלה כתב: "אפיזודה שנייה, מבקש לקצר ' +
        'תהליכים."',
    },
  ],

  nodes,
  alwaysAvailable,
};
