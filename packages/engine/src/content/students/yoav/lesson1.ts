import { atLeast, atMost, vital } from '../../../engine/conditions';

const alliance = vital('alliance');
import type { DialogueNode } from '../../../engine/types';

/**
 * Lesson 1: the mistake is not the mistake.
 *
 * Yoav subtracts the exponents when he divides, and he also adds them when
 * he adds. Both of those are the same belief: that the rules are arbitrary
 * and the job is to remember which one goes where. A teacher who corrects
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
    text: 'אמרת שנשאר רגע. אם זה בגלל המבחן, אני כבר יודע. פישלתי.',
    choices: [
      {
        id: 'l1_open_reflect',
        text: 'לא ביקשתי שתישאר בגלל הציון.',
        technique: 'reflection',
        next: { kind: 'node', id: 'l1_why' },
      },
      {
        id: 'l1_open_elicit',
        text: 'תראה לי את שאלה ארבע. לא את התשובה, את מה שעשית.',
        technique: 'elicit',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_shows' },
      },
      {
        id: 'l1_open_fix',
        text: 'כשמחלקים חזקות מחסרים את המעריכים. תכתוב את זה.',
        technique: 'scaffold',
        next: { kind: 'node', id: 'l1_fixed' },
        effects: [{ kind: 'flag', add: ['told_the_rule'] }],
      },
      {
        id: 'l1_open_silence',
        text: '(לא ממהר לענות)',
        technique: 'silence',
        next: { kind: 'node', id: 'l1_why' },
      },
    ],
  },

  l1_why: {
    id: 'l1_why',
    speaker: 'person',
    text: 'אז מה כן? אני אחזור על החומר בבית, באמת.',
    choices: [
      {
        id: 'l1_why_elicit',
        text: 'אני רוצה לראות איך אתה חושב, לא כמה אתה זוכר.',
        technique: 'elicit',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_shows' },
      },
      {
        id: 'l1_why_validate',
        text: 'מבחן שאתה יוצא ממנו בטוח שידעת, וחוזר עם 54, זה מרגיז.',
        technique: 'validation',
        next: { kind: 'node', id: 'l1_shows' },
      },
      {
        id: 'l1_why_open',
        text: 'מה קרה שם, לדעתך?',
        technique: 'openQuestion',
        next: { kind: 'node', id: 'l1_dunno' },
      },
    ],
  },

  l1_dunno: {
    id: 'l1_dunno',
    speaker: 'person',
    text: 'לא יודע. התבלבלתי בכללים.',
    choices: [
      {
        id: 'l1_dunno_probe',
        text: 'איזה כלל רצית להשתמש בו שם?',
        technique: 'probeReasoning',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_shows' },
      },
      {
        id: 'l1_dunno_revoice',
        text: 'אתה אומר "הכללים" כאילו הם רשימה שצריך לזכור.',
        technique: 'revoice',
        topic: 'rules',
        next: { kind: 'node', id: 'l1_rules' },
      },
      {
        id: 'l1_dunno_fix',
        text: 'יש שלושה כללים. בוא נכתוב אותם ונתלה לך בקלסר.',
        technique: 'scaffold',
        next: { kind: 'node', id: 'l1_fixed' },
        effects: [{ kind: 'flag', add: ['told_the_rule'] }],
      },
    ],
  },

  l1_shows: {
    id: 'l1_shows',
    speaker: 'person',
    text: '(מושך את הדף) פה. חילקתי, אז חיברתי את המעריכים. לא? זה מה שעשינו בשיעור שעבר.',
    variants: [
      {
        when: atMost(alliance, 30),
        text: '(מזיז את הדף אליך בלי להסתכל) פה. מה שלא עשיתי נכון.',
      },
    ],
    choices: [
      {
        id: 'l1_shows_probe',
        text: 'למה חיברת דווקא? מה בסימן אמר לך לחבר?',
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
        text: 'אז יש לך כלל: כשהתרגיל מתארך, המעריכים מתחברים.',
        technique: 'revoice',
        topic: 'rules',
        next: { kind: 'node', id: 'l1_rules' },
      },
      {
        id: 'l1_shows_check',
        text: 'תסביר לי את זה כאילו אני לא למדתי את זה מעולם.',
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
        text: 'מחסרים. כשמחלקים, מחסרים.',
        technique: 'scaffold',
        next: { kind: 'node', id: 'l1_fixed' },
        effects: [{ kind: 'flag', add: ['told_the_rule'] }],
      },
    ],
  },

  l1_guards: {
    id: 'l1_guards',
    speaker: 'person',
    text: 'אני לא יודע למה. פשוט כתבתי. אפשר שתגיד לי מה נכון ונגמור?',
    choices: [
      {
        id: 'l1_guards_validate',
        text: 'השאלה שלי נשמעה כמו מבחן נוסף. היא לא.',
        technique: 'validation',
        next: { kind: 'node', id: 'l1_thinks' },
      },
      {
        id: 'l1_guards_reflect',
        text: 'אתה רוצה לצאת מכאן עם תשובה, לא עם עוד שאלה.',
        technique: 'reflection',
        next: { kind: 'node', id: 'l1_thinks' },
      },
      {
        id: 'l1_guards_push',
        text: 'אני לא אגיד לך. תחשוב.',
        technique: 'probeReasoning',
        next: { kind: 'node', id: 'l1_shuts' },
      },
      {
        id: 'l1_guards_fix',
        text: 'מחסרים. בסדר, מחסרים.',
        technique: 'scaffold',
        next: { kind: 'node', id: 'l1_fixed' },
        effects: [{ kind: 'flag', add: ['told_the_rule'] }],
      },
    ],
  },

  l1_shuts: {
    id: 'l1_shuts',
    speaker: 'person',
    text: 'אוקיי. (מסתכל בדף) אני לא יודע.',
    choices: [
      {
        id: 'l1_shuts_repair',
        text: 'לחצתי. בוא ננסה אחרת: מה כן בטוח לך בתרגיל הזה?',
        technique: 'validation',
        next: { kind: 'node', id: 'l1_thinks' },
      },
      {
        id: 'l1_shuts_scaffold',
        text: 'אז בוא נכתוב את זה בלי קיצורים. שתיים בחזקת חמש, מה זה בעצם?',
        technique: 'scaffold',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_thinks' },
      },
      {
        id: 'l1_shuts_end',
        text: 'נראה לי שלהיום זה מספיק.',
        technique: 'boundary',
        next: { kind: 'endSession' },
      },
    ],
  },

  l1_thinks: {
    id: 'l1_thinks',
    speaker: 'person',
    text: 'כי… כשכופלים מחברים. אז חשבתי שגם פה מחברים, כי זה גם כזה.',
    choices: [
      {
        id: 'l1_thinks_revoice',
        text: 'כלומר: שני התרגילים נראו לך מאותה משפחה, אז נתת להם אותו כלל.',
        technique: 'revoice',
        topic: 'rules',
        next: { kind: 'node', id: 'l1_rules' },
      },
      {
        id: 'l1_thinks_scaffold',
        text: 'תכתוב לי את שתיים בחזקת חמש בלי חזקה. פשוט כפל.',
        technique: 'scaffold',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_opens' },
      },
      {
        id: 'l1_thinks_check',
        text: 'ואם אני אשים שם מינוס במקום חילוק, מה יקרה?',
        technique: 'checkUnderstanding',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_opens' },
      },
    ],
  },

  l1_rules: {
    id: 'l1_rules',
    speaker: 'person',
    text: 'אז מה, אני אמור להמציא לבד? יש כללים. למדתי אותם.',
    variants: [
      {
        when: atLeast(alliance, 60),
        text: '(שקט) כן. אני אף פעם לא יודע למה כלל עובד. אני רק יודע מתי להשתמש בו. זה בסדר?',
      },
    ],
    choices: [
      {
        id: 'l1_rules_validate',
        text: 'ללמוד אותם זה לא הדבר הלא נכון. זה פשוט חצי.',
        technique: 'validation',
        next: { kind: 'node', id: 'l1_opens' },
      },
      {
        id: 'l1_rules_scaffold',
        text: 'תכתוב לי את שתיים בחזקת חמש בלי חזקה, ואני אראה לך מאיפה הכלל בא.',
        technique: 'scaffold',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_opens' },
      },
      {
        id: 'l1_rules_open',
        text: 'מה היה קורה אם היית שוכח את כולם מחר בבוקר?',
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

  l1_opens: {
    id: 'l1_opens',
    speaker: 'person',
    text: '(כותב) שתיים כפול שתיים כפול… רגע. אם אני מחלק אז אני פשוט מוחק זוגות. אז זה מינוס.',
    choices: [
      {
        id: 'l1_opens_check',
        text: 'תגיד לי את זה שוב, במילים שלך, ואני אשתוק.',
        technique: 'checkUnderstanding',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_close' },
      },
      {
        id: 'l1_opens_revoice',
        text: 'זה לא כלל שזכרת. זה משהו שראית.',
        technique: 'revoice',
        topic: 'rules',
        next: { kind: 'node', id: 'l1_close' },
      },
      {
        id: 'l1_opens_praise',
        text: 'יפה. בדיוק. אז נתראה מחר.',
        technique: 'boundary',
        next: { kind: 'endSession' },
      },
    ],
  },

  l1_close: {
    id: 'l1_close',
    speaker: 'person',
    text: 'אוקיי. (אוסף את הדף, לא מקמט אותו) אפשר להראות לך את שאלה שש מחר?',
    choices: [
      {
        id: 'l1_close_yes',
        text: 'תביא. אני פה בהפסקה הגדולה.',
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 'l1_close_bound',
        text: 'מחר יש לי שמירה. יום רביעי, ותביא גם את שבע.',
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
    text: '(כותב) מחסרים. אוקיי. תודה. אז אני אלמד את זה.',
    choices: [
      {
        id: 'l1_fixed_check',
        text: 'רגע לפני שאתה הולך: למה מחסרים?',
        technique: 'checkUnderstanding',
        topic: 'exponents',
        next: { kind: 'node', id: 'l1_dunno' },
      },
      {
        id: 'l1_fixed_go',
        text: 'בכיף. לך, תתפוס את ההסעה.',
        technique: 'boundary',
        next: { kind: 'endSession' },
      },
    ],
  },
};
