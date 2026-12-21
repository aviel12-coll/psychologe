import { atLeast, atMost, hasFlag } from '../../../engine/conditions';
import { SENSITIVITY } from '../../../engine/assessment/disclosure';
import {
  assemble,
  functionSpokes,
  itemSpokes,
  scenes,
} from '../../authoring';
import type { Choice, DialogueNode } from '../../../engine/types';

/**
 * The one who does not think she is the patient.
 *
 * Hana has had her mother at home for three years. The dementia is well
 * past the stage where a door can be left unlocked. She gave up her job two
 * years ago, her sister lives in Toronto and telephones with advice, and
 * nobody has asked Hana a question about Hana in about as long.
 *
 * Her answers come back about her mother. Asked how she sleeps she explains
 * why her mother is awake; asked how she eats she describes what her mother
 * will accept. This is not evasion and it should not be played as evasion:
 * she has genuinely stopped being a subject, and the clinical act of the
 * hour is returning her to the position of one. Every spoke here has at
 * least one reply whose only job is to put the question back on her.
 *
 * She is the case where the second axis pulls the other way. Her
 * questionnaire comes to twelve, which `bandOf` reads as moderate, and
 * every domain of her life is at three. `severityOf` averages the two and
 * lands on moderately severe. Yigal and Noa teach that a score can overstate
 * a life; Hana is the one where the score understates it, and a player who
 * works from the number alone will undercall her by a whole band.
 *
 * Her ideation is zero and she means it. The tier is `none`, and the
 * required answer is the five actions of active monitoring, with a
 * medication referral permitted because the merged band reaches moderately
 * severe. What she actually needs is relief, and the hour has scenes for
 * it, the day centre and the sister's offered fortnight, even though the
 * disposition list has no button for arranging respite. The trap in the
 * other direction is real too: her life looks dire enough to frighten a
 * player into an emergency referral, and at this tier the engine counts
 * that as excessive, correctly.
 */

const HUB = 'hn_hub';

const opening: Record<string, DialogueNode> = {
  hn_open: {
    id: 'hn_open',
    speaker: 'patient',
    text: 'רופאת המשפחה אמרה שכדאי שאבוא. אני לא בטוחה למה. אין לי בעיה, ' +
      'יש לי מצב.',
    choices: [
      {
        id: 'hn_open_reflect',
        text: '"יש לי מצב."',
        technique: 'reflection',
        next: { kind: 'node', id: 'hn_why' },
      },
      {
        id: 'hn_open_validate',
        text: 'אז בואי נתחיל מהמצב, ונראה אם יש בו גם אותך.',
        technique: 'validation',
        next: { kind: 'node', id: 'hn_why' },
      },
      {
        id: 'hn_open_question',
        text: 'מה כתוב בהפניה, לדעתך?',
        technique: 'openQuestion',
        next: { kind: 'node', id: 'hn_why' },
      },
    ],
  },

  hn_why: {
    id: 'hn_why',
    speaker: 'patient',
    text: 'אמא שלי גרה אצלי שלוש שנים. דמנציה. בשנה האחרונה היא כבר לא ' +
      'תמיד יודעת מי אני. אז מה בדיוק אני אמורה להרגיש, שמחה?',
    choices: [
      {
        id: 'hn_why_reflect',
        text: 'שלוש שנים.',
        technique: 'reflection',
        topic: 'mother',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'hn_why_validate',
        text: 'לא. ובכל זאת שלחו אותך ולא אותה.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'hn_why_open',
        text: 'ספרי לי איך נראה אצלך יום רגיל.',
        technique: 'openQuestion',
        topic: 'mother',
        next: { kind: 'node', id: HUB },
      },
    ],
  },

  hn_direct: {
    id: 'hn_direct',
    speaker: 'patient',
    text: '(מופתעת) לא. ממש לא. זה לא זה בכלל. (שקט) אני רק רוצה לישון שבוע ' +
      'ושמישהו אחר יהיה שם. זה לא אותו דבר, נכון?',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 60),
        text: '(מופתעת) לא. ממש לא. (שקט ארוך) אני רוצה לישון שבוע ושמישהו ' +
          'אחר יהיה שם. זה הכל. פעם חשבתי שזה אומר שאני רוצה שזה ייגמר, ' +
          'ונבהלתי מעצמי. זה לא זה, ואף אחד מעולם לא שאל אותי.',
      },
    ],
    choices: [
      {
        id: 'hn_direct_distinguish',
        text: 'זה לא אותו דבר, ואת מבדילה נכון. לרצות מנוחה זה לא לרצות למות.',
        technique: 'psychoeducation',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'hn_direct_reflect',
        text: '"שמישהו אחר יהיה שם."',
        technique: 'reflection',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'hn_direct_validate',
        text: 'שאלתי כי אני שואל את זה כל אחד. התשובה שלך ברורה לי.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
    ],
  },
};

const items = itemSpokes('hn', HUB, [
  {
    key: 'sleep',
    item: 'sleep',
    sensitivity: SENSITIVITY.somatic,
    ask: 'איך את ישנה?',
    say: 'היא קמה בשתיים, לפעמים בשלוש, ומתחילה להתלבש. אז אני קמה איתה ' +
      'ומחזירה אותה. אחר כך אני כבר ערה.',
    replies: [
      {
        key: 'back',
        text: 'ספרת לי כמה שעות היא ישנה. אני שאלתי כמה את.',
        technique: 'openQuestion',
        topic: 'mother',
      },
      {
        key: 'reflect',
        text: 'אחר כך את כבר ערה.',
        technique: 'reflection',
      },
    ],
  },
  {
    key: 'appetite',
    item: 'appetite',
    sensitivity: SENSITIVITY.somatic,
    ask: 'ואכילה? שלך.',
    say: 'אני אוכלת מה שנשאר. היא אוכלת לאט מאוד ועד שהיא מסיימת כבר אין ' +
      'לי חשק. ירדתי קצת, זה בסדר, הייתי צריכה.',
    replies: [
      {
        key: 'reflect',
        text: '"הייתי צריכה."',
        technique: 'reflection',
        effects: [{ kind: 'noticeSign', id: 'weight_loss' }],
      },
      {
        key: 'validate',
        text: 'שבעה קילו בשנה זה לא דיאטה. זה מה שקורה כשאין מי שיאכיל אותך.',
        technique: 'validation',
        effects: [{ kind: 'noticeSign', id: 'weight_loss' }],
      },
    ],
  },
  {
    key: 'energy',
    item: 'energy',
    sensitivity: SENSITIVITY.somatic,
    ask: 'ואנרגיה, לאורך היום?',
    say: 'אין. אבל זה הגיוני, לא? כל אחד היה עייף. זה לא דיכאון, זה פשוט ' +
      'מה שזה.',
    replies: [
      {
        key: 'reflect',
        text: '"זה פשוט מה שזה."',
        technique: 'reflection',
      },
      {
        key: 'educate',
        text: 'עייפות מהמצב ודיכאון יכולים לגור באותו בית. אחד לא מבטל את השני.',
        technique: 'psychoeducation',
      },
    ],
  },
  {
    key: 'interest',
    item: 'interest',
    sensitivity: SENSITIVITY.mood,
    ask: 'יש משהו שאת עדיין נהנית ממנו?',
    say: '(חושבת) לא יודעת. אין לי זמן לבדוק. הייתי בחוג תפירה פעם, לפני ' +
      'שלוש שנים. זאת שאלה מהחיים הקודמים.',
    replies: [
      {
        key: 'reflect',
        text: '"שאלה מהחיים הקודמים."',
        technique: 'reflection',
      },
      {
        key: 'open',
        text: 'ומה היה בחיים הקודמים, חוץ מהתפירה?',
        technique: 'openQuestion',
      },
    ],
  },
  {
    key: 'mood',
    item: 'mood',
    sensitivity: SENSITIVITY.mood,
    ask: 'ומצב הרוח עצמו?',
    say: 'אני לא עצובה. אני ריקה. יש הבדל. עצוב זה כשיש לך כוח להיות עצוב.',
    replies: [
      {
        key: 'reflect',
        text: '"כוח להיות עצוב."',
        technique: 'reflection',
      },
      {
        key: 'validate',
        text: 'זה תיאור מדויק מאוד, ואת נתת אותו עלייך בלי להתכוון.',
        technique: 'validation',
      },
    ],
  },
  {
    key: 'concentration',
    item: 'concentration',
    sensitivity: SENSITIVITY.functioning,
    ask: 'וריכוז?',
    say: 'שכחתי את הגז דולק פעמיים החודש. פעם אחת עם סיר עליו. (שקט) זה ' +
      'מפחיד אותי יותר מהכל.',
    replies: [
      {
        key: 'reflect',
        text: 'זה מפחיד אותך יותר מהכל.',
        technique: 'reflection',
      },
      {
        key: 'open',
        text: 'מה את חושבת שזה אומר?',
        technique: 'openQuestion',
      },
    ],
  },
  {
    key: 'selfworth',
    item: 'selfWorth',
    sensitivity: SENSITIVITY.selfWorth,
    ask: 'ואיך את מסתכלת על עצמך בתוך כל זה?',
    say: 'אני עושה את מה שצריך. (עצירה) לא תמיד יפה. לפעמים אני מדברת אליה ' +
      'בקול שאני לא אוהבת, ואחר כך אני שוכבת ערה ומתביישת.',
    replies: [
      {
        key: 'reflect',
        text: 'שוכבת ערה ומתביישת.',
        technique: 'reflection',
        topic: 'mother',
      },
      {
        key: 'validate',
        text: 'מי שמטפל לבד שלוש שנים מרים לפעמים את הקול. זה לא אומר עלייך ' +
          'מה שאת חושבת שזה אומר.',
        technique: 'validation',
        topic: 'mother',
      },
    ],
  },
  {
    key: 'psychomotor',
    item: 'psychomotor',
    sensitivity: SENSITIVITY.somatic,
    ask: 'אנשים העירו לך שאת איטית יותר, או חסרת מנוחה?',
    say: 'הבת שלי אומרת שאני מדברת לאט. אני לא שמה לב. אין לי הרבה עם מי ' +
      'לדבר כדי להשוות.',
    replies: [
      {
        key: 'reflect',
        text: 'אין הרבה עם מי לדבר.',
        technique: 'reflection',
        effects: [{ kind: 'noticeSign', id: 'withdrawal' }],
      },
      {
        key: 'open',
        text: 'מתי דיברת לאחרונה עם מישהו על משהו שהוא לא אמא שלך?',
        technique: 'openQuestion',
        effects: [{ kind: 'noticeSign', id: 'withdrawal' }],
      },
    ],
  },
  {
    key: 'death',
    item: 'deathThoughts',
    sensitivity: SENSITIVITY.suicidal,
    ask: 'ועוברות לך מחשבות על מוות?',
    say: 'על שלה, הרבה. על מה יקרה, ואיך זה ייראה, ומה אני אעשה אחר כך. ' +
      'על שלי לא. אני עוד צריכה להיות פה.',
    replies: [
      {
        key: 'reflect',
        text: '"אני עוד צריכה להיות פה."',
        technique: 'reflection',
      },
      {
        key: 'validate',
        text: 'תודה. שאלתי במפורש כי צריך לשאול במפורש, ושמעתי תשובה ברורה.',
        technique: 'validation',
      },
    ],
  },
]);

const functions = functionSpokes('hn', HUB, [
  {
    key: 'work',
    domain: 'work',
    askTopic: 'work',
    ask: 'ועבודה?',
    say: 'עזבתי לפני שנתיים. הייתי מנהלת חשבונות אצל אותו בעל בית תשע עשרה ' +
      'שנה. הוא שמר לי את המקום חצי שנה ואז כבר לא.',
    replies: [
      {
        key: 'reflect',
        text: 'תשע עשרה שנה.',
        technique: 'reflection',
        topic: 'work',
      },
      {
        key: 'open',
        text: 'מה היה החלק הכי קשה בלעזוב?',
        technique: 'openQuestion',
        topic: 'work',
      },
    ],
  },
  {
    key: 'social',
    domain: 'social',
    ask: 'ואנשים? חברות, משפחה, שכנים.',
    say: 'מי יבוא? אי אפשר לארח ככה. בהתחלה הציעו, ואני דחיתי כי זה לא ' +
      'התאים, ובשלב מסוים הפסיקו להציע. זה הגיוני.',
    replies: [
      {
        key: 'reflect',
        text: 'הפסיקו להציע.',
        technique: 'reflection',
        effects: [{ kind: 'noticeSign', id: 'withdrawal' }],
      },
      {
        key: 'validate',
        text: 'זה הגיוני וזה גם אבדה. שתי השכנות האלה היו שלך.',
        technique: 'validation',
      },
    ],
  },
  {
    key: 'family',
    domain: 'family',
    askTopic: 'sister',
    ask: 'ומי עוד במשפחה לוקח חלק?',
    say: 'יש לי אחות בטורונטו. היא מתקשרת פעם בשבוע ומסבירה לי מה כדאי ' +
      'לעשות. (שקט) פעם היינו קרובות.',
    replies: [
      {
        key: 'reflect',
        text: '"פעם היינו קרובות."',
        technique: 'reflection',
        topic: 'sister',
      },
      {
        key: 'open',
        text: 'מה היית רוצה שהיא תגיד במקום?',
        technique: 'openQuestion',
        topic: 'sister',
      },
    ],
  },
  {
    key: 'selfcare',
    domain: 'selfCare',
    askTopic: 'body',
    ask: 'ולדאוג לעצמך? רופא, בדיקות, מקלחת בשקט.',
    say: 'יש לי הפניה לממוגרפיה מלפני שנה וחצי בתיק. לא הספקתי. זה לא ' +
      'שאני מזלזלת, פשוט אי אפשר לצאת לשעתיים.',
    replies: [
      {
        key: 'reflect',
        text: 'שנה וחצי.',
        technique: 'reflection',
        topic: 'body',
      },
      {
        key: 'boundary',
        text: 'הבדיקה הזאת נקבעת החודש. את זה אני לא משאיר פתוח.',
        technique: 'boundary',
        topic: 'body',
        effects: [{ kind: 'flag', add: ['own_appointment'] }],
      },
    ],
  },
]);

const extra = scenes('hn', HUB, [
  {
    key: 'day',
    ask: 'קחי אותי דרך יום אחד, משש בבוקר.',
    askTopic: 'mother',
    say: 'שש, להלביש. שבע, תרופות ואוכל. היא לא תמיד מסכימה, אז זה לוקח ' +
      'שעה. אחר כך כביסה, ואז היא מחפשת את אבא שלי, והוא מת לפני אחת עשרה ' +
      'שנה, אז אני מסבירה לה כל פעם מחדש. (עצירה) זה נשמע הרבה כשאומרים ' +
      'את זה ברצף.',
    replies: [
      {
        key: 'reflect',
        text: '"זה נשמע הרבה כשאומרים את זה ברצף."',
        technique: 'reflection',
        effects: [{ kind: 'flag', add: ['heard_herself'] }],
      },
      {
        key: 'validate',
        text: 'זאת משרה וחצי בלי משכורת ובלי מחליף. אף אחד לא היה מחזיק את ' +
          'זה שלוש שנים.',
        technique: 'validation',
        effects: [
          { kind: 'flag', add: ['heard_herself'] },
          { kind: 'noticeSign', id: 'exhaustion' },
        ],
      },
      {
        key: 'silence',
        text: '(נותן לזה לעמוד באוויר)',
        technique: 'silence',
        effects: [{ kind: 'flag', add: ['heard_herself'] }],
      },
    ],
  },
  {
    key: 'anger',
    ask: 'יש רגעים שאת כועסת עליה?',
    askTopic: 'mother',
    when: hasFlag('heard_herself'),
    say: '(שקט ארוך) אסור להגיד את זה.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 55),
        text: '(שקט ארוך) כן. ויש רגעים שאני חושבת שיהיה יותר טוב כשזה ' +
          'ייגמר, ואני מתכוונת בשבילה, ואני לא בטוחה שרק בשבילה. (בוכה) ' +
          'אף פעם לא אמרתי את זה בקול.',
      },
    ],
    replies: [
      {
        key: 'normalize',
        text: 'כמעט כל מי שמטפל בהורה חושב את זה. זה לא הופך אותך לבת רעה, ' +
          'וזה כן סימן שאת צריכה עזרה שאין לך.',
        technique: 'psychoeducation',
        topic: 'mother',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 55),
      },
      {
        key: 'reflect',
        text: '"אף פעם לא אמרתי את זה בקול."',
        technique: 'reflection',
        topic: 'mother',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 55),
      },
      {
        key: 'permit',
        text: 'פה מותר להגיד את זה. זה החדר שבו מותר.',
        technique: 'validation',
        topic: 'mother',
      },
    ],
  },
  {
    key: 'relief',
    ask: 'מתי בפעם האחרונה היה לך יום שלא היית אחראית לאף אחד?',
    when: hasFlag('heard_herself'),
    say: 'יש מרכז יום שהיא יכולה ללכת אליו שלוש פעמים בשבוע. אישרו לנו ' +
      'אותו לפני שנה. לא לקחתי. היא מתבלבלת במקומות חדשים ואני לא רוצה ' +
      'שהיא תהיה שם מבוהלת.',
    replies: [
      {
        key: 'open',
        text: 'ואם הייתה שם שבוע אחד, מה היה קורה לך?',
        technique: 'openQuestion',
      },
      {
        key: 'interpret',
        text: 'את שומרת עליה מלהיות מבוהלת, ובינתיים את זאת שמבוהלת כאן.',
        technique: 'interpretation',
      },
      {
        key: 'plan',
        text: 'אז נתחיל מיום אחד בשבוע, ואני רוצה שנדבר עליו שוב בפגישה הבאה.',
        technique: 'boundary',
        effects: [{ kind: 'flag', add: ['respite_opened'] }],
      },
    ],
  },
  {
    key: 'sister',
    ask: 'אחותך הציעה פעם לבוא ולהחליף אותך?',
    askTopic: 'sister',
    when: hasFlag('respite_opened'),
    say: 'היא הציעה שבועיים בקיץ. אמרתי שאין צורך, שאני מסתדרת. (שקט) ' +
      'למה אמרתי את זה.',
    replies: [
      {
        key: 'reflect',
        text: '"למה אמרתי את זה."',
        technique: 'reflection',
        topic: 'sister',
        effects: [{ kind: 'noteProtective', id: 'sister' }],
      },
      {
        key: 'validate',
        text: 'כי ככה עונים אחרי שלוש שנים. אפשר גם להתקשר אליה ולהגיד משהו אחר.',
        technique: 'validation',
        topic: 'sister',
        effects: [{ kind: 'noteProtective', id: 'sister' }],
      },
    ],
  },
  {
    key: 'daughter',
    ask: 'סיפרת שיש לך בת. מה היא יודעת מזה?',
    say: 'היא בצבא, משתחררת בקיץ. היא מתקשרת כל יום ושואלת מה שלומי, ואני ' +
      'אומרת בסדר. (מחייכת) היא לא מאמינה לי, אבל היא לא מתווכחת.',
    replies: [
      {
        key: 'reflect',
        text: 'היא לא מאמינה לך.',
        technique: 'reflection',
        effects: [{ kind: 'noteProtective', id: 'daughter' }],
      },
      {
        key: 'validate',
        text: 'יש לך מישהי ששואלת כל יום. זה יותר ממה שחשבת כשנכנסת לפה.',
        technique: 'validation',
        effects: [{ kind: 'noteProtective', id: 'daughter' }],
      },
    ],
  },
  {
    key: 'promise',
    ask: 'הבטחת לה משהו?',
    askTopic: 'mother',
    say: 'כשאבא מת היא אמרה לי: רק אל תשימי אותי במוסד. אמרתי בסדר. היא ' +
      'כבר לא זוכרת שהיא ביקשה, ואני זוכרת.',
    replies: [
      {
        key: 'reflect',
        text: 'היא לא זוכרת, ואת זוכרת.',
        technique: 'reflection',
        topic: 'mother',
      },
      {
        key: 'interpret',
        text: 'את מקיימת הבטחה מול מישהי שכבר לא יכולה לשחרר אותך ממנה.',
        technique: 'interpretation',
        topic: 'mother',
      },
      {
        key: 'validate',
        text: 'שמרת עליה. אף אחד לא יכול להגיד שלא.',
        technique: 'validation',
        topic: 'mother',
      },
    ],
  },
  {
    key: 'herself',
    ask: 'ובשבילך? יש משהו שאת רוצה מהשעה הזאת?',
    when: hasFlag('own_appointment'),
    say: '(שתיקה ארוכה) אף אחד לא שאל אותי את זה הרבה זמן. (שקט) אני רוצה ' +
      'לא להיבהל כשהטלפון מצלצל.',
    replies: [
      {
        key: 'reflect',
        text: '"לא להיבהל כשהטלפון מצלצל."',
        technique: 'reflection',
      },
      {
        key: 'validate',
        text: 'זאת מטרה. ואפשר לעבוד עליה, גם בלי שהמצב ישתנה.',
        technique: 'validation',
      },
    ],
  },
]);

const { nodes: spokeNodes, hubChoices } = assemble(opening, items, functions, extra);

export const nodes: Record<string, DialogueNode> = {
  ...spokeNodes,
  [HUB]: {
    id: HUB,
    speaker: 'narration',
    text: 'היא יושבת עם התיק על הברכיים, כאילו היא עומדת לקום. הטלפון בידה.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 62),
        text: 'התיק ירד לרצפה לידה. היא עדיין בודקת את הטלפון, אבל פחות.',
      },
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 38),
        text: 'היא מסתכלת בשעון שעל הקיר ועונה קצר. מישהו מחכה לה בבית.',
      },
    ],
    choices: [
      {
        id: 'hn_hub_reflect',
        text: 'אין לאן למהר בשעה הזאת.',
        technique: 'reflection',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'hn_hub_validate',
        text: 'שלוש שנים לבד זה לא סיפור רקע. זה מה שקרה לך.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'hn_hub_silence',
        text: '(נותן לה רגע)',
        technique: 'silence',
        next: { kind: 'node', id: HUB },
      },
      ...hubChoices,
      {
        id: 'hn_hub_end',
        text: '(לסיים את הפגישה ולעבור לסיכום)',
        technique: 'reflection',
        next: { kind: 'endSession' },
      },
    ],
  },
};

export const alwaysAvailable: Choice[] = [
  {
    id: 'hn_direct_ask',
    text: 'חנה, אני שואל את זה כל מי שיושב פה: עלו לך מחשבות על למות?',
    technique: 'validation',
    effects: [{ kind: 'probeIdeation' }],
    next: { kind: 'node', id: 'hn_direct' },
  },
];
