import { atLeast, hasFlag, vital } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

const alliance = vital('alliance');

/**
 * Session 3: the pattern gets a name.
 *
 * This is where the locked tools are supposed to open. If a player has built
 * an alliance over two sessions, interpretation and confrontation become
 * available here and carry the insight; if they have not, the session has a
 * full path through the supportive moves that goes somewhere shallower.
 */
export const session3: Record<string, DialogueNode> = {
  s3_open: {
    id: 's3_open',
    speaker: 'person',
    text: { he: 'שבוע רגיל. שום דבר מיוחד.', en: 'Normal week. Nothing special.' },
    variants: [
      {
        when: hasFlag('brought_list'),
        text: {
          he: 'הסתכלתי שוב על הרשימה. זה די מביך כמה שזה ברור.',
          en: 'I looked at the list again. It\'s a bit embarrassing how obvious it is.',
        },
      },
    ],
    choices: [
      {
        id: 's3_open_reflect',
        text: { he: 'מביך.', en: 'Embarrassing.' },
        technique: 'reflection',
        topic: 'shame',
        next: { kind: 'node', id: 's3_list' },
      },
      {
        id: 's3_open_question',
        text: { he: 'מה ראית שם?', en: 'What did you see there?' },
        technique: 'openQuestion',
        next: { kind: 'node', id: 's3_list' },
      },
      {
        id: 's3_open_interpret',
        text: {
          he: 'אתה אומר "שום דבר מיוחד" בדיוק כשיש משהו.',
          en: 'You say "nothing special" exactly when there is something.',
        },
        technique: 'interpretation',
        requires: atLeast(alliance, 50),
        next: { kind: 'node', id: 's3_list' },
      },
    ],
  },

  s3_list: {
    id: 's3_list',
    speaker: 'person',
    text: {
      he: 'כל פעם שזה קרה, זה היה לפני שמישהו היה אמור להסתכל על משהו שעשיתי.',
      en: 'Every time it happened, it was right before someone was going to look at something I made.',
    },
    choices: [
      {
        id: 's3_list_question',
        text: { he: 'ולפני זה? לפני שהתחלת לעבוד כאן?', en: 'And before that? Before you started at this job?' },
        technique: 'openQuestion',
        topic: 'work',
        next: { kind: 'node', id: 's3_jobs' },
      },
      {
        id: 's3_list_educate',
        text: {
          he: 'זה נקרא הימנעות. היא עובדת מצוין בטווח הקצר, וזאת הבעיה שלה.',
          en: 'This is called avoidance. It works beautifully in the short term, and that is the problem with it.',
        },
        technique: 'psychoeducation',
        topic: 'avoidance',
        next: { kind: 'node', id: 's3_jobs' },
      },
      {
        id: 's3_list_interpret',
        text: {
          he: 'לא ביקורת מפחידה אותך. להיראות מפחיד אותך.',
          en: 'It isn\'t criticism that frightens you. Being seen frightens you.',
        },
        technique: 'interpretation',
        topic: 'shame',
        requires: atLeast(alliance, 55),
        next: { kind: 'node', id: 's3_name' },
      },
    ],
  },

  s3_jobs: {
    id: 's3_jobs',
    speaker: 'person',
    text: {
      he: 'עזבתי שלוש עבודות בשבע שנים. תמיד מצאתי סיבה טובה. תמיד בערך באותו שלב.',
      en: 'I\'ve left three jobs in seven years. I always found a good reason. Always at about the same point.',
    },
    choices: [
      {
        id: 's3_jobs_reflect',
        text: { he: 'אותו שלב.', en: 'The same point.' },
        technique: 'reflection',
        topic: 'avoidance',
        next: { kind: 'node', id: 's3_name' },
      },
      {
        id: 's3_jobs_confront',
        text: { he: 'שלוש פעמים זה לא צירוף מקרים. זאת שיטה.', en: 'Three times isn\'t a coincidence. It\'s a method.' },
        technique: 'confrontation',
        topic: 'avoidance',
        requires: atLeast(alliance, 60),
        next: { kind: 'node', id: 's3_name' },
      },
      {
        id: 's3_jobs_silence',
        text: { he: '(לא ממהר למלא את זה)', en: '(in no hurry to fill it)' },
        technique: 'silence',
        next: { kind: 'node', id: 's3_defend' },
      },
    ],
  },

  s3_defend: {
    id: 's3_defend',
    speaker: 'person',
    text: {
      he: 'תראה, זה גם עבד. אף פעם לא פוטרתי. אף פעם לא נכשלתי בפומבי.',
      en: 'Look, it also worked. I\'ve never been fired. I\'ve never failed in public.',
    },
    choices: [
      {
        id: 's3_defend_validate',
        text: { he: 'זה הגן עליך. באמת.', en: 'It protected you. It really did.' },
        technique: 'validation',
        next: { kind: 'node', id: 's3_name' },
      },
      {
        id: 's3_defend_confront',
        text: { he: 'אף פעם לא נכשלת. גם אף פעם לא ניצחת.', en: 'You\'ve never failed. You\'ve never won either.' },
        technique: 'confrontation',
        topic: 'avoidance',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 60,
          atLeast: 's3_name',
          below: 's3_shut',
        },
      },
    ],
  },

  s3_shut: {
    id: 's3_shut',
    speaker: 'person',
    text: { he: '(מביט בחלון) אוקיי. כן. אתה צודק.', en: '(looks at the window) Okay. Yes. You\'re right.' },
    choices: [
      {
        id: 's3_shut_repair',
        text: {
          he: '"אתה צודק" נשמע כאן כמו סוף שיחה, לא כמו הסכמה.',
          en: '"You\'re right" sounded like the end of a conversation there, not like agreement.',
        },
        technique: 'reflection',
        next: { kind: 'node', id: 's3_close' },
      },
      {
        id: 's3_shut_validate',
        text: { he: 'דחפתי חזק. סליחה.', en: 'I pushed hard. I\'m sorry.' },
        technique: 'validation',
        next: { kind: 'node', id: 's3_close' },
      },
      {
        id: 's3_shut_boundary',
        text: {
          he: 'אני לא אתנצל על זה. אבל אני כן רוצה לדעת מה קרה לך עכשיו.',
          en: 'I\'m not going to apologize for that. But I do want to know what just happened for you.',
        },
        technique: 'boundary',
        next: { kind: 'node', id: 's3_close' },
      },
    ],
  },

  s3_name: {
    id: 's3_name',
    speaker: 'person',
    text: {
      he: 'אז יש לזה שם. אני עוזב לפני שמישהו יכול להגיד לי שלא הייתי מספיק טוב.',
      en: 'So it has a name. I leave before anyone can tell me I wasn\'t good enough.',
    },
    choices: [
      {
        id: 's3_name_validate',
        text: { he: 'לקח אומץ להגיד את המשפט הזה בקול.', en: 'It took guts to say that sentence out loud.' },
        technique: 'validation',
        next: { kind: 'node', id: 's3_cost' },
      },
      {
        id: 's3_name_question',
        text: { he: 'ומה זה עלה לך, השיטה הזאת?', en: 'And what has it cost you, this method?' },
        technique: 'openQuestion',
        topic: 'avoidance',
        next: { kind: 'node', id: 's3_cost' },
      },
      {
        id: 's3_name_silence',
        text: { he: '(נותן למשפט להישאר באוויר)', en: '(lets the sentence stay in the air)' },
        technique: 'silence',
        next: { kind: 'node', id: 's3_cost' },
      },
    ],
  },

  s3_cost: {
    id: 's3_cost',
    speaker: 'person',
    text: {
      he: 'חבר שלי מנהל צוות עכשיו. התחלנו ביחד. הוא לא יותר טוב ממני, הוא פשוט נשאר.',
      en: 'A friend of mine runs a team now. We started together. He isn\'t better than me, he just stayed.',
    },
    choices: [
      {
        id: 's3_cost_reflect',
        text: { he: 'הוא פשוט נשאר.', en: 'He just stayed.' },
        technique: 'reflection',
        next: { kind: 'node', id: 's3_close' },
      },
      {
        id: 's3_cost_validate',
        text: { he: 'זה כואב לראות.', en: 'That hurts to watch.' },
        technique: 'validation',
        next: { kind: 'node', id: 's3_close' },
      },
      {
        id: 's3_cost_interpret',
        text: {
          he: 'העצה של אבא שלך שמרה עליך מלהפסיד. היא גם שמרה עליך מלשחק.',
          en: 'Your father\'s advice kept you from losing. It also kept you from playing.',
        },
        technique: 'interpretation',
        topic: 'father',
        requires: atLeast(alliance, 55),
        effects: [
          { kind: 'flag', add: ['pattern_named'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 7 } }],
            note: { he: 'הוא אמר שהמשפט הזה לא הפסיק לרוץ לו בראש.', en: 'He said that sentence had not stopped going round his head.' },
          },
        ],
        next: { kind: 'node', id: 's3_close' },
      },
    ],
  },

  s3_close: {
    id: 's3_close',
    speaker: 'narration',
    text: { he: 'הוא אוסף את הדברים לאט יותר מהרגיל.', en: 'He gathers his things more slowly than usual.' },
    choices: [
      {
        id: 's3_close_end',
        text: { he: 'נעצור כאן.', en: 'Let\'s stop here.' },
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 's3_close_frame',
        text: {
          he: 'בשבוע הבא אני רוצה לדבר על אבא שלך. לא על העצה — עליו.',
          en: 'Next week I want to talk about your father. Not the advice: him.',
        },
        technique: 'boundary',
        effects: [{ kind: 'flag', add: ['framed_father'] }],
        next: { kind: 'endSession' },
      },
    ],
  },
};
