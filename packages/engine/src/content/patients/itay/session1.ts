import { atLeast, atMost, vital } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

const alliance = vital('alliance');

/** Session 1 — why he is here, and the sentence his father left him with. */
export const session1: Record<string, DialogueNode> = {
  s1_open: {
    id: 's1_open',
    speaker: 'patient',
    text: 'אני לא ממש יודע למה אני פה, האמת. מישהי ממשאבי אנוש אמרה שכדאי.',
    choices: [
      {
        id: 's1_open_reflect',
        text: 'מישהי אחרת החליטה שכדאי, ואתה עדיין לא בטוח.',
        technique: 'reflection',
        next: { kind: 'node', id: 's1_notsure' },
      },
      {
        id: 's1_open_question',
        text: 'ומה אתה חושב?',
        technique: 'openQuestion',
        next: { kind: 'node', id: 's1_notsure' },
      },
      {
        id: 's1_open_educate',
        text: 'מה שקרה לך נשמע כמו התקף חרדה. זו תגובה פיזיולוגית מוכרת מאוד.',
        technique: 'psychoeducation',
        next: { kind: 'node', id: 's1_lecture' },
      },
      {
        id: 's1_open_silence',
        text: '(לא אומר כלום)',
        technique: 'silence',
        next: { kind: 'node', id: 's1_silence_room' },
      },
    ],
  },

  s1_lecture: {
    id: 's1_lecture',
    speaker: 'patient',
    text: 'כן. קראתי על זה בוויקיפדיה בדרך לפה. אדרנלין, לחימה או בריחה, כל זה.',
    choices: [
      {
        id: 's1_lecture_recover',
        text: 'הקדמתי אותך. סליחה — תספר לי אתה.',
        technique: 'validation',
        next: { kind: 'node', id: 's1_notsure' },
      },
      {
        id: 's1_lecture_push',
        text: 'לדעת את השם של זה ולהרגיש את זה זה לא אותו דבר.',
        technique: 'interpretation',
        next: { kind: 'node', id: 's1_notsure' },
      },
    ],
  },

  s1_silence_room: {
    id: 's1_silence_room',
    speaker: 'patient',
    text: '(שבע שניות) ...אתה לא הולך להגיד כלום? טוב. אוקיי.',
    choices: [
      {
        id: 's1_silence_hold',
        text: '(ממשיך לחכות)',
        technique: 'silence',
        next: { kind: 'node', id: 's1_notsure' },
      },
      {
        id: 's1_silence_open',
        text: 'חיכיתי לראות מאיפה תתחיל.',
        technique: 'reflection',
        next: { kind: 'node', id: 's1_notsure' },
      },
    ],
  },

  s1_notsure: {
    id: 's1_notsure',
    speaker: 'patient',
    text: 'היה לי... אירוע. באמצע הסטנדאפ של הבוקר. פתאום לא יכולתי לנשום, והחדר נהיה רחוק.',
    variants: [
      {
        when: atMost(alliance, 25),
        text: 'היה לי אירוע קטן בעבודה. זה כבר עבר, בעיקרון.',
      },
    ],
    choices: [
      {
        id: 's1_notsure_validate',
        text: 'זה נשמע מפחיד.',
        technique: 'validation',
        next: { kind: 'node', id: 's1_shame' },
      },
      {
        id: 's1_notsure_question',
        text: 'מה עבר לך בראש באותן שניות?',
        technique: 'openQuestion',
        topic: 'work',
        next: { kind: 'node', id: 's1_shame' },
      },
      {
        id: 's1_notsure_interpret',
        text: 'הגוף שלך עשה רעש גדול. אולי כי משהו אחר היה שקט יותר מדי זמן.',
        technique: 'interpretation',
        requires: atLeast(alliance, 50),
        next: { kind: 'node', id: 's1_shame' },
      },
    ],
  },

  s1_shame: {
    id: 's1_shame',
    speaker: 'patient',
    text: 'הכי גרוע זה שכולם ראו. ארבעה-עשר אנשים בזום ראו אותי מתפרק.',
    choices: [
      {
        id: 's1_shame_validate',
        text: 'להתפרק מול אנשים זה אחד הדברים הכי חשופים שיש.',
        technique: 'validation',
        topic: 'shame',
        next: { kind: 'node', id: 's1_father' },
      },
      {
        id: 's1_shame_reflect',
        text: 'לא הפחד עצמו. העדים.',
        technique: 'reflection',
        topic: 'shame',
        next: { kind: 'node', id: 's1_father' },
      },
      {
        id: 's1_shame_confront',
        text: 'אתה מדבר על זה כאילו עשית משהו רע. לא עשית.',
        technique: 'confrontation',
        topic: 'shame',
        // A confrontation this early is mostly a rupture — but not always.
        // Weighted, so the player cannot memorize the outcome.
        next: {
          kind: 'weighted',
          options: [
            { id: 's1_rupture', weight: 3 },
            { id: 's1_insight', weight: 1 },
          ],
        },
      },
    ],
  },

  s1_father: {
    id: 's1_father',
    speaker: 'patient',
    text: 'אבא שלי היה אומר: אם אתה לא בטוח שתנצח, אל תשחק. הוא התכוון לזה כעצה טובה.',
    choices: [
      {
        id: 's1_father_question',
        text: 'ומה עשית עם העצה הזאת?',
        technique: 'openQuestion',
        topic: 'father',
        next: { kind: 'node', id: 's1_close' },
      },
      {
        id: 's1_father_silence',
        text: '(נותן לזה לעמוד באוויר)',
        technique: 'silence',
        next: { kind: 'node', id: 's1_close' },
      },
      {
        id: 's1_father_interpret',
        text: 'שמתי לב שסיפרת לי על שלוש עבודות שעזבת לפני הביקורת הראשונה.',
        technique: 'interpretation',
        topic: 'father',
        requires: atLeast(alliance, 55),
        next: { kind: 'node', id: 's1_insight' },
      },
    ],
  },

  s1_insight: {
    id: 's1_insight',
    speaker: 'patient',
    text: '(שקט ארוך) ...אז אני פשוט לא משחק. זה מה שאתה אומר.',
    choices: [
      {
        id: 's1_insight_reflect',
        text: 'זה מה שאתה אומר.',
        technique: 'reflection',
        effects: [
          { kind: 'flag', add: ['saw_pattern'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 6, alliance: 4 } }],
            note: 'הוא חשב על זה כל השבוע. זה המשיך לעבוד בלעדיך.',
          },
        ],
        next: { kind: 'node', id: 's1_close' },
      },
      {
        id: 's1_insight_validate',
        text: 'זאת מחשבה לא נוחה. יפה שנתת לה מקום.',
        technique: 'validation',
        effects: [{ kind: 'flag', add: ['saw_pattern'] }],
        next: { kind: 'node', id: 's1_close' },
      },
    ],
  },

  s1_rupture: {
    id: 's1_rupture',
    speaker: 'patient',
    text: '(צוחק קצר) אוקיי. אתה מכיר אותי ארבעים דקות.',
    choices: [
      {
        id: 's1_rupture_repair',
        text: 'צודק. מיהרתי. תחזיר אותי לאיפה שהיית.',
        technique: 'validation',
        effects: [
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { defenses: 6 } }],
            note: 'הוא הגיע שתים-עשרה דקות באיחור.',
          },
          { kind: 'flag', add: ['ruptured'] },
        ],
        next: { kind: 'node', id: 's1_close' },
      },
      {
        id: 's1_rupture_hold',
        text: 'נכון, ארבעים דקות. ועדיין אמרתי את זה.',
        technique: 'boundary',
        effects: [
          { kind: 'flag', add: ['ruptured', 'testing_limits'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { defenses: 10, alliance: -4 } }],
            note: 'הוא הגיע, אבל עם המעיל.',
          },
        ],
        next: { kind: 'node', id: 's1_close' },
      },
    ],
  },

  s1_close: {
    id: 's1_close',
    speaker: 'narration',
    text: 'נשארו ארבע דקות. הוא מסתכל על הדלת ואז עליך.',
    choices: [
      {
        id: 's1_close_warm',
        text: 'אותה שעה בשבוע הבא?',
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 's1_close_task',
        text: 'עד הפעם הבאה — תרשום מתי זה מתחיל. לא למה. רק מתי.',
        technique: 'psychoeducation',
        effects: [
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [
              { kind: 'vitals', delta: { insight: 5 } },
              { kind: 'flag', add: ['brought_list'] },
            ],
            note: 'הוא הביא את הרשימה. שלושה מתוך ארבעה המקרים היו לפני ביקורת קוד.',
          },
        ],
        next: { kind: 'endSession' },
      },
    ],
  },
};
