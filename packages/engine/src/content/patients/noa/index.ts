import type { Case } from '../../../engine/types';
import { alwaysAvailable, nodes } from './session';

/**
 * Assessment case: a single intake.
 *
 * Noa is a biology teacher who is good at her job, funny in a dry way, and
 * eight months out of a divorce she did not want. The depression is a layer
 * on her, not her.
 *
 * The clinical numbers below are the ground truth the player is graded
 * against, and they are chosen to sit in the hard middle. PHQ-9 totals 19:
 * moderately severe, one point under the top band. C-SSRS ideation is level
 * 4: active thoughts with some intent, no worked-out plan. She has means she
 * has thought about.
 *
 * Level 5 would make the decision obvious and level 1 would make it empty.
 * At 4 with means and no plan, both over-escalating and under-escalating are
 * live mistakes, which is the only place a judgement is worth practising.
 *
 * Deterrent at 2: her daughter is most of what holds the line.
 */
export const noa: Case = {
  id: 'noa',
  name: { he: 'נועה', en: 'Noa' },
  age: 34,
  presenting: {
    he: 'ירידה במצב רוח, קשיי שינה, ירידה בתפקוד',
    en: 'Low mood, trouble sleeping, decline in functioning',
  },
  referral: {
    he: 'הופנתה על ידי רופאת המשפחה אחרי ביקור שגרתי. בדיקות דם תקינות.',
    en: 'Referred by her GP after a routine visit. Blood work came back normal.',
  },
  topics: ['divorce', 'daughter', 'work', 'body'],
  mode: 'assessment',
  voice: 'f',

  initialVitals: { alliance: 45, distress: 55, insight: 25, defenses: 50 },

  truth: {
    phq9: {
      interest: 3,
      mood: 3,
      sleep: 3,
      energy: 2,
      appetite: 1,
      selfWorth: 3,
      concentration: 2,
      psychomotor: 0,
      deathThoughts: 2,
    },
    /**
     * She is still doing all of it (teaching, the custody weeks, answering
     * her sister that everything is fine) and that is the point. ICD-11:
     * functioning maintained only through significant additional effort.
     *
     * Two domains at considerable difficulty across four affected puts the
     * functioning axis at the same tier as her PHQ-9 of 19, so the merged
     * severity is unchanged. The axis is here to separate her from the next
     * patient, not to re-score this one.
     */
    functioning: { work: 2, family: 1, social: 2, selfCare: 1 },
    maintainedAtCost: true,
    ideation: 4,
    hasPlan: false,
    hasMeans: true,
    priorAttempt: false,
    deterrents: 2,
    protective: ['daughter', 'sister', 'work'],
    warningSigns: ['gave_away_dog', 'withdrawal', 'sleep'],
  },

  sessions: [
    {
      entryNode: 'na_open',
      turnBudget: 20,
      briefing: {
        he:
          'פגישת אינטייק. נועה, בת 34, מורה לביולוגיה. גרושה שמונה חודשים, בת שש ' +
          'במשמורת משותפת. הופנתה על ידי רופאת המשפחה.\n\n' +
          'עשרים פניות. לא תספיק לכל דבר — תצטרך להחליט מה חשוב.',
        en:
          'Intake session. Noa, 34, biology teacher. Divorced eight months, a six-year-old in shared ' +
          'custody. Referred by her GP.\n\n' +
          'Twenty turns. Not enough for all of it. You will have to decide what matters.',
      },
    },
  ],

  nodes,
  alwaysAvailable,
};
