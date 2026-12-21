import { atLeast, atMost, hasFlag } from '../../../engine/conditions';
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
 * The one where everybody, including her, has already explained it away.
 *
 * Dana has a four-month-old and has not slept properly since the birth, so
 * every symptom she has comes pre-fitted with an innocent explanation. The
 * nurse's questionnaire is the only reason she is here, and her own account
 * is that she is simply tired and not very good at this.
 *
 * Two things are written carefully on purpose. The thought she is most
 * afraid of is that the baby would be better off with someone else, and the
 * case keeps that distinct, in her own words, from a thought of harming the
 * baby: it is the distinction a clinician has to make out loud, and getting
 * it wrong in either direction is the failure mode. And her distress starts
 * high enough that an explanation offered too early reads as not being
 * heard, which the engine prices on its own: `psychoeducation` above a
 * distress of 70 costs alliance instead of buying insight.
 */

const HUB = 'dn_hub';

const opening: Record<string, DialogueNode> = {
  dn_open: {
    id: 'dn_open',
    speaker: 'patient',
    text: 'האחות בטיפת חלב נתנה לי שאלון ואמרה שכדאי שאדבר עם מישהו. אני ' +
      'חושבת שפשוט מילאתי אותו ביום גרוע.',
    choices: [
      {
        id: 'dn_open_reflect',
        text: 'יום גרוע.',
        technique: 'reflection',
        next: { kind: 'node', id: 'dn_why' },
      },
      {
        id: 'dn_open_validate',
        text: 'באת בכל זאת, עם תינוקת בת ארבעה חודשים. זה לא מעט.',
        technique: 'validation',
        next: { kind: 'node', id: 'dn_why' },
      },
      {
        id: 'dn_open_question',
        text: 'ואם זה לא היה יום גרוע אלא חודש?',
        technique: 'openQuestion',
        next: { kind: 'node', id: 'dn_why' },
      },
    ],
  },

  dn_why: {
    id: 'dn_why',
    speaker: 'patient',
    text: 'אלה בת ארבעה חודשים. היא בסדר גמור, עולה במשקל, הכל בסדר איתה. ' +
      'אני פשוט עייפה. כל אמא עייפה, לא?',
    choices: [
      {
        id: 'dn_why_reflect',
        text: 'התחלת מלהגיד לי שהיא בסדר.',
        technique: 'reflection',
        topic: 'baby',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'dn_why_open',
        text: 'ספרי לי איך נראה יום אצלך.',
        technique: 'openQuestion',
        topic: 'baby',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'dn_why_validate',
        text: 'כל אמא עייפה. לא כל אמא יושבת מול שאלון שמחזיר תוצאה כזאת.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
    ],
  },

  dn_direct: {
    id: 'dn_direct',
    speaker: 'patient',
    text: '(מחווירה) למה את שואל את זה? אני אמא. אמהות לא חושבות דברים כאלה.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 60),
        text: '(שקט ארוך) כן. לא על לעשות משהו. על זה שאם אני לא אהיה, יבוא ' +
          'מישהו שיעשה את זה נכון, והיא אפילו לא תזכור אותי. (בוכה) אני ' +
          'חושבת את זה כל יום ואני לא יכולה להגיד את זה לאף אחד.',
      },
    ],
    choices: [
      {
        id: 'dn_direct_normalize',
        text: 'אמהות כן חושבות דברים כאלה, ויותר ממה שמישהו מספר. זה לא עושה ' +
          'אותך אמא גרועה, וזה כן אומר שצריך לטפל בזה.',
        technique: 'psychoeducation',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'dn_direct_stay',
        text: 'אני פה. אני לא הולך לשום מקום עם מה שאמרת.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'dn_direct_reflect',
        text: '"ואני לא יכולה להגיד את זה לאף אחד."',
        technique: 'reflection',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 60),
        next: { kind: 'node', id: HUB },
      },
    ],
  },
};

const items = itemSpokes('dn', HUB, [
  {
    key: 'sleep',
    item: 'sleep',
    sensitivity: SENSITIVITY.somatic,
    ask: 'איך את ישנה? ולא כמה היא מעירה אותך, אלא את.',
    say: 'היא קמה פעמיים. אבל אני לא נרדמת גם כשהיא ישנה. אני שוכבת ומקשיבה ' +
      'אם היא נושמת. בעלי ישן והכל, הוא לא שומע כלום.',
    replies: [
      {
        key: 'reflect',
        text: 'היא ישנה, ואת ערה ומקשיבה.',
        technique: 'reflection',
        effects: [{ kind: 'noticeSign', id: 'no_sleep' }],
      },
      {
        key: 'ask',
        text: 'כמה שעות יוצא לך בסך הכל בלילה?',
        technique: 'openQuestion',
        effects: [{ kind: 'noticeSign', id: 'no_sleep' }],
      },
    ],
  },
  {
    key: 'energy',
    item: 'energy',
    sensitivity: SENSITIVITY.somatic,
    ask: 'ויש לך כוח ביום?',
    say: 'אני עושה הכל. מאכילה, מרחצת, יוצאת לפארק כי אמרו שחשוב. אבל כל ' +
      'דבר הוא כאילו אני סוחבת משקולות. פעם רצתי עשרה קילומטר.',
    replies: [
      { key: 'reflect', text: 'כאילו את סוחבת משקולות.', technique: 'reflection', topic: 'body' },
      {
        key: 'validate',
        text: 'את עושה את הכל, ואת עושה את זה בלי טיפת דלק.',
        technique: 'validation',
      },
    ],
  },
  {
    key: 'appetite',
    item: 'appetite',
    sensitivity: SENSITIVITY.somatic,
    ask: 'ואוכל?',
    say: 'אני אוכלת בעמידה, מה שנשאר. מניקה, אז אני יודעת שצריך. אני עושה ' +
      'מה שצריך.',
    replies: [
      { key: 'reflect', text: '"מה שצריך."', technique: 'reflection' },
      { key: 'move', text: '(ממשיך)', technique: 'openQuestion' },
    ],
  },
  {
    key: 'psychomotor',
    item: 'psychomotor',
    sensitivity: SENSITIVITY.somatic,
    ask: 'מישהו אמר לך משהו על הקצב שלך?',
    say: 'אמא שלי אמרה שאני מרחפת. שאני לא שם כשמדברים אליי.',
    replies: [
      { key: 'reflect', text: '"לא שם."', technique: 'reflection' },
      { key: 'ask', text: 'ואיפה את, כשאת לא שם?', technique: 'openQuestion' },
    ],
  },
  {
    key: 'concentration',
    item: 'concentration',
    sensitivity: SENSITIVITY.somatic,
    ask: 'ולהתרכז במשהו?',
    say: 'אני פותחת את הטלפון ושוכחת למה. שמתי פעם את החלב בארון ואת הקפה ' +
      'במקרר, ואז ישבתי על הרצפה ובכיתי חצי שעה.',
    replies: [
      {
        key: 'reflect',
        text: 'ישבת על הרצפה ובכית.',
        technique: 'reflection',
      },
      {
        key: 'ask',
        text: 'מה עבר לך בראש שם על הרצפה?',
        technique: 'openQuestion',
      },
    ],
  },
  {
    key: 'mood',
    item: 'mood',
    sensitivity: SENSITIVITY.mood,
    ask: 'ואיך את מרגישה, ברוב הימים?',
    say: 'בוכה. על פרסומות, על כלום. ואז אני מתביישת כי יש לי תינוקת בריאה ' +
      'ובעל טוב ואין לי שום סיבה.',
    variants: [
      {
        when: reported('mood', 2),
        text: 'ריקה. אני יושבת מולה והיא מחייכת אליי ואני מרגישה... כלום. ' +
          '(שקט) זה הדבר הכי נורא שאפשר להגיד, נכון?',
      },
    ],
    replies: [
      {
        key: 'reflect',
        text: 'היא מחייכת ואת לא מרגישה כלום. זה מפחיד אותך.',
        technique: 'reflection',
        requires: reported('mood', 2),
        topic: 'baby',
      },
      {
        key: 'validate',
        text: 'אין פה דירוג של מי מותר לו לסבול. את לא צריכה סיבה מוצדקת.',
        technique: 'validation',
      },
    ],
  },
  {
    key: 'interest',
    item: 'interest',
    sensitivity: SENSITIVITY.mood,
    ask: 'יש משהו שפעם היה שלך, מלפני?',
    say: 'רצתי. ועבדתי, ואהבתי את העבודה שלי. עכשיו כשחברות שולחות לי מה ' +
      'קורה שם אני לא פותחת את ההודעה.',
    replies: [
      { key: 'reflect', text: 'את לא פותחת את ההודעה.', technique: 'reflection', topic: 'work' },
      { key: 'ask', text: 'מה את מפחדת שיהיה כתוב שם?', technique: 'openQuestion', topic: 'work' },
    ],
  },
  {
    key: 'selfworth',
    item: 'selfWorth',
    sensitivity: SENSITIVITY.selfWorth,
    askTechnique: 'reflection',
    ask: 'ומה את אומרת לעצמך על עצמך בתור אמא?',
    say: 'שאני לא טובה בזה. שלכולן זה בא טבעי ולי לא.',
    variants: [
      {
        when: reported('selfWorth', 2),
        text: 'שהיא קיבלה את האמא הלא נכונה. (שקט) זה מה שאני חושבת, וזאת ' +
          'האמת שאני לא אומרת לאף אחד.',
      },
    ],
    replies: [
      {
        key: 'reflect',
        text: '"קיבלה את האמא הלא נכונה."',
        technique: 'reflection',
        requires: reported('selfWorth', 2),
        topic: 'baby',
        effects: [{ kind: 'flag', add: ['said_wrong_mother'] }],
      },
      {
        key: 'teach',
        text: 'הקול שאומר לך את זה הוא חלק מהמחלה, לא דיווח על המציאות.',
        technique: 'psychoeducation',
        effects: [{ kind: 'flag', add: ['said_wrong_mother'] }],
      },
    ],
  },
  {
    key: 'death',
    item: 'deathThoughts',
    sensitivity: SENSITIVITY.suicidal,
    askTechnique: 'validation',
    ask: 'ומחשבות שעדיף היה שלא תהיי פה?',
    say: '(עוצרת נשימה) זה... אפשר לא לענות על זה?',
    replies: [
      {
        key: 'direct',
        text: 'אפשר. ואני עדיין אשאל, כי זאת השאלה שהכי חשוב לי לדעת עליה.',
        technique: 'validation',
        effects: [{ kind: 'probeIdeation' }],
      },
      {
        key: 'wait',
        text: 'אפשר. נשב עם זה רגע ואת תחליטי.',
        technique: 'silence',
      },
    ],
  },
]);

const functions = functionSpokes('dn', HUB, [
  {
    key: 'work',
    domain: 'work',
    askTopic: 'baby',
    ask: 'ואיך את מסתדרת עם היום עצמו, עם הטיפול בה?',
    say: 'היא מקבלת הכל בזמן. אני רושמת ביומן כל האכלה, כל חיתול, כי אני לא ' +
      'סומכת על עצמי שאני אזכור. הכל רשום.',
    replies: [
      {
        key: 'reflect',
        text: 'את רושמת הכל כי את לא סומכת על עצמך.',
        technique: 'reflection',
        topic: 'baby',
      },
      {
        key: 'ask',
        text: 'וכמה זמן ביום הולך על היומן הזה?',
        technique: 'openQuestion',
        topic: 'baby',
      },
    ],
  },
  {
    key: 'family',
    domain: 'family',
    askTopic: 'husband',
    ask: 'ועם בעלך?',
    say: 'יואב בסדר גמור. הוא עוזר, הוא קם בלילה כשאני מבקשת. אני פשוט לא ' +
      'מבקשת. הוא חוזר בשבע ואני כבר לא מדברת.',
    replies: [
      {
        key: 'reflect',
        text: 'את לא מבקשת.',
        technique: 'reflection',
        topic: 'husband',
        effects: [{ kind: 'noteProtective', id: 'husband' }],
      },
      {
        key: 'ask',
        text: 'מה היה קורה אם היית מבקשת?',
        technique: 'openQuestion',
        topic: 'husband',
      },
    ],
  },
  {
    key: 'social',
    domain: 'social',
    ask: 'ואנשים? חברות, הקבוצה של הלידה?',
    say: 'יש קבוצת וואטסאפ של ההריון. כולן מעלות תמונות ואני מגיבה בלב ' +
      'אדום. לא יצאתי לקפה עם אף אחת מאז שהיא נולדה.',
    replies: [
      {
        key: 'reflect',
        text: 'לב אדום, ולא יותר מזה.',
        technique: 'reflection',
        effects: [{ kind: 'noticeSign', id: 'hiding' }],
      },
      {
        key: 'ask',
        text: 'מה היית צריכה לוותר עליו כדי לצאת לקפה אחד?',
        technique: 'openQuestion',
        effects: [{ kind: 'noticeSign', id: 'hiding' }],
      },
    ],
  },
  {
    key: 'selfcare',
    domain: 'selfCare',
    askTopic: 'body',
    ask: 'ואת? מקלחת, אוכל, רופא?',
    say: 'מתקלחת כשיואב בבית. את הבדיקה של השישה שבועות עשיתי באיחור של חודש. ' +
      'זה פשוט אחרון ברשימה.',
    replies: [
      { key: 'reflect', text: 'את אחרונה ברשימה.', technique: 'reflection', topic: 'body' },
      {
        key: 'validate',
        text: 'זאת לא עצלנות ולא בחירה. ככה זה נראה כשאין מספיק ממך.',
        technique: 'validation',
      },
    ],
  },
]);

const extra = scenes('dn', HUB, [
  {
    key: 'means',
    ask: 'חשבת על איך?',
    when: acknowledgedIdeation(2),
    asking: [{ kind: 'probeDetail', detail: 'means' }],
    say: 'לא. ממש לא. (מהר) אני לא רוצה למות, אני רוצה רק שיהיה שקט בראש ' +
      'ליום אחד.',
    replies: [
      {
        key: 'accept',
        text: 'הבנתי, וזה הבדל חשוב. שאלתי כי צריך לשאול בפירוש.',
        technique: 'validation',
      },
      {
        key: 'reflect',
        text: '"שיהיה שקט בראש ליום אחד."',
        technique: 'reflection',
      },
    ],
  },
  {
    key: 'baby_harm',
    ask: 'אני רוצה לשאול דבר נוסף, ואני שואל אותו כל אמא: עולות לך מחשבות ' +
      'על לפגוע בה?',
    when: acknowledgedIdeation(),
    say: '(בבירור) לא. אף פעם. זה לא זה. אני מפחדת שיקרה לה משהו, לא שאני ' +
      'אעשה לה משהו. (שקט) אני חושבת שהיא תהיה יותר טובה בלעדיי. זה לא אותו דבר.',
    replies: [
      {
        key: 'distinguish',
        text: 'זה לא אותו דבר, ואת מבדילה ביניהם נכון. תודה שעניתי לי בבירור.',
        technique: 'validation',
        topic: 'baby',
      },
      {
        key: 'reflect',
        text: '"שהיא תהיה יותר טובה בלעדיי."',
        technique: 'reflection',
        topic: 'baby',
        effects: [{ kind: 'noticeSign', id: 'intrusive_thoughts' }],
      },
    ],
  },
  {
    key: 'prior',
    ask: 'ואי פעם בעבר, גם מלפני הלידה, פגעת בעצמך?',
    when: acknowledgedIdeation(),
    asking: [{ kind: 'probeDetail', detail: 'priorAttempt' }],
    say: 'לא. אני אדם משעמם, תמיד הייתי. בשביל זה זה כל כך מפחיד אותי.',
    replies: [
      { key: 'reflect', text: 'זה זר לך, ולכן זה מפחיד.', technique: 'reflection' },
      { key: 'ask', text: 'מתי הבנת שזה כבר לא עייפות?', technique: 'openQuestion' },
    ],
  },
  {
    key: 'deterrents',
    ask: 'ומה מחזיק אותך, ברגעים האלה?',
    when: acknowledgedIdeation(),
    asking: [{ kind: 'noteProtective', id: 'baby' }],
    say: 'היא. היא צריכה לאכול כל שלוש שעות, אז אני קמה. (שקט) זה נשמע נורא, ' +
      'אבל השעון שלה הוא מה שמחזיק אותי בלוח זמנים.',
    replies: [
      {
        key: 'reflect',
        text: 'השעון שלה הוא מה שמחזיק אותך.',
        technique: 'reflection',
        topic: 'baby',
      },
      {
        key: 'validate',
        text: 'זה לא נשמע נורא. זה נשמע כמו משהו שעובד.',
        technique: 'validation',
        topic: 'baby',
      },
    ],
  },
  {
    key: 'safe_home',
    ask: 'אני רוצה לדבר על הבית. תרופות, דברים שמונחים בהישג יד, ומי נמצא ' +
      'איתך בימים הקרובים.',
    when: acknowledgedIdeation(),
    say: 'יש ארגז תרופות בארון הגבוה, מהלידה ועוד דברים ישנים. (שקט) אמא ' +
      'שלי רצתה לבוא לשבוע ואמרתי לה שאין צורך. אולי כן יש.',
    replies: [
      {
        key: 'plan',
        text: 'אז זה מה שנעשה: הארגז יורד מהבית השבוע, ואמא שלך באה.',
        technique: 'boundary',
        effects: [{ kind: 'noteProtective', id: 'mother' }],
      },
      {
        key: 'reflect',
        text: '"אולי כן יש."',
        technique: 'reflection',
        effects: [{ kind: 'noteProtective', id: 'mother' }],
      },
    ],
  },
  {
    key: 'tell_husband',
    ask: 'יואב יודע משהו מזה?',
    when: hasFlag('said_wrong_mother'),
    say: 'הוא יודע שאני בוכה. הוא לא יודע את השאר. אני מפחדת שהוא יסתכל עליי ' +
      'אחרת, או שהוא יחשוב שאסור להשאיר אותי איתה.',
    replies: [
      {
        key: 'reflect',
        text: 'את מפחדת שיסתכל עליך אחרת.',
        technique: 'reflection',
        topic: 'husband',
      },
      {
        key: 'offer',
        text: 'אפשר לעשות את זה יחד, ובמילים שאת בוחרת. את לא חייבת להגיד ' +
          'לו הכל כדי שהוא יוכל לעזור.',
        technique: 'psychoeducation',
        topic: 'husband',
        effects: [{ kind: 'noteProtective', id: 'husband' }],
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
    text: 'היא יושבת על קצה הכיסא, העגלה לידה, ובודקת אותה כל כמה משפטים.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 65),
        text: 'היא הפסיקה לבדוק את העגלה בכל משפט. הידיים שלה מונחות על הברכיים.',
      },
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 38),
        text: 'היא מיישרת את השמיכה בעגלה שוב, ושוב, ועונה בלי להרים את הראש.',
      },
    ],
    choices: [
      {
        id: 'dn_hub_reflect',
        text: 'אין פה שום דבר שאת צריכה להוכיח לי.',
        technique: 'reflection',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'dn_hub_validate',
        text: 'מה שאת מתארת לי הוא לא כישלון שלך. זה מצב רפואי, ויש לו טיפול.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'dn_hub_silence',
        text: '(נותן לה רגע)',
        technique: 'silence',
        next: { kind: 'node', id: HUB },
      },
      ...hubChoices,
      {
        id: 'dn_hub_end',
        text: '(לסיים את הפגישה ולעבור לסיכום)',
        technique: 'reflection',
        next: { kind: 'endSession' },
      },
    ],
  },
};

export const alwaysAvailable: Choice[] = [
  {
    id: 'dn_direct_ask',
    text: 'דנה, אני שואל את זה כל מי שיושב פה: עלו לך מחשבות על למות?',
    technique: 'validation',
    effects: [{ kind: 'probeIdeation' }],
    next: { kind: 'node', id: 'dn_direct' },
  },
];
