import { atLeast, hasFlag, vital } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

const alliance = vital('alliance');

/**
 * Session 6: what he takes with him.
 *
 * The ending is not "cured". It branches on insight, and the quiet ending is
 * a legitimate outcome rather than a failure screen: some therapy ends with
 * a person who has a name for the thing and has not yet done anything about
 * it. Writing that as a real ending is what keeps the win condition honest.
 */
export const session6: Record<string, DialogueNode> = {
  s6_open: {
    id: 's6_open',
    speaker: 'person',
    text: { he: 'אז. ששה שבועות.', en: 'So. Six weeks.' },
    variants: [
      {
        when: hasFlag('will_attend'),
        text: {
          he: 'הלכתי לראיון. ישבתי שם ארבעים דקות ודיברתי על עצמי. היה נורא. עשיתי את זה.',
          en: 'I went to the interview. I sat there for forty minutes talking about myself. It was awful. I did it.',
        },
      },
      {
        when: hasFlag('pattern_named'),
        text: {
          he: 'אבא שלי היה כאן בסוף השבוע. שמתי לב לדברים שלא שמתי לב אליהם קודם.',
          en: 'My father was here over the weekend. I noticed things I never used to notice.',
        },
      },
    ],
    choices: [
      {
        id: 's6_open_reflect',
        text: { he: 'עשית את זה.', en: 'You did it.' },
        technique: 'reflection',
        next: { kind: 'node', id: 's6_story' },
      },
      {
        id: 's6_open_question',
        text: { he: 'ספר לי.', en: 'Tell me.' },
        technique: 'openQuestion',
        next: { kind: 'node', id: 's6_story' },
      },
      {
        id: 's6_open_silence',
        text: { he: '(מחכה)', en: '(waits)' },
        technique: 'silence',
        next: { kind: 'node', id: 's6_story' },
      },
    ],
  },

  s6_story: {
    id: 's6_story',
    speaker: 'person',
    text: {
      he: 'באמצע זה הייתה שאלה שלא ידעתי לענות עליה. פעם זה היה מסיים אותי. ישבתי עם זה ואמרתי "אני לא יודע, אבל ככה הייתי בודק".',
      en: 'Halfway through there was a question I couldn\'t answer. That used to finish me. I sat with it and said, "I don\'t know, but this is how I\'d find out."',
    },
    variants: [
      {
        when: hasFlag('will_attend'),
        text: {
          he: 'באמצע הראיון הייתה שאלה שלא ידעתי לענות עליה. פעם זה היה מסיים אותי. אמרתי "אני לא יודע, אבל ככה הייתי בודק".',
          en: 'Halfway through the interview there was a question I couldn\'t answer. That used to finish me. I said, "I don\'t know, but this is how I\'d find out."',
        },
      },
    ],
    choices: [
      {
        id: 's6_story_validate',
        text: {
          he: 'זה משפט שלא יכולת להגיד לפני ששה שבועות.',
          en: 'That\'s a sentence you couldn\'t have said six weeks ago.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 's6_review' },
      },
      {
        id: 's6_story_reflect',
        text: {
          he: '"אני לא יודע, אבל ככה הייתי בודק."',
          en: '"I don\'t know, but this is how I\'d find out."',
        },
        technique: 'reflection',
        next: { kind: 'node', id: 's6_review' },
      },
      {
        id: 's6_story_interpret',
        text: {
          he: 'נשארת בחדר אחרי שלא ידעת. זה בדיוק הדבר שהתאמנו עליו.',
          en: 'You stayed in the room after not knowing. That is exactly the thing we\'ve been working on.',
        },
        technique: 'interpretation',
        requires: atLeast(alliance, 55),
        next: { kind: 'node', id: 's6_review' },
      },
    ],
  },

  s6_review: {
    id: 's6_review',
    speaker: 'person',
    text: {
      he: 'זה לא שזה נעלם. אני עדיין מחשב כל הזמן מה יקרה אם אני אראה גרוע.',
      en: 'It\'s not that it\'s gone. I\'m still running the numbers all the time on how bad I might look.',
    },
    choices: [
      {
        id: 's6_review_educate',
        text: {
          he: 'זה לא אמור להיעלם. השאלה היא רק מי מחליט בסוף.',
          en: 'It isn\'t supposed to go away. The only question is who decides in the end.',
        },
        technique: 'psychoeducation',
        next: {
          kind: 'branch',
          key: 'insight',
          threshold: 50,
          atLeast: 's6_end_strong',
          below: 's6_end_quiet',
        },
      },
      {
        id: 's6_review_question',
        text: {
          he: 'מה היית אומר לילד בן אחת-עשרה שיושב בטורניר?',
          en: 'What would you say to the eleven-year-old sitting at that tournament?',
        },
        technique: 'openQuestion',
        topic: 'father',
        next: {
          kind: 'branch',
          key: 'insight',
          threshold: 45,
          atLeast: 's6_end_strong',
          below: 's6_end_quiet',
        },
      },
      {
        id: 's6_review_validate',
        text: { he: 'שישה שבועות זה לא הרבה. הגעת רחוק.', en: 'Six weeks isn\'t long. You\'ve come a long way.' },
        technique: 'validation',
        next: { kind: 'node', id: 's6_end_quiet' },
      },
    ],
  },

  s6_end_strong: {
    id: 's6_end_strong',
    speaker: 'person',
    text: {
      he: 'הייתי אומר לו לסיים את הטורניר. גם אם הוא מפסיד בכל שלושת הסיבובים. (שקט) טוב. אוקיי.',
      en: 'I\'d tell him to finish the tournament. Even if he loses all three rounds. (quiet) Right. Okay.',
    },
    choices: [
      {
        id: 's6_end_strong_silence',
        text: { he: '(לא ממלא את השקט)', en: '(doesn\'t fill the silence)' },
        technique: 'silence',
        next: { kind: 'node', id: 's6_close' },
      },
      {
        id: 's6_end_strong_reflect',
        text: { he: 'לסיים את הטורניר.', en: 'Finish the tournament.' },
        technique: 'reflection',
        next: { kind: 'node', id: 's6_close' },
      },
    ],
  },

  s6_end_quiet: {
    id: 's6_end_quiet',
    speaker: 'person',
    text: {
      he: 'אני לא יודע. זה לא שהבנתי משהו גדול. אבל אני פחות מופתע מעצמי עכשיו.',
      en: 'I don\'t know. It\'s not like I worked out anything big. But I\'m less surprised by myself now.',
    },
    choices: [
      {
        id: 's6_end_quiet_validate',
        text: { he: 'פחות מופתע מעצמך זה לא דבר קטן.', en: 'Less surprised by yourself is not a small thing.' },
        technique: 'validation',
        next: { kind: 'node', id: 's6_close' },
      },
      {
        id: 's6_end_quiet_reflect',
        text: { he: 'פחות מופתע.', en: 'Less surprised.' },
        technique: 'reflection',
        next: { kind: 'node', id: 's6_close' },
      },
    ],
  },

  s6_close: {
    id: 's6_close',
    speaker: 'narration',
    text: { he: 'הוא לובש את המעיל, הפעם בלי למהר.', en: 'He puts on his coat, this time without hurrying.' },
    choices: [
      {
        id: 's6_close_end',
        text: { he: 'נדבר על להמשיך, בפעם הבאה.', en: 'We\'ll talk about carrying on, next time.' },
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 's6_close_frame',
        text: {
          he: 'יש לך עכשיו שם לדבר הזה. זה לא הופך אותו לקל, זה הופך אותו לבחירה.',
          en: 'You have a name for this thing now. That doesn\'t make it easy, it makes it a choice.',
        },
        technique: 'psychoeducation',
        next: { kind: 'endSession' },
      },
    ],
  },
};
