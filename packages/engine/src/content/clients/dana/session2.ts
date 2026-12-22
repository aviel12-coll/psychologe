import { atLeast, hasFlag, noFlag, vital } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

const alliance = vital('alliance');

/**
 * Session 2: whether it was a step or a ritual.
 *
 * The opening line is a variant on `took_a_step`, and that is the whole
 * design of this hour. The engine does not need to know which branch was
 * taken two weeks ago beyond one flag, and the flag is enough to change
 * what she walks in saying.
 *
 * She does not come back triumphant on either route. On the good one she
 * did a smaller thing than she promised, which is what actually happens
 * and is the success. On the other she did nothing, and gives a reason
 * that is true: her team lost someone else. The reason being true is the
 * point. It is always true. That is how eight months pass.
 */
export const session2: Record<string, DialogueNode> = {
  c2_open: {
    id: 'c2_open',
    speaker: 'person',
    /* The default is the route where no plan and no step were made: the
       player spent session one somewhere else entirely. */
    text: {
      he:
        'אז… לא התקדמתי. לא יצא לי לשבת על זה בכלל. ' +
        'הייתי בטוחה שאחרי המפגש הקודם זה יזוז.',
      en:
        'So… I haven\'t moved on it. I never got round to sitting down with it. ' +
        'I was sure it would shift after our last session.',
    },
    variants: [
      {
        when: hasFlag('took_a_step'),
        text: {
          he:
            'כתבתי את הפסקה. (מוציאה את הטלפון) היא קצרה ולא מזהירה, ' +
            'אבל היא קיימת. לא מחקתי אותה.',
          en:
            'I wrote the paragraph. (takes out her phone) It\'s short and it isn\'t dazzling, ' +
            'but it exists. I didn\'t delete it.',
        },
      },
      {
        when: hasFlag('made_a_plan'),
        text: {
          he:
            'לא עשיתי את זה. איש שלישי התפטר לי ביום שני, ' +
            'ובאמת לא היה ערב אחד שבו זה היה אפשרי. אני יודעת איך זה נשמע.',
          en:
            'I didn\'t do it. A third person resigned on Monday, ' +
            'and there genuinely wasn\'t one evening when it was possible. ' +
            'I know how that sounds.',
        },
      },
    ],
    choices: [
      {
        id: 'c2_open_validate',
        text: {
          he: 'מה שקרה אצלך בצוות בשבועיים האלה זה לא תירוץ. זה פשוט מה שקרה.',
          en: 'What happened with your team these two weeks isn\'t an excuse. It\'s just what happened.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'c2_middle' },
      },
      {
        id: 'c2_open_reflect',
        text: {
          he: 'אמרת "אני יודעת איך זה נשמע" לפני שאמרתי מילה.',
          en: 'You said "I know how that sounds" before I\'d said a word.',
        },
        technique: 'reflection',
        requires: hasFlag('made_a_plan'),
        next: { kind: 'node', id: 'c2_pattern' },
      },
      {
        id: 'c2_open_celebrate',
        text: {
          he: 'היא קיימת. לפני שבועיים היא נמחקה פעמיים.',
          en: 'It exists. A fortnight ago it was deleted twice.',
        },
        technique: 'validation',
        requires: hasFlag('took_a_step'),
        topic: 'beingFound',
        next: { kind: 'node', id: 'c2_middle' },
      },
      {
        id: 'c2_open_challenge',
        text: {
          he: 'זאת אותה שיחה שניהלת עם עצמך שמונה חודשים.',
          en: 'This is the same conversation you\'ve been having with yourself for eight months.',
        },
        technique: 'challenge',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 60,
          atLeast: 'c2_pattern',
          below: 'c2_flat',
        },
      },
      {
        id: 'c2_open_commit',
        text: {
          he: 'אז בואי נקבע שוב. הפעם ביום שבו אין ישיבות.',
          en: 'Let\'s set it again, then. This time on a day with no meetings.',
        },
        technique: 'commitment',
        next: { kind: 'node', id: 'c2_again' },
      },
    ],
  },

  /**
   * The thing both routes have to arrive at, from different distances.
   */
  c2_middle: {
    id: 'c2_middle',
    speaker: 'person',
    text: {
      he: 'אז מה עושים עם זה? אני לא רוצה לשבת פה עוד שלושה מפגשים ולדבר על למה.',
      en: 'So what do we do with it? I don\'t want to sit here for another three sessions talking about why.',
    },
    variants: [
      {
        when: atLeast(alliance, 70),
        text: {
          he:
            '(מסתכלת בטלפון) אני קוראת את הפסקה הזאת ולא מתחשק לי למחוק אותה. ' +
            'זה חדש.',
          en:
            '(looking at her phone) I read this paragraph and I don\'t feel like deleting it. ' +
            'That\'s new.',
        },
      },
    ],
    choices: [
      {
        id: 'c2_middle_goal',
        text: {
          he: 'מה צריך להיות נכון כדי שבעוד שלושה שבועות ההגשה תהיה מאחורייך?',
          en: 'What has to be true for the application to be behind you in three weeks?',
        },
        technique: 'goalFrame',
        topic: 'theJob',
        next: { kind: 'node', id: 'c2_sized' },
      },
      {
        id: 'c2_middle_challenge',
        text: {
          he:
            'את מבקשת ממני לדלג על ה"למה". ' +
            'ה"למה" הוא הדבר היחיד שלא ניסית בשמונה חודשים.',
          en:
            'You\'re asking me to skip the "why". ' +
            'The "why" is the only thing you haven\'t tried in eight months.',
        },
        technique: 'challenge',
        topic: 'beingFound',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 65,
          atLeast: 'c2_pattern',
          below: 'c2_flat',
        },
      },
      {
        id: 'c2_middle_open',
        text: {
          he: 'מה היה שונה בערב שבו כן כתבת?',
          en: 'What was different about the evening you did write?',
        },
        technique: 'openQuestion',
        requires: hasFlag('took_a_step'),
        topic: 'time',
        next: { kind: 'node', id: 'c2_sized' },
      },
      {
        id: 'c2_middle_silence',
        text: { he: '(שותק)', en: '(says nothing)' },
        technique: 'silence',
        next: { kind: 'node', id: 'c2_pattern' },
      },
    ],
  },

  /**
   * The sentence the whole case is built towards.
   *
   * She is not procrastinating. She is protecting a version of herself
   * that cannot survive being promoted, and she has been doing it
   * competently for eight months.
   */
  c2_pattern: {
    id: 'c2_pattern',
    speaker: 'person',
    text: {
      he:
        '(ארוך) אני טובה בלדחות את זה. ' +
        'כל פעם יש סיבה אמיתית, ואני אפילו לא משקרת לעצמי. פשוט תמיד יש אחת.',
      en:
        '(long pause) I\'m good at putting this off. ' +
        'There\'s a real reason every time, and I\'m not even lying to myself. ' +
        'There\'s just always one.',
    },
    choices: [
      {
        id: 'c2_pattern_reflect',
        text: {
          he: 'תמיד יש אחת. וכל עוד יש, לא צריך לגלות אם את ברמה.',
          en: 'There\'s always one. And as long as there is, you never have to find out whether you\'re good enough.',
        },
        technique: 'reflection',
        topic: 'beingFound',
        next: { kind: 'node', id: 'c2_sized' },
      },
      {
        id: 'c2_pattern_validate',
        text: {
          he: 'להגיד את זה בקול זה לא כלום.',
          en: 'Saying that out loud isn\'t nothing.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'c2_sized' },
      },
      {
        id: 'c2_pattern_commit',
        text: {
          he: 'אז בואי נסגור על צעד שלא מצריך שתהיי בטוחה.',
          en: 'So let\'s settle on a step that doesn\'t require you to be certain.',
        },
        technique: 'commitment',
        next: { kind: 'node', id: 'c2_sized' },
      },
    ],
  },

  /**
   * Flat, which is not hostile. She stops arguing and stops arriving.
   */
  c2_flat: {
    id: 'c2_flat',
    speaker: 'person',
    text: {
      he: 'אוקיי. אתה צודק. (מסתכלת בשעון) אז נקבע משהו ואני אעמוד בזה.',
      en: 'Okay. You\'re right. (checks the time) Let\'s set something and I\'ll stick to it.',
    },
    choices: [
      {
        id: 'c2_flat_repair',
        text: {
          he: 'לא רציתי להיות צודק. הפסקת לדבר איתי לפני דקה.',
          en: 'I wasn\'t trying to be right. You stopped talking to me a minute ago.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'c2_middle' },
      },
      {
        id: 'c2_flat_name',
        text: {
          he: 'עכשיו את מסכימה איתי כמו שאת מסכימה עם מנהל.',
          en: 'Now you\'re agreeing with me the way you agree with a manager.',
        },
        technique: 'reflection',
        next: { kind: 'node', id: 'c2_pattern' },
      },
      {
        id: 'c2_flat_accept',
        text: { he: 'בסדר. נקבע.', en: 'Fine. Let\'s set it.' },
        technique: 'commitment',
        next: { kind: 'node', id: 'c2_again' },
      },
    ],
  },

  /**
   * A step cut down until it no longer requires her to be certain.
   */
  c2_sized: {
    id: 'c2_sized',
    speaker: 'person',
    text: {
      he:
        'אני יכולה לשלוח את זה למיכל. היא עשתה את המעבר הזה לפני שנתיים. ' +
        'זה לא להגיש. זה רק שמישהי תקרא.',
      en:
        'I could send it to Michal. She made this move two years ago. ' +
        'It isn\'t applying. It\'s just someone reading it.',
    },
    choices: [
      {
        id: 'c2_sized_commit',
        text: {
          he: 'למיכל, עד יום חמישי. ובלי לכתוב מחדש לפני שאת שולחת.',
          en: 'To Michal, by Thursday. And without rewriting it before you send it.',
        },
        technique: 'commitment',
        next: { kind: 'endSession' },
        effects: [{ kind: 'flag', add: ['showed_someone'] }],
      },
      {
        id: 'c2_sized_challenge',
        text: {
          he: 'ואם מיכל תגיד שזה מצוין, את מגישה?',
          en: 'And if Michal says it\'s excellent, do you apply?',
        },
        technique: 'challenge',
        topic: 'beingFound',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 60,
          atLeast: 'c2_answer',
          below: 'c2_flat',
        },
      },
      {
        id: 'c2_sized_bound',
        text: {
          he: 'זה צעד טוב, ואני לא רוצה שנהפוך אותו לתוכנית.',
          en: 'That\'s a good step, and I don\'t want us to turn it into a plan.',
        },
        technique: 'boundary',
        next: { kind: 'endSession' },
        effects: [{ kind: 'flag', add: ['showed_someone'] }],
      },
    ],
  },

  c2_answer: {
    id: 'c2_answer',
    speaker: 'person',
    text: {
      he: '(צוחקת) לא. אני אשלח לעוד מישהי. (עוצרת) כן, אוקיי. הבנתי.',
      en: '(laughs) No. I\'ll send it to someone else. (stops) Yes, alright. I see it.',
    },
    choices: [
      {
        id: 'c2_answer_commit',
        text: {
          he: 'אז מיכל, ואז ההגשה. בלי קורא שלישי.',
          en: 'Michal, then the application. No third reader.',
        },
        technique: 'commitment',
        next: { kind: 'endSession' },
        effects: [{ kind: 'flag', add: ['showed_someone'] }],
      },
      {
        id: 'c2_answer_silence',
        text: { he: '(נותן לזה לשבת)', en: '(lets that sit)' },
        technique: 'silence',
        next: { kind: 'endSession' },
        effects: [{ kind: 'flag', add: ['showed_someone'] }],
      },
    ],
  },

  /**
   * The second plan, which is the first one with a different day on it.
   *
   * Reachable only when nothing was worked out, and it closes warmly, as
   * the first one did. The review screen is what says what happened here.
   */
  c2_again: {
    id: 'c2_again',
    speaker: 'person',
    text: {
      he: 'יום שני. (מקלידה) הפעם אני שמה גם תזכורת. תודה, זה עוזר לי.',
      en: 'Monday. (typing) I\'ll set a reminder this time as well. Thank you, this helps.',
    },
    choices: [
      {
        id: 'c2_again_accept',
        text: { he: 'אז בהצלחה.', en: 'Good luck, then.' },
        technique: 'boundary',
        next: { kind: 'endSession' },
        effects: [{ kind: 'flag', add: ['made_a_plan'] }],
      },
      {
        id: 'c2_again_last',
        /* Last exit, and it needs the alliance the hour did not build. */
        text: {
          he: 'דנה, זאת התזכורת השלישית. מה התזכורת אמורה להזכיר לך?',
          en: 'Dana, that\'s the third reminder. What is the reminder meant to remind you of?',
        },
        technique: 'challenge',
        requires: noFlag('took_a_step'),
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 55,
          atLeast: 'c2_pattern',
          below: 'c2_flat',
        },
      },
    ],
  },
};
