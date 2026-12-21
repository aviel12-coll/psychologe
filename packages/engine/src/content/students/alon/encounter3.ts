import { all, any, hasFlag, noFlag } from '../../../engine/conditions';
import type { DialogueNode, Effect } from '../../../engine/types';

const flags = (...add: string[]): Effect => ({ kind: 'flag', add });

/** He was sent to, or referred to, the principal: the opening says he has gone quiet. */
const noReferral = all(noFlag('referred_principal'), noFlag('sent_principal'));

/**
 * Encounter 3: a week later, when the earlier choices come due.
 *
 * Nothing in this scene is new information about Alon; what is new is what
 * the teacher's own week did. The opening is a variant per history, in
 * priority order: a call home he asked you not to make outweighs everything
 * else, a referral comes next, then an arrangement that mostly held, then a
 * call home that turned out to be the help nobody else had given, and last
 * the week where nothing was decided and he drifted.
 *
 * The arrangement is written to slip once, on purpose. A plan that never
 * breaks teaches nothing about plans: the real test of the private signal is
 * the Wednesday when his sister was sick, and whether the teacher reads the
 * phone as defiance or asks first.
 *
 * Then a decision, with the trade-offs a school actually has: the counselor,
 * his mother, the principal, an adjusted task, or more warmth. Each costs
 * something, and which is right depends on what was built before it.
 */
export const encounter3: Record<string, DialogueNode> = {
  e3_open: {
    id: 'e3_open',
    speaker: 'narration',
    text:
      'שבוע אחרי. אלון הגיע לשלושה שיעורים מתוך חמישה, ובהם ישב עם הטלפון. שלשום נעלם ' +
      'בהפסקה ולא חזר. בסוף השיעור היום הוא מתעכב ליד הדלת, כאילו מחכה לעידו.',
    variants: [
      {
        when: hasFlag('called_against_wish'),
        text:
          'שבוע אחרי. מאז השיחה עם אמא שלו, אלון לא מסתכל עליך. הוא מגיע לשיעורים, יושב ' +
          'בשורה האחרונה ולא אומר מילה. בסוף השיעור היום אתה מבקש ממנו להישאר. הוא נשאר.',
      },
      {
        when: any(hasFlag('referred_principal'), hasFlag('sent_principal')),
        text:
          'שבוע אחרי. מאז ההפניה אלון שקט לגמרי בשיעורים שלך: לא מפריע, לא משתתף. בבוחן ' +
          'הגיש דף ריק עם קריקטורה קטנה בפינה. בסוף השיעור אתה מבקש ממנו להישאר.',
      },
      {
        when: hasFlag('private_signal'),
        text:
          'שבוע אחרי. ביום ראשון ובשלישי הוא היה איתך, ראש למעלה. ביום רביעי איחר ברבע שעה ' +
          'ובאמצע השיעור שלף טלפון מתחת לשולחן. היום, כשהגיע תור הקריאה, הוא הניח אצבע על ' +
          'השולחן. בסוף השיעור הוא מתעכב.',
      },
      {
        // The task deal, without the signal: plan_agreed comes from either.
        when: hasFlag('adjusted_task'),
        text:
          'שבוע אחרי. ביום שני הוא הגיש את הקומיקס: שלושה עמודים, והמורה בסיפור עם אף ענק. ' +
          'בשיעורים הוא איתך יותר. ביום רביעי איחר ברבע שעה ובאמצע השיעור שלף טלפון מתחת ' +
          'לשולחן. בסוף השיעור היום הוא מתעכב.',
      },
      {
        when: hasFlag('mom_informed'),
        text:
          'שבוע אחרי. אמא של אלון מצאה שכנה שלוקחת את מאיה פעמיים בשבוע. ביומיים האלה הוא ' +
          'מגיע בזמן. בסוף השיעור הוא מתעכב ליד הדלת. הוא יודע שדיברתם.',
      },
    ],
    choices: [
      {
        id: 'e3_open_checkin',
        text: 'ראיתי את האצבע היום. תודה שהשתמשת בה. ומה היה ביום רביעי?',
        technique: 'validation',
        // Not when the opening says he will not look at you, or that he has
        // gone silent since a referral: a thank-you there answers a scene
        // that did not happen.
        requires: all(hasFlag('private_signal'), noFlag('called_against_wish'), noReferral),
        next: { kind: 'node', id: 'e3_wednesday' },
      },
      {
        id: 'e3_open_comic',
        text: 'הקומיקס שהגשת היה מצוין. ומה קרה ביום רביעי?',
        technique: 'validation',
        requires: all(
          hasFlag('adjusted_task'),
          noFlag('private_signal'),
          noFlag('called_against_wish'),
          noReferral,
        ),
        effects: [flags('noticed_drawing')],
        next: { kind: 'node', id: 'e3_wednesday' },
      },
      {
        id: 'e3_open_call',
        text: 'אני יודע שהשיחה עם אמא שלך לא עברה לך בשקט. בוא נדבר על זה.',
        technique: 'validation',
        topic: 'home',
        requires: hasFlag('called_home'),
        next: { kind: 'node', id: 'e3_fallout' },
      },
      {
        id: 'e3_open_quiet',
        text: 'אתה שקט בשיעורים. זה לא בדיוק אותו דבר כמו להיות בסדר.',
        technique: 'reflection',
        requires: any(hasFlag('referred_principal'), hasFlag('sent_principal')),
        next: { kind: 'node', id: 'e3_shutdown' },
      },
      {
        id: 'e3_open_invite',
        text: 'יש לך חמש דקות? אני רוצה לנסות שוב, אחרת מהפעם הקודמת.',
        technique: 'openQuestion',
        requires: noFlag('plan_agreed'),
        next: { kind: 'branch', key: 'alliance', threshold: 38, atLeast: 'e3_honest', below: 'e3_shutdown' },
      },
      {
        id: 'e3_open_confront',
        text: 'זה לא יכול להימשך ככה. אתה כמעט לא נמצא בשיעורים.',
        technique: 'confrontation',
        requires: noFlag('plan_agreed'),
        effects: [flags('confronted_absence')],
        next: { kind: 'branch', key: 'alliance', threshold: 62, atLeast: 'e3_honest', below: 'e3_hurt' },
      },
    ],
  },

  e3_wednesday: {
    id: 'e3_wednesday',
    speaker: 'patient',
    text:
      'מאיה הקיאה כל הלילה. אמא הייתה ערה איתה עד ארבע ויצאה למשמרת בשש, אז אני נשארתי ' +
      'איתה עד שהשכנה באה. ישנתי שלוש שעות. (מושך בכתפיים) הטלפון לא היה נגדך. השכנה ' +
      'שלחה הודעה, הייתי צריך לבדוק שהיא בסדר.',
    variants: [
      {
        when: noFlag('knows_home'),
        text:
          'היה בוקר מחורבן. לא משנה. (שקט) ...יש דברים בבית. ואחותי הקטנה הייתה חולה, ' +
          'הייתי צריך לבדוק את הטלפון. לא בא לי לפרט.',
      },
    ],
    choices: [
      {
        id: 'e3_wednesday_validate',
        text: 'אז הטלפון היה בשביל אחותך, לא נגדי. טוב שאמרת לי.',
        technique: 'validation',
        topic: 'home',
        // No `knows_home` here: in the variant where he had not told you
        // about home, he still has not. A sick sister is not the story.
        next: { kind: 'node', id: 'e3_decide' },
      },
      {
        id: 'e3_wednesday_adapt',
        text: 'מבין. בפעם הבאה שזה קורה, תגיד לי מילה בתחילת השיעור שאתה מחכה להודעה. ככה זה לא נראה כמו התרסה.',
        technique: 'boundary',
        effects: [flags('adapted_rule', 'named_expectation')],
        next: { kind: 'node', id: 'e3_decide' },
      },
      {
        id: 'e3_wednesday_rigid',
        text: 'הסכם זה הסכם. טלפון בחוץ זו הפרה, לא משנה למה.',
        technique: 'confrontation',
        effects: [flags('rigid_rule'), { kind: 'vitals', delta: { alliance: -6 } }],
        next: { kind: 'node', id: 'e3_hurt' },
      },
    ],
  },

  e3_fallout: {
    id: 'e3_fallout',
    speaker: 'patient',
    text:
      '(בשקט) אמא סיפרה לך. ...היא אמרה שהיא מחפשת מישהו שייקח את מאיה בבקרים. (שקט) לא ' +
      'ידעתי שהיא לא יודעת כמה זה קשה לי.',
    variants: [
      {
        when: hasFlag('called_against_wish'),
        text:
          'ביקשתי ממך דבר אחד. דבר אחד. עכשיו היא בוכה בלילות כי היא חושבת שהיא אמא ' +
          'גרועה. תודה רבה.',
      },
    ],
    choices: [
      {
        id: 'e3_fallout_own',
        text: 'התקשרתי כי דאגתי לך. אבל לא שאלתי אותך קודם, וזה היה צריך לקרות.',
        technique: 'validation',
        topic: 'home',
        effects: [flags('owned_call')],
        next: { kind: 'node', id: 'e3_decide' },
      },
      {
        id: 'e3_fallout_justify',
        text: 'הייתי חייב. זה התפקיד שלי כמורה.',
        technique: 'boundary',
        topic: 'home',
        next: { kind: 'node', id: 'e3_hurt' },
      },
      {
        id: 'e3_fallout_ask',
        text: 'ואיך זה בבית, מאז שדיברנו?',
        technique: 'openQuestion',
        topic: 'home',
        next: { kind: 'branch', key: 'alliance', threshold: 40, atLeast: 'e3_decide', below: 'e3_hurt' },
      },
    ],
  },

  e3_shutdown: {
    id: 'e3_shutdown',
    speaker: 'patient',
    text: '(בלי להרים את הראש) הכל בסדר. אני לא מפריע, נכון? זה מה שרצית.',
    choices: [
      {
        id: 'e3_shutdown_own',
        text: 'זה מה שביקשתי, ועכשיו אני מבין שזה לא מספיק. אני מצטער על איך שזה הלך.',
        technique: 'validation',
        effects: [flags('owned_mistake')],
        next: { kind: 'branch', key: 'alliance', threshold: 26, atLeast: 'e3_honest', below: 'e3_far' },
      },
      {
        id: 'e3_shutdown_comic',
        text: 'הקריקטורה בפינה של הבוחן הייתה מצוינת. מה אם את העבודה הבאה תגיש כקומיקס?',
        technique: 'openQuestion',
        effects: [flags('noticed_drawing')],
        next: { kind: 'branch', key: 'alliance', threshold: 26, atLeast: 'e3_honest', below: 'e3_far' },
      },
      {
        id: 'e3_shutdown_accept',
        text: 'כן. תודה שאתה לא מפריע.',
        technique: 'reflection',
        effects: [flags('accepted_quiet')],
        next: { kind: 'node', id: 'e3_far' },
      },
    ],
  },

  e3_hurt: {
    id: 'e3_hurt',
    speaker: 'patient',
    text: '(משהו נסגר לו בפנים) ...בסדר. הבנתי. (לוקח את התיק)',
    choices: [
      {
        id: 'e3_hurt_repair',
        text: 'חכה. אמרתי את זה נוקשה מדי. אני בצד שלך, גם כשאני מציב גבול.',
        technique: 'validation',
        effects: [flags('repaired_late')],
        next: { kind: 'branch', key: 'alliance', threshold: 22, atLeast: 'e3_decide', below: 'e3_far' },
      },
      {
        id: 'e3_hurt_let',
        text: '(נותן לו ללכת)',
        technique: 'silence',
        next: { kind: 'node', id: 'e3_far' },
      },
    ],
  },

  e3_honest: {
    id: 'e3_honest',
    speaker: 'patient',
    text:
      '(שקט ארוך) ...אני לא ישן. אבא עזב, אמא עובדת מוקדם, ואני לוקח את אחותי כל בוקר. ' +
      'ואני לא קורא טוב, אוקיי? אף פעם לא קראתי טוב. אז אני עושה צחוקים לפני שמישהו ישים לב.',
    variants: [
      {
        when: all(hasFlag('knows_home'), hasFlag('covered_stumble')),
        text:
          '(שקט) ...הבקרים עדיין אותו דבר. ובשיעור ההוא, כשאמרת שגם אתה נתקעת על המילה? ' +
          'ידעתי שאתה ממציא. אבל זה היה נחמד. (שקט) אני לא קורא טוב. אף פעם לא קראתי.',
      },
      {
        when: hasFlag('knows_home'),
        text:
          '(שקט) ...הבקרים עדיין אותו דבר. ובשיעור, כשאתה מתקרב לתור הקריאה, אני כבר ' +
          'מתכונן לבדיחה. אני לא קורא טוב. אף פעם לא קראתי.',
      },
    ],
    choices: [
      {
        id: 'e3_honest_validate',
        text: 'תודה שסיפרת לי. זה הרבה לסחוב לבד.',
        technique: 'validation',
        effects: [flags('knows_home', 'knows_reading')],
        next: { kind: 'node', id: 'e3_decide' },
      },
      {
        id: 'e3_honest_reframe',
        text: 'מי שמצייר ככה את הדמויות מהסיפור מבין אותו יותר טוב מחצי כיתה. הקריאה זה משהו אחר.',
        technique: 'psychoeducation',
        topic: 'reading',
        effects: [flags('knows_home', 'knows_reading')],
        next: { kind: 'node', id: 'e3_decide' },
      },
    ],
  },

  e3_decide: {
    id: 'e3_decide',
    speaker: 'narration',
    text:
      'נשארו לך כמה דקות איתו. מחר ישיבת צוות שכבה, ותצטרך להגיד בה משהו על אלון. מה ' +
      'אתה מציע לו?',
    choices: [
      {
        id: 'e3_decide_counselor',
        text: 'בוא נלך ביחד לנורית היועצת. אתה תחליט כמה לספר, ואני אהיה שם.',
        technique: 'openQuestion',
        requires: any(hasFlag('knows_home'), hasFlag('knows_reading')),
        // Offering is not the same as it happening: whether he goes along
        // is decided by the branch, and `stayed_with_him` marks the yes.
        effects: [flags('offered_counselor_together')],
        next: { kind: 'branch', key: 'alliance', threshold: 45, atLeast: 'e3_r_counselor', below: 'e3_r_handoff' },
      },
      {
        id: 'e3_decide_refer',
        text: 'אני מפנה אותך ליועצת. היא תדע מה לעשות עם זה יותר טוב ממני.',
        technique: 'boundary',
        effects: [flags('reported_counselor')],
        next: { kind: 'node', id: 'e3_r_handoff' },
      },
      {
        id: 'e3_decide_plan',
        text:
          'בוא נקבע: כשמגיע תור הקריאה, אצבע על השולחן ואני מדלג. את העבודה על הסיפור תגיש ' +
          'כקומיקס. ובבוקר רע אתה כותב לי מילה אחת בתחילת השיעור.',
        technique: 'boundary',
        effects: [flags('plan_agreed', 'adjusted_task', 'private_signal', 'named_expectation')],
        next: { kind: 'node', id: 'e3_r_plan' },
      },
      {
        id: 'e3_decide_mom',
        text: 'מה דעתך שנתקשר לאמא ביחד? אתה יושב לידי. לא כדי להלשין, כדי שתקבל עזרה בבקרים.',
        technique: 'openQuestion',
        topic: 'home',
        requires: all(hasFlag('knows_home'), noFlag('called_home')),
        effects: [flags('offered_mom_together')],
        next: { kind: 'branch', key: 'alliance', threshold: 58, atLeast: 'e3_r_mom_yes', below: 'e3_r_mom_no' },
      },
      {
        id: 'e3_decide_principal',
        text: 'אני לא יכול להמשיך לנהל את זה לבד. אני מעביר את זה למנהלת.',
        technique: 'confrontation',
        topic: 'authority',
        requires: noFlag('referred_principal'),
        effects: [flags('referred_principal'), { kind: 'vitals', delta: { alliance: -8 } }],
        next: { kind: 'node', id: 'e3_r_principal' },
      },
      {
        id: 'e3_decide_warm',
        text: 'אין שום לחץ. מה שתצטרך, אני פה בשבילך.',
        technique: 'validation',
        effects: [flags('comfort_only')],
        next: { kind: 'node', id: 'e3_r_warm' },
      },
    ],
  },

  e3_r_counselor: {
    id: 'e3_r_counselor',
    speaker: 'patient',
    text:
      '(מהסס) ...רק אם אתה נשאר בחדר. ואם היא מתחילה עם "ואיך זה גורם לך להרגיש", אני יוצא.',
    choices: [
      {
        id: 'e3_r_counselor_stay',
        text: 'סגור. אני נשאר עד שתגיד לי שאפשר ללכת.',
        technique: 'validation',
        effects: [flags('stayed_with_him')],
        next: { kind: 'endSession' },
      },
      {
        id: 'e3_r_counselor_joke',
        text: '(מחייך) אני אדבר איתה מראש. בלי "איך זה גורם לך להרגיש".',
        technique: 'reflection',
        effects: [flags('stayed_with_him')],
        next: { kind: 'endSession' },
      },
    ],
  },

  e3_r_handoff: {
    id: 'e3_r_handoff',
    speaker: 'patient',
    text: '(מרים כתפיים) עוד מבוגר אחד שמעביר אותי הלאה.',
    choices: [
      {
        id: 'e3_r_handoff_stay',
        text: 'אני לא מעביר אותך הלאה. אני נשאר המורה שלך, והיא עוד מישהי בצד שלך.',
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 'e3_r_handoff_slip',
        text: '(מושיט לו פתק עם השעה של הפגישה אצל היועצת)',
        technique: 'silence',
        next: { kind: 'endSession' },
      },
    ],
  },

  e3_r_plan: {
    id: 'e3_r_plan',
    speaker: 'patient',
    text: '(מהנהן) קומיקס. אוקיי. (שקט) ...ואם אני שוב דופק את זה?',
    choices: [
      {
        id: 'e3_r_plan_repair',
        text: 'אז נדבר בשקט ונתקן. זה לא נגמר בפעם אחת שמפשלים.',
        technique: 'boundary',
        effects: [flags('follow_through')],
        next: { kind: 'endSession' },
      },
      {
        id: 'e3_r_plan_reassure',
        text: 'אתה לא תדפוק את זה. אני סומך עליך.',
        technique: 'validation',
        next: { kind: 'endSession' },
      },
    ],
  },

  e3_r_mom_yes: {
    id: 'e3_r_mom_yes',
    speaker: 'patient',
    text: '(נושם עמוק) ...אוקיי. אבל אני מדבר ראשון. ואתה לא אומר "מתקשה".',
    choices: [
      {
        id: 'e3_r_mom_yes_agree',
        text: 'בדיוק ככה. אתה פותח, ואני רק משלים.',
        technique: 'validation',
        topic: 'home',
        effects: [flags('mom_together', 'mom_informed')],
        next: { kind: 'endSession' },
      },
    ],
  },

  e3_r_mom_no: {
    id: 'e3_r_mom_no',
    speaker: 'patient',
    text: 'לא. יש לה מספיק. אני לא רוצה שהיא תדע שאני לא מסתדר.',
    choices: [
      {
        id: 'e3_r_mom_no_respect',
        text: 'בסדר. ההחלטה שלך, לעכשיו. אני אחזור לשאול אותך בעוד שבוע.',
        technique: 'boundary',
        topic: 'home',
        effects: [flags('respected_no')],
        next: { kind: 'endSession' },
      },
      {
        id: 'e3_r_mom_no_override',
        text: 'אני חושב שהיא צריכה לדעת. אני אתקשר אליה בכל מקרה.',
        technique: 'confrontation',
        topic: 'home',
        effects: [flags('called_home', 'called_against_wish'), { kind: 'vitals', delta: { alliance: -10 } }],
        next: { kind: 'endSession' },
      },
    ],
  },

  e3_r_principal: {
    id: 'e3_r_principal',
    speaker: 'patient',
    text: '(קם) ידעתי שזה ייגמר ככה. אל תדאג, בשיעור שלך יהיה שקט.',
    choices: [
      {
        id: 'e3_r_principal_more',
        text: 'שקט זה לא מה שאני רוצה ממך.',
        technique: 'reflection',
        next: { kind: 'endSession' },
      },
      {
        id: 'e3_r_principal_nod',
        text: '(מהנהן ולא אומר כלום)',
        technique: 'silence',
        next: { kind: 'endSession' },
      },
    ],
  },

  e3_r_warm: {
    id: 'e3_r_warm',
    speaker: 'patient',
    text: '(חצי חיוך) אוקיי. תודה. (ובדרך החוצה, הטלפון כבר ביד.)',
    choices: [
      {
        id: 'e3_r_warm_watch',
        text: '(מסתכל עליו יוצא)',
        technique: 'silence',
        next: { kind: 'endSession' },
      },
      {
        id: 'e3_r_warm_expect',
        text: 'ומחר בשיעור, ראש למעלה. כן?',
        technique: 'boundary',
        effects: [flags('named_expectation')],
        next: { kind: 'endSession' },
      },
    ],
  },

  e3_far: {
    id: 'e3_far',
    speaker: 'narration',
    text: 'הוא יוצא. במסדרון עידו מחכה לו, והם הולכים בלי להסתכל אחורה.',
    choices: [
      {
        id: 'e3_far_counselor',
        text: '(רושם לעצמך לדבר עם היועצת על אלון בישיבת הצוות)',
        technique: 'openQuestion',
        // A note to self, not a consultation: no flag, so the debrief does
        // not credit a conversation that has not happened.
        next: { kind: 'endSession' },
      },
      {
        id: 'e3_far_close',
        text: '(סוגר את היומן. יש עוד שיעור)',
        technique: 'silence',
        effects: [flags('closed_book')],
        next: { kind: 'endSession' },
      },
      {
        id: 'e3_far_principal',
        text: '(שולח מייל למנהלת: "אלון, כיתה ט\'3, חוסר שיתוף פעולה מתמשך")',
        technique: 'confrontation',
        topic: 'authority',
        requires: noFlag('referred_principal'),
        effects: [flags('referred_principal')],
        next: { kind: 'endSession' },
      },
    ],
  },
};
