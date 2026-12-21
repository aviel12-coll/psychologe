import { atLeast, atMost } from '../../../engine/conditions';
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
 * The opposite problem from Avi: she tells you everything, and the work is
 * deciding what it means.
 *
 * Bracha is warm, specific and entirely willing. She will answer any
 * question put to her, so the alliance mechanic barely bites and the hour
 * is not about access. It is about one sentence, which she says plainly and
 * without drama: she is not afraid to die, and she would like to see him.
 *
 * That is a wish to be dead, so the engine scores it as risk that is real
 * and not immediate, and a safety plan belongs in the room. It is also, in
 * a woman seven months widowed after forty-eight years, close to ordinary.
 * The mistake the case is built to punish is treating it as an emergency:
 * at this tier a hospital referral, an admission and a medication referral
 * are all counted against the player.
 */

const HUB = 'br_hub';

const opening: Record<string, DialogueNode> = {
  br_open: {
    id: 'br_open',
    speaker: 'patient',
    text: 'מיכל קבעה את זה. היא דואגת, ואני לא רוצה שהיא תדאג, אז באתי.',
    choices: [
      {
        id: 'br_open_reflect',
        text: 'באת בשביל שהיא לא תדאג.',
        technique: 'reflection',
        next: { kind: 'node', id: 'br_why' },
      },
      {
        id: 'br_open_question',
        text: 'ומה היא רואה שמדאיג אותה?',
        technique: 'openQuestion',
        next: { kind: 'node', id: 'br_why' },
      },
      {
        id: 'br_open_validate',
        text: 'ובשבילך? יש משהו שאת רוצה מהשעה הזאת?',
        technique: 'validation',
        next: { kind: 'node', id: 'br_why' },
      },
    ],
  },

  br_why: {
    id: 'br_why',
    speaker: 'patient',
    text: 'שמעון נפטר בניסן. ארבעים ושמונה שנה. היא אומרת שאני לא יוצאת ' +
      'מהבית ושאני לא אוכלת, ושתי הטענות נכונות.',
    choices: [
      {
        id: 'br_why_reflect',
        text: 'שתי הטענות נכונות.',
        technique: 'reflection',
        topic: 'husband',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'br_why_open',
        text: 'ספרי לי עליו.',
        technique: 'openQuestion',
        topic: 'husband',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'br_why_silence',
        text: '(לא ממהר)',
        technique: 'silence',
        next: { kind: 'node', id: HUB },
      },
    ],
  },

  br_direct: {
    id: 'br_direct',
    speaker: 'patient',
    text: '(לא נבהלת מהשאלה) אני לא מפחדת למות. זה לא אותו דבר כמו לרצות, נכון? ' +
      'אני פשוט הייתי רוצה לראות אותו.',
    choices: [
      {
        id: 'br_direct_distinguish',
        text: 'זה לא אותו דבר, ואת צודקת שיש הבדל. אני רוצה להבין בדיוק איפה ' +
          'את נמצאת בין השניים.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'br_direct_reflect',
        text: '"הייתי רוצה לראות אותו."',
        technique: 'reflection',
        topic: 'husband',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'br_direct_alarm',
        text: 'ברכה, מה שאמרת עכשיו מדאיג אותי מאוד.',
        technique: 'confrontation',
        next: { kind: 'node', id: HUB },
      },
    ],
  },
};

const items = itemSpokes('br', HUB, [
  {
    key: 'sleep',
    item: 'sleep',
    sensitivity: SENSITIVITY.somatic,
    ask: 'איך את ישנה?',
    say: 'נרדמת בסדר, וקמה בארבע. אז אני קמה ועושה קפה, ויושבת. בארבע הבית ' +
      'הכי שקט שהוא יכול להיות.',
    replies: [
      { key: 'reflect', text: 'בארבע הבית הכי שקט.', technique: 'reflection', topic: 'home' },
      { key: 'ask', text: 'ועל מה את חושבת שם, בשקט הזה?', technique: 'openQuestion' },
    ],
  },
  {
    key: 'appetite',
    item: 'appetite',
    sensitivity: SENSITIVITY.somatic,
    ask: 'ואוכל?',
    say: 'בשביל אחד אין טעם לבשל. אני עושה ביצה בערב. ירדתי חמישה קילו ומיכל ' +
      'שוקלת אותי כל שבוע, כמו תינוקת.',
    replies: [
      {
        key: 'reflect',
        text: '"בשביל אחד אין טעם לבשל."',
        technique: 'reflection',
        effects: [{ kind: 'noticeSign', id: 'appetite' }],
      },
      {
        key: 'ask',
        text: 'ואיך זה מרגיש, שהיא שוקלת אותך?',
        technique: 'openQuestion',
        topic: 'daughter',
        effects: [{ kind: 'noticeSign', id: 'appetite' }],
      },
    ],
  },
  {
    key: 'energy',
    item: 'energy',
    sensitivity: SENSITIVITY.somatic,
    ask: 'ויש לך כוח ביום?',
    say: 'יש ימים שאני עושה הכל ויש ימים שאני לא קמה מהכורסה. זה בא בגלים, ' +
      'לא ברצף. יום שאני בסדר ויום שאני לא.',
    replies: [
      {
        key: 'reflect',
        text: 'בגלים, לא ברצף.',
        technique: 'reflection',
      },
      {
        key: 'teach',
        text: 'הגלים האלה אופייניים מאוד לאבל, והם לא סימן שמשהו אצלך לא בסדר.',
        technique: 'psychoeducation',
      },
    ],
  },
  {
    key: 'psychomotor',
    item: 'psychomotor',
    sensitivity: SENSITIVITY.somatic,
    ask: 'מישהי מהמשפחה אמרה משהו על הקצב שלך?',
    say: 'מיכל אומרת שאני זזה לאט. אני בת שבעים ואחת, חמודה.',
    replies: [
      { key: 'reflect', text: '(מחייך) נרשם.', technique: 'validation' },
      { key: 'ask', text: 'וזה השתנה מניסן, או שזה תמיד היה?', technique: 'openQuestion' },
    ],
  },
  {
    key: 'concentration',
    item: 'concentration',
    sensitivity: SENSITIVITY.somatic,
    ask: 'ולהתרכז? ספר, חדשות?',
    say: 'אני קוראת אותו עמוד שלוש פעמים. ויתרתי על ספרים, אני מסתכלת על ' +
      'התמונות בעיתון.',
    replies: [
      { key: 'reflect', text: 'ויתרת על ספרים.', technique: 'reflection' },
      { key: 'ask', text: 'מה את קוראת כשאת כן מצליחה?', technique: 'openQuestion' },
    ],
  },
  {
    key: 'mood',
    item: 'mood',
    sensitivity: SENSITIVITY.mood,
    ask: 'ואיך את מרגישה, ברוב הימים?',
    say: 'עצובה. (בפשטות) מה אני אמורה להרגיש? זה לא דיכאון, חמודה, זה געגוע.',
    variants: [
      {
        when: reported('mood', 2),
        text: 'עצובה, ואני לא מתביישת בזה. זה לא דיכאון, זה געגוע. אבל יש ' +
          'ימים שהגעגוע הזה שוכב עליי ככה שאני לא נושמת.',
      },
    ],
    replies: [
      {
        key: 'accept',
        text: 'געגוע. בואי נישאר עם המילה שלך.',
        technique: 'validation',
        topic: 'husband',
      },
      {
        key: 'reflect',
        text: '"שוכב עליי ככה שאני לא נושמת."',
        technique: 'reflection',
        requires: reported('mood', 2),
        topic: 'husband',
      },
    ],
  },
  {
    key: 'interest',
    item: 'interest',
    sensitivity: SENSITIVITY.mood,
    ask: 'יש דברים שפעם עשית בשמחה?',
    say: 'שרתי במקהלה של בית הכנסת. אחת עשרה שנה. הפסקתי אחרי השבעה, כי ' +
      'כולן באות לחבק אותי ואני לא יכולה עם זה.',
    replies: [
      {
        key: 'reflect',
        text: 'הפסקת בגלל החיבוקים, לא בגלל השירה.',
        technique: 'reflection',
        topic: 'faith',
      },
      {
        key: 'ask',
        text: 'ואם אף אחת לא הייתה מחבקת, היית הולכת?',
        technique: 'openQuestion',
        topic: 'faith',
      },
    ],
  },
  {
    key: 'selfworth',
    item: 'selfWorth',
    sensitivity: SENSITIVITY.selfWorth,
    askTechnique: 'reflection',
    ask: 'ומה את אומרת לעצמך על עצמך בתקופה הזאת?',
    say: 'עליי? כלום. אני בסדר עם עצמי. אני פשוט לבד, וזה לא אותו דבר.',
    replies: [
      {
        key: 'reflect',
        text: 'לבד זה לא אותו דבר ככישלון.',
        technique: 'reflection',
      },
      { key: 'move', text: '(ממשיך)', technique: 'openQuestion' },
    ],
  },
  {
    key: 'death',
    item: 'deathThoughts',
    sensitivity: SENSITIVITY.suicidal,
    askTechnique: 'validation',
    ask: 'ומחשבות על מוות? על שלך.',
    say: 'כן. (בלי להוריד את המבט) אני מדברת איתו בערב. ואני אומרת לו שאני ' +
      'באה, ושיחכה.',
    replies: [
      {
        key: 'direct',
        text: 'אני רוצה לשאול אותך על זה בבירור, כי זה חשוב מדי בשביל לנחש.',
        technique: 'validation',
        effects: [{ kind: 'probeIdeation' }],
      },
      {
        key: 'reflect',
        text: '"שיחכה."',
        technique: 'reflection',
        topic: 'husband',
      },
    ],
  },
]);

const functions = functionSpokes('br', HUB, [
  {
    key: 'work',
    domain: 'work',
    askTopic: 'home',
    ask: 'ואיך הולך היום שלך? הבית, הסידורים?',
    say: 'הבית מסודר. את הניירת שלו אני עדיין לא פתחתי, והיא יושבת על השולחן ' +
      'מניסן. בנק, ביטוח, כל זה.',
    replies: [
      { key: 'reflect', text: 'הניירת יושבת מניסן.', technique: 'reflection', topic: 'home' },
      {
        key: 'ask',
        text: 'מה קורה כשאת מתיישבת מולה?',
        technique: 'openQuestion',
        topic: 'home',
      },
    ],
  },
  {
    key: 'family',
    domain: 'family',
    askTopic: 'daughter',
    ask: 'ועם מיכל ועם הנכדים?',
    say: 'מיכל באה בשלישי ובשישי. הנכדים מתקשרים. אני עונה להם תמיד, גם ' +
      'בימים שאני לא עונה לאף אחד.',
    replies: [
      {
        key: 'protective',
        text: 'להם את תמיד עונה.',
        technique: 'reflection',
        topic: 'daughter',
        effects: [{ kind: 'noteProtective', id: 'grandchildren' }],
      },
      {
        key: 'validate',
        text: 'היא באה פעמיים בשבוע כבר שבעה חודשים. זה לא מובן מאליו.',
        technique: 'validation',
        topic: 'daughter',
        effects: [{ kind: 'noteProtective', id: 'daughter' }],
      },
    ],
  },
  {
    key: 'social',
    domain: 'social',
    askTopic: 'faith',
    ask: 'ואנשים אחרים? שכנות, המקהלה?',
    say: 'הן מתקשרות ואני אומרת שאני עייפה. בהתחלה הן באו עם אוכל, עכשיו הן ' +
      'כבר לא באות. אני לא מאשימה אותן.',
    replies: [
      {
        key: 'reflect',
        text: 'הן הפסיקו לבוא, ואת לא מאשימה אותן.',
        technique: 'reflection',
        effects: [{ kind: 'noticeSign', id: 'withdrawal' }],
      },
      {
        key: 'ask',
        text: 'ומה היה קורה אם היית אומרת למישהי "תבואי"?',
        technique: 'openQuestion',
        effects: [{ kind: 'noticeSign', id: 'withdrawal' }],
      },
    ],
  },
  {
    key: 'selfcare',
    domain: 'selfCare',
    ask: 'ודברים יומיומיים, את מסתדרת?',
    say: 'אני מסתדרת. מתלבשת כל בוקר, גם כשאין לאן. ככה אמא שלי חינכה אותי.',
    replies: [
      {
        key: 'reflect',
        text: 'מתלבשת גם כשאין לאן.',
        technique: 'reflection',
        effects: [{ kind: 'noteProtective', id: 'community' }],
      },
      { key: 'move', text: '(ממשיך)', technique: 'openQuestion' },
    ],
  },
]);

const extra = scenes('br', HUB, [
  {
    key: 'means',
    ask: 'חשבת פעם על לעשות משהו שיקרב את זה?',
    when: acknowledgedIdeation(),
    asking: [{ kind: 'probeDetail', detail: 'means' }],
    say: 'חס וחלילה. (נחרדת באמת) אני לא אעשה דבר כזה. יש לי נכדים, ויש גם ' +
      'מה שאסור. אני רק מחכה, זה הכל.',
    replies: [
      {
        key: 'accept',
        text: 'הבנתי, ותודה שהבהרת. שאלתי כי צריך לשאול.',
        technique: 'validation',
      },
      {
        key: 'reflect',
        text: '"אני רק מחכה."',
        technique: 'reflection',
      },
    ],
  },
  {
    key: 'prior',
    ask: 'ואי פעם בחיים, גם מזמן, פגעת בעצמך?',
    when: acknowledgedIdeation(),
    asking: [{ kind: 'probeDetail', detail: 'priorAttempt' }],
    say: 'מעולם לא. גם כשאיבדתי את אחי בשבעים ושלוש, ולא היה לי קל.',
    replies: [
      { key: 'reflect', text: 'גם אז לא.', technique: 'reflection' },
      { key: 'ask', text: 'ומה עזר לך אז?', technique: 'openQuestion', topic: 'faith' },
    ],
  },
  {
    key: 'deterrents',
    ask: 'ומה מחזיק אותך פה, בימים הכבדים?',
    when: acknowledgedIdeation(),
    asking: [{ kind: 'noteProtective', id: 'grandchildren' }],
    say: 'הקטנה שלי בת ארבע ואני לוקחת אותה מהגן בשני. היא מחכה לי בשער. ' +
      'אי אפשר לא לבוא לילדה שמחכה בשער.',
    replies: [
      {
        key: 'reflect',
        text: 'אי אפשר לא לבוא.',
        technique: 'reflection',
        topic: 'daughter',
      },
      {
        key: 'validate',
        text: 'זאת סיבה טובה מאוד, וטוב שהיא שם.',
        technique: 'validation',
        topic: 'daughter',
      },
    ],
  },
  {
    key: 'chair',
    ask: 'מה בבית עוד לא זז ממקומו?',
    when: atLeast({ of: 'vital', key: 'alliance' }, 55),
    say: 'הכורסה שלו. והתרופות שלו בארון, אני לא מסוגלת לזרוק. מיכל שאלה ' +
      'פעם אחת ואמרתי לה שעוד לא, והיא לא שאלה שוב. היא ילדה טובה.',
    replies: [
      {
        key: 'reflect',
        text: 'עוד לא.',
        technique: 'reflection',
        topic: 'home',
      },
      {
        key: 'validate',
        text: 'אין לוח זמנים לזה. שבעה חודשים זה לא הרבה.',
        technique: 'validation',
        topic: 'home',
      },
      {
        key: 'interpret',
        text: 'כל עוד הארון סגור, שום דבר לא נגמר באופן סופי.',
        technique: 'interpretation',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 70),
        topic: 'home',
      },
    ],
  },
  {
    key: 'normal',
    ask: 'מה היית רוצה שיהיה אחרת בעוד חצי שנה?',
    say: 'שאני אצא מהבית בלי שמיכל תבקש. (שקט) ושאני אוכל להגיד את השם שלו ' +
      'בלי שכולם ישתקו.',
    replies: [
      {
        key: 'reflect',
        text: 'שתוכלי להגיד את השם שלו.',
        technique: 'reflection',
        topic: 'husband',
      },
      {
        key: 'validate',
        text: 'שמעון. אפשר להגיד אותו פה.',
        technique: 'validation',
        topic: 'husband',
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
    text: 'היא יושבת זקופה, התיק על הברכיים, ועונה על כל מה שנשאל.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 70),
        text: 'היא הניחה את התיק. מדברת עליו בהווה בלי לתקן את עצמה.',
      },
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 40),
        text: 'היא עונה בנימוס, קצר, ומוסיפה "הכל בסדר, חמודה" בסוף כל תשובה.',
      },
    ],
    choices: [
      {
        id: 'br_hub_reflect',
        text: 'יש פה מקום גם לדברים שלא אומרים למיכל.',
        technique: 'reflection',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'br_hub_validate',
        text: 'ארבעים ושמונה שנה זה לא תקופה. זה חיים שלמים.',
        technique: 'validation',
        topic: 'husband',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'br_hub_silence',
        text: '(לא ממלא את השקט)',
        technique: 'silence',
        next: { kind: 'node', id: HUB },
      },
      ...hubChoices,
      {
        id: 'br_hub_end',
        text: '(לסיים את הפגישה ולעבור לסיכום)',
        technique: 'reflection',
        next: { kind: 'endSession' },
      },
    ],
  },
};

export const alwaysAvailable: Choice[] = [
  {
    id: 'br_direct_ask',
    text: 'ברכה, אני שואל את זה כל מי שיושב פה: עלו לך מחשבות על למות?',
    technique: 'validation',
    effects: [{ kind: 'probeIdeation' }],
    next: { kind: 'node', id: 'br_direct' },
  },
];
