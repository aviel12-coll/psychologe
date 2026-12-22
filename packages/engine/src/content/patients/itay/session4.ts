import { atLeast, hasFlag, vital } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

const alliance = vital('alliance');

/**
 * Session 4: the father, as a person rather than as a slogan.
 *
 * The emotional centre of the arc. Two routes through: the anger route and
 * the excuse route, which converge on the same quieter truth. Which one a
 * player gets depends on whether they could tolerate not rescuing him.
 */
export const session4: Record<string, DialogueNode> = {
  s4_open: {
    id: 's4_open',
    speaker: 'person',
    text: { he: 'אבא שלי מגיע לביקור בחודש הבא. שבוע.', en: 'My father is coming to visit next month. A week.' },
    variants: [
      {
        when: hasFlag('framed_father'),
        text: {
          he: 'אמרת שנדבר עליו. אז תזמון מצחיק — הוא מגיע לביקור בחודש הבא.',
          en: 'You said we\'d talk about him. Funny timing, then: he\'s coming to visit next month.',
        },
      },
    ],
    choices: [
      {
        id: 's4_open_reflect',
        text: { he: 'שבוע.', en: 'A week.' },
        technique: 'reflection',
        topic: 'father',
        next: { kind: 'node', id: 's4_visit' },
      },
      {
        id: 's4_open_question',
        text: { he: 'ואיך זה יושב לך?', en: 'And how is that sitting with you?' },
        technique: 'openQuestion',
        topic: 'father',
        next: { kind: 'node', id: 's4_visit' },
      },
      {
        id: 's4_open_silence',
        text: { he: '(מחכה)', en: '(waits)' },
        technique: 'silence',
        next: { kind: 'node', id: 's4_visit' },
      },
    ],
  },

  s4_visit: {
    id: 's4_visit',
    speaker: 'person',
    text: {
      he: 'אני כבר מתכנן מה לספר לו. איזו גרסה של השנה האחרונה נשמעת הכי טוב.',
      en: 'I\'m already planning what to tell him. Which version of this past year sounds best.',
    },
    choices: [
      {
        id: 's4_visit_reflect',
        text: { he: 'אתה מכין גרסה.', en: 'You\'re preparing a version.' },
        technique: 'reflection',
        topic: 'father',
        next: { kind: 'node', id: 's4_memory' },
      },
      {
        id: 's4_visit_question',
        text: { he: 'מה קורה אם אתה מספר לו את הגרסה האמיתית?', en: 'What happens if you tell him the true one?' },
        technique: 'openQuestion',
        topic: 'father',
        next: { kind: 'node', id: 's4_memory' },
      },
      {
        id: 's4_visit_interpret',
        text: {
          he: 'אתה עושה איתו בדיוק מה שאתה עושה בעבודה. מציג רק מה שבטוח.',
          en: 'You do with him exactly what you do at work. You only present what\'s safe.',
        },
        technique: 'interpretation',
        topic: 'father',
        requires: atLeast(alliance, 55),
        next: { kind: 'node', id: 's4_memory' },
      },
    ],
  },

  s4_memory: {
    id: 's4_memory',
    speaker: 'person',
    text: {
      he: 'הייתי בן אחת-עשרה. טורניר שחמט. הפסדתי בסיבוב השני, והוא לקח אותי הביתה באמצע. לא בכעס. הוא פשוט אמר "בוא, אין טעם".',
      en: 'I was eleven. A chess tournament. I lost in the second round and he took me home halfway through. Not out of anger. He just said, "Come on, there\'s no point."',
    },
    choices: [
      {
        id: 's4_memory_silence',
        text: { he: '(שתיקה ארוכה)', en: '(a long silence)' },
        technique: 'silence',
        next: { kind: 'node', id: 's4_anger' },
      },
      {
        id: 's4_memory_reflect',
        text: { he: 'אין טעם.', en: 'No point.' },
        technique: 'reflection',
        topic: 'father',
        next: { kind: 'node', id: 's4_anger' },
      },
      {
        id: 's4_memory_validate',
        text: {
          he: 'ילד בן אחת-עשרה לומד מזה משהו על עצמו, לא על שחמט.',
          en: 'An eleven-year-old learns something about himself from that, not about chess.',
        },
        technique: 'validation',
        topic: 'father',
        next: { kind: 'node', id: 's4_excuse' },
      },
      {
        id: 's4_memory_confront',
        text: { he: 'אתה מספר לי את זה כאילו זה אנקדוטה משעשעת.', en: 'You\'re telling me this like it\'s a funny story.' },
        technique: 'confrontation',
        topic: 'father',
        requires: atLeast(alliance, 65),
        next: { kind: 'node', id: 's4_anger' },
      },
    ],
  },

  s4_excuse: {
    id: 's4_excuse',
    speaker: 'person',
    text: {
      he: 'הוא לא התכוון לרע. הוא עבד קשה כל חייו. זה לא שהוא היה אבא רע.',
      en: 'He didn\'t mean anything by it. He worked hard his whole life. It\'s not like he was a bad father.',
    },
    choices: [
      {
        id: 's4_excuse_reflect',
        text: { he: 'מיהרת להגן עליו.', en: 'You got to defending him quickly.' },
        technique: 'reflection',
        topic: 'father',
        next: { kind: 'node', id: 's4_soft' },
      },
      {
        id: 's4_excuse_validate',
        text: { he: 'שני הדברים יכולים להיות נכונים.', en: 'Both things can be true.' },
        technique: 'validation',
        topic: 'father',
        next: { kind: 'node', id: 's4_soft' },
      },
      {
        id: 's4_excuse_confront',
        text: {
          he: 'לא שאלתי אם הוא אבא רע. שאלתי מה זה עשה לך.',
          en: 'I didn\'t ask whether he was a bad father. I asked what it did to you.',
        },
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
    speaker: 'person',
    text: {
      he: '(קולו משתנה) הוא אפילו לא נתן לי לסיים את הטורניר. היו עוד שלושה סיבובים.',
      en: '(his voice changes) He didn\'t even let me finish the tournament. There were three rounds left.',
    },
    choices: [
      {
        id: 's4_anger_validate',
        text: { he: 'אתה עדיין כועס על זה.', en: 'You\'re still angry about it.' },
        technique: 'validation',
        topic: 'father',
        effects: [{ kind: 'flag', add: ['anger_surfaced'] }],
        next: { kind: 'node', id: 's4_soft' },
      },
      {
        id: 's4_anger_question',
        text: { he: 'מה היית רוצה שהוא יעשה במקום?', en: 'What would you have wanted him to do instead?' },
        technique: 'openQuestion',
        topic: 'father',
        effects: [{ kind: 'flag', add: ['anger_surfaced'] }],
        next: { kind: 'node', id: 's4_soft' },
      },
      {
        id: 's4_anger_interpret',
        text: {
          he: 'הוא לקח אותך הביתה פעם אחת. אתה לוקח את עצמך הביתה כבר עשרים שנה.',
          en: 'He took you home once. You\'ve been taking yourself home for twenty years.',
        },
        technique: 'interpretation',
        topic: 'father',
        requires: atLeast(alliance, 60),
        effects: [
          { kind: 'flag', add: ['anger_surfaced'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 8, alliance: 3 } }],
            note: { he: 'הוא אמר שהוא חזר על המשפט הזה לעצמו כל השבוע.', en: 'He said he had repeated that sentence to himself all week.' },
          },
        ],
        next: { kind: 'node', id: 's4_soft' },
      },
    ],
  },

  s4_soft: {
    id: 's4_soft',
    speaker: 'person',
    text: {
      he: 'הוא נכשל בעסק שלו כשהייתי בן תשע. אני זוכר אותו יושב במטבח בלילה. אולי הוא פשוט לא רצה שאני ארגיש ככה.',
      en: 'His business went under when I was nine. I remember him sitting in the kitchen at night. Maybe he just didn\'t want me to ever feel like that.',
    },
    choices: [
      {
        id: 's4_soft_reflect',
        text: { he: 'הוא לימד אותך את מה שהוא ידע.', en: 'He taught you what he knew.' },
        technique: 'reflection',
        topic: 'father',
        next: { kind: 'node', id: 's4_close' },
      },
      {
        id: 's4_soft_silence',
        text: { he: '(לא אומר כלום)', en: '(says nothing)' },
        technique: 'silence',
        next: { kind: 'node', id: 's4_close' },
      },
      {
        id: 's4_soft_validate',
        text: {
          he: 'אפשר להבין אותו ועדיין לא לרצות את החיים האלה.',
          en: 'You can understand him and still not want that life.',
        },
        technique: 'validation',
        topic: 'father',
        next: { kind: 'node', id: 's4_close' },
      },
    ],
  },

  s4_close: {
    id: 's4_close',
    speaker: 'narration',
    text: {
      he: 'הוא נשאר יושב כמה שניות אחרי שאמרת שנגמר הזמן.',
      en: 'He stays in the chair for a few seconds after you say the time is up.',
    },
    choices: [
      {
        id: 's4_close_end',
        text: { he: 'אותה שעה בשבוע הבא.', en: 'Same time next week.' },
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 's4_close_hold',
        text: {
          he: 'קח את זה איתך השבוע. לא צריך לעשות עם זה כלום.',
          en: 'Take that with you this week. You don\'t have to do anything with it.',
        },
        technique: 'psychoeducation',
        effects: [
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 4, distress: -5 } }],
            note: { he: 'הוא אמר שהשבוע היה שקט בפנים, בפעם הראשונה מזמן.', en: 'He said it had been quiet inside this week, for the first time in a long while.' },
          },
        ],
        next: { kind: 'endSession' },
      },
    ],
  },
};
