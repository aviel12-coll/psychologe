import { atLeast, hasFlag, vital } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

const alliance = vital('alliance');

/**
 * Session 3 — the pattern gets a name.
 *
 * This is where the locked tools are supposed to open. If a player has built
 * an alliance over two sessions, interpretation and confrontation become
 * available here and carry the insight; if they have not, the session has a
 * full path through the supportive moves that goes somewhere shallower.
 */
export const session3: Record<string, DialogueNode> = {
  s3_open: {
    id: 's3_open',
    speaker: 'patient',
    text: 'שבוע רגיל. שום דבר מיוחד.',
    variants: [
      {
        when: hasFlag('brought_list'),
        text: 'הסתכלתי שוב על הרשימה. זה די מביך כמה שזה ברור.',
      },
    ],
    choices: [
      {
        id: 's3_open_reflect',
        text: 'מביך.',
        technique: 'reflection',
        topic: 'shame',
        next: { kind: 'node', id: 's3_list' },
      },
      {
        id: 's3_open_question',
        text: 'מה ראית שם?',
        technique: 'openQuestion',
        next: { kind: 'node', id: 's3_list' },
      },
      {
        id: 's3_open_interpret',
        text: 'אתה אומר "שום דבר מיוחד" בדיוק כשיש משהו.',
        technique: 'interpretation',
        requires: atLeast(alliance, 50),
        next: { kind: 'node', id: 's3_list' },
      },
    ],
  },

  s3_list: {
    id: 's3_list',
    speaker: 'patient',
    text: 'כל פעם שזה קרה, זה היה לפני שמישהו היה אמור להסתכל על משהו שעשיתי.',
    choices: [
      {
        id: 's3_list_question',
        text: 'ולפני זה? לפני שהתחלת לעבוד כאן?',
        technique: 'openQuestion',
        topic: 'work',
        next: { kind: 'node', id: 's3_jobs' },
      },
      {
        id: 's3_list_educate',
        text: 'זה נקרא הימנעות. היא עובדת מצוין בטווח הקצר, וזאת הבעיה שלה.',
        technique: 'psychoeducation',
        topic: 'avoidance',
        next: { kind: 'node', id: 's3_jobs' },
      },
      {
        id: 's3_list_interpret',
        text: 'לא ביקורת מפחידה אותך. להיראות מפחיד אותך.',
        technique: 'interpretation',
        topic: 'shame',
        requires: atLeast(alliance, 55),
        next: { kind: 'node', id: 's3_name' },
      },
    ],
  },

  s3_jobs: {
    id: 's3_jobs',
    speaker: 'patient',
    text: 'עזבתי שלוש עבודות בשבע שנים. תמיד מצאתי סיבה טובה. תמיד בערך באותו שלב.',
    choices: [
      {
        id: 's3_jobs_reflect',
        text: 'אותו שלב.',
        technique: 'reflection',
        topic: 'avoidance',
        next: { kind: 'node', id: 's3_name' },
      },
      {
        id: 's3_jobs_confront',
        text: 'שלוש פעמים זה לא צירוף מקרים. זאת שיטה.',
        technique: 'confrontation',
        topic: 'avoidance',
        requires: atLeast(alliance, 60),
        next: { kind: 'node', id: 's3_name' },
      },
      {
        id: 's3_jobs_silence',
        text: '(לא ממהר למלא את זה)',
        technique: 'silence',
        next: { kind: 'node', id: 's3_defend' },
      },
    ],
  },

  s3_defend: {
    id: 's3_defend',
    speaker: 'patient',
    text: 'תראה, זה גם עבד. אף פעם לא פוטרתי. אף פעם לא נכשלתי בפומבי.',
    choices: [
      {
        id: 's3_defend_validate',
        text: 'זה הגן עליך. באמת.',
        technique: 'validation',
        next: { kind: 'node', id: 's3_name' },
      },
      {
        id: 's3_defend_confront',
        text: 'אף פעם לא נכשלת. גם אף פעם לא ניצחת.',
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
    speaker: 'patient',
    text: '(מביט בחלון) אוקיי. כן. אתה צודק.',
    choices: [
      {
        id: 's3_shut_repair',
        text: '"אתה צודק" נשמע כאן כמו סוף שיחה, לא כמו הסכמה.',
        technique: 'reflection',
        next: { kind: 'node', id: 's3_close' },
      },
      {
        id: 's3_shut_validate',
        text: 'דחפתי חזק. סליחה.',
        technique: 'validation',
        next: { kind: 'node', id: 's3_close' },
      },
      {
        id: 's3_shut_boundary',
        text: 'אני לא אתנצל על זה. אבל אני כן רוצה לדעת מה קרה לך עכשיו.',
        technique: 'boundary',
        next: { kind: 'node', id: 's3_close' },
      },
    ],
  },

  s3_name: {
    id: 's3_name',
    speaker: 'patient',
    text: 'אז יש לזה שם. אני עוזב לפני שמישהו יכול להגיד לי שלא הייתי מספיק טוב.',
    choices: [
      {
        id: 's3_name_validate',
        text: 'לקח אומץ להגיד את המשפט הזה בקול.',
        technique: 'validation',
        next: { kind: 'node', id: 's3_cost' },
      },
      {
        id: 's3_name_question',
        text: 'ומה זה עלה לך, השיטה הזאת?',
        technique: 'openQuestion',
        topic: 'avoidance',
        next: { kind: 'node', id: 's3_cost' },
      },
      {
        id: 's3_name_silence',
        text: '(נותן למשפט להישאר באוויר)',
        technique: 'silence',
        next: { kind: 'node', id: 's3_cost' },
      },
    ],
  },

  s3_cost: {
    id: 's3_cost',
    speaker: 'patient',
    text: 'חבר שלי מנהל צוות עכשיו. התחלנו ביחד. הוא לא יותר טוב ממני, הוא פשוט נשאר.',
    choices: [
      {
        id: 's3_cost_reflect',
        text: 'הוא פשוט נשאר.',
        technique: 'reflection',
        next: { kind: 'node', id: 's3_close' },
      },
      {
        id: 's3_cost_validate',
        text: 'זה כואב לראות.',
        technique: 'validation',
        next: { kind: 'node', id: 's3_close' },
      },
      {
        id: 's3_cost_interpret',
        text: 'העצה של אבא שלך שמרה עליך מלהפסיד. היא גם שמרה עליך מלשחק.',
        technique: 'interpretation',
        topic: 'father',
        requires: atLeast(alliance, 55),
        effects: [
          { kind: 'flag', add: ['pattern_named'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 7 } }],
            note: 'הוא אמר שהמשפט הזה לא הפסיק לרוץ לו בראש.',
          },
        ],
        next: { kind: 'node', id: 's3_close' },
      },
    ],
  },

  s3_close: {
    id: 's3_close',
    speaker: 'narration',
    text: 'הוא אוסף את הדברים לאט יותר מהרגיל.',
    choices: [
      {
        id: 's3_close_end',
        text: 'נעצור כאן.',
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 's3_close_frame',
        text: 'בשבוע הבא אני רוצה לדבר על אבא שלך. לא על העצה — עליו.',
        technique: 'boundary',
        effects: [{ kind: 'flag', add: ['framed_father'] }],
        next: { kind: 'endSession' },
      },
    ],
  },
};
