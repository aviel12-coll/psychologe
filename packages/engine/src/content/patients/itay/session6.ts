import { atLeast, hasFlag, vital } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

const alliance = vital('alliance');

/**
 * Session 6 — what he takes with him.
 *
 * The ending is not "cured". It branches on insight, and the quiet ending is
 * a legitimate outcome rather than a failure screen: some therapy ends with
 * a person who has a name for the thing and has not yet done anything about
 * it. Writing that as a real ending is what keeps the win condition honest.
 */
export const session6: Record<string, DialogueNode> = {
  s6_open: {
    id: 's6_open',
    speaker: 'patient',
    text: 'אז. ששה שבועות.',
    variants: [
      {
        when: hasFlag('will_attend'),
        text: 'הלכתי לראיון. ישבתי שם ארבעים דקות ודיברתי על עצמי. היה נורא. עשיתי את זה.',
      },
      {
        when: hasFlag('pattern_named'),
        text: 'אבא שלי היה כאן בסוף השבוע. שמתי לב לדברים שלא שמתי לב אליהם קודם.',
      },
    ],
    choices: [
      {
        id: 's6_open_reflect',
        text: 'עשית את זה.',
        technique: 'reflection',
        next: { kind: 'node', id: 's6_story' },
      },
      {
        id: 's6_open_question',
        text: 'ספר לי.',
        technique: 'openQuestion',
        next: { kind: 'node', id: 's6_story' },
      },
      {
        id: 's6_open_silence',
        text: '(מחכה)',
        technique: 'silence',
        next: { kind: 'node', id: 's6_story' },
      },
    ],
  },

  s6_story: {
    id: 's6_story',
    speaker: 'patient',
    text: 'באמצע זה הייתה שאלה שלא ידעתי לענות עליה. פעם זה היה מסיים אותי. ישבתי עם זה ואמרתי "אני לא יודע, אבל ככה הייתי בודק".',
    variants: [
      {
        when: hasFlag('will_attend'),
        text: 'באמצע הראיון הייתה שאלה שלא ידעתי לענות עליה. פעם זה היה מסיים אותי. אמרתי "אני לא יודע, אבל ככה הייתי בודק".',
      },
    ],
    choices: [
      {
        id: 's6_story_validate',
        text: 'זה משפט שלא יכולת להגיד לפני ששה שבועות.',
        technique: 'validation',
        next: { kind: 'node', id: 's6_review' },
      },
      {
        id: 's6_story_reflect',
        text: '"אני לא יודע, אבל ככה הייתי בודק."',
        technique: 'reflection',
        next: { kind: 'node', id: 's6_review' },
      },
      {
        id: 's6_story_interpret',
        text: 'נשארת בחדר אחרי שלא ידעת. זה בדיוק הדבר שהתאמנו עליו.',
        technique: 'interpretation',
        requires: atLeast(alliance, 55),
        next: { kind: 'node', id: 's6_review' },
      },
    ],
  },

  s6_review: {
    id: 's6_review',
    speaker: 'patient',
    text: 'זה לא שזה נעלם. אני עדיין מחשב כל הזמן מה יקרה אם אני אראה גרוע.',
    choices: [
      {
        id: 's6_review_educate',
        text: 'זה לא אמור להיעלם. השאלה היא רק מי מחליט בסוף.',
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
        text: 'מה היית אומר לילד בן אחת-עשרה שיושב בטורניר?',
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
        text: 'שישה שבועות זה לא הרבה. הגעת רחוק.',
        technique: 'validation',
        next: { kind: 'node', id: 's6_end_quiet' },
      },
    ],
  },

  s6_end_strong: {
    id: 's6_end_strong',
    speaker: 'patient',
    text: 'הייתי אומר לו לסיים את הטורניר. גם אם הוא מפסיד בכל שלושת הסיבובים. (שקט) טוב. אוקיי.',
    choices: [
      {
        id: 's6_end_strong_silence',
        text: '(לא ממלא את השקט)',
        technique: 'silence',
        next: { kind: 'node', id: 's6_close' },
      },
      {
        id: 's6_end_strong_reflect',
        text: 'לסיים את הטורניר.',
        technique: 'reflection',
        next: { kind: 'node', id: 's6_close' },
      },
    ],
  },

  s6_end_quiet: {
    id: 's6_end_quiet',
    speaker: 'patient',
    text: 'אני לא יודע. זה לא שהבנתי משהו גדול. אבל אני פחות מופתע מעצמי עכשיו.',
    choices: [
      {
        id: 's6_end_quiet_validate',
        text: 'פחות מופתע מעצמך זה לא דבר קטן.',
        technique: 'validation',
        next: { kind: 'node', id: 's6_close' },
      },
      {
        id: 's6_end_quiet_reflect',
        text: 'פחות מופתע.',
        technique: 'reflection',
        next: { kind: 'node', id: 's6_close' },
      },
    ],
  },

  s6_close: {
    id: 's6_close',
    speaker: 'narration',
    text: 'הוא לובש את המעיל, הפעם בלי למהר.',
    choices: [
      {
        id: 's6_close_end',
        text: 'נדבר על להמשיך, בפעם הבאה.',
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 's6_close_frame',
        text: 'יש לך עכשיו שם לדבר הזה. זה לא הופך אותו לקל, זה הופך אותו לבחירה.',
        technique: 'psychoeducation',
        next: { kind: 'endSession' },
      },
    ],
  },
};
