import { atLeast, vital } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

const alliance = vital('alliance');

/**
 * Session 5 — the pattern shows up live, with something real attached.
 *
 * Everything before this was retrospective, which is safe. Here he has to
 * decide something before next week, and the session branches into a
 * genuine fork: he goes, or he withdraws. Both are playable endings to the
 * arc — withdrawing is not a game over, it is a different session six.
 */
export const session5: Record<string, DialogueNode> = {
  s5_open: {
    id: 's5_open',
    speaker: 'patient',
    text: 'פתחו תפקיד של ראש צוות. המנהלת שלי שלחה לי הודעה שאני צריך להגיש. יש ראיון פנימי ביום חמישי.',
    choices: [
      {
        id: 's5_open_reflect',
        text: 'היא פנתה אליך ישירות.',
        technique: 'reflection',
        topic: 'work',
        next: { kind: 'node', id: 's5_email' },
      },
      {
        id: 's5_open_question',
        text: 'ומה עשית עם ההודעה?',
        technique: 'openQuestion',
        topic: 'work',
        next: { kind: 'node', id: 's5_email' },
      },
      {
        id: 's5_open_validate',
        text: 'מישהי ראתה אותך ואמרה את זה בקול.',
        technique: 'validation',
        topic: 'work',
        next: { kind: 'node', id: 's5_email' },
      },
    ],
  },

  s5_email: {
    id: 's5_email',
    speaker: 'patient',
    text: 'יש לי טיוטה פתוחה כבר יומיים. "תודה על המחשבה, אני חושב שהתזמון לא מתאים לי כרגע." לא שלחתי. עדיין.',
    choices: [
      {
        id: 's5_email_reflect',
        text: 'עדיין.',
        technique: 'reflection',
        topic: 'avoidance',
        next: { kind: 'node', id: 's5_fail' },
      },
      {
        id: 's5_email_question',
        text: 'מה מחזיק את האצבע שלך מעל הכפתור?',
        technique: 'openQuestion',
        topic: 'avoidance',
        next: { kind: 'node', id: 's5_fail' },
      },
      {
        id: 's5_email_interpret',
        text: 'כתבת את המכתב הזה שלוש פעמים בשבע שנים. זאת הפעם הראשונה שלא שלחת אותו מיד.',
        technique: 'interpretation',
        topic: 'avoidance',
        requires: atLeast(alliance, 55),
        next: { kind: 'node', id: 's5_fail' },
      },
      {
        id: 's5_email_confront',
        text: 'אנחנו מכירים את המכתב הזה. זה אבא שלך מקליד.',
        technique: 'confrontation',
        topic: 'father',
        requires: atLeast(alliance, 60),
        next: { kind: 'node', id: 's5_fail' },
      },
    ],
  },

  s5_fail: {
    id: 's5_fail',
    speaker: 'patient',
    text: 'אז מה אתה רוצה שאעשה, שאלך לראיון ואכשל מול כל מי שאני עובד איתו? זה לא אומץ, זה טיפשות.',
    choices: [
      {
        id: 's5_fail_educate',
        text: 'יש הבדל בין להיכשל לבין להיראות. אתה מדבר רק על השני.',
        technique: 'psychoeducation',
        topic: 'shame',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 55,
          atLeast: 's5_commit',
          below: 's5_retreat',
        },
      },
      {
        id: 's5_fail_confront',
        text: 'אתה מתאר את ההפסד בוודאות של מישהו שכבר החליט.',
        technique: 'confrontation',
        topic: 'avoidance',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 65,
          atLeast: 's5_commit',
          below: 's5_retreat',
        },
      },
      {
        id: 's5_fail_validate',
        text: 'זה באמת מסוכן. אתה לא ממציא את זה.',
        technique: 'validation',
        next: { kind: 'node', id: 's5_retreat' },
      },
      {
        id: 's5_fail_silence',
        text: '(לא עונה לשאלה)',
        technique: 'silence',
        next: {
          kind: 'branch',
          key: 'insight',
          threshold: 45,
          atLeast: 's5_commit',
          below: 's5_retreat',
        },
      },
    ],
  },

  s5_commit: {
    id: 's5_commit',
    speaker: 'patient',
    text: '(שקט) אם אני שולח את המכתב הזה, אני יודע בדיוק איך נראית השנה הבאה שלי. ...אני אלך לראיון.',
    choices: [
      {
        id: 's5_commit_validate',
        text: 'זאת הפעם הראשונה שאתה נשאר במשחק.',
        technique: 'validation',
        topic: 'avoidance',
        effects: [
          { kind: 'flag', add: ['will_attend'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 6, alliance: 5, distress: 10 } }],
            note: 'הוא הלך לראיון. הוא מדבר על זה מהר מדי.',
          },
        ],
        next: { kind: 'node', id: 's5_close' },
      },
      {
        id: 's5_commit_sober',
        text: 'אתה עלול גם לא לקבל את התפקיד. זה עדיין יהיה שווה את זה?',
        technique: 'boundary',
        topic: 'avoidance',
        effects: [
          { kind: 'flag', add: ['will_attend'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 9, alliance: 3 } }],
            note: 'הוא הלך לראיון, ואמר שהשאלה ששאלת היא מה שאפשר לו ללכת.',
          },
        ],
        next: { kind: 'node', id: 's5_close' },
      },
    ],
  },

  s5_retreat: {
    id: 's5_retreat',
    speaker: 'patient',
    text: 'שלחתי אותו אתמול בלילה. היא ענתה "חבל, אבל מבינה". זהו. זה נגמר.',
    choices: [
      {
        id: 's5_retreat_validate',
        text: 'ואיך היה אחרי שלחצת שלח?',
        technique: 'openQuestion',
        topic: 'avoidance',
        effects: [
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 4, distress: 8 } }],
            note: 'הוא אמר שההקלה החזיקה בערך שעה.',
          },
        ],
        next: { kind: 'node', id: 's5_close' },
      },
      {
        id: 's5_retreat_reflect',
        text: 'הרגע הזה — אחרי ששלחת — אני רוצה שנזכור אותו.',
        technique: 'reflection',
        topic: 'avoidance',
        effects: [
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 6 } }],
            note: 'הוא הזכיר את ההקלה של אחרי השליחה בלי שביקשת.',
          },
        ],
        next: { kind: 'node', id: 's5_close' },
      },
    ],
  },

  s5_close: {
    id: 's5_close',
    speaker: 'narration',
    text: 'הוא עומד, ואז נעצר ליד הדלת.',
    choices: [
      {
        id: 's5_close_end',
        text: 'נתראה בשבוע הבא.',
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 's5_close_silence',
        text: '(מחכה לראות אם הוא יגיד עוד משהו)',
        technique: 'silence',
        next: { kind: 'endSession' },
      },
    ],
  },
};
