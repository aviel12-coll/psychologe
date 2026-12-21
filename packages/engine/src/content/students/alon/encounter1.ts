import { all, hasFlag, noFlag } from '../../../engine/conditions';
import type { DialogueNode, Effect } from '../../../engine/types';

const flags = (...add: string[]): Effect => ({ kind: 'flag', add });

/**
 * Encounter 1: the classroom, twenty-eight witnesses.
 *
 * Every move here is public, and that is the whole design of the scene. The
 * teacher has two real needs that pull against each other: the lesson has to
 * keep running for twenty-seven other students, and Alon has to come out of
 * the moment without losing face in front of the only audience he cares
 * about. Stopping everything to process feelings fails the first need, and a
 * public put-down fails the second, so neither extreme is the safe button.
 *
 * The trigger is reading aloud. Calling on him to read, by any route, is
 * what produces the joke: the joke is how he gets out of being seen
 * stumbling. A player who notices the long look at the page before the
 * joke has noticed the thing the whole case is about.
 *
 * `testing_limits` is set the moment he performs for the class, because that
 * is exactly what he is doing, and the engine already rewards a calm
 * boundary under that flag. It is cleared at the start of encounter 2,
 * where nobody is watching and there is nothing to test.
 */
export const encounter1: Record<string, DialogueNode> = {
  e1_open: {
    id: 'e1_open',
    speaker: 'narration',
    text:
      'עשר דקות לתוך השיעור. הכיתה קוראת בתורות את "הצעיף הוורוד". אלון בשורה האחרונה, ' +
      'ליד עידו, הראש על הזרוע והטלפון מתחת לשולחן. התור מתקרב אליו: עוד שני תלמידים.',
    choices: [
      {
        id: 'e1_open_call',
        text: 'אלון, הפסקה הבאה שלך. מהשורה העליונה בעמוד.',
        technique: 'openQuestion',
        topic: 'reading',
        effects: [flags('asked_to_read', 'testing_limits')],
        next: { kind: 'node', id: 'e1_remark' },
      },
      {
        id: 'e1_open_phone',
        text: 'אלון, הטלפון. עכשיו, על השולחן שלי, מול כולם.',
        technique: 'confrontation',
        topic: 'authority',
        effects: [flags('public_callout', 'testing_limits')],
        next: { kind: 'node', id: 'e1_remark' },
      },
      {
        id: 'e1_open_proximity',
        text: '(ממשיך להסביר, ותוך כדי עובר לאט בין השורות ונעצר ליד השולחן שלו)',
        technique: 'boundary',
        effects: [flags('used_proximity', 'private_first')],
        next: { kind: 'node', id: 'e1_proximity' },
      },
      {
        id: 'e1_open_skip',
        text: 'עידו, תמשיך אתה בבקשה.',
        technique: 'silence',
        effects: [flags('avoided')],
        next: { kind: 'node', id: 'e1_drift' },
      },
    ],
  },

  e1_proximity: {
    id: 'e1_proximity',
    speaker: 'narration',
    text:
      'אתה עומד ליד השולחן שלו וממשיך להסביר כאילו כלום. הטלפון נעלם לכיס בלי שהוא מרים את ' +
      'הראש. עידו מרפק אותו. התור לקרוא מגיע אליו בעוד תלמיד אחד, והוא מסתכל על הדף ארוכה מדי.',
    choices: [
      {
        id: 'e1_prox_whisper',
        text: '(בשקט, רק לו) הפעם אני מדלג עליך. אבל אחרי השיעור אני רוצה דקה איתך.',
        technique: 'validation',
        topic: 'reading',
        effects: [flags('skipped_privately', 'asked_to_stay', 'noticed_reading')],
        next: { kind: 'node', id: 'e1_bell' },
      },
      {
        id: 'e1_prox_call',
        text: 'אלון, אתה ממשיך מכאן.',
        technique: 'openQuestion',
        topic: 'reading',
        effects: [flags('asked_to_read', 'testing_limits')],
        next: { kind: 'node', id: 'e1_remark' },
      },
      {
        id: 'e1_prox_note',
        text: '(מניח על השולחן שלו פתק: "הכל בסדר? תישאר רגע אחרי הצלצול") וחוזר ללוח',
        technique: 'reflection',
        effects: [flags('note_left', 'asked_to_stay')],
        next: { kind: 'node', id: 'e1_note' },
      },
    ],
  },

  e1_note: {
    id: 'e1_note',
    speaker: 'patient',
    text: '(קורא את הפתק, מקמט אותו לכדור קטן. אחרי רגע מהנהן, בלי להסתכל עליך.)',
    choices: [
      {
        id: 'e1_note_continue',
        text: '(ממשיך בשיעור כרגיל, בלי להסתכל לכיוון שלו)',
        technique: 'silence',
        next: { kind: 'node', id: 'e1_bell' },
      },
      {
        id: 'e1_note_skip',
        text: '(כשהתור מגיע אליו, עובר בטבעיות לעידו) עידו, בבקשה.',
        technique: 'validation',
        topic: 'reading',
        effects: [flags('skipped_privately', 'noticed_reading')],
        next: { kind: 'node', id: 'e1_bell' },
      },
    ],
  },

  e1_remark: {
    id: 'e1_remark',
    speaker: 'patient',
    text:
      '(מרים את הראש, בקול שמיועד לכל הכיתה) וואו, איזה סיפור מרגש. אפשר לדלג לסוף? ' +
      'כולם מתים, נכון? (צחוק מהשורות האחרונות)',
    variants: [
      {
        when: hasFlag('public_callout'),
        text:
          '(שולף את הטלפון לאט ומחזיק אותו באוויר) רוצה גם את הסיסמה? אולי תענה לאמא שלי ' +
          'במקומי? (צחוק בכיתה. כמה מסתכלים עליך לראות מה תעשה)',
      },
    ],
    choices: [
      {
        id: 'e1_remark_sarcasm',
        text: 'אולי אם היית ער בשיעורים האחרונים, היית יודע מה קורה בסיפור.',
        technique: 'confrontation',
        topic: 'peers',
        effects: [
          flags('sarcasm', 'public_shaming'),
          { kind: 'vitals', delta: { alliance: -3 } },
          // The class remembers a teacher's joke at a student's expense
          // longer than the teacher does.
          {
            kind: 'delayed',
            afterSessions: 2,
            effects: [{ kind: 'vitals', delta: { defenses: 6, alliance: -3 } }],
            note: 'השבוע שמעת מישהו מהשורה האחרונה מצטט את העקיצה שלך על אלון. אלון לא צחק.',
          },
        ],
        next: { kind: 'node', id: 'e1_escalate' },
      },
      {
        id: 'e1_remark_humor',
        text: 'ספוילר: לא כולם. יפה שאתה דואג להם. (חיוך) ממשיכים, ואחרי השיעור תישאר לי רגע.',
        technique: 'reflection',
        effects: [flags('humor_defer', 'asked_to_stay')],
        next: { kind: 'node', id: 'e1_settle' },
      },
      {
        id: 'e1_remark_firm',
        text: '(בשקט, בלי לחייך ובלי להרים את הקול) אלון. לא עכשיו. נדבר אחרי השיעור.',
        technique: 'boundary',
        effects: [flags('calm_boundary', 'asked_to_stay')],
        next: { kind: 'node', id: 'e1_settle' },
      },
      {
        id: 'e1_remark_feelings',
        text: 'נראה לי שקשה לך היום. רוצה לספר לכולנו מה קורה איתך?',
        technique: 'openQuestion',
        topic: 'peers',
        effects: [
          flags('public_processing'),
          { kind: 'vitals', delta: { alliance: -4, defenses: 6 } },
        ],
        next: { kind: 'node', id: 'e1_exposed' },
      },
      {
        id: 'e1_remark_ignore',
        text: '(מתעלם מההערה ופונה לתלמידה הבאה) נועה, בבקשה.',
        technique: 'silence',
        effects: [flags('ignored_remark')],
        next: { kind: 'node', id: 'e1_drift' },
      },
    ],
  },

  e1_exposed: {
    id: 'e1_exposed',
    speaker: 'patient',
    text:
      '(צוחק, אבל הפנים שלו אדומות) מה זה, טיפול קבוצתי? אני בסדר. כולם יכולים להפסיק ' +
      'להסתכל עליי.',
    choices: [
      {
        id: 'e1_exposed_back',
        text: 'צודק, זה לא המקום. נדבר אחר כך, רק שנינו. ממשיכים בקריאה.',
        technique: 'validation',
        effects: [flags('backed_off', 'asked_to_stay')],
        next: { kind: 'node', id: 'e1_settle' },
      },
      {
        id: 'e1_exposed_push',
        text: 'אנחנו כיתה, אנחנו קהילה. מותר לשתף כשקשה, אף אחד פה לא שופט.',
        technique: 'psychoeducation',
        topic: 'peers',
        effects: [flags('pushed_public'), { kind: 'vitals', delta: { alliance: -6 } }],
        next: { kind: 'node', id: 'e1_escalate' },
      },
    ],
  },

  e1_escalate: {
    id: 'e1_escalate',
    speaker: 'patient',
    text:
      '(קם חצי מהכיסא) כן, כי השיעורים שלך כאלה מעניינים. (כמה צוחקים, רוב הכיתה שותקת. ' +
      'עידו מושך לו בשרוול.)',
    choices: [
      {
        id: 'e1_escalate_out',
        text: 'החוצה. עכשיו. ואני מתקשר הביתה עוד היום.',
        technique: 'boundary',
        topic: 'authority',
        effects: [
          flags('sent_out', 'threat_home'),
          { kind: 'vitals', delta: { alliance: -5, distress: 8 } },
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { defenses: 8 } }],
            note: 'עידו אמר לך במסדרון שאלון לא ישן כל הלילה. הוא חיכה לטלפון הביתה.',
          },
        ],
        next: { kind: 'node', id: 'e1_out' },
      },
      {
        id: 'e1_escalate_repair',
        text: 'רגע. זה לא היה הוגן ממני, וגם לא ממך. שב. נדבר אחרי השיעור.',
        technique: 'validation',
        // A teacher owning their part in front of the class is rare enough
        // to land hard with a fourteen-year-old.
        effects: [flags('repaired_public', 'asked_to_stay'), { kind: 'vitals', delta: { alliance: 4 } }],
        next: { kind: 'node', id: 'e1_settle' },
      },
      {
        id: 'e1_escalate_principal',
        text: 'אתה יודע מה? לך תסביר את זה למנהלת.',
        technique: 'confrontation',
        topic: 'authority',
        effects: [
          flags('sent_principal', 'sent_out'),
          { kind: 'vitals', delta: { alliance: -10 } },
        ],
        next: { kind: 'node', id: 'e1_out' },
      },
    ],
  },

  e1_out: {
    id: 'e1_out',
    speaker: 'narration',
    text:
      'הדלת נטרקת. עשרים ושבעה זוגות עיניים עליך. עידו אוסף בשקט את הקלמר שאלון השאיר ' +
      'על השולחן.',
    choices: [
      {
        id: 'e1_out_continue',
        text: '(לכיתה) טוב. עמוד ארבעים ושלוש. ממשיכים.',
        technique: 'silence',
        effects: [
          flags('order_restored'),
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { alliance: -4 } }],
            note: 'בחדר המורים שמעת שאלון סיפר לחברים שאתה "שונא אותו".',
          },
        ],
        next: { kind: 'endSession' },
      },
      {
        id: 'e1_out_follow',
        text: '(נותן לכיתה משימה קצרה ויוצא אחריו למסדרון)',
        technique: 'validation',
        effects: [flags('followed_out')],
        next: { kind: 'node', id: 'e1_hall' },
      },
    ],
  },

  e1_hall: {
    id: 'e1_hall',
    speaker: 'patient',
    text: '(נשען על הקיר, לא מסתכל עליך) מה. תתקשר להורים שלי. תעשה מה שאתה רוצה.',
    choices: [
      {
        id: 'e1_hall_repair',
        text: 'יצאתי כי אני לא רוצה שזה ייגמר ככה. מחר בהפסקה הגדולה, אצלי. בלי קהל.',
        technique: 'validation',
        effects: [
          flags('repaired_public', 'scheduled_talk'),
          // Following him out, alone, says more than anything said inside.
          { kind: 'vitals', delta: { alliance: 5, distress: -6 } },
        ],
        next: { kind: 'endSession' },
      },
      {
        id: 'e1_hall_threat',
        text: 'אני אתקשר, אל תדאג. ותחזור לכיתה כשתירגע.',
        technique: 'boundary',
        topic: 'home',
        effects: [flags('threat_home'), { kind: 'vitals', delta: { alliance: -6 } }],
        next: { kind: 'endSession' },
      },
    ],
  },

  e1_drift: {
    id: 'e1_drift',
    speaker: 'narration',
    text:
      'השיעור ממשיך. אלון חוזר לטלפון. אחרי כמה דקות גם שניים מהשורה שלו שולפים טלפונים, ' +
      'ומישהי מקדימה מסתכלת עליך ומחכה לראות אם תגיד משהו.',
    choices: [
      {
        id: 'e1_drift_all',
        text: 'כל הטלפונים בתיקים. כולם. אלון, גם אתה.',
        technique: 'boundary',
        topic: 'authority',
        effects: [flags('testing_limits')],
        next: { kind: 'node', id: 'e1_remark' },
      },
      {
        id: 'e1_drift_note',
        text: '(בלי לעצור את השיעור, מניח על השולחן שלו פתק: "תישאר רגע אחרי הצלצול")',
        technique: 'reflection',
        effects: [flags('note_left', 'asked_to_stay', 'private_first')],
        next: { kind: 'node', id: 'e1_note' },
      },
      {
        id: 'e1_drift_let',
        text: '(נותן לזה לעבור. רק לסיים את החומר עד הצלצול)',
        technique: 'silence',
        effects: [
          flags('let_it_go'),
          // Nobody in the room missed that the rule did not hold.
          {
            kind: 'delayed',
            afterSessions: 2,
            effects: [{ kind: 'vitals', delta: { defenses: 4 } }],
            note: 'השבוע כבר ארבעה תלמידים בשורה האחרונה יושבים עם טלפונים בשיעור.',
          },
        ],
        next: { kind: 'node', id: 'e1_bell' },
      },
    ],
  },

  e1_settle: {
    id: 'e1_settle',
    speaker: 'narration',
    text:
      'הכיתה נרגעת. אלון שוקע חזרה בכיסא, הטלפון בכיס. כשהתור מגיע אליו לקרוא, הוא ' +
      'מסתכל על הדף שנייה ארוכה מדי, והאצבע שלו עוקבת אחרי השורה.',
    variants: [
      {
        when: hasFlag('humor_defer'),
        text:
          'כמה צוחקים, והפעם לא עליו. אלון מגלגל עיניים, אבל משהו בכתפיים שלו משתחרר. ' +
          'כשהתור מגיע אליו לקרוא, הוא מסתכל על הדף שנייה ארוכה מדי.',
      },
      {
        when: hasFlag('calm_boundary'),
        text:
          'השקט שלך מפתיע את הכיתה יותר מצעקה. אלון נשען אחורה, הטלפון בכיס. כשהתור מגיע ' +
          'אליו לקרוא, הוא מסתכל על הדף שנייה ארוכה מדי.',
      },
    ],
    choices: [
      {
        id: 'e1_settle_pass',
        text: '(בטבעיות) אלון, תעביר הפעם לעידו. עידו, בבקשה.',
        technique: 'validation',
        topic: 'reading',
        effects: [flags('skipped_privately', 'noticed_reading')],
        next: { kind: 'node', id: 'e1_bell' },
      },
      {
        id: 'e1_settle_insist',
        text: 'אלון, הפסקה שלך. כולנו מחכים.',
        technique: 'boundary',
        topic: 'reading',
        effects: [flags('forced_reading')],
        next: { kind: 'node', id: 'e1_stumble' },
      },
      {
        id: 'e1_settle_wait',
        text: '(מחכה בשקט שיתחיל לקרוא)',
        technique: 'silence',
        topic: 'reading',
        effects: [flags('waited_reading')],
        next: { kind: 'node', id: 'e1_stumble' },
      },
    ],
  },

  e1_stumble: {
    id: 'e1_stumble',
    speaker: 'patient',
    text:
      '(קורא לאט. נתקע על "התייצבות", מנסה פעמיים. מישהו מאחור מחקה אותו. הוא טורק את ' +
      'הספר.) זה סיפור מטומטם. אני לא קורא את זה.',
    choices: [
      {
        id: 'e1_stumble_cover',
        text: '(לכיתה) מילה קשה. גם אני נתקעתי עליה בפעם הראשונה. עידו, תמשיך מכאן.',
        technique: 'validation',
        topic: 'reading',
        effects: [
          flags('covered_stumble', 'noticed_reading'),
          // He noticed, and he tells someone. It reaches you a week later.
          {
            kind: 'delayed',
            afterSessions: 2,
            effects: [{ kind: 'vitals', delta: { alliance: 4 } }],
            note: 'עידו סיפר לך בדרך אגב שאלון אמר עליך: "הוא בסדר, המורה הזה."',
          },
        ],
        next: { kind: 'node', id: 'e1_bell' },
      },
      {
        id: 'e1_stumble_discipline',
        text: 'מי שצוחק על מישהו אחר יוצא מהכיתה. ואלון, אצלנו לא טורקים ספרים.',
        technique: 'boundary',
        topic: 'peers',
        effects: [flags('protected_from_peers', 'noticed_reading')],
        next: { kind: 'node', id: 'e1_bell' },
      },
      {
        id: 'e1_stumble_lecture',
        text: 'קריאה בקול זה תרגול. ככה משתפרים, וכולם פה צריכים את זה.',
        technique: 'psychoeducation',
        topic: 'reading',
        effects: [flags('lectured_reading'), { kind: 'vitals', delta: { alliance: -5 } }],
        next: { kind: 'node', id: 'e1_bell' },
      },
    ],
  },

  e1_bell: {
    id: 'e1_bell',
    speaker: 'narration',
    text: 'הצלצול. כולם קמים בבת אחת. אלון כבר בדלת, התיק על כתף אחת.',
    variants: [
      {
        when: hasFlag('asked_to_stay'),
        text:
          'הצלצול. הכיתה מתרוקנת. אלון נשאר יושב, התיק כבר על הכתף, ומחכה שהאחרון ייצא.',
      },
    ],
    choices: [
      {
        id: 'e1_bell_warm',
        text: 'תודה שנשארת. אני לא כועס, אני רוצה להבין. מחר בהפסקה הגדולה, אצלי?',
        technique: 'validation',
        requires: hasFlag('asked_to_stay'),
        effects: [flags('scheduled_talk')],
        next: { kind: 'endSession' },
      },
      {
        id: 'e1_bell_firm',
        text: 'מה שהיה היום בשיעור לא יכול לחזור על עצמו. מחר בהפסקה נדבר על איך ממשיכים מכאן.',
        technique: 'boundary',
        // Only after he actually performed for the class: `testing_limits`
        // is set on every route into the remark and never cleared in this
        // encounter, so it marks exactly the runs where something happened.
        requires: all(hasFlag('asked_to_stay'), hasFlag('testing_limits')),
        effects: [flags('scheduled_talk', 'named_expectation')],
        next: { kind: 'endSession' },
      },
      {
        // The same expectation for the quiet runs, worded about the weeks
        // rather than about a scene the class never saw.
        id: 'e1_bell_expect',
        text: 'הטלפון בשיעור והראש על השולחן, זה לא יכול להימשך ככה. מחר בהפסקה נדבר על איך ממשיכים.',
        technique: 'boundary',
        requires: all(hasFlag('asked_to_stay'), noFlag('testing_limits')),
        effects: [flags('scheduled_talk', 'named_expectation')],
        next: { kind: 'endSession' },
      },
      {
        id: 'e1_bell_catch',
        text: 'אלון, שנייה. מחר בהפסקה הגדולה, תקפוץ אליי?',
        technique: 'openQuestion',
        requires: noFlag('asked_to_stay'),
        effects: [flags('scheduled_talk')],
        next: { kind: 'endSession' },
      },
      {
        id: 'e1_bell_go',
        text: '(נותן לו ללכת. יש עוד שיעור בעוד חמש דקות.)',
        technique: 'silence',
        effects: [flags('no_followup')],
        next: { kind: 'endSession' },
      },
    ],
  },
};
