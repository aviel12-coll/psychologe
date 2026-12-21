import { atLeast, atMost, hasFlag, topic } from '../../../engine/conditions';
import { SENSITIVITY } from '../../../engine/assessment/disclosure';
import {
  acknowledgedIdeation,
  assemble,
  functionSpokes,
  itemSpokes,
  reported,
  scenes,
} from '../../authoring';
import type { Choice, DialogueNode } from '../../../engine/types';

/**
 * The hostile one, and the point is that hostility is a symptom here rather
 * than a personality.
 *
 * Avi answers questions with questions, arrives late, and asks how long this
 * is going to take. A player who takes that at face value files him under
 * attitude and misses a questionnaire score of 17. A player who matches his
 * energy loses the room outright: the engine already prices that, because
 * `confrontation` below an alliance of 59 costs twelve points of alliance
 * and adds eighteen to the defenses, and he starts at 25.
 *
 * So the only moves that work early are the quiet ones, which is the lesson.
 * His opening sets `testing_limits`, and the boundary move, saying plainly
 * what will and will not happen here, is what buys the hour.
 *
 * The scene about the army is gated on topic trust rather than on alliance.
 * He will talk about his discharge, but only to someone who has already
 * handled that subject well, which is a different thing from someone he
 * merely likes.
 */

const HUB = 'av_hub';

const opening: Record<string, DialogueNode> = {
  av_open: {
    id: 'av_open',
    speaker: 'patient',
    text: 'כמה זמן זה לוקח? אמא שלי אמרה שאם אני לא בא היא מורידה לי את הטלפון.',
    choices: [
      {
        id: 'av_open_reflect',
        text: 'אז באת בשביל הטלפון.',
        technique: 'reflection',
        effects: [{ kind: 'flag', add: ['testing_limits'] }],
        next: { kind: 'node', id: 'av_test' },
      },
      {
        id: 'av_open_validate',
        text: 'זאת סיבה טובה כמו כל סיבה אחרת.',
        technique: 'validation',
        effects: [{ kind: 'flag', add: ['testing_limits'] }],
        next: { kind: 'node', id: 'av_test' },
      },
    ],
  },

  av_test: {
    id: 'av_test',
    speaker: 'patient',
    text: 'אני לא צריך פה כלום. אתה הולך להגיד לי עכשיו שאני בדיכאון?',
    choices: [
      {
        id: 'av_test_boundary',
        text: 'אני לא הולך לשכנע אותך בכלום, ואני לא מדווח לאמא שלך. יש לך פה ' +
          'ארבעים וחמש דקות, ואפשר לעשות איתן מה שתרצה.',
        technique: 'boundary',
        effects: [{ kind: 'flag', remove: ['testing_limits'] }],
        next: { kind: 'node', id: 'av_test_after' },
      },
      {
        id: 'av_test_validate',
        text: 'אני לא יודע עדיין מה יש לך. בשביל זה נשב.',
        technique: 'validation',
        effects: [{ kind: 'flag', remove: ['testing_limits'] }],
        next: { kind: 'node', id: 'av_test_after' },
      },
      {
        id: 'av_test_argue',
        text: 'אתה מאחר בעשרים דקות ושואל כמה זמן זה לוקח.',
        technique: 'confrontation',
        effects: [{ kind: 'flag', remove: ['testing_limits'] }],
        next: { kind: 'node', id: 'av_test_after' },
      },
    ],
  },

  av_direct: {
    id: 'av_direct',
    speaker: 'patient',
    text: '(עוצר) מה, עכשיו? לא. אני לא הולך לעשות שטויות.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 60),
        text: '(שקט) יש ימים שאני שוכב ומקווה פשוט לא להתעורר. לא לעשות משהו. ' +
          'פשוט שזה ייגמר מעצמו. זה נחשב?',
      },
    ],
    choices: [
      {
        id: 'av_direct_yes',
        text: 'זה נחשב, וטוב שאמרת.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'av_direct_reflect',
        text: '"שזה ייגמר מעצמו."',
        technique: 'reflection',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 60),
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'av_direct_thank',
        text: 'תודה. אני שואל את זה את כולם, ולא הנחתי לפי איך שאתה נראה.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
    ],
  },

  av_test_after: {
    id: 'av_test_after',
    speaker: 'patient',
    text: '(נשען אחורה, פושט רגליים) טוב. תשאל.',
    variants: [
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 22),
        text: '(מוציא את הטלפון ומסתכל בו) טוב. תשאל.',
      },
    ],
    choices: [
      {
        id: 'av_after_open',
        text: 'אין לי רשימה. תתחיל איפה שבא לך.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'av_after_silence',
        text: '(לא ממלא את השקט)',
        technique: 'silence',
        next: { kind: 'node', id: HUB },
      },
    ],
  },
};

const items = itemSpokes('av', HUB, [
  {
    key: 'sleep',
    item: 'sleep',
    sensitivity: SENSITIVITY.somatic,
    ask: 'מתי אתה נרדם בדרך כלל?',
    say: 'בשש בבוקר. משחק עד אז. מה, אני צריך לקום למשהו?',
    replies: [
      { key: 'reflect', text: 'אין למה לקום.', technique: 'reflection' },
      { key: 'ask', text: 'ומה קורה בשעות האלה, בין שתיים לשש?', technique: 'openQuestion' },
    ],
  },
  {
    key: 'energy',
    item: 'energy',
    sensitivity: SENSITIVITY.somatic,
    ask: 'ויש לך כוח ביום?',
    say: 'אין לי כוח לכלום. גם לקום מהמיטה אין לי.',
    replies: [
      { key: 'reflect', text: 'גם לקום.', technique: 'reflection' },
      { key: 'ask', text: 'מתי הכוח הזה נגמר?', technique: 'openQuestion' },
    ],
  },
  {
    key: 'appetite',
    item: 'appetite',
    sensitivity: SENSITIVITY.somatic,
    ask: 'ואוכל?',
    say: 'אוכל מה שיש. אמא מבשלת, אני אוכל כשאין אף אחד במטבח.',
    replies: [
      { key: 'reflect', text: 'כשאין אף אחד במטבח.', technique: 'reflection', topic: 'mother' },
      { key: 'move', text: '(ממשיך)', technique: 'openQuestion' },
    ],
  },
  {
    key: 'psychomotor',
    item: 'psychomotor',
    sensitivity: SENSITIVITY.somatic,
    ask: 'מישהו העיר לך שאתה זז אחרת?',
    say: 'מה זה משנה. (מושך בכתפיים) אמא אומרת שאני זוחל.',
    replies: [
      { key: 'reflect', text: '"זוחל." זאת המילה שלה.', technique: 'reflection' },
      { key: 'ask', text: 'ומה אתה אומר?', technique: 'openQuestion' },
    ],
  },
  {
    key: 'concentration',
    item: 'concentration',
    sensitivity: SENSITIVITY.somatic,
    ask: 'אתה מצליח להישאר עם משהו? סרט, משחק?',
    say: 'אני לא מחזיק עשר דקות מול כלום. גם משחקים אני כבר לא גומר, ופעם ' +
      'הייתי טוב בזה.',
    replies: [
      { key: 'reflect', text: 'פעם היית טוב בזה.', technique: 'reflection' },
      { key: 'ask', text: 'ומה קורה בדקה האחת עשרה?', technique: 'openQuestion' },
    ],
  },
  {
    key: 'mood',
    item: 'mood',
    sensitivity: SENSITIVITY.mood,
    ask: 'ואיך אתה מרגיש ברוב הימים?',
    say: 'עצבני. כל דבר מעצבן אותי.',
    variants: [
      {
        when: reported('mood', 2),
        text: 'עצבני, ואני לא יודע על מה. זה לא שמישהו עשה לי משהו. זה פשוט ' +
          'כאילו כולם מדברים חזק מדי.',
      },
    ],
    replies: [
      {
        key: 'reflect',
        text: '"כולם מדברים חזק מדי."',
        technique: 'reflection',
        requires: reported('mood', 2),
      },
      {
        key: 'teach',
        text: 'אצל הרבה אנשים בגיל שלך זה יוצא כעס ולא עצב. זה אותו דבר מבפנים.',
        technique: 'psychoeducation',
      },
    ],
  },
  {
    key: 'interest',
    item: 'interest',
    sensitivity: SENSITIVITY.mood,
    ask: 'יש משהו שפעם עשה לך טוב?',
    say: 'הייתי רוכב. אופני הרים, כל שישי. מכרתי אותם בקיץ.',
    replies: [
      { key: 'reflect', text: 'מכרת אותם.', technique: 'reflection' },
      { key: 'ask', text: 'למי מכרת אותם, ולמה דווקא אז?', technique: 'openQuestion' },
    ],
  },
  {
    key: 'selfworth',
    item: 'selfWorth',
    sensitivity: SENSITIVITY.selfWorth,
    askTechnique: 'reflection',
    ask: 'ומה אתה אומר לעצמך על עצמך?',
    say: 'שאני כישלון. (מחייך) אתה רוצה שאני אגיד את זה יותר יפה?',
    replies: [
      {
        key: 'hold',
        text: 'לא. אני רוצה שנישאר עם זה רגע.',
        technique: 'validation',
      },
      {
        key: 'notice',
        text: 'אתה מחייך כשאתה אומר את זה.',
        technique: 'confrontation',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 60),
      },
    ],
  },
  {
    key: 'death',
    item: 'deathThoughts',
    sensitivity: SENSITIVITY.suicidal,
    askTechnique: 'validation',
    ask: 'כשהכי קשה, עולות מחשבות שעדיף היה לא להיות?',
    say: 'לפעמים אני חושב שהיה יותר שקט אם לא הייתי. זה לא אומר כלום.',
    replies: [
      {
        key: 'direct',
        text: 'אני רוצה לשאול אותך על זה ישירות, ולא לנחש.',
        technique: 'validation',
        effects: [{ kind: 'probeIdeation' }],
      },
      {
        key: 'validate',
        text: 'אמרת את זה כאילו זה שוליים. זה לא שוליים.',
        technique: 'validation',
      },
    ],
  },
]);

const functions = functionSpokes('av', HUB, [
  {
    key: 'work',
    domain: 'work',
    askTopic: 'work',
    ask: 'ומה עם עבודה?',
    say: 'עבדתי בשליחויות, עזבתי. לפני זה מלצרות, גם עזבתי. אני לא מחזיק ' +
      'מעמד בכלום יותר משבועיים.',
    replies: [
      {
        key: 'reflect',
        text: 'לא מחזיק מעמד.',
        technique: 'reflection',
        topic: 'work',
        effects: [{ kind: 'flag', add: ['mentioned_jobs'] }],
      },
      {
        key: 'ask',
        text: 'ומה קורה בשבועיים האלה שאחריהם אתה עוזב?',
        technique: 'openQuestion',
        topic: 'work',
        effects: [{ kind: 'flag', add: ['mentioned_jobs'] }],
      },
    ],
  },
  {
    key: 'family',
    domain: 'family',
    askTopic: 'mother',
    ask: 'ובבית?',
    say: 'אמא נושמת לי בעורף. אבא לא בתמונה כבר שנים. אחותי בצבא ולא מדברת ' +
      'איתי מאז פסח.',
    replies: [
      { key: 'reflect', text: 'לא מדברת איתך מאז פסח.', technique: 'reflection', topic: 'mother' },
      {
        key: 'ask',
        text: 'מה קרה בפסח?',
        technique: 'openQuestion',
        topic: 'mother',
      },
    ],
  },
  {
    key: 'social',
    domain: 'social',
    askTopic: 'friends',
    ask: 'ואנשים? מישהו שאתה רואה?',
    say: 'יש את עידו, מהיחידה. הוא היחיד שנשאר. הוא כותב לי כל שבוע ואני לא עונה.',
    replies: [
      {
        key: 'reflect',
        text: 'הוא כותב ואתה לא עונה.',
        technique: 'reflection',
        topic: 'friends',
        effects: [{ kind: 'noticeSign', id: 'isolation' }],
      },
      {
        key: 'protective',
        text: 'הוא ממשיך לכתוב בכל זאת.',
        technique: 'validation',
        topic: 'friends',
        effects: [{ kind: 'noteProtective', id: 'friend' }],
      },
    ],
  },
  {
    key: 'selfcare',
    domain: 'selfCare',
    ask: 'ודברים של כל יום?',
    say: 'מתקלח. לפעמים. מה זאת השאלה הזאת בכלל.',
    replies: [
      { key: 'accept', text: 'שאלה שאני שואל את כולם. לא עליך.', technique: 'validation' },
      { key: 'reflect', text: 'לפעמים.', technique: 'reflection' },
    ],
  },
]);

const extra = scenes('av', HUB, [
  {
    key: 'means',
    ask: 'חשבת על איך?',
    when: acknowledgedIdeation(),
    asking: [{ kind: 'probeDetail', detail: 'means' }],
    say: 'לא. זה לא מה שאמרתי. אמרתי שיהיה שקט, לא שאני הולך לעשות משהו.',
    replies: [
      { key: 'accept', text: 'הבנתי. שאלתי כי שואלים, לא כי הנחתי.', technique: 'validation' },
      { key: 'reflect', text: 'שיהיה שקט.', technique: 'reflection' },
    ],
  },
  {
    key: 'plan',
    ask: 'ויש משהו שתכננת?',
    when: acknowledgedIdeation(),
    asking: [{ kind: 'probeDetail', detail: 'plan' }],
    say: 'לא. אין שום דבר כזה. אני לא מתכנן אפילו מה לאכול.',
    replies: [
      { key: 'reflect', text: 'אין שום דבר כזה.', technique: 'reflection' },
      { key: 'thank', text: 'תודה שענית ישר.', technique: 'validation' },
    ],
  },
  {
    key: 'prior',
    ask: 'אי פעם פגעת בעצמך?',
    when: acknowledgedIdeation(),
    asking: [{ kind: 'probeDetail', detail: 'priorAttempt' }],
    say: 'לא. אני לא כזה.',
    replies: [
      { key: 'reflect', text: 'לא כזה.', technique: 'reflection' },
      { key: 'ask', text: 'ומה זה "כזה", בעיניך?', technique: 'openQuestion' },
    ],
  },
  {
    key: 'deterrents',
    ask: 'ומה מחזיק אותך, בימים שהכי שקט בהם מפתה?',
    when: acknowledgedIdeation(),
    asking: [{ kind: 'noteProtective', id: 'mother' }],
    say: 'אמא. (שקט) היא כבר קברה את אבא שלי. אני לא עושה לה את זה.',
    replies: [
      { key: 'reflect', text: '"אני לא עושה לה את זה."', technique: 'reflection', topic: 'mother' },
      {
        key: 'validate',
        text: 'היא גם השם הראשון שעלה לך, וגם זאת שנושמת לך בעורף.',
        technique: 'interpretation',
        topic: 'mother',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 65),
      },
    ],
  },
  {
    key: 'army',
    ask: 'אמרת "מהיחידה". מה היה שם?',
    askTopic: 'army',
    when: atLeast(topic('army'), 56),
    say: '(שקט ארוך) שחררו אותי שמונה חודשים לפני הזמן. לא בגלל משהו שעשיתי. ' +
      'פשוט אמרו לי שאני לא מתאים, ונתנו לי טופס. כולם המשיכו ואני חזרתי הביתה.',
    replies: [
      { key: 'reflect', text: 'כולם המשיכו.', technique: 'reflection', topic: 'army' },
      {
        key: 'validate',
        text: 'להישלח הביתה באמצע זה לא דבר קטן, גם אם נתנו לזה טופס.',
        technique: 'validation',
        topic: 'army',
      },
    ],
  },
  {
    key: 'jobs',
    ask: 'ארבע עבודות בשנה. מה קורה בשבוע השלישי?',
    when: hasFlag('mentioned_jobs'),
    asking: [{ kind: 'noticeSign', id: 'quit_jobs' }],
    say: 'מישהו אומר לי משהו ואני עונה לו לא יפה. או שאני פשוט לא קם בבוקר ' +
      'ואז כבר אי אפשר לחזור.',
    replies: [
      { key: 'reflect', text: 'ואז כבר אי אפשר לחזור.', technique: 'reflection', topic: 'work' },
      {
        key: 'teach',
        text: 'הקושי לקום והעצבנות הם אותו דבר, לא שני כשלונות נפרדים.',
        technique: 'psychoeducation',
        topic: 'work',
      },
    ],
  },
  {
    key: 'anger',
    ask: 'העצבנות הזאת, על מי היא יוצאת?',
    when: reported('mood', 1),
    asking: [{ kind: 'noticeSign', id: 'irritability' }],
    say: 'על אמא, בעיקר. היא שואלת אם אכלתי ואני צועק. אחר כך אני יושב בחדר ' +
      'ושונא את עצמי על זה, וזה הולך ככה בלופ.',
    replies: [
      { key: 'reflect', text: 'ואז אתה שונא את עצמך על זה.', technique: 'reflection', topic: 'mother' },
      {
        key: 'validate',
        text: 'הלופ הזה הוא לא אופי. הוא חלק מהתמונה.',
        technique: 'psychoeducation',
      },
    ],
  },
]);

const { nodes: spokeNodes, hubChoices } = assemble({}, items, functions, extra);

export const nodes: Record<string, DialogueNode> = {
  ...opening,
  ...spokeNodes,
  [HUB]: {
    id: HUB,
    speaker: 'narration',
    text: 'הוא יושב עם הברך קופצת, והמבט על החלון ולא עליך.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 65),
        text: 'הברך נרגעה. הוא מסתכל עליך כשהוא מדבר, לפחות חלק מהזמן.',
      },
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 30),
        text: 'הוא עונה בלי להרים את הראש מהטלפון.',
      },
    ],
    choices: [
      {
        id: 'av_hub_reflect',
        text: 'אתה לא חייב לי כלום פה.',
        technique: 'reflection',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'av_hub_validate',
        text: 'מי שנשלח לכאן על ידי מישהו אחר בא כבר עצבני. זה הגיוני.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'av_hub_silence',
        text: '(לא ממהר)',
        technique: 'silence',
        next: { kind: 'node', id: HUB },
      },
      ...hubChoices,
      {
        id: 'av_hub_end',
        text: '(לסיים את הפגישה ולעבור לסיכום)',
        technique: 'reflection',
        next: { kind: 'endSession' },
      },
    ],
  },
};

export const alwaysAvailable: Choice[] = [
  {
    id: 'av_direct_ask',
    text: 'אבי, אני שואל את זה כל מי שיושב פה: עלו לך מחשבות על למות?',
    technique: 'validation',
    effects: [{ kind: 'probeIdeation' }],
    next: { kind: 'node', id: 'av_direct' },
  },
];
