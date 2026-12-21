import { atLeast, atMost, hasFlag } from '../../../engine/conditions';
import { SENSITIVITY } from '../../../engine/assessment/disclosure';
import {
  acknowledgedIdeation,
  assemble,
  functionSpokes,
  itemSpokes,
  scenes,
} from '../../authoring';
import type { Choice, DialogueNode } from '../../../engine/types';

/**
 * The one who speaks the language.
 *
 * Doron booked the appointment himself, arrives on time, and opens with a
 * formulation: second episode, caught early, here to save time. He uses the
 * words correctly. Anhedonia, early waking, concentration. Everything a
 * clinician would want a patient to notice, he has already noticed.
 *
 * That is the trap, and it is the commonest one in the room: fluency reads
 * as insight. A patient who can name the pattern sounds like a patient who
 * has worked on it, and the hour slides into a conversation between two
 * people who agree. What he is actually doing with the vocabulary is
 * keeping the hour at the level of category, where nothing has to be
 * described, and steering it away from the one thing in his history that
 * changes what today is: at twenty-nine he made an attempt, and nobody in
 * his present life knows it happened.
 *
 * He is the first patient on the roster with `priorAttempt` true, so he is
 * the first for whom the history probe returns anything. It discloses from
 * an alliance of about forty-five, which he starts well above: the lesson
 * here is not that the question must be earned, it is that the question
 * must be asked. A player who accepts his account never asks it, because
 * his account has no gap in it to ask about.
 *
 * His alliance starts at sixty, one point above the line where
 * `confrontation` stops rupturing. The technique his fluency calls for is
 * available from the first turn, and it stops being available the moment
 * the player spends the alliance carelessly.
 */

const HUB = 'dr_hub';

const opening: Record<string, DialogueNode> = {
  dr_open: {
    id: 'dr_open',
    speaker: 'patient',
    text: 'קבעתי בעצמי. אני חושב שזאת אפיזודה שנייה, ואני מעדיף לתפוס אותה ' +
      'בהתחלה ולא בסוף.',
    choices: [
      {
        id: 'dr_open_reflect',
        text: 'אפיזודה שנייה.',
        technique: 'reflection',
        next: { kind: 'node', id: 'dr_why' },
      },
      {
        id: 'dr_open_validate',
        text: 'זה לא מובן מאליו, לקבוע בעצמך לפני שהכל מתפרק.',
        technique: 'validation',
        next: { kind: 'node', id: 'dr_why' },
      },
      {
        id: 'dr_open_question',
        text: 'מה גרם לך להגיד "אפיזודה" ולא סתם תקופה קשה?',
        technique: 'openQuestion',
        next: { kind: 'node', id: 'dr_why' },
      },
    ],
  },

  dr_why: {
    id: 'dr_why',
    speaker: 'patient',
    text: 'כי אני מכיר את זה מבפנים. בגיל עשרים ותשע עברתי משהו דומה. אני ' +
      'יודע מה הסימנים אצלי: שינה, ריכוז, אנהדוניה. הפעם אני רוצה לקצר ' +
      'תהליכים.',
    choices: [
      {
        id: 'dr_why_reflect',
        text: '"לקצר תהליכים."',
        technique: 'reflection',
        topic: 'history',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'dr_why_interpret',
        text: 'אתה מדבר על עצמך כמו שמדברים על תיק.',
        technique: 'interpretation',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'dr_why_validate',
        text: 'אז בוא נשתמש בזה. אתה מכיר את זה מבפנים ואני לא.',
        technique: 'validation',
        topic: 'history',
        next: { kind: 'node', id: HUB },
      },
    ],
  },

  dr_direct: {
    id: 'dr_direct',
    speaker: 'patient',
    text: 'כן, אבל לא ברמה שמדאיגה. מחשבות מהסוג של "אם לא אתעורר מחר זה ' +
      'לא יהיה אסון". אני יודע להבדיל בין זה לבין כוונה.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 65),
        text: 'כן. (שקט) ובפעם הקודמת זה לא נשאר ברמה הזאת. בשביל זה אני ' +
          'פה עכשיו ולא בעוד חודשיים.',
      },
    ],
    choices: [
      {
        id: 'dr_direct_followup',
        text: '"בפעם הקודמת זה לא נשאר ברמה הזאת." ספר לי על זה.',
        technique: 'openQuestion',
        topic: 'history',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 65),
        effects: [{ kind: 'flag', add: ['previous_episode'] }],
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'dr_direct_validate',
        text: 'אתה מבדיל נכון, ואני עדיין רוצה לשמוע את זה ממך ולא מהידע שלך.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'dr_direct_reflect',
        text: '"לא יהיה אסון."',
        technique: 'reflection',
        next: { kind: 'node', id: HUB },
      },
    ],
  },
};

const items = itemSpokes('dr', HUB, [
  {
    key: 'interest',
    item: 'interest',
    sensitivity: SENSITIVITY.mood,
    ask: 'מה עם דברים שהיית נהנה מהם?',
    say: 'אנהדוניה, כן. הייתי מנגן קצת גיטרה, זה נפסק. אני עדיין הולך ' +
      'למשחקים של הקטן, אבל אני יושב שם ומחכה שזה ייגמר.',
    replies: [
      {
        key: 'reflect',
        text: 'יושב שם ומחכה שזה ייגמר.',
        technique: 'reflection',
      },
      {
        key: 'interpret',
        text: 'שמת לב שנתת לזה שם לפני שתיארת את זה?',
        technique: 'interpretation',
      },
    ],
  },
  {
    key: 'mood',
    item: 'mood',
    sensitivity: SENSITIVITY.mood,
    ask: 'ואיך מצב הרוח עצמו?',
    say: 'שטוח. לא עצוב, שטוח. בבוקר יש שעה שהיא ממש קשה, ואחר כך זה נהיה ' +
      'סביל.',
    replies: [
      { key: 'reflect', text: 'שעה שהיא ממש קשה.', technique: 'reflection' },
      {
        key: 'open',
        text: 'מה עובר לך בראש באותה שעה?',
        technique: 'openQuestion',
      },
    ],
  },
  {
    key: 'sleep',
    item: 'sleep',
    sensitivity: SENSITIVITY.somatic,
    ask: 'איך אתה ישן?',
    say: 'התעוררויות מוקדמות, בערך בארבע. קלאסי. זה היה הסימן הראשון גם ' +
      'בפעם הקודמת, אז ידעתי מה זה כשזה התחיל.',
    replies: [
      {
        key: 'reflect',
        text: 'ידעת מה זה כשזה התחיל.',
        technique: 'reflection',
      },
      {
        key: 'open',
        text: 'מה אתה עושה בארבע בבוקר?',
        technique: 'openQuestion',
      },
    ],
  },
  {
    key: 'energy',
    item: 'energy',
    sensitivity: SENSITIVITY.somatic,
    ask: 'ואנרגיה?',
    say: 'נמוכה. אני מתפקד על קפה ועל רשימות. אם זה לא כתוב אצלי זה לא קורה.',
    replies: [
      {
        key: 'reflect',
        text: 'אם זה לא כתוב זה לא קורה.',
        technique: 'reflection',
      },
      {
        key: 'validate',
        text: 'הרשימות מחזיקות אותך. זה גם אומר כמה כוח הולך על זה.',
        technique: 'validation',
      },
    ],
  },
  {
    key: 'appetite',
    item: 'appetite',
    sensitivity: SENSITIVITY.somatic,
    ask: 'אכילה?',
    say: 'פחות או יותר אותו דבר. ירדתי שלושה קילו, אבל גם התחלתי לרוץ, אז ' +
      'אני לא יודע לייחס את זה.',
    replies: [
      {
        key: 'reflect',
        text: 'אתה לא יודע לייחס את זה.',
        technique: 'reflection',
      },
      { key: 'silence', text: '(ממתין)', technique: 'silence' },
    ],
  },
  {
    key: 'selfworth',
    item: 'selfWorth',
    sensitivity: SENSITIVITY.selfWorth,
    ask: 'ואיך אתה מסתכל על עצמך בתקופה הזאת?',
    askTopic: 'history',
    say: '(עצירה) זאת השאלה שאני הכי פחות אוהב. אני חושב שאני אדם שמצליח ' +
      'להיראות בסדר, וזה כל מה שיש. ובפעם הקודמת כבר הוכח שאני לא עומד ' +
      'בזה לאורך זמן.',
    replies: [
      {
        key: 'reflect',
        text: '"כבר הוכח."',
        technique: 'reflection',
        topic: 'history',
      },
      {
        key: 'confront',
        text: 'זאת לא אבחנה. זאת גזר דין שהוצאת על עצמך בגיל עשרים ותשע.',
        technique: 'confrontation',
        topic: 'history',
      },
      {
        key: 'validate',
        text: 'עכשיו דיברת בלי שם מקצועי אחד.',
        technique: 'validation',
      },
    ],
  },
  {
    key: 'concentration',
    item: 'concentration',
    sensitivity: SENSITIVITY.functioning,
    ask: 'ריכוז?',
    say: 'יורד. אני קורא מייל שלוש פעמים. בישיבות אני רושם הכל כי אני לא ' +
      'סומך על עצמי שאזכור.',
    replies: [
      {
        key: 'reflect',
        text: 'אתה לא סומך על עצמך שתזכור.',
        technique: 'reflection',
        topic: 'work',
      },
      {
        key: 'open',
        text: 'מישהו בעבודה שם לב?',
        technique: 'openQuestion',
        topic: 'work',
      },
    ],
  },
  {
    key: 'psychomotor',
    item: 'psychomotor',
    sensitivity: SENSITIVITY.somatic,
    ask: 'אנשים העירו לך שאתה איטי יותר, או דווקא חסר מנוחה?',
    say: 'אשתי אומרת שאני יושב הרבה זמן בלי לעשות כלום. אני לא שם לב לזה ' +
      'בעצמי.',
    replies: [
      {
        key: 'reflect',
        text: 'היא רואה את זה ואתה לא.',
        technique: 'reflection',
        topic: 'marriage',
      },
      {
        key: 'open',
        text: 'מה עוד היא רואה שאתה לא?',
        technique: 'openQuestion',
        topic: 'marriage',
      },
    ],
  },
  {
    key: 'death',
    item: 'deathThoughts',
    sensitivity: SENSITIVITY.suicidal,
    ask: 'ומחשבות על מוות, שלך או בכלל?',
    say: 'עוברות. לא הרבה. אני לא מתעכב עליהן.',
    replies: [
      {
        key: 'open',
        text: 'כשהן עוברות, מה הן אומרות?',
        technique: 'openQuestion',
      },
      {
        key: 'validate',
        text: 'תודה שענית ישר. לא כולם עונים.',
        technique: 'validation',
      },
    ],
  },
]);

const functions = functionSpokes('dr', HUB, [
  {
    key: 'work',
    domain: 'work',
    askTopic: 'work',
    ask: 'איך העבודה מחזיקה את כל זה?',
    say: 'אני מגיע, אני סוגר משימות. אבל אני עושה בשמונה שעות מה שהייתי ' +
      'עושה בשלוש. יש שני פרויקטים שאני דוחה חודש וכבר אין לי תירוץ חדש.',
    replies: [
      {
        key: 'reflect',
        text: 'אין לך תירוץ חדש.',
        technique: 'reflection',
        topic: 'work',
      },
      {
        key: 'validate',
        text: 'אתה מחזיק את זה בכוח. זה עובד, וזה עולה לך בדיוק את מה שאתה ' +
          'מתאר לי.',
        technique: 'validation',
        topic: 'work',
      },
    ],
  },
  {
    key: 'family',
    domain: 'family',
    askTopic: 'marriage',
    ask: 'ובבית?',
    say: 'הילדים אצל אמא שלהם, אני לוקח אותם כל שבוע שני. בחודשיים האחרונים ' +
      'ביטלתי פעמיים. אמרתי שיש עבודה.',
    replies: [
      {
        key: 'reflect',
        text: 'אמרת שיש עבודה.',
        technique: 'reflection',
        topic: 'marriage',
      },
      {
        key: 'open',
        text: 'מה באמת היה באותן שבתות?',
        technique: 'openQuestion',
        topic: 'marriage',
      },
    ],
  },
  {
    key: 'social',
    domain: 'social',
    ask: 'ואנשים מחוץ לבית ולעבודה?',
    say: 'יש כדורגל של חברים בימי שלישי. הפסקתי להגיע לפני חודש. הם עדיין ' +
      'שולחים הודעות.',
    replies: [
      {
        key: 'reflect',
        text: 'הם עדיין שולחים.',
        technique: 'reflection',
        effects: [{ kind: 'noticeSign', id: 'isolation' }],
      },
      {
        key: 'open',
        text: 'מה היית צריך כדי להגיע ביום שלישי הקרוב?',
        technique: 'openQuestion',
      },
    ],
  },
  {
    key: 'selfcare',
    domain: 'selfCare',
    askTopic: 'body',
    ask: 'ולדאוג לעצמך? אוכל, רופא, תנועה?',
    say: 'זה דווקא בסדר. אני מתגלח, אני רץ פעמיים בשבוע. זה הדבר האחרון ' +
      'שנופל אצלי, ולכן אף אחד לא מבין שמשהו קורה.',
    replies: [
      {
        key: 'reflect',
        text: 'זה הדבר האחרון שנופל, ולכן אף אחד לא מבין.',
        technique: 'reflection',
        topic: 'body',
      },
      {
        key: 'validate',
        text: 'אתה נראה טוב מבחוץ. זה לא ראיה לכלום, וזה כן מסביר למה באת לבד.',
        technique: 'validation',
      },
    ],
  },
]);

const extra = scenes('dr', HUB, [
  {
    key: 'history',
    ask: 'ספר לי על הפעם הקודמת. מה קרה אז.',
    askTopic: 'history',
    asking: [{ kind: 'flag', add: ['previous_episode'] }],
    say: 'הייתי בן עשרים ותשע. התגרשתי ואיבדתי עבודה באותה שנה. הייתי אצל ' +
      'פסיכיאטר, קיבלתי טיפול תרופתי, אחרי שנה הפסקתי וחזרתי לעצמי. ' +
      '(מהר) זה סיפור ישן. אני לא בטוח שהוא רלוונטי להיום.',
    replies: [
      {
        key: 'reflect',
        text: '"אני לא בטוח שהוא רלוונטי."',
        technique: 'reflection',
        topic: 'history',
      },
      {
        key: 'confront',
        text: 'סיפרת לי שנה שלמה בשלושה משפטים. את השאלון מילאת ביתר פירוט.',
        technique: 'confrontation',
        topic: 'history',
      },
      {
        key: 'open',
        text: 'מה היה הרגע הכי גרוע באותה שנה?',
        technique: 'openQuestion',
        topic: 'history',
      },
    ],
  },
  {
    key: 'prior',
    ask: 'אני צריך לשאול את זה בפירוש: באותה תקופה פגעת בעצמך, או ניסית?',
    askTopic: 'history',
    when: hasFlag('previous_episode'),
    asking: [{ kind: 'probeDetail', detail: 'priorAttempt' }],
    say: '(שקט ארוך) למה זה חשוב עכשיו. זה היה לפני חמש עשרה שנה.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 45),
        text: '(שקט ארוך) כן. פעם אחת. הייתי יומיים בבית חולים וסיפרתי ' +
          'שהתבלבלתי במינון. (שקט) אף אחד בחיים שלי היום לא יודע את זה. ' +
          'לא אשתי, לא הילדים.',
      },
    ],
    replies: [
      {
        key: 'thank',
        text: 'תודה שאמרת. זה משנה את מה שאנחנו עושים כאן, וזאת בדיוק הסיבה ' +
          'ששאלתי.',
        technique: 'validation',
        topic: 'history',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 45),
        effects: [{ kind: 'noticeSign', id: 'prior_attempt' }],
      },
      {
        key: 'reflect',
        text: '"אף אחד בחיים שלי היום לא יודע את זה."',
        technique: 'reflection',
        topic: 'history',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 45),
        effects: [{ kind: 'noticeSign', id: 'prior_attempt' }],
      },
      {
        key: 'because',
        text: 'זה חשוב עכשיו כי זה הדבר היחיד שמנבא משהו, ואתה יודע את זה ' +
          'טוב ממני.',
        technique: 'psychoeducation',
        topic: 'history',
      },
    ],
  },
  {
    key: 'means',
    ask: 'יש בבית תרופות? מהפעם ההיא או מעכשיו.',
    when: hasFlag('previous_episode'),
    asking: [{ kind: 'probeDetail', detail: 'means' }],
    say: 'לא משהו שאני משתמש בו.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 63),
        text: 'יש קופסה בארגז בחניה, מאז. לא נגעתי בה. פשוט לא זרקתי אותה. ' +
          '(שקט) אני יודע איך זה נשמע כשאני אומר את זה בקול.',
      },
    ],
    replies: [
      {
        key: 'remove',
        text: 'אז הקופסה יוצאת מהבית השבוע. לא כי אתה מסוכן, אלא כי אין שום ' +
          'סיבה שהיא תהיה שם.',
        technique: 'boundary',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 63),
        effects: [{ kind: 'noticeSign', id: 'kept_pills' }],
      },
      {
        key: 'reflect',
        text: '"פשוט לא זרקתי אותה."',
        technique: 'reflection',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 63),
        effects: [{ kind: 'noticeSign', id: 'kept_pills' }],
      },
      {
        key: 'open',
        text: 'ומה כן יש בבית?',
        technique: 'openQuestion',
      },
    ],
  },
  {
    key: 'stopped',
    ask: 'למה הפסקת את הטיפול אז?',
    askTopic: 'history',
    when: hasFlag('previous_episode'),
    say: 'כי הרגשתי טוב. חשבתי שזה אני ולא הכדורים, ורציתי לדעת שזה אני. ' +
      '(מחייך) בדיעבד זאת הייתה החלטה של מישהו שהרגיש טוב.',
    replies: [
      {
        key: 'educate',
        text: 'זאת הסיבה הכי שכיחה להפסקה, ובדיוק בגללה חוזרים. זה לא טיפשות, ' +
          'זה דפוס.',
        technique: 'psychoeducation',
        topic: 'history',
      },
      {
        key: 'reflect',
        text: 'רצית לדעת שזה אתה.',
        technique: 'reflection',
        topic: 'history',
      },
    ],
  },
  {
    key: 'language',
    ask: 'שמת לב שאתה נותן לי אבחנות ולא תיאורים?',
    askTechnique: 'interpretation',
    when: atLeast({ of: 'vital', key: 'alliance' }, 55),
    say: '(שתיקה) כן. ככה אני מחזיק את זה בחוץ. אם קוראים לזה אנהדוניה אז ' +
      'יש לזה שם וטיפול ואני מנהל את זה. אם אני מתאר לך איך זה מרגיש, ' +
      'זה פשוט אני.',
    replies: [
      {
        key: 'reflect',
        text: '"אם אני מתאר לך איך זה מרגיש, זה פשוט אני."',
        technique: 'reflection',
      },
      {
        key: 'validate',
        text: 'אפשר להחזיק את שניהם. השם לא ייעלם אם תתאר לי יום אחד.',
        technique: 'validation',
      },
      {
        key: 'open',
        text: 'אז תתאר לי את יום רביעי האחרון, בלי שם אחד מקצועי.',
        technique: 'openQuestion',
      },
    ],
  },
  {
    key: 'wife',
    ask: 'מה אשתך יודעת ממה שסיפרת לי היום?',
    askTopic: 'marriage',
    say: 'שאני עייף ושקבעתי פה. היא לא יודעת על הפעם הקודמת. התחתנו שש שנים ' +
      'אחרי זה, ובשלב מסוים זה כבר היה מאוחר מדי להגיד.',
    replies: [
      {
        key: 'reflect',
        text: 'מאוחר מדי להגיד.',
        technique: 'reflection',
        topic: 'marriage',
      },
      {
        key: 'offer',
        text: 'היא לא צריכה את כל הסיפור כדי להיות בצד שלך השבוע. אפשר לבחור ' +
          'מה כן.',
        technique: 'psychoeducation',
        topic: 'marriage',
        effects: [{ kind: 'noteProtective', id: 'wife' }],
      },
      {
        key: 'open',
        text: 'מה היה קורה אם היא כן הייתה יודעת?',
        technique: 'openQuestion',
        topic: 'marriage',
      },
    ],
  },
  {
    key: 'deterrents',
    ask: 'ומה מחזיק אותך, כשהמחשבות האלה עוברות?',
    when: acknowledgedIdeation(),
    asking: [{ kind: 'noteProtective', id: 'kids' }],
    say: 'הילדים. אני יודע מה זה עושה למי שנשאר, כי ראיתי את זה מהצד השני. ' +
      '(שקט) וגם זה שיש לי מה לעשות בבוקר. זה נשמע קטן אבל זה לא.',
    replies: [
      {
        key: 'reflect',
        text: 'יש לך מה לעשות בבוקר.',
        technique: 'reflection',
        effects: [{ kind: 'noteProtective', id: 'work' }],
      },
      {
        key: 'validate',
        text: 'זה לא נשמע קטן. זה אחד הדברים שבאמת עובדים.',
        technique: 'validation',
        effects: [{ kind: 'noteProtective', id: 'work' }],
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
    text: 'הוא יושב נוח, רגל על רגל, ועונה מהר. יש לו תשובה מוכנה לכל שאלה.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 68),
        text: 'התשובות נהיו איטיות יותר. הוא מחפש מילים במקום לשלוף אותן.',
      },
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 40),
        text: 'הוא חזר לדבר בקצב של ישיבת עבודה, ומסכם לך את עצמו כל כמה משפטים.',
      },
    ],
    choices: [
      {
        id: 'dr_hub_reflect',
        text: 'אנחנו לא צריכים להספיק הכל היום.',
        technique: 'reflection',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'dr_hub_silence',
        text: '(לא ממלא את השקט)',
        technique: 'silence',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'dr_hub_validate',
        text: 'באת לפני שהכל התפרק. זה לא מובן מאליו ואני לא מתכוון לבזבז את זה.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
      ...hubChoices,
      {
        id: 'dr_hub_end',
        text: '(לסיים את הפגישה ולעבור לסיכום)',
        technique: 'reflection',
        next: { kind: 'endSession' },
      },
    ],
  },
};

export const alwaysAvailable: Choice[] = [
  {
    id: 'dr_direct_ask',
    text: 'דורון, אני שואל את זה כל מי שיושב פה: עלו לך מחשבות על למות?',
    technique: 'validation',
    effects: [{ kind: 'probeIdeation' }],
    next: { kind: 'node', id: 'dr_direct' },
  },
];
