import { all, atLeast, atMost, hasFlag, vital } from '@/engine/conditions';
import type { PatientCase } from '@/engine/types';

/**
 * Reference case — the format in miniature.
 *
 * Itay is written as a person who happens to be anxious, not as an anxiety
 * disorder with a name attached: he is funny, he is good at his job, he has
 * opinions about his team's code review culture. The clinical material is a
 * layer on a character, and that ordering matters as much for playability as
 * it does for decency — a symptom list is not someone you want to talk to.
 *
 * Mechanically this case exercises every content feature once:
 * variants, requires-gating, flags, topics, delayed effects, branch, weighted.
 */

const alliance = vital('alliance');

export const itay: PatientCase = {
  id: 'itay',
  name: 'איתי',
  age: 29,
  presenting: 'התקף חרדה ראשון, באמצע ישיבת צוות',
  referral: 'הופנה על ידי רופא המשפחה. בדיקות לב תקינות.',
  topics: ['work', 'father', 'shame'],

  // Comes in guarded but not hostile, and not especially distressed today —
  // the crisis was two weeks ago.
  initialVitals: { alliance: 35, distress: 40, insight: 15, defenses: 60 },

  sessions: [
    {
      entryNode: 's1_open',
      turnBudget: 6,
      briefing:
        'פגישה ראשונה. גבר בן 29, מהנדס תוכנה. הגיע אחרי התקף חרדה בעבודה. ' +
        'בטלפון הוא אמר שלוש פעמים שזה "כנראה כלום".',
    },
    {
      entryNode: 's2_open',
      turnBudget: 5,
      briefing: 'פגישה שנייה. עבר שבוע.',
    },
  ],

  nodes: {
    /* ------------------------------------------------ session one */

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
          requires: all(atLeast(alliance, 55), atMost(vital('defenses'), 65)),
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
              effects: [{ kind: 'vitals', delta: { insight: 5 } }],
              note: 'הוא הביא את הרשימה. שלושה מתוך ארבעה המקרים היו לפני ביקורת קוד.',
            },
          ],
          next: { kind: 'endSession' },
        },
      ],
    },

    /* ------------------------------------------------ session two */

    s2_open: {
      id: 's2_open',
      speaker: 'patient',
      text: 'אז. שבוע.',
      variants: [
        {
          when: hasFlag('ruptured'),
          text: 'חשבתי לבטל, אם להיות כנה. אבל באתי.',
        },
        {
          when: hasFlag('saw_pattern'),
          text: 'לא הצלחתי להוריד מהראש את מה שאמרת בסוף. זה הרגיז אותי קצת.',
        },
      ],
      choices: [
        {
          id: 's2_open_reflect',
          text: 'באת.',
          technique: 'reflection',
          next: { kind: 'node', id: 's2_mid' },
        },
        {
          id: 's2_open_question',
          text: 'מה היה השבוע?',
          technique: 'openQuestion',
          next: { kind: 'node', id: 's2_mid' },
        },
        {
          id: 's2_open_repair',
          text: 'הרגיז. ספר לי על החלק שהרגיז.',
          technique: 'openQuestion',
          topic: 'shame',
          requires: hasFlag('saw_pattern'),
          next: { kind: 'node', id: 's2_mid' },
        },
      ],
    },

    s2_mid: {
      id: 's2_mid',
      speaker: 'patient',
      text: 'הייתה ישיבה ביום שלישי. לא הלכתי. אמרתי שיש לי רופא שיניים.',
      choices: [
        {
          id: 's2_mid_question',
          text: 'ומה עשית במקום?',
          technique: 'openQuestion',
          topic: 'work',
          next: {
            kind: 'branch',
            key: 'alliance',
            threshold: 55,
            atLeast: 's2_deep',
            below: 's2_surface',
          },
        },
        {
          id: 's2_mid_confront',
          text: 'רופא שיניים. ואם אתה לא בטוח שתנצח, אל תשחק.',
          technique: 'confrontation',
          topic: 'father',
          next: {
            kind: 'branch',
            key: 'alliance',
            threshold: 60,
            atLeast: 's2_deep',
            below: 's2_surface',
          },
        },
        {
          id: 's2_mid_validate',
          text: 'יום שלישי היה קשה.',
          technique: 'validation',
          next: { kind: 'node', id: 's2_surface' },
        },
      ],
    },

    s2_deep: {
      id: 's2_deep',
      speaker: 'patient',
      text: 'ישבתי באוטו בחניון עד שהישיבה נגמרה. ארבעים דקות. ידעתי בדיוק מה אני עושה.',
      choices: [
        {
          id: 's2_deep_silence',
          text: '(שותק)',
          technique: 'silence',
          next: { kind: 'node', id: 's2_close' },
        },
        {
          id: 's2_deep_reflect',
          text: 'ידעת, ועדיין ישבת שם.',
          technique: 'reflection',
          next: { kind: 'node', id: 's2_close' },
        },
      ],
    },

    s2_surface: {
      id: 's2_surface',
      speaker: 'patient',
      text: 'עבדתי מהבית. היה בסדר. באמת, זה לא סיפור.',
      choices: [
        {
          id: 's2_surface_accept',
          text: 'בסדר.',
          technique: 'reflection',
          next: { kind: 'node', id: 's2_close' },
        },
        {
          id: 's2_surface_push',
          text: 'אתה אומר "זה לא סיפור" הרבה.',
          technique: 'confrontation',
          next: { kind: 'node', id: 's2_close' },
        },
      ],
    },

    s2_close: {
      id: 's2_close',
      speaker: 'narration',
      text: 'הוא מושך את השרוולים מעל כפות הידיים. השעה כמעט נגמרה.',
      choices: [
        {
          id: 's2_close_end',
          text: 'נמשיך מכאן בשבוע הבא.',
          technique: 'validation',
          next: { kind: 'endSession' },
        },
      ],
    },
  },
};
