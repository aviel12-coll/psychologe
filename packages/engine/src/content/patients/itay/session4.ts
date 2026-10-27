import { atLeast, hasFlag, vital } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

const alliance = vital('alliance');

/**
 * Session 4 — the father, as a person rather than as a slogan.
 *
 * The emotional centre of the arc. Two routes through: the anger route and
 * the excuse route, which converge on the same quieter truth. Which one a
 * player gets depends on whether they could tolerate not rescuing him.
 */
export const session4: Record<string, DialogueNode> = {
  s4_open: {
    id: 's4_open',
    speaker: 'patient',
    text: 'אבא שלי מגיע לביקור בחודש הבא. שבוע.',
    variants: [
      {
        when: hasFlag('framed_father'),
        text: 'אמרת שנדבר עליו. אז תזמון מצחיק — הוא מגיע לביקור בחודש הבא.',
      },
    ],
    choices: [
      {
        id: 's4_open_reflect',
        text: 'שבוע.',
        technique: 'reflection',
        topic: 'father',
        next: { kind: 'node', id: 's4_visit' },
      },
      {
        id: 's4_open_question',
        text: 'ואיך זה יושב לך?',
        technique: 'openQuestion',
        topic: 'father',
        next: { kind: 'node', id: 's4_visit' },
      },
      {
        id: 's4_open_silence',
        text: '(מחכה)',
        technique: 'silence',
        next: { kind: 'node', id: 's4_visit' },
      },
    ],
  },

  s4_visit: {
    id: 's4_visit',
    speaker: 'patient',
    text: 'אני כבר מתכנן מה לספר לו. איזו גרסה של השנה האחרונה נשמעת הכי טוב.',
    choices: [
      {
        id: 's4_visit_reflect',
        text: 'אתה מכין גרסה.',
        technique: 'reflection',
        topic: 'father',
        next: { kind: 'node', id: 's4_memory' },
      },
      {
        id: 's4_visit_question',
        text: 'מה קורה אם אתה מספר לו את הגרסה האמיתית?',
        technique: 'openQuestion',
        topic: 'father',
        next: { kind: 'node', id: 's4_memory' },
      },
      {
        id: 's4_visit_interpret',
        text: 'אתה עושה איתו בדיוק מה שאתה עושה בעבודה. מציג רק מה שבטוח.',
        technique: 'interpretation',
        topic: 'father',
        requires: atLeast(alliance, 55),
        next: { kind: 'node', id: 's4_memory' },
      },
    ],
  },

  s4_memory: {
    id: 's4_memory',
    speaker: 'patient',
    text: 'הייתי בן אחת-עשרה. טורניר שחמט. הפסדתי בסיבוב השני, והוא לקח אותי הביתה באמצע. לא בכעס. הוא פשוט אמר "בוא, אין טעם".',
    choices: [
      {
        id: 's4_memory_silence',
        text: '(שתיקה ארוכה)',
        technique: 'silence',
        next: { kind: 'node', id: 's4_anger' },
      },
      {
        id: 's4_memory_reflect',
        text: 'אין טעם.',
        technique: 'reflection',
        topic: 'father',
        next: { kind: 'node', id: 's4_anger' },
      },
      {
        id: 's4_memory_validate',
        text: 'ילד בן אחת-עשרה לומד מזה משהו על עצמו, לא על שחמט.',
        technique: 'validation',
        topic: 'father',
        next: { kind: 'node', id: 's4_excuse' },
      },
      {
        id: 's4_memory_confront',
        text: 'אתה מספר לי את זה כאילו זה אנקדוטה משעשעת.',
        technique: 'confrontation',
        topic: 'father',
        requires: atLeast(alliance, 65),
        next: { kind: 'node', id: 's4_anger' },
      },
    ],
  },

  s4_excuse: {
    id: 's4_excuse',
    speaker: 'patient',
    text: 'הוא לא התכוון לרע. הוא עבד קשה כל חייו. זה לא שהוא היה אבא רע.',
    choices: [
      {
        id: 's4_excuse_reflect',
        text: 'מיהרת להגן עליו.',
        technique: 'reflection',
        topic: 'father',
        next: { kind: 'node', id: 's4_soft' },
      },
      {
        id: 's4_excuse_validate',
        text: 'שני הדברים יכולים להיות נכונים.',
        technique: 'validation',
        topic: 'father',
        next: { kind: 'node', id: 's4_soft' },
      },
      {
        id: 's4_excuse_confront',
        text: 'לא שאלתי אם הוא אבא רע. שאלתי מה זה עשה לך.',
        technique: 'confrontation',
        topic: 'father',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 60,
          atLeast: 's4_anger',
          below: 's4_soft',
        },
      },
    ],
  },

  s4_anger: {
    id: 's4_anger',
    speaker: 'patient',
    text: '(קולו משתנה) הוא אפילו לא נתן לי לסיים את הטורניר. היו עוד שלושה סיבובים.',
    choices: [
      {
        id: 's4_anger_validate',
        text: 'אתה עדיין כועס על זה.',
        technique: 'validation',
        topic: 'father',
        effects: [{ kind: 'flag', add: ['anger_surfaced'] }],
        next: { kind: 'node', id: 's4_soft' },
      },
      {
        id: 's4_anger_question',
        text: 'מה היית רוצה שהוא יעשה במקום?',
        technique: 'openQuestion',
        topic: 'father',
        effects: [{ kind: 'flag', add: ['anger_surfaced'] }],
        next: { kind: 'node', id: 's4_soft' },
      },
      {
        id: 's4_anger_interpret',
        text: 'הוא לקח אותך הביתה פעם אחת. אתה לוקח את עצמך הביתה כבר עשרים שנה.',
        technique: 'interpretation',
        topic: 'father',
        requires: atLeast(alliance, 60),
        effects: [
          { kind: 'flag', add: ['anger_surfaced'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 8, alliance: 3 } }],
            note: 'הוא אמר שהוא חזר על המשפט הזה לעצמו כל השבוע.',
          },
        ],
        next: { kind: 'node', id: 's4_soft' },
      },
    ],
  },

  s4_soft: {
    id: 's4_soft',
    speaker: 'patient',
    text: 'הוא נכשל בעסק שלו כשהייתי בן תשע. אני זוכר אותו יושב במטבח בלילה. אולי הוא פשוט לא רצה שאני ארגיש ככה.',
    choices: [
      {
        id: 's4_soft_reflect',
        text: 'הוא לימד אותך את מה שהוא ידע.',
        technique: 'reflection',
        topic: 'father',
        next: { kind: 'node', id: 's4_close' },
      },
      {
        id: 's4_soft_silence',
        text: '(לא אומר כלום)',
        technique: 'silence',
        next: { kind: 'node', id: 's4_close' },
      },
      {
        id: 's4_soft_validate',
        text: 'אפשר להבין אותו ועדיין לא לרצות את החיים האלה.',
        technique: 'validation',
        topic: 'father',
        next: { kind: 'node', id: 's4_close' },
      },
    ],
  },

  s4_close: {
    id: 's4_close',
    speaker: 'narration',
    text: 'הוא נשאר יושב כמה שניות אחרי שאמרת שנגמר הזמן.',
    choices: [
      {
        id: 's4_close_end',
        text: 'אותה שעה בשבוע הבא.',
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 's4_close_hold',
        text: 'קח את זה איתך השבוע. לא צריך לעשות עם זה כלום.',
        technique: 'psychoeducation',
        effects: [
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 4, distress: -5 } }],
            note: 'הוא אמר שהשבוע היה שקט בפנים, בפעם הראשונה מזמן.',
          },
        ],
        next: { kind: 'endSession' },
      },
    ],
  },
};
