import { all, atLeast, atMost, hasFlag, noFlag, vital } from '../../../engine/conditions';
import type { Choice, DialogueNode, Effect } from '../../../engine/types';

const alliance = vital('alliance');
const flags = (...add: string[]): Effect => ({ kind: 'flag', add });

/**
 * Leaving the classroom ends the performance: nobody is watching, so there
 * is no limit left to test, and a boundary in private is just a boundary.
 * Every opening move clears the flag the classroom set.
 */
const leaveClassroom: Effect = { kind: 'flag', remove: ['testing_limits'] };

/** The two ways of turning "the reading thing" into an arrangement. */
const signalDeal = (id: string, text: string): Choice => ({
  id,
  text,
  technique: 'boundary',
  topic: 'reading',
  effects: [flags('private_signal', 'plan_agreed', 'named_expectation', 'knows_reading')],
  next: { kind: 'node', id: 'e2_deal' },
});

const taskDeal = (id: string, text: string): Choice => ({
  id,
  text,
  technique: 'openQuestion',
  topic: 'reading',
  effects: [flags('adjusted_task', 'plan_agreed', 'knows_reading')],
  next: { kind: 'node', id: 'e2_deal' },
});

/**
 * Encounter 2: the private conversation.
 *
 * Two things are under the surface, and they are earned separately. Home
 * (his father left, his mother works dawn shifts, he walks his six-year-old
 * sister to school every morning and is running on four hours of sleep) is
 * behind an alliance gate, because it is the thing his mother asked him not
 * to tell anyone. Reading (he has always struggled, always hid it, and is
 * now too tired to hide it) is closer to the surface and can be reached
 * even without home, through his drawing, which is the one place in the
 * scene he is unguarded.
 *
 * The scene also asks the question every teacher meets sooner or later:
 * what can you promise a student who tells you something? Promising total
 * secrecy feels like the warm move and is the one a teacher cannot keep.
 *
 * The closing choices are what the teacher does after he leaves, because
 * that is when most of a teacher's real decisions are made.
 */
export const encounter2: Record<string, DialogueNode> = {
  e2_open: {
    id: 'e2_open',
    speaker: 'narration',
    text: 'למחרת, ההפסקה הגדולה. אלון מגיע שלוש דקות מאוחר ונשען על המשקוף. "אמרת לבוא."',
    variants: [
      {
        when: all(hasFlag('sent_principal'), hasFlag('scheduled_talk')),
        text:
          'למחרת, ההפסקה הגדולה. אלון חזר אתמול מהמנהלת עם "אזהרה אחרונה", ובכל זאת הוא ' +
          'בא. נשען על המשקוף: "אמרת לבוא."',
      },
      {
        when: hasFlag('sent_principal'),
        text:
          'למחרת. אלון חזר מהמנהלת עם "אזהרה אחרונה" ועובר לידך במסדרון בלי להסתכל. ' +
          'אתה עוצר אותו ליד המדרגות.',
      },
      {
        when: noFlag('scheduled_talk'),
        text:
          'למחרת, ההפסקה הגדולה. אף אחד לא ביקש מאלון לבוא, והוא לא בא. אתה מוצא אותו לבד ' +
          'על המדרגות ליד המגרש, עם שקית במבה ומחברת פתוחה על הברכיים.',
      },
    ],
    choices: [
      {
        id: 'e2_open_curious',
        text: 'אני לא פה כדי לנזוף. משהו השתנה אצלך בשבועות האחרונים, ואני רוצה להבין מה.',
        technique: 'openQuestion',
        effects: [leaveClassroom],
        next: { kind: 'node', id: 'e2_shrug' },
      },
      {
        id: 'e2_open_rules',
        text: 'בוא נתחיל ממה שהיה אתמול. ככה אי אפשר להתנהג בכיתה שלי.',
        technique: 'boundary',
        topic: 'authority',
        effects: [leaveClassroom],
        next: { kind: 'node', id: 'e2_defend' },
      },
      {
        id: 'e2_open_light',
        text: 'שמעתי שאתה מומחה לסופים של סיפורים. (מחייך) שב רגע.',
        technique: 'reflection',
        effects: [leaveClassroom, flags('used_humor')],
        next: { kind: 'node', id: 'e2_shrug' },
      },
      {
        id: 'e2_open_grades',
        text: 'אתה יודע שמה שקורה עכשיו משפיע על הציונים ועל התעודה. חבל עליך.',
        technique: 'psychoeducation',
        effects: [leaveClassroom, flags('lectured_grades')],
        next: { kind: 'node', id: 'e2_defend' },
      },
    ],
  },

  e2_defend: {
    id: 'e2_defend',
    speaker: 'patient',
    text: '(מגלגל עיניים) כן, כן. אני יודע. עוד משהו?',
    variants: [
      {
        when: hasFlag('threat_home'),
        text: '(מהר מדי) התקשרת כבר הביתה? אל תתקשר. באמת. זה רק יעשה בלגן, ואין לזה צורך.',
      },
    ],
    choices: [
      {
        id: 'e2_defend_soften',
        text: 'לא באתי לנאום. אני רואה שמשהו קשה לך, ואני מעדיף להבין לפני שאני מחליט משהו.',
        technique: 'validation',
        next: { kind: 'node', id: 'e2_shrug' },
      },
      {
        id: 'e2_defend_expect',
        text: 'אני לא מוותר על זה שתהיה איתי בשיעור. אבל אני כן רוצה לשמוע מה מפריע לך.',
        technique: 'boundary',
        effects: [flags('named_expectation')],
        next: { kind: 'node', id: 'e2_shrug' },
      },
      {
        id: 'e2_defend_threat',
        text: 'עוד משהו? כן. אם זה ממשיך, זה עובר למנהלת.',
        technique: 'confrontation',
        topic: 'authority',
        effects: [flags('threatened_principal'), { kind: 'vitals', delta: { alliance: -4 } }],
        next: { kind: 'node', id: 'e2_wall' },
      },
    ],
  },

  e2_wall: {
    id: 'e2_wall',
    speaker: 'patient',
    text: '(שותק. מסתכל על הטלפון.) סיימנו?',
    choices: [
      {
        id: 'e2_wall_repair',
        text: 'לא. התחלתי לא טוב. בוא ננסה שוב: מה קורה איתך?',
        technique: 'validation',
        effects: [flags('repaired_private')],
        next: { kind: 'node', id: 'e2_shrug' },
      },
      {
        id: 'e2_wall_end',
        text: 'סיימנו. תחשוב על מה שאמרתי.',
        technique: 'boundary',
        effects: [flags('ended_cold')],
        next: { kind: 'node', id: 'e2_close' },
      },
    ],
  },

  e2_shrug: {
    id: 'e2_shrug',
    speaker: 'patient',
    text: '(משיכת כתפיים) אני עייף, זה הכל. כולם עייפים.',
    variants: [
      {
        when: atLeast(alliance, 50),
        text:
          'אני פשוט... עייף. לא ישן הרבה. זה לא קשור אליך, אוקיי? השיעורים שלך בסדר. בערך.',
      },
    ],
    choices: [
      {
        id: 'e2_shrug_reflect',
        text: 'עייף. לא עייף של "השיעור משעמם", עייף של משהו אחר.',
        technique: 'reflection',
        next: { kind: 'branch', key: 'alliance', threshold: 48, atLeast: 'e2_home', below: 'e2_deflect' },
      },
      {
        id: 'e2_shrug_wait',
        text: '(מחכה. לא ממלא את השקט.)',
        technique: 'silence',
        next: { kind: 'branch', key: 'alliance', threshold: 52, atLeast: 'e2_home', below: 'e2_deflect' },
      },
      {
        id: 'e2_shrug_sleep',
        text: 'מה גורם לך לא לישון?',
        technique: 'openQuestion',
        topic: 'home',
        next: { kind: 'branch', key: 'alliance', threshold: 48, atLeast: 'e2_home', below: 'e2_guarded' },
      },
      {
        id: 'e2_shrug_guess',
        text: 'נראה לי שזה לא רק עייפות. משהו קורה בבית?',
        technique: 'interpretation',
        topic: 'home',
        next: { kind: 'branch', key: 'alliance', threshold: 58, atLeast: 'e2_home', below: 'e2_guarded' },
      },
      {
        id: 'e2_shrug_explain',
        text: 'שינה זה לא מותרות. בגיל שלך המוח צריך תשע שעות בלילה.',
        technique: 'psychoeducation',
        effects: [flags('lectured_sleep')],
        next: { kind: 'node', id: 'e2_deflect' },
      },
    ],
  },

  e2_deflect: {
    id: 'e2_deflect',
    speaker: 'patient',
    text:
      '(צוחק קצר, ומצייר משהו בשוליים של המחברת) ...ראית את המשחק של מכבי אתמול? הסל ' +
      'האחרון, משמונה מטר.',
    choices: [
      {
        id: 'e2_deflect_join',
        text: 'ראיתי את הרבע האחרון. עד עכשיו לא הבנתי איך הכדור הזה נכנס.',
        technique: 'validation',
        effects: [flags('met_him_there')],
        next: { kind: 'branch', key: 'alliance', threshold: 46, atLeast: 'e2_home', below: 'e2_reading' },
      },
      {
        id: 'e2_deflect_drawing',
        text: 'רגע, זה אני? (מצביע על הקריקטורה בשוליים) האף יצא לי ענק.',
        technique: 'reflection',
        effects: [flags('noticed_drawing')],
        next: { kind: 'node', id: 'e2_reading' },
      },
      {
        id: 'e2_deflect_redirect',
        text: 'נחזור רגע. איך נראים אצלך הבקרים?',
        technique: 'openQuestion',
        topic: 'home',
        next: { kind: 'branch', key: 'alliance', threshold: 48, atLeast: 'e2_home', below: 'e2_guarded' },
      },
    ],
  },

  e2_guarded: {
    id: 'e2_guarded',
    speaker: 'patient',
    text: '(מתקשח) בבית הכל בסדר. למה כולם פתאום שואלים על הבית?',
    choices: [
      {
        id: 'e2_guarded_back',
        text: 'סליחה, נכנסתי מהר מדי. אנחנו לא חייבים לדבר על הבית.',
        technique: 'validation',
        topic: 'home',
        next: { kind: 'node', id: 'e2_reading' },
      },
      {
        id: 'e2_guarded_press',
        text: 'כי משהו לא בסדר, ורואים את זה עליך.',
        technique: 'confrontation',
        topic: 'home',
        next: { kind: 'node', id: 'e2_wall' },
      },
    ],
  },

  e2_home: {
    id: 'e2_home',
    speaker: 'patient',
    text:
      '(אחרי שקט ארוך) אבא עזב בחנוכה. אמא עובדת עכשיו משמרות בוקר בבית חולים, יוצאת ' +
      'בשש. אז אני לוקח את מאיה לבית ספר, היא בכיתה א\', ורץ לפה. (מהר) וזה בסדר, אני לא ' +
      'מתלונן. רק אל תספר לאף אחד. אמא לא רוצה שידעו.',
    choices: [
      {
        id: 'e2_home_validate',
        text: 'זה הרבה אחריות על בן ארבע-עשרה. ואתה עושה את זה כל בוקר, לבד.',
        technique: 'validation',
        topic: 'home',
        effects: [flags('knows_home')],
        next: { kind: 'node', id: 'e2_promise' },
      },
      {
        id: 'e2_home_reflect',
        text: 'אז כשאתה מגיע לשיעור שלי, כבר היה לך בוקר שלם.',
        technique: 'reflection',
        topic: 'home',
        effects: [flags('knows_home')],
        next: { kind: 'node', id: 'e2_promise' },
      },
      {
        id: 'e2_home_report',
        text: 'אני חייב לעדכן את היועצת. זה בדיוק בשביל זה שיש יועצת.',
        technique: 'boundary',
        topic: 'home',
        effects: [
          // Announcing it is not doing it: the flag that says another adult
          // was told is set only if he walks out and the teacher goes ahead.
          flags('knows_home', 'rushed_report'),
          { kind: 'vitals', delta: { alliance: -8, defenses: 8 } },
        ],
        next: { kind: 'node', id: 'e2_betrayed' },
      },
    ],
  },

  e2_promise: {
    id: 'e2_promise',
    speaker: 'patient',
    text: '(מסתכל עליך) אתה לא תתקשר לאמא שלי, נכון? היא כבר מספיק... יש לה מספיק.',
    choices: [
      {
        id: 'e2_promise_honest',
        text: 'אני לא אעשה שום דבר בלי לדבר איתך קודם. את זה אני יכול להבטיח.',
        technique: 'boundary',
        topic: 'home',
        effects: [flags('honest_promise')],
        next: { kind: 'node', id: 'e2_reading' },
      },
      {
        id: 'e2_promise_secret',
        text: 'אני מבטיח. אף אחד לא ידע. שום דבר לא יוצא מהחדר הזה.',
        technique: 'validation',
        topic: 'home',
        effects: [flags('secret_promise')],
        next: { kind: 'node', id: 'e2_reading' },
      },
      {
        id: 'e2_promise_counselor',
        text: 'לא אתקשר. אבל הייתי שמח שנספר לנורית היועצת, ביחד, אם תסכים. תחשוב על זה.',
        technique: 'openQuestion',
        topic: 'home',
        effects: [flags('offered_counselor', 'honest_promise')],
        next: { kind: 'node', id: 'e2_reading' },
      },
    ],
  },

  e2_betrayed: {
    id: 'e2_betrayed',
    speaker: 'patient',
    text: '(קם) ידעתי. סיפרתי לך דבר אחד, ואתה כבר רץ לספר. עזוב.',
    choices: [
      {
        id: 'e2_betrayed_slow',
        text: 'חכה. צודק, מיהרתי. אני לא אעשה כלום בלי שנדבר על זה קודם.',
        technique: 'validation',
        topic: 'home',
        effects: [flags('repaired_private', 'honest_promise')],
        next: { kind: 'node', id: 'e2_reading' },
      },
      {
        id: 'e2_betrayed_hold',
        text: 'זה התפקיד שלי. אני לא יכול לשמור את זה לעצמי.',
        technique: 'boundary',
        topic: 'home',
        effects: [flags('reported_counselor', 'told_counselor_unilateral')],
        next: { kind: 'node', id: 'e2_close' },
      },
    ],
  },

  e2_reading: {
    id: 'e2_reading',
    speaker: 'patient',
    text:
      '(מסובב את העט) ...ועוד דבר. אל תבקש ממני לקרוא בקול. האותיות זזות לי. תמיד היה ' +
      'ככה, רק שפעם הצלחתי להסתיר. עכשיו אני עייף מדי בשביל להסתיר.',
    variants: [
      {
        when: all(hasFlag('forced_reading'), atMost(alliance, 49)),
        text:
          '(מסובב את העט) ואתמול, כשהכרחת אותי לקרוא? כולם צחקו. זה מה שרצית? אני לא ' +
          'קורא טוב, בסדר? עכשיו גם אתה יודע.',
      },
      {
        when: atMost(alliance, 44),
        text:
          '(מסובב את העט) ואל תבקש ממני לקרוא בקול. זה מטומטם, לקרוא בקול בכיתה ט\'. ' +
          '(מהר, כמעט לעצמו) ...אני לא טוב בזה, אוקיי?',
      },
    ],
    choices: [
      signalDeal(
        'e2_reading_signal',
        'בוא נסגור משהו בינינו: אני לא קורא לך לקרוא בקול אם תניח אצבע על השולחן. ובתמורה, ' +
          'הטלפון בתיק והראש למעלה. עסקה?',
      ),
      taskDeal(
        'e2_reading_task',
        'ומה אם את העבודה על הסיפור תגיש אחרת? אתה מצייר טוב. קומיקס על הסיפור, במקום לקרוא.',
      ),
      {
        id: 'e2_reading_assess',
        text: 'יש לזה שם, ויש דרכים לעזור עם זה. אפשר לבדוק את זה, יש אבחון.',
        technique: 'psychoeducation',
        topic: 'reading',
        effects: [flags('suggested_assessment', 'knows_reading')],
        next: { kind: 'branch', key: 'alliance', threshold: 58, atLeast: 'e2_deal', below: 'e2_label' },
      },
      {
        id: 'e2_reading_comfort',
        text: 'אתה לא טיפש. בכלל לא. אני רואה אותך.',
        technique: 'validation',
        topic: 'reading',
        effects: [flags('comfort_only', 'knows_reading')],
        next: { kind: 'node', id: 'e2_close' },
      },
      {
        id: 'e2_reading_pattern',
        text: 'אז כשאני קורא לך לקרוא, הבדיחה מגיעה לפני שמישהו יספיק לראות שאתה נתקע.',
        technique: 'interpretation',
        topic: 'reading',
        requires: atLeast(alliance, 55),
        effects: [flags('named_pattern', 'knows_reading')],
        next: { kind: 'node', id: 'e2_named' },
      },
    ],
  },

  e2_named: {
    id: 'e2_named',
    speaker: 'patient',
    text: '(שקט) ...כן. עדיף שיצחקו ממה שאני אומר, ולא ממני.',
    choices: [
      signalDeal(
        'e2_named_signal',
        'אז בוא נדאג שלא תצטרך את הבדיחה. סימן בינינו: אצבע על השולחן, ואני מדלג. ' +
          'בתמורה אתה איתי בשיעור.',
      ),
      taskDeal(
        'e2_named_task',
        'אז בוא נמצא דרך שתראה מה אתה מבין בסיפור בלי לקרוא בקול. בכתב, או בציור.',
      ),
      {
        id: 'e2_named_hold',
        text: '(מהנהן, ונותן למשפט הזה לשקוע)',
        technique: 'silence',
        next: { kind: 'node', id: 'e2_close' },
      },
    ],
  },

  e2_label: {
    id: 'e2_label',
    speaker: 'patient',
    text: '(נרתע) אבחון? אני לא מפגר. (קם) ואני לא הולך לשום יועצת.',
    choices: [
      {
        id: 'e2_label_repair',
        text: 'לא אמרתי את זה, וזה גם לא נכון. סליחה שזה נשמע ככה. נחזור לזה כשתרצה.',
        technique: 'validation',
        topic: 'reading',
        effects: [flags('repaired_private')],
        next: { kind: 'node', id: 'e2_close' },
      },
      {
        id: 'e2_label_insist',
        text: 'זה לא עניין של רצון. אני מפנה אותך.',
        technique: 'boundary',
        topic: 'reading',
        effects: [flags('reported_counselor'), { kind: 'vitals', delta: { alliance: -6 } }],
        next: { kind: 'node', id: 'e2_close' },
      },
    ],
  },

  e2_deal: {
    id: 'e2_deal',
    speaker: 'patient',
    text: '(מהנהן לאט) ...אוקיי. אבל אם אני מפשל, אל תעשה מזה סיפור מול כולם.',
    variants: [
      {
        when: hasFlag('adjusted_task'),
        text:
          'קומיקס? (חצי חיוך) ...אני יכול לצייר את המורה בסיפור עם אף ענק. (רציני) אבל אם ' +
          'אני מפשל, אל תעשה מזה סיפור מול כולם.',
      },
      {
        when: hasFlag('suggested_assessment'),
        text:
          '(שותק רגע) ...אמא תצטרך לחתום על זה, נכון? (נושם) טוב. אולי. אבל אם אני מפשל ' +
          'בינתיים, אל תעשה מזה סיפור מול כולם.',
      },
    ],
    choices: [
      {
        id: 'e2_deal_firm',
        text: 'מסכים. ואם זה קורה, נדבר על זה בשקט, רק אני ואתה. אבל נדבר.',
        technique: 'boundary',
        effects: [flags('named_expectation', 'follow_through')],
        next: { kind: 'node', id: 'e2_close' },
      },
      {
        id: 'e2_deal_warm',
        text: 'סגור. אני שמח שדיברנו.',
        technique: 'validation',
        next: { kind: 'node', id: 'e2_close' },
      },
    ],
  },

  e2_close: {
    id: 'e2_close',
    speaker: 'narration',
    text: 'הצלצול. אלון אוסף את התיק ויוצא. אתה נשאר עם עשר דקות עד השיעור הבא.',
    variants: [
      {
        when: hasFlag('plan_agreed'),
        text:
          'הצלצול. אלון קם, ובפתח מסתובב: "תודה. אני מניח." ויוצא. אתה נשאר עם עשר דקות עד ' +
          'השיעור הבא.',
      },
      {
        when: hasFlag('reported_counselor'),
        text: 'הצלצול. הוא יוצא בלי מילה. אתה נשאר עם עשר דקות עד השיעור הבא.',
      },
    ],
    choices: [
      {
        id: 'e2_close_consult',
        text: '(ניגש לנורית היועצת, מתייעץ איתה בלי שמות עדיין, ושואל איך נכון להתקדם)',
        technique: 'openQuestion',
        requires: all(hasFlag('knows_home'), noFlag('secret_promise'), noFlag('reported_counselor')),
        effects: [flags('consulted_counselor')],
        next: { kind: 'endSession' },
      },
      {
        id: 'e2_close_breach',
        text: '(למרות ההבטחה, אתה הולך ליועצת ומספר לה הכל. משהו לא יושב לך טוב)',
        technique: 'boundary',
        requires: hasFlag('secret_promise'),
        effects: [
          flags('broke_promise', 'reported_counselor'),
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { alliance: -12, defenses: 10 } }],
            note: 'היועצת זימנה את אלון לשיחה. הוא הבין מיד מאיפה היא יודעת.',
          },
        ],
        next: { kind: 'endSession' },
      },
      {
        id: 'e2_close_call_known',
        text: '(בערב, למרות שביקש שלא, אתה מתקשר לאמא שלו)',
        technique: 'boundary',
        topic: 'home',
        requires: hasFlag('knows_home'),
        effects: [
          flags('called_home', 'called_against_wish'),
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { alliance: -14, defenses: 10, distress: 8 } }],
            note: 'אמא של אלון הגיעה לבית הספר בעיניים אדומות. אלון שמע ממנה שהתקשרת.',
          },
        ],
        next: { kind: 'endSession' },
      },
      {
        // The same act as the call above, with different consequences,
        // because what the teacher knew when dialling is what changes it.
        // Not knowing, the call is the ordinary right thing, and it can be
        // the move that finally tells his mother what nobody else did.
        id: 'e2_close_call',
        text: '(בערב אתה מתקשר לאמא שלו לספר על מה שקורה בשיעורים)',
        technique: 'boundary',
        topic: 'home',
        requires: noFlag('knows_home'),
        effects: [
          flags('called_home'),
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [
              { kind: 'vitals', delta: { alliance: -3, distress: -6, insight: 6 } },
              flags('mom_informed', 'knows_home'),
            ],
            note:
              'אמא של אלון כתבה לך: היא לא ידעה. אבא שלו עזב לפני חודשיים, והוא לוקח את ' +
              'אחותו כל בוקר. היא מחפשת מישהו שיעזור בבקרים.',
          },
        ],
        next: { kind: 'endSession' },
      },
      {
        id: 'e2_close_principal',
        text: '(ממלא טופס הפניה למנהלת על ההתנהגות בשיעור)',
        technique: 'confrontation',
        topic: 'authority',
        requires: noFlag('sent_principal'),
        effects: [
          flags('referred_principal'),
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { alliance: -10, defenses: 10 } }],
            note: 'אלון קיבל יום השעיה. בשיעורים שלך מאז הוא שקט לגמרי.',
          },
        ],
        next: { kind: 'endSession' },
      },
      {
        id: 'e2_close_wait',
        text: '(מחכה לראות איך יעבור השבוע)',
        technique: 'silence',
        effects: [flags('waited_week')],
        next: { kind: 'endSession' },
      },
    ],
  },
};
