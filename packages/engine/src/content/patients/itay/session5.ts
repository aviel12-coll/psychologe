import { atLeast, vital } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

const alliance = vital('alliance');

/**
 * Session 5: the pattern shows up live, with something real attached.
 *
 * Everything before this was retrospective, which is safe. Here he has to
 * decide something before next week, and the session branches into a
 * genuine fork: he goes, or he withdraws. Both are playable endings to the
 * arc: withdrawing is not a game over, it is a different session six.
 */
export const session5: Record<string, DialogueNode> = {
  s5_open: {
    id: 's5_open',
    speaker: 'person',
    text: {
      he: 'פתחו תפקיד של ראש צוות. המנהלת שלי שלחה לי הודעה שאני צריך להגיש. יש ראיון פנימי ביום חמישי.',
      en: 'They opened a team lead position. My manager messaged me saying I should put my name in. There\'s an internal interview on Thursday.',
    },
    choices: [
      {
        id: 's5_open_reflect',
        text: { he: 'היא פנתה אליך ישירות.', en: 'She came to you directly.' },
        technique: 'reflection',
        topic: 'work',
        next: { kind: 'node', id: 's5_email' },
      },
      {
        id: 's5_open_question',
        text: { he: 'ומה עשית עם ההודעה?', en: 'And what did you do with the message?' },
        technique: 'openQuestion',
        topic: 'work',
        next: { kind: 'node', id: 's5_email' },
      },
      {
        id: 's5_open_validate',
        text: { he: 'מישהי ראתה אותך ואמרה את זה בקול.', en: 'Someone saw you and said so out loud.' },
        technique: 'validation',
        topic: 'work',
        next: { kind: 'node', id: 's5_email' },
      },
    ],
  },

  s5_email: {
    id: 's5_email',
    speaker: 'person',
    text: {
      he: 'יש לי טיוטה פתוחה כבר יומיים. "תודה על המחשבה, אני חושב שהתזמון לא מתאים לי כרגע." לא שלחתי. עדיין.',
      en: 'I\'ve had a draft open for two days. "Thanks for thinking of me, I don\'t think the timing works for me right now." I haven\'t sent it. Yet.',
    },
    choices: [
      {
        id: 's5_email_reflect',
        text: { he: 'עדיין.', en: 'Yet.' },
        technique: 'reflection',
        topic: 'avoidance',
        next: { kind: 'node', id: 's5_fail' },
      },
      {
        id: 's5_email_question',
        text: { he: 'מה מחזיק את האצבע שלך מעל הכפתור?', en: 'What\'s keeping your finger over the button?' },
        technique: 'openQuestion',
        topic: 'avoidance',
        next: { kind: 'node', id: 's5_fail' },
      },
      {
        id: 's5_email_interpret',
        text: {
          he: 'כתבת את המכתב הזה שלוש פעמים בשבע שנים. זאת הפעם הראשונה שלא שלחת אותו מיד.',
          en: 'You\'ve written that letter three times in seven years. This is the first time you didn\'t send it right away.',
        },
        technique: 'interpretation',
        topic: 'avoidance',
        requires: atLeast(alliance, 55),
        next: { kind: 'node', id: 's5_fail' },
      },
      {
        id: 's5_email_confront',
        text: { he: 'אנחנו מכירים את המכתב הזה. זה אבא שלך מקליד.', en: 'We know this letter. That\'s your father typing.' },
        technique: 'confrontation',
        topic: 'father',
        requires: atLeast(alliance, 60),
        next: { kind: 'node', id: 's5_fail' },
      },
    ],
  },

  s5_fail: {
    id: 's5_fail',
    speaker: 'person',
    text: {
      he: 'אז מה אתה רוצה שאעשה, שאלך לראיון ואכשל מול כל מי שאני עובד איתו? זה לא אומץ, זה טיפשות.',
      en: 'So what do you want me to do, go to the interview and fall on my face in front of everyone I work with? That isn\'t courage, it\'s stupidity.',
    },
    choices: [
      {
        id: 's5_fail_educate',
        text: {
          he: 'יש הבדל בין להיכשל לבין להיראות. אתה מדבר רק על השני.',
          en: 'There\'s a difference between failing and being seen. You\'re only talking about the second one.',
        },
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
        text: {
          he: 'אתה מתאר את ההפסד בוודאות של מישהו שכבר החליט.',
          en: 'You describe losing with the certainty of someone who has already decided.',
        },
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
        text: { he: 'זה באמת מסוכן. אתה לא ממציא את זה.', en: 'It is a real risk. You\'re not inventing that.' },
        technique: 'validation',
        next: { kind: 'node', id: 's5_retreat' },
      },
      {
        id: 's5_fail_silence',
        text: { he: '(לא עונה לשאלה)', en: '(doesn\'t answer the question)' },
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
    speaker: 'person',
    text: {
      he: '(שקט) אם אני שולח את המכתב הזה, אני יודע בדיוק איך נראית השנה הבאה שלי. ...אני אלך לראיון.',
      en: '(quiet) If I send that letter, I know exactly what next year looks like. ...I\'ll go to the interview.',
    },
    choices: [
      {
        id: 's5_commit_validate',
        text: { he: 'זאת הפעם הראשונה שאתה נשאר במשחק.', en: 'That\'s the first time you\'ve stayed in the game.' },
        technique: 'validation',
        topic: 'avoidance',
        effects: [
          { kind: 'flag', add: ['will_attend'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 6, alliance: 5, distress: 10 } }],
            note: { he: 'הוא הלך לראיון. הוא מדבר על זה מהר מדי.', en: 'He went to the interview. He is talking about it too fast.' },
          },
        ],
        next: { kind: 'node', id: 's5_close' },
      },
      {
        id: 's5_commit_sober',
        text: {
          he: 'אתה עלול גם לא לקבל את התפקיד. זה עדיין יהיה שווה את זה?',
          en: 'You might not get the job either. Would it still have been worth it?',
        },
        technique: 'boundary',
        topic: 'avoidance',
        effects: [
          { kind: 'flag', add: ['will_attend'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 9, alliance: 3 } }],
            note: { he: 'הוא הלך לראיון, ואמר שהשאלה ששאלת היא מה שאפשר לו ללכת.', en: 'He went to the interview, and said your question was what made it possible.' },
          },
        ],
        next: { kind: 'node', id: 's5_close' },
      },
    ],
  },

  s5_retreat: {
    id: 's5_retreat',
    speaker: 'person',
    text: {
      he: 'שלחתי אותו אתמול בלילה. היא ענתה "חבל, אבל מבינה". זהו. זה נגמר.',
      en: 'I sent it last night. She wrote back, "Shame, but I understand." That\'s that. It\'s over.',
    },
    choices: [
      {
        id: 's5_retreat_validate',
        text: { he: 'ואיך היה אחרי שלחצת שלח?', en: 'And how was it after you hit send?' },
        technique: 'openQuestion',
        topic: 'avoidance',
        effects: [
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 4, distress: 8 } }],
            note: { he: 'הוא אמר שההקלה החזיקה בערך שעה.', en: 'He said the relief lasted about an hour.' },
          },
        ],
        next: { kind: 'node', id: 's5_close' },
      },
      {
        id: 's5_retreat_reflect',
        text: {
          he: 'הרגע הזה — אחרי ששלחת — אני רוצה שנזכור אותו.',
          en: 'That moment, right after you sent it, I want us to remember it.',
        },
        technique: 'reflection',
        topic: 'avoidance',
        effects: [
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 6 } }],
            note: { he: 'הוא הזכיר את ההקלה של אחרי השליחה בלי שביקשת.', en: 'He brought up the relief after sending it, without being asked.' },
          },
        ],
        next: { kind: 'node', id: 's5_close' },
      },
    ],
  },

  s5_close: {
    id: 's5_close',
    speaker: 'narration',
    text: { he: 'הוא עומד, ואז נעצר ליד הדלת.', en: 'He stands, then stops by the door.' },
    choices: [
      {
        id: 's5_close_end',
        text: { he: 'נתראה בשבוע הבא.', en: 'See you next week.' },
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 's5_close_silence',
        text: { he: '(מחכה לראות אם הוא יגיד עוד משהו)', en: '(waits to see if he says anything else)' },
        technique: 'silence',
        next: { kind: 'endSession' },
      },
    ],
  },
};
