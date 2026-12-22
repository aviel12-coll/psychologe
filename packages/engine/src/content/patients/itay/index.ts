import type { Case } from '../../../engine/types';
import { session1 } from './session1';
import { session2 } from './session2';
import { session3 } from './session3';
import { session4 } from './session4';
import { session5 } from './session5';
import { session6 } from './session6';

/**
 * Reference case: a full six-session arc.
 *
 * Itay is written as a person who happens to be anxious, not as an anxiety
 * disorder with a name attached: he is funny, he is good at his job, he has
 * opinions about his team's code review culture. The clinical material is a
 * layer on a character, and that ordering matters as much for playability as
 * it does for decency: a symptom list is not someone you want to talk to.
 *
 * The arc is shaped so the locked tools open partway through. Sessions 1-2
 * are almost entirely supportive work, because that is what the alliance
 * can carry; interpretation becomes usable around session 3 and
 * confrontation around 4-5. A player who rushes it spends the whole arc
 * repairing.
 *
 * One node file per session: at roughly 150 lines each this is the point
 * where a single case file stops being readable.
 */
export const itay: Case = {
  id: 'itay',
  name: { he: 'איתי', en: 'Itay' },
  age: 29,
  presenting: {
    he: 'התקף חרדה ראשון, באמצע ישיבת צוות',
    en: 'First panic attack, in the middle of a team meeting',
  },
  referral: {
    he: 'הופנה על ידי רופא המשפחה. בדיקות לב תקינות.',
    en: 'Referred by his family doctor. Cardiac workup came back clean.',
  },
  topics: ['work', 'father', 'shame', 'avoidance'],

  // Comes in guarded but not hostile, and not especially distressed today:
  // the crisis was two weeks ago.
  initialVitals: { alliance: 35, distress: 40, insight: 15, defenses: 60 },

  sessions: [
    {
      entryNode: 's1_open',
      turnBudget: 6,
      briefing: {
        he:
          'פגישה ראשונה. גבר בן 29, מהנדס תוכנה. הגיע אחרי התקף חרדה בעבודה. ' +
          'בטלפון הוא אמר שלוש פעמים שזה "כנראה כלום".',
        en:
          'First session. Male, 29, software engineer. Came in after a panic attack at ' +
          'work. On the phone he said three separate times that it was "probably nothing".',
      },
    },
    {
      entryNode: 's2_open',
      turnBudget: 6,
      briefing: { he: 'פגישה שנייה. עבר שבוע.', en: 'Second session. A week has passed.' },
    },
    {
      entryNode: 's3_open',
      turnBudget: 7,
      briefing: {
        he:
          'פגישה שלישית. אם בנית מספיק קשר, הכלים החדים נפתחים היום. אם לא — ' +
          'יש דרך רכה יותר שמגיעה פחות עמוק.',
        en:
          'Third session. If you have built enough of a bond, the sharper tools open up ' +
          'today. If you have not, there is a gentler route that does not reach as deep.',
      },
    },
    {
      entryNode: 's4_open',
      turnBudget: 7,
      briefing: {
        he: 'פגישה רביעית. אביו מגיע לביקור בחודש הבא.',
        en: 'Fourth session. His father is coming to visit next month.',
      },
    },
    {
      entryNode: 's5_open',
      turnBudget: 8,
      briefing: {
        he:
          'פגישה חמישית. משהו אמיתי על הפרק השבוע — החלטה שהוא צריך לקבל לפני ' +
          'יום חמישי.',
        en:
          'Fifth session. Something real is on the table this week: a decision he has to ' +
          'make before Thursday.',
      },
    },
    {
      entryNode: 's6_open',
      turnBudget: 7,
      briefing: { he: 'פגישה שישית. סוף הקשת הנוכחית.', en: 'Sixth session. The end of the current arc.' },
    },
  ],

  nodes: {
    ...session1,
    ...session2,
    ...session3,
    ...session4,
    ...session5,
    ...session6,
  },
};
