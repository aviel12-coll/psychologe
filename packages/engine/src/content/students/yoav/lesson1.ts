import { atLeast, atMost, vital } from '../../../engine/conditions';

const alliance = vital('alliance');
import type { DialogueNode } from '../../../engine/types';

/**
 * Lesson 1: the mistake is not the mistake.
 *
 * Yoav adds the exponents when he divides, because adding them is what you
 * do when you multiply and the two problems look alike to him. Underneath
 * that is one belief: that the rules are arbitrary and the job is to
 * remember which one goes where. A teacher who corrects
 * the arithmetic fixes today's exercise. A teacher who gets him to say the
 * belief out loud gets the rest of the year.
 *
 * The node graph is built so the correcting route works, visibly, and
 * arrives nowhere: `l1_fixed` is a dead end that closes politely.
 */
export const lesson1: Record<string, DialogueNode> = {
  l1_open: {
    id: 'l1_open',
    speaker: 'person',
    text: {
      he: 'אמרת שנשאר רגע. אם זה בגלל המבחן, אני כבר יודע. פישלתי.',
      en: 'You said to stay a minute. If it\'s about the test, I already know. I messed it up.',
    },
    choices: [
      {
        id: 'l1_open_reflect',
        text: {
          he: 'לא ביקשתי שתישאר בגלל הציון.',
          en: 'I didn\'t keep you back because of the mark.',
        },
        technique: 'reflection',
        next: { kind: 'node', id: 'l1_why' },
      },
      {
        id: 'l1_open_elicit',
        text: {
          he: 'תראה לי את שאלה ארבע. לא את התשובה, את מה שעשית.',
          en: 'Show me question four. Not the answer, what you did.',
        },
        technique: 'elicit',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_shows' },
      },
      {
        id: 'l1_open_fix',
        text: {
          he: 'כשמחלקים חזקות מחסרים את המעריכים. תכתוב את זה.',
          en: 'When you divide powers you subtract the exponents. Write that down.',
        },
        technique: 'scaffold',
        next: { kind: 'node', id: 'l1_fixed' },
        effects: [{ kind: 'flag', add: ['told_the_rule'] }],
      },
      {
        id: 'l1_open_silence',
        text: { he: '(לא ממהר לענות)', en: '(in no hurry to answer)' },
        technique: 'silence',
        next: { kind: 'node', id: 'l1_why' },
      },
    ],
  },

  l1_why: {
    id: 'l1_why',
    speaker: 'person',
    text: {
      he: 'אז מה כן? אני אחזור על החומר בבית, באמת.',
      en: 'So what is it, then? I\'ll go over it all again at home, honestly.',
    },
    choices: [
      {
        id: 'l1_why_elicit',
        text: {
          he: 'אני רוצה לראות איך אתה חושב, לא כמה אתה זוכר.',
          en: 'I want to see how you think, not how much you remember.',
        },
        technique: 'elicit',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_shows' },
      },
      {
        id: 'l1_why_validate',
        text: {
          he: 'מבחן שאתה יוצא ממנו בטוח שידעת, וחוזר עם 54, זה מרגיז.',
          en: 'You walk out of a test certain you knew it, and it comes back a 54. That\'s infuriating.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'l1_shows' },
      },
      {
        id: 'l1_why_open',
        text: { he: 'מה קרה שם, לדעתך?', en: 'What happened there, do you think?' },
        technique: 'openQuestion',
        next: { kind: 'node', id: 'l1_dunno' },
      },
    ],
  },

  l1_dunno: {
    id: 'l1_dunno',
    speaker: 'person',
    text: {
      he: 'לא יודע. התבלבלתי בכללים.',
      en: 'Dunno. I got the rules mixed up.',
    },
    choices: [
      {
        id: 'l1_dunno_probe',
        text: {
          he: 'איזה כלל רצית להשתמש בו שם?',
          en: 'Which rule were you trying to use there?',
        },
        technique: 'probeReasoning',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_shows' },
      },
      {
        id: 'l1_dunno_revoice',
        text: {
          he: 'אתה אומר "הכללים" כאילו הם רשימה שצריך לזכור.',
          en: 'You say "the rules" as if they were a list you have to memorise.',
        },
        technique: 'revoice',
        topic: 'rules',
        next: { kind: 'node', id: 'l1_rules' },
      },
      {
        id: 'l1_dunno_fix',
        text: {
          he: 'יש שלושה כללים. בוא נכתוב אותם ונתלה לך בקלסר.',
          en: 'There are three rules. Let\'s write them out and put them in the front of your folder.',
        },
        technique: 'scaffold',
        next: { kind: 'node', id: 'l1_fixed' },
        effects: [{ kind: 'flag', add: ['told_the_rule'] }],
      },
    ],
  },

  l1_shows: {
    id: 'l1_shows',
    speaker: 'person',
    text: {
      he: '(מושך את הדף) פה. חילקתי, אז חיברתי את המעריכים. לא? זה מה שעשינו בשיעור שעבר.',
      en: '(pulls the sheet over) Here. I was dividing, so I added the exponents. No? That\'s what we did last lesson.',
    },
    variants: [
      {
        when: atMost(alliance, 30),
        text: {
          he: '(מזיז את הדף אליך בלי להסתכל) פה. מה שלא עשיתי נכון.',
          en: '(slides the sheet over to you without looking) Here. The bit I didn\'t do right.',
        },
      },
    ],
    choices: [
      {
        id: 'l1_shows_probe',
        text: {
          he: 'למה חיברת דווקא? מה בסימן אמר לך לחבר?',
          en: 'Why add, though? What was it about the sign that told you to add?',
        },
        technique: 'probeReasoning',
        topic: 'exponents',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 50,
          atLeast: 'l1_thinks',
          below: 'l1_guards',
        },
      },
      {
        id: 'l1_shows_revoice',
        text: {
          he: 'אז יש לך כלל: כשהתרגיל מתארך, המעריכים מתחברים.',
          en: 'So you have a rule: when the problem gets longer, the exponents get added.',
        },
        technique: 'revoice',
        topic: 'rules',
        next: { kind: 'node', id: 'l1_rules' },
      },
      {
        id: 'l1_shows_check',
        text: {
          he: 'תסביר לי את זה כאילו אני לא למדתי את זה מעולם.',
          en: 'Explain it to me as if I had never learnt it.',
        },
        technique: 'checkUnderstanding',
        topic: 'exponents',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 45,
          atLeast: 'l1_thinks',
          below: 'l1_guards',
        },
      },
      {
        id: 'l1_shows_fix',
        text: {
          he: 'מחסרים. כשמחלקים, מחסרים.',
          en: 'You subtract. When you divide, you subtract.',
        },
        technique: 'scaffold',
        next: { kind: 'node', id: 'l1_fixed' },
        effects: [{ kind: 'flag', add: ['told_the_rule'] }],
      },
    ],
  },

  l1_guards: {
    id: 'l1_guards',
    speaker: 'person',
    text: {
      he: 'אני לא יודע למה. פשוט כתבתי. אפשר שתגיד לי מה נכון ונגמור?',
      en: 'I don\'t know why. I just wrote it. Can you just tell me what\'s right and we\'re done?',
    },
    choices: [
      {
        id: 'l1_guards_validate',
        text: {
          he: 'השאלה שלי נשמעה כמו מבחן נוסף. היא לא.',
          en: 'That question of mine sounded like another test. It isn\'t one.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'l1_thinks' },
      },
      {
        id: 'l1_guards_reflect',
        text: {
          he: 'אתה רוצה לצאת מכאן עם תשובה, לא עם עוד שאלה.',
          en: 'You want to leave here with an answer, not with another question.',
        },
        technique: 'reflection',
        next: { kind: 'node', id: 'l1_thinks' },
      },
      {
        id: 'l1_guards_push',
        text: { he: 'אני לא אגיד לך. תחשוב.', en: 'I\'m not going to tell you. Think.' },
        technique: 'probeReasoning',
        next: { kind: 'node', id: 'l1_shuts' },
      },
      {
        id: 'l1_guards_fix',
        text: { he: 'מחסרים. בסדר, מחסרים.', en: 'You subtract. Fine, you subtract.' },
        technique: 'scaffold',
        next: { kind: 'node', id: 'l1_fixed' },
        effects: [{ kind: 'flag', add: ['told_the_rule'] }],
      },
    ],
  },

  l1_shuts: {
    id: 'l1_shuts',
    speaker: 'person',
    text: {
      he: 'אוקיי. (מסתכל בדף) אני לא יודע.',
      en: 'Okay. (looks at the sheet) I don\'t know.',
    },
    choices: [
      {
        id: 'l1_shuts_repair',
        text: {
          he: 'לחצתי. בוא ננסה אחרת: מה כן בטוח לך בתרגיל הזה?',
          en: 'I pushed too hard. Let\'s try it another way: what are you sure of in this problem?',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'l1_thinks' },
      },
      {
        id: 'l1_shuts_scaffold',
        text: {
          he: 'אז בוא נכתוב את זה בלי קיצורים. שתיים בחזקת חמש, מה זה בעצם?',
          en: 'Then let\'s write it out with no shortcuts. Two to the fifth, what is that actually?',
        },
        technique: 'scaffold',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_thinks' },
      },
      {
        id: 'l1_shuts_end',
        text: { he: 'נראה לי שלהיום זה מספיק.', en: 'I think that\'s enough for today.' },
        technique: 'boundary',
        next: { kind: 'endSession' },
      },
    ],
  },

  l1_thinks: {
    id: 'l1_thinks',
    speaker: 'person',
    text: {
      he: 'כי… כשכופלים מחברים. אז חשבתי שגם פה מחברים, כי זה גם כזה.',
      en: 'Because… when you multiply you add them. So I thought you add them here too, because it\'s the same kind of thing.',
    },
    choices: [
      {
        id: 'l1_thinks_revoice',
        text: {
          he: 'כלומר: שני התרגילים נראו לך מאותה משפחה, אז נתת להם אותו כלל.',
          en: 'So: the two problems looked to you like the same family, so you gave them the same rule.',
        },
        technique: 'revoice',
        topic: 'rules',
        next: { kind: 'node', id: 'l1_rules' },
      },
      {
        id: 'l1_thinks_scaffold',
        text: {
          he: 'תכתוב לי את שתיים בחזקת חמש בלי חזקה. פשוט כפל.',
          en: 'Write out two to the fifth for me without the power. Just multiplication.',
        },
        technique: 'scaffold',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_opens' },
      },
      {
        id: 'l1_thinks_check',
        text: {
          he: 'ואם אני אשים שם מינוס במקום חילוק, מה יקרה?',
          en: 'And if I put a minus sign there instead of the division sign, what happens?',
        },
        technique: 'checkUnderstanding',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_opens' },
      },
    ],
  },

  l1_rules: {
    id: 'l1_rules',
    speaker: 'person',
    text: {
      he: 'אז מה, אני אמור להמציא לבד? יש כללים. למדתי אותם.',
      en: 'So what, am I meant to work it out on my own? There are rules. I learnt them.',
    },
    variants: [
      {
        when: atLeast(alliance, 60),
        text: {
          he: '(שקט) כן. אני אף פעם לא יודע למה כלל עובד. אני רק יודע מתי להשתמש בו. זה בסדר?',
          en: '(quietly) Yeah. I never know why a rule works. I only know when to use it. Is that alright?',
        },
      },
    ],
    choices: [
      {
        id: 'l1_rules_validate',
        text: {
          he: 'ללמוד אותם זה לא הדבר הלא נכון. זה פשוט חצי.',
          en: 'Learning them isn\'t the wrong thing to do. It\'s just half of it.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'l1_opens' },
      },
      {
        id: 'l1_rules_scaffold',
        text: {
          he: 'תכתוב לי את שתיים בחזקת חמש בלי חזקה, ואני אראה לך מאיפה הכלל בא.',
          en: 'Write out two to the fifth for me without the power, and I\'ll show you where the rule comes from.',
        },
        technique: 'scaffold',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_opens' },
      },
      {
        id: 'l1_rules_open',
        text: {
          he: 'מה היה קורה אם היית שוכח את כולם מחר בבוקר?',
          en: 'What would happen if you forgot the lot of them tomorrow morning?',
        },
        technique: 'openQuestion',
        next: {
          kind: 'branch',
          key: 'defenses',
          threshold: 60,
          atLeast: 'l1_shuts',
          below: 'l1_opens',
        },
      },
    ],
  },

  /**
   * He sees it.
   *
   * The moment the lesson exists for, and until the balance pass it was
   * worth exactly as much as any other turn: `npm run bestline` put the
   * best possible line through a loop between `l1_rules` and `l1_thinks`
   * that never arrived here at all, and the ceiling on understanding came
   * out below what counts as having understood. A breakthrough the
   * optimiser routes around is not a breakthrough.
   *
   * So the two choices that consolidate it carry content effects on top
   * of their technique. Not for arriving: for what is done with it.
   * Having him say it back is the only evidence that it is his, and
   * naming it as something he saw rather than remembered is the belief
   * the whole hour is about. Taking the third choice ends the lesson on
   * your sentence instead of his, and is worth the technique alone.
   */
  l1_opens: {
    id: 'l1_opens',
    speaker: 'person',
    text: {
      he: '(כותב) שתיים כפול שתיים כפול… רגע. אם אני מחלק אז אני פשוט מוחק זוגות. אז זה מינוס.',
      en: '(writing) Two times two times… hang on. If I\'m dividing then I\'m just cancelling pairs. So it\'s a minus.',
    },
    choices: [
      {
        id: 'l1_opens_check',
        text: {
          he: 'תגיד לי את זה שוב, במילים שלך, ואני אשתוק.',
          en: 'Say that again, in your own words, and I\'ll keep quiet.',
        },
        technique: 'checkUnderstanding',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_close' },
        effects: [{ kind: 'vitals', delta: { insight: 10, alliance: 3 } }],
      },
      {
        id: 'l1_opens_revoice',
        text: {
          he: 'זה לא כלל שזכרת. זה משהו שראית.',
          en: 'That isn\'t a rule you remembered. That\'s something you saw.',
        },
        technique: 'revoice',
        topic: 'rules',
        next: { kind: 'node', id: 'l1_close' },
        effects: [{ kind: 'vitals', delta: { insight: 8, defenses: -6 } }],
      },
      {
        id: 'l1_opens_praise',
        text: { he: 'יפה. בדיוק. אז נתראה מחר.', en: 'Good. Exactly. See you tomorrow, then.' },
        technique: 'boundary',
        next: { kind: 'endSession' },
      },
    ],
  },

  l1_close: {
    id: 'l1_close',
    speaker: 'person',
    text: {
      he: 'אוקיי. (אוסף את הדף, לא מקמט אותו) אפשר להראות לך את שאלה שש מחר?',
      en: 'Okay. (gathers up the sheet, doesn\'t crumple it) Can I show you question six tomorrow?',
    },
    choices: [
      {
        id: 'l1_close_yes',
        text: {
          he: 'תביא. אני פה בהפסקה הגדולה.',
          en: 'Bring it. I\'m here at the long break.',
        },
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 'l1_close_bound',
        text: {
          he: 'מחר יש לי שמירה. יום רביעי, ותביא גם את שבע.',
          en: 'I\'m on duty tomorrow. Wednesday, and bring question seven as well.',
        },
        technique: 'boundary',
        next: { kind: 'endSession' },
      },
    ],
  },

  /**
   * The polite dead end.
   *
   * Everything here works: he writes the rule down, he says thank you, the
   * exercise comes out right tomorrow. Nothing moved, because what was
   * wrong was never the rule. The review screen is what says so, and the
   * `told_the_rule` flag is what it reads.
   */
  l1_fixed: {
    id: 'l1_fixed',
    speaker: 'person',
    text: {
      he: '(כותב) מחסרים. אוקיי. תודה. אז אני אלמד את זה.',
      en: '(writing) You subtract. Okay. Thanks. I\'ll learn it, then.',
    },
    choices: [
      {
        id: 'l1_fixed_check',
        text: {
          he: 'רגע לפני שאתה הולך: למה מחסרים?',
          en: 'One thing before you go: why do you subtract?',
        },
        technique: 'checkUnderstanding',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_dunno' },
      },
      {
        id: 'l1_fixed_go',
        text: { he: 'בכיף. לך, תתפוס את ההסעה.', en: 'No problem. Go on, catch your bus.' },
        technique: 'boundary',
        next: { kind: 'endSession' },
      },
    ],
  },
};
