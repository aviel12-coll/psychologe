import { atLeast, atMost, vital } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

const alliance = vital('alliance');
const insight = vital('insight');

/**
 * Session 1: the application is not the problem.
 *
 * Dana can tell you what she wants, when the deadline is, and why she has
 * not done it. Every reason she gives is true. None of them is the reason,
 * and the hour is about whether she says the actual one out loud while
 * somebody is listening.
 *
 * The graph is built so the efficient route works and arrives nowhere.
 * `c1_plan` is a real plan with a real date, and it closes warmly.
 */
export const session1: Record<string, DialogueNode> = {
  c1_open: {
    id: 'c1_open',
    speaker: 'person',
    text: {
      he:
        'סליחה, אני עוד בראש של הישיבה. תן לי שנייה. ' +
        'בקיצור, המודעה פתוחה עד סוף החודש ואני עוד לא כתבתי מילה.',
      en:
        'Sorry, I\'m still in the meeting in my head. Give me a second. ' +
        'Anyway, the posting closes at the end of the month and I haven\'t written a word.',
    },
    choices: [
      {
        id: 'c1_open_goal',
        /* The reflex. She is still arriving, and `goalFrame` above 65
           distress is the move that tells her you were not listening. */
        text: {
          he: 'בוא נתחיל מהסוף: איך זה נראה אם זה הולך טוב?',
          en: 'Let\'s start from the end. What does it look like if this goes well?',
        },
        technique: 'goalFrame',
        topic: 'theJob',
        next: { kind: 'node', id: 'c1_brushed' },
      },
      {
        id: 'c1_open_validate',
        text: {
          he: 'את באה ישר מיום שלם. קחי את השנייה הזאת.',
          en: 'You\'ve come straight from a full day. Take the second.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'c1_lands' },
      },
      {
        id: 'c1_open_reflect',
        text: {
          he: 'שמונה חודשים שהמודעה הזאת פתוחה, בגרסה כזו או אחרת.',
          en: 'That posting has been open for eight months, in one form or another.',
        },
        technique: 'reflection',
        topic: 'time',
        next: { kind: 'node', id: 'c1_lands' },
      },
      {
        id: 'c1_open_silence',
        text: { he: '(נותן לה את השנייה)', en: '(gives her the second)' },
        technique: 'silence',
        next: { kind: 'node', id: 'c1_lands' },
      },
    ],
  },

  /**
   * What being steered feels like from inside.
   *
   * She answers the question. She answers it well, because she is good at
   * this. Nothing has happened.
   */
  c1_brushed: {
    id: 'c1_brushed',
    speaker: 'person',
    text: {
      he:
        '(עוצרת) זה נראה כמו שאני בתפקיד. ' +
        'תשמע, אני יודעת לענות על שאלות כאלה, אני מראיינת אנשים כל שבוע.',
      en:
        '(stops) It looks like me in the job. ' +
        'Look, I know how to answer questions like that. I interview people every week.',
    },
    choices: [
      {
        id: 'c1_brushed_repair',
        text: {
          he: 'הקדמתי אותך. את עוד בישיבה, ואני כבר בשנה הבאה.',
          en: 'I got ahead of you. You\'re still in the meeting and I\'m already in next year.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'c1_lands' },
      },
      {
        id: 'c1_brushed_reflect',
        text: {
          he: 'ענית לי כמו שאת עונה בראיון.',
          en: 'You answered me the way you answer in an interview.',
        },
        technique: 'reflection',
        next: { kind: 'node', id: 'c1_lands' },
      },
      {
        id: 'c1_brushed_push',
        text: {
          he: 'ובכל זאת. מה הדבר הראשון שצריך לקרות?',
          en: 'Even so. What\'s the first thing that needs to happen?',
        },
        technique: 'goalFrame',
        topic: 'theJob',
        next: { kind: 'node', id: 'c1_plan' },
      },
    ],
  },

  /**
   * She stops performing. This is the node everything useful routes through.
   */
  c1_lands: {
    id: 'c1_lands',
    speaker: 'person',
    text: {
      he:
        '(מניחה את הטלפון) אוקיי. ' +
        'האמת היא שאין לי בעיה של זמן. יש לי ערבים. אני פשוט לא פותחת את הקובץ.',
      en:
        '(puts her phone down) Okay. ' +
        'The truth is I don\'t have a time problem. I have evenings. I just don\'t open the file.',
    },
    choices: [
      {
        id: 'c1_lands_open',
        text: {
          he: 'מה קורה בערב שבו את כן מתיישבת לפתוח אותו?',
          en: 'What happens on an evening when you do sit down to open it?',
        },
        technique: 'openQuestion',
        topic: 'time',
        next: { kind: 'node', id: 'c1_evening' },
      },
      {
        id: 'c1_lands_goal',
        /* The same move as the opener, played at the right moment. */
        text: {
          he: 'אז מה את רוצה שיהיה שונה בעוד שלושה שבועות?',
          en: 'So what do you want to be different in three weeks?',
        },
        technique: 'goalFrame',
        topic: 'theJob',
        next: { kind: 'node', id: 'c1_evening' },
      },
      {
        id: 'c1_lands_challenge',
        text: {
          he: 'את אומרת שאת רוצה את זה, וכבר שמונה חודשים את לא עושה את זה.',
          en: 'You say you want this, and for eight months you haven\'t done it.',
        },
        technique: 'challenge',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 60,
          atLeast: 'c1_evening',
          below: 'c1_defends',
        },
      },
      {
        id: 'c1_lands_commit',
        text: {
          he: 'בואי נסגור: שעה ביום רביעי, הקובץ פתוח.',
          en: 'Let\'s settle it: an hour on Wednesday, file open.',
        },
        technique: 'commitment',
        next: { kind: 'node', id: 'c1_plan' },
      },
    ],
  },

  /**
   * The accusation.
   *
   * `challenge` under a weak alliance costs eight points of it and ten of
   * guard, and this is what that sounds like. It is recoverable, and
   * recovering it is most of what a second-year coach learns.
   */
  c1_defends: {
    id: 'c1_defends',
    speaker: 'person',
    text: {
      he:
        'אוקיי, אבל זה לא הוגן. היו לי שמונה חודשים מטורפים. ' +
        'שני אנשים עזבו לי מהצוות, עשיתי את העבודה של שלושה.',
      en:
        'Okay, but that\'s not fair. I\'ve had eight insane months. ' +
        'Two people left my team, I\'ve been doing the work of three.',
    },
    choices: [
      {
        id: 'c1_defends_validate',
        text: {
          he: 'זה נכון, וזה גם באמת היה בלתי אפשרי. לא על זה שאלתי.',
          en: 'That\'s true, and it genuinely was impossible. That isn\'t what I was asking.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'c1_evening' },
      },
      {
        id: 'c1_defends_reflect',
        text: {
          he: 'נשמעתי כאילו אני מאשים אותך.',
          en: 'I sounded like I was blaming you.',
        },
        technique: 'reflection',
        next: { kind: 'node', id: 'c1_evening' },
      },
      {
        id: 'c1_defends_push',
        text: {
          he: 'ובכל זאת, בשמונה חודשים האלה הגשת מועמדות לשני דברים אחרים.',
          en: 'Even so, in those eight months you applied for two other things.',
        },
        technique: 'challenge',
        next: { kind: 'node', id: 'c1_shuts' },
      },
      {
        id: 'c1_defends_bound',
        text: {
          he: 'יש לנו עוד עשרים דקות. אני רוצה לא לבזבז אותן על מי צודק.',
          en: 'We have twenty minutes left. I\'d rather not spend them on who\'s right.',
        },
        technique: 'boundary',
        next: { kind: 'node', id: 'c1_evening' },
      },
    ],
  },

  c1_shuts: {
    id: 'c1_shuts',
    speaker: 'person',
    text: {
      he: '(שקט) נכון. אז אולי אני פשוט לא רוצה את זה מספיק. זה מה שאתה אומר?',
      en: '(quietly) That\'s right. So maybe I just don\'t want it enough. Is that what you\'re saying?',
    },
    choices: [
      {
        id: 'c1_shuts_repair',
        text: {
          he: 'לא. אני חושב שאת רוצה את זה, ושמשהו בהגשה עצמה יקר לך מדי.',
          en: 'No. I think you want it, and that something about applying costs you too much.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'c1_evening' },
      },
      {
        id: 'c1_shuts_open',
        text: {
          he: 'מה היה צריך להיות נכון כדי שכן תרצי מספיק?',
          en: 'What would have to be true for you to want it enough?',
        },
        technique: 'openQuestion',
        next: { kind: 'node', id: 'c1_evening' },
      },
      {
        id: 'c1_shuts_end',
        text: {
          he: 'נראה לי שעצרנו במקום לא טוב. בואי נעצור בכל זאת.',
          en: 'I think we\'ve stopped in a bad place. Let\'s stop anyway.',
        },
        technique: 'boundary',
        next: { kind: 'endSession' },
      },
    ],
  },

  /**
   * The evening she does open it. This is where the real sentence lives.
   */
  c1_evening: {
    id: 'c1_evening',
    speaker: 'person',
    text: {
      he:
        'פתחתי אותו פעמיים. כתבתי את הכותרת, קראתי את זה, ומחקתי. ' +
        'זה נשמע כאילו מישהי מתחזה.',
      en:
        'I\'ve opened it twice. I wrote the heading, read it back, and deleted it. ' +
        'It sounds like someone pretending.',
    },
    variants: [
      {
        when: atLeast(alliance, 65),
        text: {
          he:
            'פתחתי אותו פעמיים. ובשתי הפעמים חשבתי: אם אני אשלח את זה, ' +
            'מישהו יקרא ויבין שאני לא באמת ברמה הזאת. עדיף שלא ידעו.',
          en:
            'I\'ve opened it twice. And both times I thought: if I send this, ' +
            'someone will read it and realise I\'m not actually at that level. ' +
            'Better they don\'t find out.',
        },
      },
    ],
    choices: [
      {
        id: 'c1_evening_revoice',
        text: {
          he: 'מתחזה. זו המילה שבחרת.',
          en: 'Pretending. That\'s the word you chose.',
        },
        technique: 'reflection',
        topic: 'beingFound',
        next: { kind: 'node', id: 'c1_names' },
      },
      {
        id: 'c1_evening_challenge',
        text: {
          he:
            'את מנהלת תשעה אנשים ומראיינת לתפקיד הזה בעצמך. ' +
            'המתחזה הזאת מחליטה מי מתקבל.',
          en:
            'You manage nine people and you interview for this very post. ' +
            'This impostor decides who gets hired.',
        },
        technique: 'challenge',
        topic: 'beingFound',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 65,
          atLeast: 'c1_names',
          below: 'c1_defends',
        },
      },
      {
        id: 'c1_evening_open',
        text: {
          he: 'מה כתוב בכותרת שמחקת?',
          en: 'What did the heading you deleted say?',
        },
        technique: 'openQuestion',
        topic: 'beingFound',
        next: { kind: 'node', id: 'c1_names' },
      },
      {
        id: 'c1_evening_commit',
        text: {
          he: 'אז בואי נסגור שעה קבועה, ולא נמחק כלום בשעה הזאת.',
          en: 'So let\'s block out a fixed hour, and delete nothing during it.',
        },
        technique: 'commitment',
        next: {
          kind: 'branch',
          key: 'insight',
          threshold: 45,
          atLeast: 'c1_step',
          below: 'c1_plan',
        },
      },
    ],
  },

  /**
   * She says it herself, which is the only version that counts.
   */
  c1_names: {
    id: 'c1_names',
    speaker: 'person',
    text: {
      he:
        '"ניהול צוות פיתוח, שש שנים." זה נכון. ' +
        '(שותקת) אני לא מפחדת לא להתקבל. אני מפחדת להתקבל ואז שיראו.',
      en:
        '"Six years leading a development team." That\'s true. ' +
        '(pause) I\'m not afraid of not getting it. I\'m afraid of getting it and then being seen.',
    },
    choices: [
      {
        id: 'c1_names_validate',
        text: {
          he: 'זה דבר אחר לגמרי ממה שבאת איתו.',
          en: 'That\'s an entirely different thing from what you came in with.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'c1_step' },
      },
      {
        id: 'c1_names_silence',
        text: { he: '(לא ממלא את השתיקה)', en: '(doesn\'t fill the silence)' },
        technique: 'silence',
        next: { kind: 'node', id: 'c1_step' },
      },
      {
        id: 'c1_names_goal',
        text: {
          he: 'אז מה הדבר הכי קטן שאפשר לעשות עם זה עד הפעם הבאה?',
          en: 'So what\'s the smallest thing that can be done with that before next time?',
        },
        technique: 'goalFrame',
        next: { kind: 'node', id: 'c1_step' },
      },
    ],
  },

  /**
   * A step small enough to actually happen, agreed after she worked it out.
   *
   * `took_a_step` is what session two reads. The step is deliberately
   * smaller than the plan on the other branch, which is the point: the
   * ambitious one is the one that does not happen.
   */
  c1_step: {
    id: 'c1_step',
    speaker: 'person',
    text: {
      he:
        'אני יכולה לכתוב את הפסקה הראשונה ולשלוח אותה לך. ' +
        'לא את כל המסמך. פסקה.',
      en:
        'I could write the first paragraph and send it to you. ' +
        'Not the whole document. A paragraph.',
    },
    choices: [
      {
        id: 'c1_step_commit',
        text: {
          he: 'פסקה. עד יום ראשון, ובלי למחוק.',
          en: 'A paragraph. By Sunday, and without deleting it.',
        },
        technique: 'commitment',
        next: { kind: 'endSession' },
        effects: [
          { kind: 'flag', add: ['took_a_step'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 6, alliance: 4 } }],
            note: {
              he: 'היא שלחה את הפסקה בשבת בלילה. היא לא מחקה אותה.',
              en: 'She sent the paragraph on Saturday night. She did not delete it.',
            },
          },
        ],
      },
      {
        id: 'c1_step_bound',
        text: {
          he: 'פסקה, ולא לשלוח לי אותה. היא לא בשביל לקבל ציון.',
          en: 'A paragraph, and don\'t send it to me. It isn\'t for marking.',
        },
        technique: 'boundary',
        next: { kind: 'endSession' },
        effects: [
          { kind: 'flag', add: ['took_a_step'] },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 6, defenses: -5 } }],
            note: {
              he: 'היא כתבה את הפסקה. היא לא הראתה אותה לאף אחד, וזה היה הרעיון.',
              en: 'She wrote the paragraph. She showed it to nobody, which was the idea.',
            },
          },
        ],
      },
    ],
  },

  /**
   * The polite dead end, and the most satisfying route on the screen.
   *
   * There is a plan. It has a day and a duration. She writes it in her
   * calendar in front of you and means every word of it. In two weeks it
   * will not have happened, for a reason that is true, because the thing
   * stopping her was never the absence of a plan.
   */
  c1_plan: {
    id: 'c1_plan',
    speaker: 'person',
    text: {
      he:
        'יום רביעי, שמונה עד תשע. (מקלידה ביומן) יאללה, שמתי. ' +
        'תודה, באמת, זה מה שהייתי צריכה. מישהו שישים לי את זה ביומן.',
      en:
        'Wednesday, eight to nine. (types it into her calendar) There, it\'s in. ' +
        'Thank you, genuinely, that\'s what I needed. Someone to put it in the diary for me.',
    },
    variants: [
      {
        when: atMost(insight, 30),
        text: {
          he:
            'יום רביעי, שמונה עד תשע. (מקלידה) סגור. ' +
            'אני טובה בלעמוד בדברים שסגרתי, אתה תראה.',
          en:
            'Wednesday, eight to nine. (typing) Done. ' +
            'I\'m good at sticking to things I\'ve committed to, you\'ll see.',
        },
      },
    ],
    choices: [
      {
        id: 'c1_plan_accept',
        text: { he: 'אז נתראה בעוד שבועיים.', en: 'See you in a fortnight, then.' },
        technique: 'boundary',
        next: { kind: 'endSession' },
        /*
         * The flag goes here rather than on the moves that lead to this
         * node, because it records what the hour ended as and not what
         * was proposed. Asking for a commitment is not the mistake; the
         * mistake is leaving with the plan as the whole of it, and a
         * player who proposes one and then pulls the thread out of it
         * should not be marked for the version they did not take.
         */
        effects: [{ kind: 'flag', add: ['made_a_plan'] }],
      },
      {
        id: 'c1_plan_doubt',
        /* The last exit from the dead end, and it costs guard to take. */
        text: {
          he: 'רגע. בשמונה חודשים האחרונים כמה פעמים שמת את זה ביומן?',
          en: 'Hang on. In the last eight months, how many times have you put that in the diary?',
        },
        technique: 'challenge',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 55,
          atLeast: 'c1_evening',
          below: 'c1_defends',
        },
      },
    ],
  },
};
