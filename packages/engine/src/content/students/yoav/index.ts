import type { Case } from '../../../engine/types';
import { lesson1 } from './lesson1';

/**
 * The first case that is not a patient.
 *
 * Yoav is fifteen, he is not in trouble, and nothing is wrong with him. He
 * has a wrong idea about exponents and a right idea about himself that is
 * about to turn into a wrong one: that he is "not a maths person". The
 * second thing is what the twenty minutes are actually about, and the
 * engine does not need a single new mechanic to hold it, which is the
 * claim `roles.ts` makes and this file is the test of it.
 *
 * Why one lesson and not six: the therapy arc earns six sessions because
 * the alliance has to be built before the sharp tools are usable, and that
 * takes weeks. A teacher already has the relationship, for better or
 * worse, and the thing being simulated is twenty minutes after the bell.
 * The unit of the lesson is one conversation.
 *
 * `told_the_rule` is the flag worth watching. Everything down that branch
 * succeeds: he writes the rule, he thanks you, he gets tomorrow's exercise
 * right. It is the most tempting route on the screen and it is the one
 * that leaves him exactly where he started.
 */
export const yoav: Case = {
  id: 'yoav',
  role: 'teacher',
  name: { he: 'יואב', en: 'Yoav' },
  age: 15,
  presenting: {
    he: 'מחבר מעריכים כשצריך לחסר, בכל תרגיל שבו מחלקים חזקות',
    en: 'Adds the exponents where he should subtract them, in every problem that divides powers',
  },
  referral: {
    he: 'נשאר אחרי השיעור. 54 במבחן, אחרי 81 ו-78 בשניים הקודמים.',
    en: 'Stayed behind after the lesson. 54 on the test, after 81 and 78 on the two before it.',
  },
  topics: ['exponents', 'rules'],

  /*
   * Where a fifteen-year-old sits after a mark he did not expect. The
   * alliance is middling rather than low: you are not a stranger, you have
   * taught him since September. The guard is high and the understanding is
   * genuinely low, which is the gap the hour is about. Distress is real but
   * not acute: this is embarrassment, not a crisis.
   */
  initialVitals: { alliance: 45, distress: 45, insight: 20, defenses: 65 },

  sessions: [
    {
      entryNode: 'l1_open',
      turnBudget: 8,
      briefing: {
        he:
          'סוף יום. יואב, כיתה ט\', נשאר אחרי השיעור כי ביקשת. ' +
          'הוא חושב שקראת לו בגלל הציון.',
        en:
          'End of the day. Yoav, year 9, has stayed behind after the lesson because you asked him to. ' +
          'He thinks you kept him back because of the mark.',
      },
    },
  ],

  nodes: { ...lesson1 },
};
