import { all, any, atLeast, atMost, hasFlag, noFlag, vital } from '../../../engine/conditions';
import type { CasePresentation, PatientCase } from '../../../engine/types';
import { encounter1 } from './encounter1';
import { encounter2 } from './encounter2';
import { encounter3 } from './encounter3';

const alliance = vital('alliance');
const distress = vital('distress');
const defenses = vital('defenses');
const insight = vital('insight');

/**
 * What the teacher can see. These replace the therapy bands entirely, so
 * they cover every vital the way `signals.ts` does: four alliance bands with
 * no gaps, and the extremes of the other three. A fifteen-year-old shows
 * the alliance in where he looks and how he holds his bag, not in how far
 * forward he sits in an armchair.
 *
 * Two bands read flags, so the observation panel can show the arrangement
 * working, which is something the vitals alone cannot say.
 */
const signals: CasePresentation['signals'] = [
  {
    when: atMost(alliance, 20),
    channel: 'frame',
    text: 'לא מסתכל לכיוון שלך בכלל. התיק על הכתף, כאילו הוא כבר בדרך החוצה.',
  },
  {
    when: all(atLeast(alliance, 20.01), atMost(alliance, 45)),
    channel: 'body',
    text: 'שקוע בכיסא, מבט בשולחן. עונה כשפונים אליו, ולא מילה יותר.',
  },
  {
    when: all(atLeast(alliance, 45.01), atMost(alliance, 70)),
    channel: 'body',
    text: 'מרים את הראש כשאתה מדבר. פעם אחת כמעט חייך, ותפס את עצמו.',
  },
  {
    when: atLeast(alliance, 70.01),
    channel: 'body',
    text: 'מסתכל עליך ישר. מחכה לשמוע מה תגיד.',
  },

  {
    when: atLeast(distress, 75),
    channel: 'voice',
    text: 'הלסת קפוצה והרגל קופצת מתחת לשולחן. נראה שעוד רגע הוא מתפוצץ, או בורח.',
  },
  {
    when: all(atLeast(distress, 50), atMost(distress, 74.99)),
    channel: 'body',
    text: 'מתופף על השולחן, מסובב את העט, בודק את הטלפון שוב ושוב.',
  },
  {
    when: atMost(distress, 24.99),
    channel: 'voice',
    text: 'עייף יותר מכועס. מפהק בלי להסתיר.',
  },

  {
    when: atLeast(defenses, 70),
    channel: 'content',
    text: 'כל שאלה נתקלת בעקיצה או ב"לא יודע".',
  },
  {
    when: all(atLeast(defenses, 45), atMost(defenses, 69.99)),
    channel: 'content',
    text: 'עונה, אבל מסיט את השיחה לכדורסל, לעידו, לכל דבר אחר.',
  },
  {
    when: atMost(defenses, 24.99),
    channel: 'content',
    text: 'מדבר בלי לסנן. אומר דברים שלא תכנן להגיד.',
  },

  {
    when: atLeast(insight, 50),
    channel: 'content',
    text: 'מחבר בעצמו: "זה תמיד קורה כשמגיעים לקריאה."',
  },
  {
    when: all(atLeast(insight, 30), atMost(insight, 49.99)),
    channel: 'content',
    text: 'מודה שמשהו לא בסדר, אבל קורא לזה "סתם עייפות".',
  },

  {
    when: hasFlag('private_signal'),
    channel: 'frame',
    text: 'האצבע על קצה השולחן: הסימן שסיכמתם. הוא בודק אם תזכור.',
  },
  {
    when: hasFlag('reported_counselor'),
    channel: 'frame',
    text: 'זהיר יותר במה שהוא אומר לך. כאילו בודק לאן זה ילך.',
  },
];

/**
 * End-of-run feedback.
 *
 * Keyed almost entirely on flags, so it talks about moves the player made
 * rather than numbers they never saw. Growth lines are phrased as the
 * alternative to try, because "you were wrong" teaches nothing that "next
 * time, try this" does not teach better. Insight lines tell the player what
 * was going on for Alon, including what they never found out, because that
 * is the part a real teacher usually never gets to hear.
 */
const debrief: CasePresentation['debrief'] = {
  completed: 'שלושה מפגשים עם אלון. הנה מה שעבד, מה אפשר לנסות אחרת, ומה עבר עליו.',
  dropout:
    'אלון נסגר. הוא עדיין יושב בכיתה, אבל מבחינתו אתה עוד מבוגר אחד שלא הבין. הנה מה ' +
    'שאפשר ללמוד מהדרך לשם.',
  rules: [
    /* -------------------------------------------------- strengths */
    {
      when: hasFlag('calm_boundary'),
      kind: 'strength',
      text:
        'כשעקץ מול הכיתה הצבת גבול קצר ושקט ודחית את השיחה לאחר כך. הכיתה ראתה מבוגר ' +
        'שמחזיק את השיעור, והוא לא נאלץ להגן על הכבוד שלו מול עשרים ושבעה עדים.',
    },
    {
      when: hasFlag('humor_defer'),
      kind: 'strength',
      text:
        'ההומור ברגע הקשה הוריד את הלחץ בלי לוותר על השיחה. "ממשיכים, ואחרי השיעור תישאר" ' +
        'נתן לו דרך לצאת מהרגע בלי להפסיד מול החברים.',
    },
    {
      when: hasFlag('private_first'),
      kind: 'strength',
      text:
        'לפחות ברגע אחד טיפלת בו בשקט, בקרבה פיזית או בפתק, בלי מילים מול כולם. השיעור ' +
        'המשיך, והוא קיבל מסר בלי קהל.',
    },
    {
      when: hasFlag('covered_stumble'),
      kind: 'strength',
      text:
        'כשנתקע בקריאה לקחת את המבוכה עליך ("גם אני נתקעתי"). זה בדיוק הרגע שבו בדרך כלל ' +
        'מגיעה הבדיחה המתריסה, ונטרלת אותו לפני שהגיע.',
    },
    {
      when: all(hasFlag('skipped_privately'), noFlag('forced_reading')),
      kind: 'strength',
      text:
        'שמת לב למבט הארוך מדי על הדף והעברת את התור הלאה בטבעיות, בלי להפוך את זה ' +
        'לאירוע. הכיתה לא ראתה בזה כלום, והוא ראה שראית.',
    },
    {
      when: hasFlag('consulted_counselor'),
      kind: 'strength',
      text:
        'התייעצת עם היועצת לפני שפעלת. מורה לא צריך לסחוב את זה לבד, וגם לא להחליט לבד ' +
        'מה עושים עם מה שתלמיד סיפר.',
    },
    {
      when: hasFlag('protected_from_peers'),
      kind: 'strength',
      text: 'עצרת את הצחוק עליו מיד. גבול שמגן על תלמיד שווה הרבה גם כשהוא לא אומר תודה.',
    },
    {
      when: any(
        hasFlag('repaired_public'),
        hasFlag('repaired_private'),
        hasFlag('repaired_late'),
        hasFlag('backed_off'),
        hasFlag('owned_mistake'),
        hasFlag('owned_call'),
      ),
      kind: 'strength',
      text:
        'כשמשהו השתבש, חזרת ותיקנת ("מיהרתי", "זה לא היה הוגן ממני"). מורה שיודע לתקן ' +
        'מלמד את התלמיד שקשר יכול לשרוד טעות.',
    },
    {
      when: hasFlag('knows_home'),
      kind: 'strength',
      text: 'בסוף ידעת מה קורה אצלו בבית. בלי זה, כל פתרון בכיתה היה מטפל רק בסימפטום.',
    },
    {
      when: hasFlag('knows_reading'),
      kind: 'strength',
      text:
        'הוא סיפר לך על הקריאה, הסוד שהוא שומר הכי הרבה זמן. זה המפתח להתנהגות שלו ' +
        'בשיעור.',
    },
    {
      when: hasFlag('named_pattern'),
      kind: 'strength',
      text:
        'חיברת בקול בין הקריאה לבדיחה, ובזמן הנכון. הוא שמע את זה כהבנה ולא כהאשמה, כי ' +
        'הקשר כבר היה שם.',
    },
    {
      when: all(hasFlag('plan_agreed'), hasFlag('named_expectation')),
      kind: 'strength',
      text:
        'סגרתם הסדר קונקרטי (סימן פרטי, מטלה מותאמת או שניהם) עם ציפייה ברורה בצד השני. ' +
        'כך יש לקשר דרך להפוך לשינוי בהתנהגות, ולא להישאר שיחה טובה.',
    },
    {
      when: all(hasFlag('plan_agreed'), noFlag('named_expectation')),
      kind: 'strength',
      text:
        'סגרתם הסדר קונקרטי שמוריד ממנו את הרגע שהוא הכי חושש ממנו. זה צעד אמיתי מעבר ' +
        'לשיחה טובה.',
    },
    {
      when: hasFlag('follow_through'),
      kind: 'strength',
      text:
        'קבעתם מראש מה קורה כשההסדר נשבר: מדברים בשקט ומתקנים. הסדר שיודע לשרוד פספוס ' +
        'הוא הסדר שמחזיק.',
    },
    {
      when: hasFlag('noticed_drawing'),
      kind: 'strength',
      text:
        'שמת לב לציורים שלו והשתמשת בהם כדלת. דרך הדבר שהוא טוב בו קל לו יותר לדבר על ' +
        'מה שקשה לו.',
    },
    {
      when: hasFlag('met_him_there'),
      kind: 'strength',
      text:
        'כשהסיט את השיחה לכדורסל, הלכת איתו לשם לרגע במקום למשוך אותו חזרה. ככה נראה ' +
        'מבוגר שמתעניין בו, ולא רק בבעיה.',
    },
    {
      when: hasFlag('adapted_rule'),
      kind: 'strength',
      text:
        'כשההסדר נשבר ביום רביעי, שאלת לפני ששפטת, והתאמת את הכלל בלי לבטל אותו. כך ' +
        'גבולות מחזיקים לאורך זמן.',
    },
    {
      // Only while it held: a call home against his wish breaks it.
      when: all(hasFlag('honest_promise'), noFlag('called_against_wish')),
      kind: 'strength',
      text:
        'הבטחת רק מה שאפשר לקיים: "לא אעשה כלום בלי לדבר איתך קודם". זה שומר על האמון ' +
        'ומשאיר לך מקום לפעול אם תצטרך.',
    },
    {
      // Read off what actually happened together, never off `mom_informed`,
      // which a call made alone also sets. And not once he was overridden.
      when: all(
        any(
          hasFlag('stayed_with_him'),
          hasFlag('mom_together'),
          hasFlag('respected_no'),
          hasFlag('offered_counselor'),
        ),
        noFlag('called_against_wish'),
        noFlag('told_counselor_unilateral'),
        noFlag('broke_promise'),
      ),
      kind: 'strength',
      text:
        'שיתפת אותו בהחלטה מי עוד ידע ואיך. גיוס עזרה ביחד איתו, ולא מעל הראש שלו, הוא ' +
        'מה שהופך הפניה לתמיכה.',
    },

    {
      when: hasFlag('stayed_with_him'),
      kind: 'strength',
      text:
        'הצעת ללכת איתו ליועצת ולהישאר בחדר, והוא הסכים. כך הפניה לא נחווית כהעברה הלאה, ' +
        'אלא כעוד מבוגר שמצטרף.',
    },
    {
      when: hasFlag('mom_together'),
      kind: 'strength',
      text:
        'סיכמתם שהשיחה עם אמא שלו תהיה ביחד, כשהוא פותח. הוא נשאר הבעלים של הסיפור שלו, ' +
        'והיא תשמע אותו ממנו.',
    },

    /* ----------------------------------------------------- growth */
    {
      when: hasFlag('sarcasm'),
      kind: 'growth',
      text:
        'העקיצה מול הכיתה ("אם היית ער...") ניצחה את הרגע ועלתה בקשר. בפעם הבאה נסה משפט ' +
        'קצר ושקט, "לא עכשיו, נדבר אחרי השיעור", שמחזיק גבול בלי להשפיל.',
    },
    {
      when: hasFlag('public_callout'),
      kind: 'growth',
      text:
        'דרישה מול כולם להניח את הטלפון הפכה את זה למאבק על כבוד, וכזה הוא לא יכול להפסיד ' +
        'בפומבי. קרבה פיזית או מילה שקטה ליד השולחן משיגות את אותו דבר בלי קהל.',
    },
    {
      when: any(hasFlag('public_processing'), hasFlag('pushed_public')),
      kind: 'growth',
      text:
        'ההזמנה לשתף "את כולנו" באה ממקום טוב, אבל בגיל ארבע-עשרה זו חשיפה מול קהל. את ' +
        'השאלה הזאת עדיף לשאול ביחידות, אחרי השיעור.',
    },
    {
      when: hasFlag('forced_reading'),
      kind: 'growth',
      text:
        'הדרישה לקרוא "כי כולנו מחכים" לחצה בדיוק על הנקודה הרגישה. כשתלמיד מהסס מול דף, ' +
        'אפשר להעביר את התור בטבעיות ולברר אחר כך, בלי קהל, מה עומד מאחורי ההיסוס.',
    },
    {
      when: any(hasFlag('lectured_reading'), hasFlag('lectured_sleep'), hasFlag('lectured_grades')),
      kind: 'growth',
      text:
        'הסברים (על תרגול, על שינה, על ציונים) נכונים, אבל הגיעו לפני שהבנת מה קורה. נסה ' +
        'קודם שאלה, ורק אחריה הסבר.',
    },
    {
      when: any(hasFlag('threat_home'), hasFlag('threatened_principal')),
      kind: 'growth',
      text:
        'איום בטלפון הביתה או במנהלת השיג שקט לרגע, אבל לימד אותו שמה שיגיד לך עלול לשמש ' +
        'נגדו. אפשר להציב גבול ולהשאיר את ההשלכות לשיחה רגועה.',
    },
    {
      when: any(hasFlag('sent_principal'), hasFlag('referred_principal')),
      kind: 'growth',
      text:
        'הפניה למנהלת אולי מחזירה סדר, ולפעמים היא נחוצה, אבל היא מעבירה את הקשר ממך הלאה. ' +
        'כשמפנים, כדאי לומר לו בעצמך שאתה עדיין בתמונה ולמה.',
    },
    {
      when: hasFlag('secret_promise'),
      kind: 'growth',
      text:
        'הבטחת סודיות מלאה, וזו הבטחה שמורה לא יכול לתת. נסה במקום: "לא אעשה שום דבר בלי ' +
        'לדבר איתך קודם."',
    },
    {
      when: hasFlag('broke_promise'),
      kind: 'growth',
      text:
        'ההבטחה נשברה, והוא גילה את זה מהיועצת ולא ממך. אם אתה מחליט לשתף מישהו, ספר לו ' +
        'קודם, גם כשזה לא נעים.',
    },
    {
      when: any(hasFlag('called_against_wish'), hasFlag('told_counselor_unilateral')),
      kind: 'growth',
      text:
        'שיתפת מבוגר אחר במה שביקש לשמור, בניגוד לרצונו. לפעמים חייבים לשתף, אבל כמעט ' +
        'תמיד אפשר לעשות את זה איתו ולא מעליו: לתת לו לפתוח, לבחור מתי, לשבת לידך.',
    },
    {
      when: all(any(hasFlag('honest_promise'), hasFlag('secret_promise')), hasFlag('called_against_wish')),
      kind: 'growth',
      text:
        'הבטחת לו משהו על מה שיקרה עם מה שסיפר, והשיחה הביתה קרתה בכל זאת, בניגוד לרצונו. ' +
        'אם אתה מחליט ששתיקה כבר לא אפשרית, הבטח פחות מראש, ותן לו חלק באיך זה קורה.',
    },
    {
      when: hasFlag('rushed_report'),
      kind: 'growth',
      text:
        'כשסיפר על הבית, המשפט הראשון שלך היה "אני חייב לעדכן את היועצת". אולי זה נכון, ' +
        'אבל לפני כן כדאי להכיר במה שסיפר, ורק אחר כך לדבר איתו על מי עוד צריך לדעת.',
    },
    {
      when: hasFlag('rigid_rule'),
      kind: 'growth',
      text:
        'ההסדר נשבר בגלל אחותו החולה, והתגובה הייתה "הסכם זה הסכם". גבול טוב מחזיק גם ' +
        'כשמבררים קודם מה קרה.',
    },
    {
      when: all(noFlag('plan_agreed'), noFlag('named_expectation'), atLeast(alliance, 45)),
      kind: 'growth',
      text:
        'הקשר איתו טוב, אבל לא נסגר שום דבר לגבי ההתנהגות בשיעור. חום בלי מבנה משאיר ' +
        'אותו עם אותו טלפון ואותה בדיחה. נסה להוסיף הסדר אחד קונקרטי וציפייה ברורה.',
    },
    {
      when: all(hasFlag('comfort_only'), noFlag('plan_agreed')),
      kind: 'growth',
      text:
        'המילים החמות היו חשובות, אבל הן לא אמרו לו מה עושים מחר בשיעור. נסה להצמיד לחום ' +
        'צעד אחד מוגדר: סימן, מטלה, שעה קבועה לדבר.',
    },
    {
      when: any(hasFlag('ignored_remark'), hasFlag('let_it_go')),
      kind: 'growth',
      text:
        'בשיעור בחרת לא להגיב. זה שמר על הקצב, אבל הכיתה למדה שהכלל לא מחזיק, והוא נשאר ' +
        'לבד עם מה שקורה לו. גם תגובה קטנה ושקטה, מילה ליד השולחן או פתק, עדיפה על שתיקה.',
    },
    {
      when: any(hasFlag('no_followup'), hasFlag('accepted_quiet'), hasFlag('closed_book')),
      kind: 'growth',
      text:
        'ברגע שבו אפשר היה לחזור אליו, אחרי הצלצול או כשהשתתק, נתת לזה לעבור. שקט שלו לא ' +
        'אומר שהוא בסדר. משפט קצר כמו "מחר בהפסקה, תקפוץ אליי?" משאיר דלת פתוחה.',
    },
    {
      when: all(noFlag('knows_home'), noFlag('knows_reading')),
      kind: 'growth',
      text:
        'לא הגעת למה שמתחת להתנהגות. שאלה פתוחה ביחידות, וסבלנות כשהוא מסיט לכדורסל, ' +
        'היו יכולות לפתוח את זה.',
    },

    /* ---------------------------------------------------- insight */
    {
      when: { op: 'always' },
      kind: 'insight',
      text:
        'מה שקרה לאלון: אבא שלו עזב לפני חודשיים, אמא עובדת במשמרות בוקר, והוא לוקח כל ' +
        'בוקר את אחותו בת השש לבית הספר. הוא ישן ארבע-חמש שעות בלילה, ואמא ביקשה ממנו לא ' +
        'לספר לאף אחד.',
    },
    {
      when: { op: 'always' },
      kind: 'insight',
      text:
        'מתחת לזה, קושי בקריאה שהוא מסתיר מכיתה ג\'. כשהיה ישן מספיק הוא הצליח לפצות. ' +
        'עכשיו הוא עייף מדי, והבדיחה מול הכיתה היא הדרך שלו לא להיראות נתקע. ההפרעה ' +
        'הייתה הגנה, לא התרסה.',
    },
    {
      when: noFlag('knows_reading'),
      kind: 'insight',
      text:
        'את הקריאה הוא לא סיפר לך. הרמז היה שם: המבט הארוך מדי על הדף, רגע לפני כל בדיחה.',
    },
    {
      when: hasFlag('mom_informed'),
      kind: 'insight',
      text:
        'אמא שלו לא ידעה כמה זה קשה לו. מבחינתו הוא הגן עליה. מבחינתה, היא לא ידעה שיש ' +
        'ממה להגן.',
    },
    {
      when: hasFlag('called_against_wish'),
      kind: 'insight',
      text:
        'בשבילו, השיחה הביתה לא הייתה עזרה אלא הוכחה שאם הוא מספר, זה יוצא משליטתו. ' +
        'בפעם הבאה שיהיה לו קשה, סביר שיספר פחות.',
    },
    {
      when: atLeast(insight, 35),
      kind: 'insight',
      text: 'בסוף הוא עצמו התחיל לראות את הקשר בין העייפות, הקריאה והבדיחות. זה כבר שלו.',
    },
  ],
};

/**
 * The first teacher's case: a ninth-grader who went from fine to
 * disruptive in three weeks.
 *
 * Alon is written as a kid, not as a behaviour problem: he is funny and
 * quick, he draws caricatures of everyone in the margins of his notebook,
 * he follows Maccabi with Ido from the back row, and he wants mostly to not
 * be the class problem and to keep his mother's secret. The disruption is
 * the visible tenth of something else, and the case is built so the player
 * can solve the classroom without ever finding out what, which is the most
 * common way this actually goes.
 *
 * Several approaches end well, differently: a calm private boundary that
 * leads to an agreed signal; humor in the moment and a curious conversation
 * that reaches home; quiet proximity and a note that leads to an adjusted
 * task. Public shaming and threats cost the relationship, and warmth with
 * no structure leaves him liked and unchanged.
 */
export const alon: PatientCase = {
  id: 'alon',
  name: 'אלון',
  age: 14,
  presenting: 'מתלמיד שמשתתף לתלמיד שמפריע, בתוך שלושה שבועות',
  referral: 'תלמיד בכיתה ט\' שלך בספרות. המחנכת אמרה בחדר המורים שגם אצלה הוא "לא אותו ילד".',
  topics: ['reading', 'home', 'peers', 'authority'],
  role: 'teacher',
  voice: 'm',

  // He liked this teacher well enough a month ago, so not hostile; tired
  // and already braced, so guarded and somewhat activated.
  initialVitals: { alliance: 45, distress: 50, insight: 8, defenses: 62 },

  sessions: [
    {
      entryNode: 'e1_open',
      turnBudget: 7,
      briefing:
        'שיעור ספרות, כיתה ט\'3, עשרים ושמונה תלמידים. אלון היה תלמיד בסדר גמור עד לפני ' +
        'שלושה שבועות. מאז הוא מאחר, ישן על השולחן או בטלפון, ופעמיים "עשה הצגה" מול ' +
        'הכיתה. היום קוראים בתורות. כל מה שתעשה, הכיתה רואה.',
    },
    {
      entryNode: 'e2_open',
      turnBudget: 8,
      briefing:
        'למחרת, בהפסקה הגדולה. אין קהל. יש לך עשרים דקות, ומה שהוא יספר תלוי במה שקרה ' +
        'אתמול ובמה שתעשה עכשיו.',
    },
    {
      entryNode: 'e3_open',
      turnBudget: 7,
      briefing:
        'שבוע אחרי. מה שעשית בשני המפגשים הקודמים כבר הספיק להשפיע. מחר ישיבת צוות, ' +
        'ותצטרך להחליט מה מציעים לאלון.',
    },
  ],

  nodes: {
    ...encounter1,
    ...encounter2,
    ...encounter3,
  },

  presentation: {
    sessionMarker: '— מפגש {n} —',
    timeUpNote: 'הצלצול קטע את זה באמצע.',
    dropoutNote: 'הוא כבר לא מחכה לך אחרי השיעור. מבחינתו, אתה עוד מבוגר אחד שלא הבין.',
    didNotFollow: '(מרים גבה) מה? לא הבנתי מה אתה רוצה ממני.',
    techniqueLabels: {
      reflection: 'שיקוף',
      validation: 'הכרה ברגש',
      openQuestion: 'שאלה פתוחה',
      psychoeducation: 'הסבר',
      interpretation: 'השערה',
      confrontation: 'עימות',
      silence: 'המתנה',
      boundary: 'גבול',
    },
    signals,
    // The end-of-encounter gist, in a teacher's words. Same triggers as the
    // therapy lines; a classroom is not a room he leaves "less alone".
    summaryLines: {
      opened: 'משהו בו התרכך כלפיך. הוא יצא קצת פחות לבד משנכנס.',
      ruptured: 'משהו נסדק ביניכם. הוא נסגר לקראת הסוף.',
      insight: 'הוא ראה משהו על עצמו, ואולי גם אתה.',
      pleasantNothing: 'מפגש נעים. שום דבר לא זז.',
      guarded: 'הוא נעול יותר משהיה בתחילת המפגש.',
      overwhelmed: 'הוא יוצא מוצף. זה ילך איתו להמשך היום.',
      quiet: 'מפגש שקט.',
    },
    debrief,
  },
};
