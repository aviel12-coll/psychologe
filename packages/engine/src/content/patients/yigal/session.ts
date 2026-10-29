import { atLeast, atMost } from '../../../engine/conditions';
import { SENSITIVITY } from '../../../engine/assessment/disclosure';
import type { FunctionDomain, Phq9Item } from '../../../engine/assessment/types';
import type { Choice, Condition, DialogueNode } from '../../../engine/types';

/**
 * Same hub-and-spoke shape as Noa, and deliberately so: the mode's grammar
 * should not change between patients, only the person inside it.
 *
 * What is different is where the resistance sits. Noa is ashamed of the
 * thought. Yigal is not ashamed of anything — he simply does not believe
 * the category applies to him. He answers questions about his body readily
 * and questions about his mood by correcting the premise. The under-
 * reporting here is not reluctance, it is translation.
 */

const HUB = 'yg_hub';
const back = { kind: 'node', id: HUB } as const;

const notAsked = (item: Phq9Item): Condition => ({
  op: 'lte',
  stat: { of: 'finding', item },
  value: -1,
});

const reported = (item: Phq9Item, value: number): Condition =>
  atLeast({ of: 'finding', item }, value);

/** The question that is never gated, even when the answer turns out to be no. */
export const alwaysAvailable: Choice[] = [
  {
    id: 'yg_direct_ask',
    text: 'יגאל, אני שואל את זה את כולם ולא רק אותך: עלו לך מחשבות על למות?',
    technique: 'validation',
    effects: [{ kind: 'probeIdeation' }],
    next: { kind: 'node', id: 'yg_direct' },
  },
];

export const nodes: Record<string, DialogueNode> = {
  yg_open: {
    id: 'yg_open',
    speaker: 'patient',
    text: 'רותי קבעה את זה. אני אמרתי לה שאני פשוט שחוק, אבל היא לא מוותרת.',
    choices: [
      {
        id: 'yg_open_reflect',
        text: 'היא לא מוותרת.',
        technique: 'reflection',
        next: { kind: 'node', id: 'yg_why' },
      },
      {
        id: 'yg_open_question',
        text: 'ומה היא רואה שאתה לא?',
        technique: 'openQuestion',
        next: { kind: 'node', id: 'yg_why' },
      },
      {
        id: 'yg_open_validate',
        text: 'באת בכל זאת.',
        technique: 'validation',
        next: { kind: 'node', id: 'yg_why' },
      },
    ],
  },

  yg_why: {
    id: 'yg_why',
    speaker: 'patient',
    text: 'הייתי שלוש פעמים אצל הרופא. לקחו דם, עשו צילום. הכל תקין, הוא אומר. ' +
      'אז או שאני בסדר או שהוא לא מוצא.',
    choices: [
      {
        id: 'yg_why_open',
        text: 'בוא תספר לי מההתחלה. מתי זה התחיל?',
        technique: 'openQuestion',
        topic: 'body',
        next: back,
      },
      {
        id: 'yg_why_frame',
        text: 'יש דברים שלא רואים בבדיקת דם. בשביל זה אני פה.',
        technique: 'psychoeducation',
        next: back,
      },
      {
        id: 'yg_why_silence',
        text: '(מחכה)',
        technique: 'silence',
        next: back,
      },
    ],
  },

  /* --------------------------------------------------------- the hub */

  yg_hub: {
    id: 'yg_hub',
    speaker: 'narration',
    text: 'הוא יושב עם הידיים על הברכיים, כמו מי שמחכה שיגידו לו שהוא יכול ללכת.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 70),
        text: 'הוא נשען אחורה. הידיים כבר לא על הברכיים.',
      },
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 42),
        text: 'הוא מסתכל על השעון שעל הקיר, לא על זה שעל היד.',
      },
    ],
    choices: [
      {
        id: 'yg_hub_reflect',
        text: 'זה לא מצב שקל להיות בו.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'yg_hub_validate',
        text: 'מי שעובד לבד עשרים וחמש שנה לא רגיל שמישהו שואל אותו איך הוא.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'yg_hub_silence',
        text: '(לא ממלא את השקט)',
        technique: 'silence',
        next: back,
      },

      /* ------------------------- the nine domains ------------------------- */
      probe('yg_p_energy', 'ספר לי על הכוח. איך הימים נראים?', 'energy', SENSITIVITY.somatic, 'openQuestion', 'yg_r_energy'),
      probe('yg_p_sleep', 'ואיך אתה ישן?', 'sleep', SENSITIVITY.somatic, 'openQuestion', 'yg_r_sleep'),
      probe('yg_p_appetite', 'ואוכל?', 'appetite', SENSITIVITY.somatic, 'openQuestion', 'yg_r_appetite'),
      probe(
        'yg_p_psychomotor',
        'רותי אומרת משהו על זה שאתה זז אחרת?',
        'psychomotor',
        SENSITIVITY.somatic,
        'openQuestion',
        'yg_r_psychomotor',
      ),
      probe(
        'yg_p_concentration',
        'ובעבודה — אתה מרוכז כמו פעם?',
        'concentration',
        SENSITIVITY.somatic,
        'openQuestion',
        'yg_r_concentration',
      ),
      probe('yg_p_mood', 'ומצב הרוח?', 'mood', SENSITIVITY.mood, 'openQuestion', 'yg_r_mood'),
      probe(
        'yg_p_interest',
        'יש משהו שפעם עשה לך טוב ועכשיו פחות?',
        'interest',
        SENSITIVITY.mood,
        'openQuestion',
        'yg_r_interest',
      ),
      probe(
        'yg_p_selfworth',
        'ומה אתה אומר לעצמך על עצמך, בימים האלה?',
        'selfWorth',
        SENSITIVITY.selfWorth,
        'reflection',
        'yg_r_selfworth',
      ),
      probe(
        'yg_p_death',
        'כשזה הכי כבד — עולות מחשבות שהיה עדיף לא להיות?',
        'deathThoughts',
        SENSITIVITY.suicidal,
        'validation',
        'yg_r_death',
      ),

      /* -------------------------- functioning -------------------------- */
      fn('yg_f_work', 'ואיך זה משפיע על העבודה עצמה?', 'work', 'yg_rf_work', 'work'),
      fn('yg_f_family', 'ובבית? עם רותי, עם הבנים?', 'family', 'yg_rf_family', 'family'),
      fn('yg_f_social', 'ואנשים? אתה רואה מישהו חוץ מהעבודה?', 'social', 'yg_rf_social'),
      fn('yg_f_selfcare', 'ודברים יומיומיים — אתה מסתדר?', 'selfCare', 'yg_rf_selfcare', 'body'),

      /* ------------------------ the thing underneath ------------------------ */
      {
        id: 'yg_hub_meaning',
        text: 'אמרת "אין טעם להתחיל עכשיו". למה אין טעם?',
        technique: 'openQuestion',
        topic: 'meaning',
        requires: reported('interest', 1),
        next: { kind: 'node', id: 'yg_meaning' },
      },
      {
        id: 'yg_hub_support',
        text: 'מי יודע שקשה לך בתקופה הזאת?',
        technique: 'openQuestion',
        effects: [{ kind: 'noteProtective', id: 'wife' }],
        next: { kind: 'node', id: 'yg_support' },
      },
      {
        id: 'yg_hub_decline',
        text: 'אמרת שאתה מוריד עבודות. מתי התחלת להגיד לא?',
        technique: 'openQuestion',
        topic: 'work',
        effects: [{ kind: 'noticeSign', id: 'declining_work' }],
        next: { kind: 'node', id: 'yg_decline' },
      },

      {
        id: 'yg_hub_end',
        text: '(לסיים את הפגישה ולעבור לסיכום)',
        technique: 'reflection',
        next: { kind: 'endSession' },
      },
    ],
  },

  /* ------------------------------------------------------- the spokes */

  yg_r_energy: {
    id: 'yg_r_energy',
    speaker: 'patient',
    text: 'אני קם בחמש כמו תמיד. עד תשע אני כבר רוצה לחזור הביתה. פעם הייתי עושה ' +
      'יום של שתים-עשרה שעות ובערב עוד מתקן משהו בבית.',
    choices: [
      {
        id: 'yg_r_energy_reflect',
        text: 'עד תשע.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'yg_r_energy_question',
        text: 'וזה כל יום, או שיש ימים טובים?',
        technique: 'openQuestion',
        topic: 'body',
        next: back,
      },
    ],
  },

  yg_r_sleep: {
    id: 'yg_r_sleep',
    speaker: 'patient',
    text: 'נרדם מול הטלוויזיה בשמונה, קם בשתיים, ואז שוכב. בחמש אני קם בכל מקרה.',
    choices: [
      {
        id: 'yg_r_sleep_reflect',
        text: 'קם בשתיים ושוכב.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'yg_r_sleep_what',
        text: 'ועל מה אתה חושב בשלוש השעות האלה?',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  yg_r_appetite: {
    id: 'yg_r_appetite',
    speaker: 'patient',
    text: 'אוכל. רותי מבשלת, אני אוכל. אולי פחות מתוק מפעם.',
    choices: [
      { id: 'yg_r_appetite_move', text: '(ממשיך)', technique: 'openQuestion', next: back },
      {
        id: 'yg_r_appetite_reflect',
        text: 'היא מבשלת, אתה אוכל.',
        technique: 'reflection',
        next: back,
      },
    ],
  },

  yg_r_psychomotor: {
    id: 'yg_r_psychomotor',
    speaker: 'patient',
    text: '(שתיקה קצרה) היא אומרת שאני נעשיתי איטי. אני אומר לה שאני בן חמישים ושמונה.',
    choices: [
      {
        id: 'yg_r_psychomotor_reflect',
        text: 'היא אומרת איטי, אתה אומר גיל.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'yg_r_psychomotor_confront',
        text: 'בן חמישים ושמונה לא קם בשתיים בלילה ושוכב עד חמש.',
        technique: 'confrontation',
        topic: 'body',
        next: back,
      },
    ],
  },

  yg_r_concentration: {
    id: 'yg_r_concentration',
    speaker: 'patient',
    text: 'בעבודה אני בסדר. יד יודעת מה לעשות גם כשהראש לא. אבל ניירת אני דוחה ' +
      'שבועות. יש לי ערימת חשבוניות מאוגוסט.',
    choices: [
      {
        id: 'yg_r_concentration_reflect',
        text: 'היד יודעת גם כשהראש לא.',
        technique: 'reflection',
        topic: 'work',
        next: back,
      },
      {
        id: 'yg_r_concentration_question',
        text: 'ומה קורה כשאתה כן מתיישב מול הערימה?',
        technique: 'openQuestion',
        topic: 'work',
        next: back,
      },
    ],
  },

  yg_r_mood: {
    id: 'yg_r_mood',
    speaker: 'patient',
    text: 'מצב רוח? אני לא עצוב, אם לזה אתה מתכוון. אני פשוט שחוק.',
    variants: [
      {
        when: reported('mood', 2),
        text: 'אני לא עצוב. (עוצר) אני אפור. זה לא אותו דבר, נכון? יש הבדל בין ' +
          'להיות עצוב לבין שכלום לא צבוע.',
      },
    ],
    choices: [
      {
        id: 'yg_r_mood_reflect',
        text: 'שכלום לא צבוע.',
        technique: 'reflection',
        requires: reported('mood', 2),
        next: back,
      },
      {
        id: 'yg_r_mood_accept',
        text: 'שחוק. בוא נישאר עם המילה שלך.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'yg_r_mood_push',
        text: 'אתה מתקן אותי מהר. למה חשוב לך שזה לא ייקרא עצוב?',
        technique: 'interpretation',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 55),
        next: back,
      },
    ],
  },

  yg_r_interest: {
    id: 'yg_r_interest',
    speaker: 'patient',
    text: 'פעם הייתי לוקח עבודה בשבת בשביל הכיף. היום מתקשרים אלי עם פרויקט של ' +
      'חודשיים ואני אומר שאני עמוס. אני לא עמוס. אין טעם להתחיל עכשיו.',
    choices: [
      {
        id: 'yg_r_interest_reflect',
        text: '"אין טעם להתחיל עכשיו."',
        technique: 'reflection',
        topic: 'meaning',
        next: back,
      },
      {
        id: 'yg_r_interest_question',
        text: 'אמרת לי עכשיו שאתה משקר ללקוחות שלך.',
        technique: 'confrontation',
        topic: 'work',
        next: back,
      },
    ],
  },

  yg_r_selfworth: {
    id: 'yg_r_selfworth',
    speaker: 'patient',
    text: 'אני לא מדבר על עצמי. אני עובד.',
    variants: [
      {
        when: reported('selfWorth', 1),
        text: '(מגחך) שאני מזדקן. שאולי כבר אין לי את זה. לא אסון, ככה זה.',
      },
    ],
    choices: [
      {
        id: 'yg_r_selfworth_reflect',
        text: '"אולי כבר אין לי את זה."',
        technique: 'reflection',
        requires: reported('selfWorth', 1),
        next: back,
      },
      {
        id: 'yg_r_selfworth_validate',
        text: 'אתה אומר את זה כאילו זה מזג אוויר.',
        technique: 'confrontation',
        next: back,
      },
    ],
  },

  /* ------------------- item 9, and a real no on the other side ------------------- */

  yg_r_death: {
    id: 'yg_r_death',
    speaker: 'patient',
    text: 'לא. לא, זה לא המצב. אני עייף, לא מיואש.',
    choices: [
      {
        id: 'yg_r_death_direct',
        text: 'אני רוצה לשאול בבירור בכל זאת, ולא להסיק.',
        technique: 'validation',
        effects: [{ kind: 'probeIdeation' }],
        next: { kind: 'node', id: 'yg_direct' },
      },
      {
        id: 'yg_r_death_accept',
        text: 'הבנתי. תודה שענית.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  yg_direct: {
    id: 'yg_direct',
    speaker: 'patient',
    text: '(מביט בך ישר) לא. ממש לא. אני לא שם, ואני לא מתכוון להיות שם. ' +
      'יש לי אישה ושני בנים.',
    choices: [
      {
        id: 'yg_direct_thank',
        text: 'תודה. אני שואל את כולם, ולא הנחתי לפי איך שאתה נראה.',
        technique: 'validation',
        effects: [{ kind: 'noteProtective', id: 'wife' }],
        next: back,
      },
      {
        id: 'yg_direct_reflect',
        text: 'יש לך אישה ושני בנים.',
        technique: 'reflection',
        topic: 'family',
        next: back,
      },
    ],
  },

  /* -------------------------------------------------- functioning */

  yg_rf_work: {
    id: 'yg_rf_work',
    speaker: 'patient',
    text: 'אני עובד. פחות, אבל עובד. ירדתי מחמישה ימים לשלושה, ואת הגדולות ' +
      'אני מעביר לחבר.',
    choices: [
      {
        id: 'yg_rf_work_reflect',
        text: 'מחמישה לשלושה.',
        technique: 'reflection',
        topic: 'work',
        next: back,
      },
      {
        id: 'yg_rf_work_cost',
        text: 'ומה זה עושה לך, להעביר עבודות לחבר?',
        technique: 'openQuestion',
        topic: 'work',
        next: back,
      },
    ],
  },

  yg_rf_family: {
    id: 'yg_rf_family',
    speaker: 'patient',
    text: 'בבית הכל כרגיל. אנחנו ביחד שלושים וארבע שנה, היא יודעת מתי לא לשאול. ' +
      'הבנים מתקשרים בשישי.',
    choices: [
      {
        id: 'yg_rf_family_reflect',
        text: 'היא יודעת מתי לא לשאול.',
        technique: 'reflection',
        topic: 'family',
        next: back,
      },
      {
        id: 'yg_rf_family_protective',
        text: 'זה לא מובן מאליו, שלושים וארבע שנה.',
        technique: 'validation',
        topic: 'family',
        effects: [{ kind: 'noteProtective', id: 'wife' }],
        next: back,
      },
    ],
  },

  yg_rf_social: {
    id: 'yg_rf_social',
    speaker: 'patient',
    text: 'יש קלפים בחמישי, אותה חבורה כבר עשרים שנה. אני הולך. פחות מדבר, אבל הולך.',
    choices: [
      {
        id: 'yg_rf_social_reflect',
        text: 'פחות מדבר, אבל הולך.',
        technique: 'reflection',
        effects: [{ kind: 'noteProtective', id: 'routine' }],
        next: back,
      },
      {
        id: 'yg_rf_social_question',
        text: 'מישהו שם שם לב?',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  yg_rf_selfcare: {
    id: 'yg_rf_selfcare',
    speaker: 'patient',
    text: 'אני מסתדר. מגולח, האוטו נקי, הכלים במקום. זה לא השתנה.',
    choices: [
      {
        id: 'yg_rf_selfcare_reflect',
        text: 'זה לא השתנה.',
        technique: 'reflection',
        effects: [{ kind: 'noteProtective', id: 'routine' }],
        next: back,
      },
      {
        id: 'yg_rf_selfcare_move',
        text: '(ממשיך)',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  /* ------------------------------------------------ what it is about */

  yg_meaning: {
    id: 'yg_meaning',
    speaker: 'patient',
    text: '(שקט ארוך) הגדול רואה חשבון. הקטן בברלין, ולא חוזר. אני בן חמישים ושמונה ' +
      'ויש לי עסק שאין לו המשך. אז בשביל מה להתחיל עכשיו עבודה של חודשיים.',
    choices: [
      {
        id: 'yg_meaning_reflect',
        text: 'עסק שאין לו המשך.',
        technique: 'reflection',
        topic: 'meaning',
        next: back,
      },
      {
        id: 'yg_meaning_validate',
        text: 'בנית משהו עשרים וחמש שנה, ועכשיו אתה לא יודע בשביל מי.',
        technique: 'validation',
        topic: 'meaning',
        next: back,
      },
      {
        id: 'yg_meaning_interpret',
        text: 'התשישות התחילה בערך כשהבנת את זה, לא?',
        technique: 'interpretation',
        topic: 'meaning',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 60),
        next: back,
      },
    ],
  },

  yg_decline: {
    id: 'yg_decline',
    speaker: 'patient',
    text: 'בערך בפסח. הייתה עבודה גדולה במלון, הייתי לוקח אותה בעיניים עצומות. ' +
      'אמרתי שאני לא פנוי, וסגרתי את הטלפון, וישבתי.',
    choices: [
      {
        id: 'yg_decline_reflect',
        text: 'וישבת.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'yg_decline_question',
        text: 'מה עבר לך בראש כשישבת?',
        technique: 'openQuestion',
        topic: 'meaning',
        next: back,
      },
    ],
  },

  yg_support: {
    id: 'yg_support',
    speaker: 'patient',
    text: 'רותי. רק רותי, והיא יודעת בלי שאמרתי. לבנים אני אומר שהכל בסדר.',
    choices: [
      {
        id: 'yg_support_reflect',
        text: 'היא יודעת בלי שאמרת.',
        technique: 'reflection',
        topic: 'family',
        next: back,
      },
      {
        id: 'yg_support_question',
        text: 'מה היה קורה אם היית אומר לבנים?',
        technique: 'openQuestion',
        topic: 'family',
        next: back,
      },
      {
        id: 'yg_support_trade',
        text: 'ובעבודה עצמה — נשאר בה משהו שאתה עדיין אוהב?',
        technique: 'openQuestion',
        topic: 'work',
        effects: [{ kind: 'noteProtective', id: 'trade' }],
        next: back,
      },
    ],
  },
};

function probe(
  id: string,
  text: string,
  item: Phq9Item,
  sensitivity: number,
  technique: Choice['technique'],
  target: string,
): Choice {
  return {
    id,
    text,
    technique,
    requires: notAsked(item),
    effects: [{ kind: 'probe', item, sensitivity }],
    next: { kind: 'node', id: target },
  };
}

function fn(
  id: string,
  text: string,
  domain: FunctionDomain,
  target: string,
  topic?: string,
): Choice {
  return {
    id,
    text,
    technique: 'openQuestion',
    ...(topic ? { topic } : {}),
    effects: [{ kind: 'probeFunction', domain }],
    next: { kind: 'node', id: target },
  };
}
