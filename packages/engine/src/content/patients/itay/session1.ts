import { atLeast, atMost, vital } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

const alliance = vital('alliance');

/** Session 1: why he is here, and the sentence his father left him with. */
export const session1: Record<string, DialogueNode> = {
  s1_open: {
    id: 's1_open',
    speaker: 'person',
    text: {
      he: 'אני לא ממש יודע למה אני פה, האמת. מישהי ממשאבי אנוש אמרה שכדאי.',
      en: 'I don\'t really know why I\'m here, honestly. Someone in HR said I should be.',
    },
    choices: [
      {
        id: 's1_open_reflect',
        text: {
          he: 'מישהי אחרת החליטה שכדאי, ואתה עדיין לא בטוח.',
          en: 'So someone else decided it mattered, and you\'re still not sure.',
        },
        technique: 'reflection',
        next: { kind: 'node', id: 's1_notsure' },
      },
      {
        id: 's1_open_question',
        text: { he: 'ומה אתה חושב?', en: 'And what do you think?' },
        technique: 'openQuestion',
        next: { kind: 'node', id: 's1_notsure' },
      },
      {
        id: 's1_open_educate',
        text: {
          he: 'מה שקרה לך נשמע כמו התקף חרדה. זו תגובה פיזיולוגית מוכרת מאוד.',
          en: 'What happened to you sounds like a panic attack. It\'s a very well understood physical response.',
        },
        technique: 'psychoeducation',
        next: { kind: 'node', id: 's1_lecture' },
      },
      {
        id: 's1_open_silence',
        text: { he: '(לא אומר כלום)', en: '(says nothing)' },
        technique: 'silence',
        next: { kind: 'node', id: 's1_silence_room' },
      },
    ],
  },

  s1_lecture: {
    id: 's1_lecture',
    speaker: 'person',
    text: {
      he: 'כן. קראתי על זה בוויקיפדיה בדרך לפה. אדרנלין, לחימה או בריחה, כל זה.',
      en: 'Yeah. I read the Wikipedia page on the way over. Adrenaline, fight or flight, all of it.',
    },
    choices: [
      {
        id: 's1_lecture_recover',
        text: { he: 'הקדמתי אותך. סליחה — תספר לי אתה.', en: 'I got ahead of you. Sorry. You tell me.' },
        technique: 'validation',
        next: { kind: 'node', id: 's1_notsure' },
      },
      {
        id: 's1_lecture_push',
        text: {
          he: 'לדעת את השם של זה ולהרגיש את זה זה לא אותו דבר.',
          en: 'Knowing what it\'s called and feeling it are not the same thing.',
        },
        technique: 'interpretation',
        next: { kind: 'node', id: 's1_notsure' },
      },
    ],
  },

  s1_silence_room: {
    id: 's1_silence_room',
    speaker: 'person',
    text: {
      he: '(שבע שניות) ...אתה לא הולך להגיד כלום? טוב. אוקיי.',
      en: '(seven seconds) ...You\'re not going to say anything? Fine. Okay.',
    },
    choices: [
      {
        id: 's1_silence_hold',
        text: { he: '(ממשיך לחכות)', en: '(keeps waiting)' },
        technique: 'silence',
        next: { kind: 'node', id: 's1_notsure' },
      },
      {
        id: 's1_silence_open',
        text: { he: 'חיכיתי לראות מאיפה תתחיל.', en: 'I was waiting to see where you\'d start.' },
        technique: 'reflection',
        next: { kind: 'node', id: 's1_notsure' },
      },
    ],
  },

  s1_notsure: {
    id: 's1_notsure',
    speaker: 'person',
    text: {
      he: 'היה לי... אירוע. באמצע הסטנדאפ של הבוקר. פתאום לא יכולתי לנשום, והחדר נהיה רחוק.',
      en: 'I had a... thing. In the middle of the morning standup. All at once I couldn\'t breathe, and the room went far away.',
    },
    variants: [
      {
        when: atMost(alliance, 25),
        text: {
          he: 'היה לי אירוע קטן בעבודה. זה כבר עבר, בעיקרון.',
          en: 'I had a small thing at work. It\'s pretty much over now.',
        },
      },
    ],
    choices: [
      {
        id: 's1_notsure_validate',
        text: { he: 'זה נשמע מפחיד.', en: 'That sounds frightening.' },
        technique: 'validation',
        next: { kind: 'node', id: 's1_shame' },
      },
      {
        id: 's1_notsure_question',
        text: { he: 'מה עבר לך בראש באותן שניות?', en: 'What was going through your head in those seconds?' },
        technique: 'openQuestion',
        topic: 'work',
        next: { kind: 'node', id: 's1_shame' },
      },
      {
        id: 's1_notsure_interpret',
        text: {
          he: 'הגוף שלך עשה רעש גדול. אולי כי משהו אחר היה שקט יותר מדי זמן.',
          en: 'Your body made a lot of noise. Maybe because something else had been quiet for too long.',
        },
        technique: 'interpretation',
        requires: atLeast(alliance, 50),
        next: { kind: 'node', id: 's1_shame' },
      },
    ],
  },

  s1_shame: {
    id: 's1_shame',
    speaker: 'person',
    text: {
      he: 'הכי גרוע זה שכולם ראו. ארבעה-עשר אנשים בזום ראו אותי מתפרק.',
      en: 'The worst part is that everyone saw. Fourteen people on a Zoom call watched me come apart.',
    },
    choices: [
      {
        id: 's1_shame_validate',
        text: {
          he: 'להתפרק מול אנשים זה אחד הדברים הכי חשופים שיש.',
          en: 'Coming apart in front of people is about as exposed as it gets.',
        },
        technique: 'validation',
        topic: 'shame',
        next: { kind: 'node', id: 's1_father' },
      },
      {
        id: 's1_shame_reflect',
        text: { he: 'לא הפחד עצמו. העדים.', en: 'Not the fear itself. The witnesses.' },
        technique: 'reflection',
        topic: 'shame',
        next: { kind: 'node', id: 's1_father' },
      },
      {
        id: 's1_shame_confront',
        text: {
          he: 'אתה מדבר על זה כאילו עשית משהו רע. לא עשית.',
          en: 'You talk about it like you did something wrong. You didn\'t.',
        },
        technique: 'confrontation',
        topic: 'shame',
        // A confrontation this early is mostly a rupture, but not always.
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
    speaker: 'person',
    text: {
      he: 'אבא שלי היה אומר: אם אתה לא בטוח שתנצח, אל תשחק. הוא התכוון לזה כעצה טובה.',
      en: 'My father used to say: if you\'re not sure you\'ll win, don\'t play. He meant it as good advice.',
    },
    choices: [
      {
        id: 's1_father_question',
        text: { he: 'ומה עשית עם העצה הזאת?', en: 'And what did you do with that advice?' },
        technique: 'openQuestion',
        topic: 'father',
        next: { kind: 'node', id: 's1_close' },
      },
      {
        id: 's1_father_silence',
        text: { he: '(נותן לזה לעמוד באוויר)', en: '(lets it hang there)' },
        technique: 'silence',
        next: { kind: 'node', id: 's1_close' },
      },
      {
        id: 's1_father_interpret',
        text: {
          he: 'שמתי לב שסיפרת לי על שלוש עבודות שעזבת לפני הביקורת הראשונה.',
          en: 'I noticed you told me about three jobs you left before the first review came around.',
        },
        technique: 'interpretation',
        topic: 'father',
        requires: atLeast(alliance, 55),
        next: { kind: 'node', id: 's1_insight' },
      },
    ],
  },

  s1_insight: {
    id: 's1_insight',
    speaker: 'person',
    text: {
      he: '(שקט ארוך) ...אז אני פשוט לא משחק. זה מה שאתה אומר.',
      en: '(long silence) ...So I just don\'t play. That\'s what you\'re saying.',
    },
    choices: [
      {
        id: 's1_insight_reflect',
        text: { he: 'זה מה שאתה אומר.', en: 'That\'s what you\'re saying.' },
        technique: 'reflection',
        effects: [
          { kind: 'flag', add: ['saw_pattern'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 6, alliance: 4 } }],
            note: { he: 'הוא חשב על זה כל השבוע. זה המשיך לעבוד בלעדיך.', en: 'He thought about it all week. It kept working without you.' },
          },
        ],
        next: { kind: 'node', id: 's1_close' },
      },
      {
        id: 's1_insight_validate',
        text: {
          he: 'זאת מחשבה לא נוחה. יפה שנתת לה מקום.',
          en: 'That\'s an uncomfortable thought. It says something that you made room for it.',
        },
        technique: 'validation',
        effects: [{ kind: 'flag', add: ['saw_pattern'] }],
        next: { kind: 'node', id: 's1_close' },
      },
    ],
  },

  s1_rupture: {
    id: 's1_rupture',
    speaker: 'person',
    text: {
      he: '(צוחק קצר) אוקיי. אתה מכיר אותי ארבעים דקות.',
      en: '(a short laugh) Okay. You\'ve known me for forty minutes.',
    },
    choices: [
      {
        id: 's1_rupture_repair',
        text: {
          he: 'צודק. מיהרתי. תחזיר אותי לאיפה שהיית.',
          en: 'Fair. I moved too fast. Take me back to where you were.',
        },
        technique: 'validation',
        effects: [
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { defenses: 6 } }],
            note: { he: 'הוא הגיע שתים-עשרה דקות באיחור.', en: 'He arrived twelve minutes late.' },
          },
          { kind: 'flag', add: ['ruptured'] },
        ],
        next: { kind: 'node', id: 's1_close' },
      },
      {
        id: 's1_rupture_hold',
        text: { he: 'נכון, ארבעים דקות. ועדיין אמרתי את זה.', en: 'Forty minutes, true. And I said it anyway.' },
        technique: 'boundary',
        effects: [
          { kind: 'flag', add: ['ruptured', 'testing_limits'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { defenses: 10, alliance: -4 } }],
            note: { he: 'הוא הגיע, אבל עם המעיל.', en: 'He came, but he kept his coat on.' },
          },
        ],
        next: { kind: 'node', id: 's1_close' },
      },
    ],
  },

  s1_close: {
    id: 's1_close',
    speaker: 'narration',
    text: {
      he: 'נשארו ארבע דקות. הוא מסתכל על הדלת ואז עליך.',
      en: 'Four minutes left. He looks at the door, then at you.',
    },
    choices: [
      {
        id: 's1_close_warm',
        text: { he: 'אותה שעה בשבוע הבא?', en: 'Same time next week?' },
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 's1_close_task',
        text: {
          he: 'עד הפעם הבאה — תרשום מתי זה מתחיל. לא למה. רק מתי.',
          en: 'Before next time, write down when it starts. Not why. Just when.',
        },
        technique: 'psychoeducation',
        effects: [
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [
              { kind: 'vitals', delta: { insight: 5 } },
              { kind: 'flag', add: ['brought_list'] },
            ],
            note: { he: 'הוא הביא את הרשימה. שלושה מתוך ארבעה המקרים היו לפני ביקורת קוד.', en: 'He brought the list. Three of the four were right before a code review.' },
          },
        ],
        next: { kind: 'endSession' },
      },
    ],
  },
};
