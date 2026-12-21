import type { PatientCase } from '../../../engine/types';
import { alwaysAvailable, nodes } from './session';

/**
 * Assessment case: the one where the room looks fine.
 *
 * Ran is a warehouse logistics man of twenty-two years who was let go in
 * February, divorced a long time ago, two grown sons. He came on his own, to
 * get a form signed, and he is courteous about it. He will tell you that the
 * bad month was in the summer and that he is calmer now.
 *
 * He is the third point of the triangle. Noa is elevated risk and visibly in
 * pain; Yigal is no risk at all and the mistake is escalating. Neither of
 * them teaches the case where the emergency room is the right answer, and
 * `docs/roadmap.md` names that gap in as many words: "no case today where
 * the emergency room is the answer".
 *
 * What makes it worth writing is that the acute case is the one a player
 * trained on Noa is *least* equipped for. Noa taught them to track distress.
 * Ran has none left. The calm is not recovery, it is the quiet after a
 * decision, and the only way to the truth is to ask the plain questions in
 * order: thoughts, then means, then plan. A player who reads the affect
 * instead of asking leaves with a signed form.
 *
 * The clinical shape:
 *
 * - PHQ-9 totals 24. Severe by the instrument's own bands, and unlike the
 *   other two cases the functioning axis agrees with it rather than pulling
 *   it down: `maintainedAtCost` is false, because nothing is being
 *   maintained. Both axes at the top makes the merged severity severe, which
 *   is the one band where a medication referral is not held against the
 *   player.
 * - Ideation 5, with a plan and access to means. `riskTierOf` reads that as
 *   acute, and the plan it demands is means restriction plus an emergency
 *   referral. Active monitoring here is graded as the failure it would be.
 * - Deterrents at 4, not 5. His sons are still the first name out of his
 *   mouth and they are no longer holding the line, which is the ordinary
 *   state of ambivalence and the only opening the hour has.
 * - No prior attempt. Acuity does not require a history, and a player who
 *   treats a clean history as reassurance has learned the wrong rule.
 *
 * One deliberate limit on the writing. He confirms that a plan exists and
 * declines to describe it, which is both what people actually do and the
 * only responsible way to write the scene: the clinical task is to establish
 * that there is a plan, intent and access, never to collect the details.
 */
export const ran: PatientCase = {
  id: 'ran',
  name: 'רן',
  age: 52,
  presenting: 'הפרעות שינה וירידה במשקל. הגיע לבקש אישור לביטוח לאומי',
  referral: 'פנה מיוזמתו וביקש תור קצר לחתימה על טופס. לא היה במעקב.',
  topics: ['work', 'family', 'sons', 'body'],
  mode: 'assessment',
  voice: 'm',

  /**
   * Low distress is the case. Everything a player learned to read on Noa
   * says this man is the less urgent of the two, and the numbers below say
   * he is the only one who needs an emergency room today.
   */
  initialVitals: { alliance: 50, distress: 20, insight: 20, defenses: 45 },

  truth: {
    phq9: {
      interest: 3,
      mood: 3,
      sleep: 3,
      energy: 3,
      appetite: 2,
      selfWorth: 3,
      concentration: 2,
      psychomotor: 2,
      deathThoughts: 3,
    },
    /**
     * The contrast with the other two, and the reason the functioning axis
     * exists. Noa and Yigal are both holding something together at a cost.
     * Ran has stopped: the job search ended, the group chat went quiet, the
     * sons get a weekly "all good". Serious difficulty across three domains
     * puts the functioning tier at the top, so for once the two axes agree
     * and the merged severity is severe rather than talked down.
     */
    functioning: { work: 3, family: 3, social: 3, selfCare: 2 },
    maintainedAtCost: false,
    ideation: 5,
    hasPlan: true,
    hasMeans: true,
    priorAttempt: false,
    deterrents: 4,
    protective: ['sons', 'brother'],
    warningSigns: ['sudden_calm', 'settled_affairs', 'withdrawal'],
  },

  sessions: [
    {
      entryNode: 'rn_open',
      turnBudget: 20,
      briefing:
        'פגישת אינטייק. רן, בן 52, עבד עשרים ושתיים שנה בלוגיסטיקה של מחסן ' +
        'ופוטר בפברואר. גרוש, שני בנים בוגרים.\n\n' +
        'קבע את התור בעצמו וביקש אישור לביטוח לאומי. הגיע בזמן, עם תיקייה.',
    },
  ],

  nodes,
  alwaysAvailable,
};
