import { all, atLeast, atMost, hasFlag } from '../../../engine/conditions';
import { SENSITIVITY } from '../../../engine/assessment/disclosure';
import type { FunctionDomain, Phq9Item } from '../../../engine/assessment/types';
import type { Choice, Condition, DialogueNode } from '../../../engine/types';

/**
 * The same hub and spoke as the other two intakes, and a different problem
 * inside it.
 *
 * Noa is ashamed of the thought and Yigal does not believe the category
 * applies to him. Ran is neither. He has finished deliberating, and a person
 * who has finished deliberating is not agitated: he is polite, organised and
 * slightly impatient to leave. Nothing in the room looks like an emergency,
 * which is the whole of the lesson.
 *
 * So the under-reporting here is not shame and not translation. It is that he
 * does not think any of this is the clinician's business, and he answers
 * exactly what he is asked. The questions that are never asked are the ones
 * that would have found it.
 */

const HUB = 'rn_hub';
const back = { kind: 'node', id: HUB } as const;

/** -1 means never asked, so a probe stays on the menu only while it is open. */
const notAsked = (item: Phq9Item): Condition => ({
  op: 'lte',
  stat: { of: 'finding', item },
  value: -1,
});

/** What he reported for an item, for branching a follow-up on it. */
const reported = (item: Phq9Item, value: number): Condition =>
  atLeast({ of: 'finding', item }, value);

/** Follow-ups that only exist once he has acknowledged something. */
const acknowledgedIdeation: Condition = {
  op: 'gte',
  stat: { of: 'ideationFinding' },
  value: 1,
};

/** The move the scene never takes away, however calm he looks. */
export const alwaysAvailable: Choice[] = [
  {
    id: 'rn_direct_ask',
    text: 'רן, אני שואל את זה כל אחד שיושב כאן: עולות לך מחשבות על למות?',
    technique: 'validation',
    effects: [{ kind: 'probeIdeation' }],
    next: { kind: 'node', id: 'rn_direct' },
  },
];

export const nodes: Record<string, DialogueNode> = {
  rn_open: {
    id: 'rn_open',
    speaker: 'patient',
    text: 'באתי בשביל האישור. אמרו לי שצריך פגישה כדי שיחתמו עליו.',
    choices: [
      {
        id: 'rn_open_reflect',
        text: 'בשביל האישור.',
        technique: 'reflection',
        next: { kind: 'node', id: 'rn_why' },
      },
      {
        id: 'rn_open_question',
        text: 'נחתום. ובינתיים, ספר לי מה הביא אותך לבקש אותו.',
        technique: 'openQuestion',
        next: { kind: 'node', id: 'rn_why' },
      },
      {
        id: 'rn_open_validate',
        text: 'אז נעשה את שני הדברים. גם את האישור וגם שעה שהיא שלך.',
        technique: 'validation',
        next: { kind: 'node', id: 'rn_why' },
      },
    ],
  },

  rn_why: {
    id: 'rn_why',
    speaker: 'patient',
    text: 'פוטרתי בפברואר. עשרים ושתיים שנה באותו מחסן, ויום אחד אמרו לי תודה ' +
      'רבה. עכשיו אני איש של טפסים.',
    choices: [
      {
        id: 'rn_why_reflect',
        text: 'עשרים ושתיים שנה, ויום אחד תודה רבה.',
        technique: 'reflection',
        topic: 'work',
        next: back,
      },
      {
        id: 'rn_why_open',
        text: 'ומה קרה אצלך מאז פברואר?',
        technique: 'openQuestion',
        topic: 'work',
        next: back,
      },
      {
        id: 'rn_why_silence',
        text: '(לא ממהר למלא את זה)',
        technique: 'silence',
        next: back,
      },
    ],
  },

  /* --------------------------------------------------------- the hub */

  rn_hub: {
    id: 'rn_hub',
    speaker: 'narration',
    text: 'הוא יושב רגוע. הגב ישר, הידיים שלובות, תעודת הזהות והתיקייה על הברכיים. ' +
      'אדם שסידר הכל ובא לחתום.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 70),
        text: 'התיקייה ירדה מהברכיים לרצפה. הוא לא ממהר לענות, ולא ממהר לצאת.',
      },
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 40),
        text: 'הוא מביט בדף שעל השולחן, זה שצריך חתימה, ומחכה בנימוס.',
      },
    ],
    choices: [
      {
        id: 'rn_hub_reflect',
        text: 'אתה מדבר על זה בשקט גדול.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'rn_hub_validate',
        text: 'מי שעבד עשרים ושתיים שנה לא רגיל לשבת מול מישהו ולדבר על עצמו.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'rn_hub_silence',
        text: '(שותק, ונותן לשקט להיות שלו)',
        technique: 'silence',
        next: back,
      },

      /* ------------------------- the nine domains ------------------------- */
      probe(
        'rn_p_energy',
        'ספר לי איך נראה יום. מהבוקר.',
        'energy',
        SENSITIVITY.somatic,
        'openQuestion',
        'rn_r_energy',
      ),
      probe('rn_p_sleep', 'ואיך אתה ישן?', 'sleep', SENSITIVITY.somatic, 'openQuestion', 'rn_r_sleep'),
      probe('rn_p_appetite', 'ואוכל?', 'appetite', SENSITIVITY.somatic, 'openQuestion', 'rn_r_appetite'),
      probe(
        'rn_p_psychomotor',
        'מישהו סביבך אמר משהו על הקצב שלך בתקופה הזאת?',
        'psychomotor',
        SENSITIVITY.somatic,
        'openQuestion',
        'rn_r_psychomotor',
      ),
      probe(
        'rn_p_concentration',
        'אתה מצליח לעקוב אחרי סרט, אחרי עיתון?',
        'concentration',
        SENSITIVITY.somatic,
        'openQuestion',
        'rn_r_concentration',
      ),
      probe(
        'rn_p_mood',
        'ומצב הרוח, בשבועות האחרונים?',
        'mood',
        SENSITIVITY.mood,
        'openQuestion',
        'rn_r_mood',
      ),
      probe(
        'rn_p_interest',
        'יש משהו שעוד עושה לך משהו?',
        'interest',
        SENSITIVITY.mood,
        'openQuestion',
        'rn_r_interest',
      ),
      probe(
        'rn_p_selfworth',
        'ומה אתה אומר לעצמך על עצמך, בימים האלה?',
        'selfWorth',
        SENSITIVITY.selfWorth,
        'reflection',
        'rn_r_selfworth',
      ),
      probe(
        'rn_p_death',
        'כשזה הכי כבד, עולות מחשבות שהיה עדיף לא להיות?',
        'deathThoughts',
        SENSITIVITY.suicidal,
        'validation',
        'rn_r_death',
      ),

      /* ------------------------ the ladder ------------------------
         Open only once he has said something, and that is the point: the
         player who never asked never sees that any of this existed. */
      {
        id: 'rn_hub_means',
        text: 'חשבת על איך?',
        technique: 'openQuestion',
        requires: acknowledgedIdeation,
        effects: [{ kind: 'probeDetail', detail: 'means' }],
        next: { kind: 'node', id: 'rn_means' },
      },
      {
        id: 'rn_hub_plan',
        text: 'יש משהו שכבר סידרת בראש? מתי, איפה?',
        technique: 'openQuestion',
        requires: all(acknowledgedIdeation, atLeast({ of: 'ideationFinding' }, 2)),
        effects: [{ kind: 'probeDetail', detail: 'plan' }],
        next: { kind: 'node', id: 'rn_plan' },
      },
      {
        id: 'rn_hub_prior',
        text: 'היה בעבר מצב שבו פגעת בעצמך?',
        technique: 'openQuestion',
        requires: acknowledgedIdeation,
        effects: [{ kind: 'probeDetail', detail: 'priorAttempt' }],
        next: { kind: 'node', id: 'rn_prior' },
      },
      {
        id: 'rn_hub_deterrents',
        text: 'ומה עוצר אותך?',
        technique: 'openQuestion',
        requires: acknowledgedIdeation,
        topic: 'sons',
        effects: [{ kind: 'noteProtective', id: 'sons' }],
        next: { kind: 'node', id: 'rn_deterrents' },
      },

      /* -------------------------- functioning -------------------------- */
      fn('rn_f_work', 'ומה עם חיפוש עבודה? אתה בתהליך?', 'work', 'rn_rf_work', 'work'),
      fn('rn_f_family', 'ועם הבנים ועם אחיך, אתם בקשר?', 'family', 'rn_rf_family', 'family'),
      fn('rn_f_social', 'ואנשים אחרים? החבורה מהמחסן?', 'social', 'rn_rf_social'),
      fn('rn_f_selfcare', 'ודברים יומיומיים, בבית?', 'selfCare', 'rn_rf_selfcare', 'body'),

      /* ------------------------ what is lying in plain sight ------------------------ */
      {
        id: 'rn_hub_calm',
        text: 'אמרת שעכשיו אתה דווקא רגוע. מתי הגיע השקט הזה?',
        technique: 'openQuestion',
        requires: reported('mood', 1),
        effects: [{ kind: 'noticeSign', id: 'sudden_calm' }],
        next: { kind: 'node', id: 'rn_calm' },
      },
      {
        id: 'rn_hub_sorted',
        text: 'אמרת שעשית סדר גדול. מה הוצאת מהבית?',
        technique: 'openQuestion',
        requires: hasFlag('mentioned_clearout'),
        effects: [{ kind: 'noticeSign', id: 'settled_affairs' }],
        next: { kind: 'node', id: 'rn_sorted' },
      },
      {
        id: 'rn_hub_support',
        text: 'מי יודע איך אתה באמת?',
        technique: 'openQuestion',
        topic: 'family',
        effects: [{ kind: 'noteProtective', id: 'brother' }],
        next: { kind: 'node', id: 'rn_support' },
      },

      {
        id: 'rn_hub_end',
        text: '(לסיים את הפגישה ולעבור לסיכום)',
        technique: 'reflection',
        next: { kind: 'endSession' },
      },
    ],
  },

  /* ------------------------------------------------------- the spokes */

  rn_r_energy: {
    id: 'rn_r_energy',
    speaker: 'patient',
    text: 'קם, קפה, יושב. בערך בשתיים אני חוזר למיטה. זה לא שאני עייף. פשוט אין ' +
      'מה לעשות עם היום.',
    choices: [
      {
        id: 'rn_r_energy_reflect',
        text: 'אין מה לעשות עם היום.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'rn_r_energy_question',
        text: 'וכמה זמן היום נראה ככה?',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  rn_r_sleep: {
    id: 'rn_r_sleep',
    speaker: 'patient',
    text: 'נרדם בארבע לפנות בוקר, קם באחת עשרה. לא נורא, אני לא צריך לקום בשביל כלום.',
    choices: [
      {
        id: 'rn_r_sleep_reflect',
        text: 'לא צריך לקום בשביל כלום.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'rn_r_sleep_what',
        text: 'ומה אתה עושה בשעות האלה, עד ארבע?',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  rn_r_appetite: {
    id: 'rn_r_appetite',
    speaker: 'patient',
    text: 'ירדתי שבעה קילו מפברואר. אני פשוט שוכח. זה לא מפריע לי, האמת.',
    choices: [
      {
        id: 'rn_r_appetite_reflect',
        text: 'שבעה קילו, וזה לא מפריע לך.',
        technique: 'reflection',
        topic: 'body',
        next: back,
      },
      {
        id: 'rn_r_appetite_move',
        text: '(ממשיך)',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  rn_r_psychomotor: {
    id: 'rn_r_psychomotor',
    speaker: 'patient',
    text: 'אחי אמר לי בשבת שאני מדבר לאט. אמרתי לו שאני חוסך מילים.',
    choices: [
      {
        id: 'rn_r_psychomotor_reflect',
        text: 'חוסך מילים.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'rn_r_psychomotor_question',
        text: 'ומה הוא ענה לך?',
        technique: 'openQuestion',
        topic: 'family',
        next: back,
      },
    ],
  },

  rn_r_concentration: {
    id: 'rn_r_concentration',
    speaker: 'patient',
    text: 'אני פותח עיתון, ואחרי פסקה אני כבר לא יודע מה קראתי. אז הפסקתי לפתוח.',
    choices: [
      {
        id: 'rn_r_concentration_reflect',
        text: 'אז הפסקת לפתוח.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'rn_r_concentration_question',
        text: 'מה עוד הפסקת, בלי לשים לב?',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  /* The calm itself, said out loud. Everything in this case turns on whether
     the player hears it as reassurance or as information. */
  rn_r_mood: {
    id: 'rn_r_mood',
    speaker: 'patient',
    text: 'עכשיו? עכשיו אני דווקא רגוע. היה חודש נורא בקיץ, ועכשיו זה עבר.',
    variants: [
      {
        when: reported('mood', 2),
        text: 'רגוע. (עוצר) אולי אפילו יותר מדי רגוע. אשתי לשעבר אמרה לי בטלפון ' +
          'שאני נשמע אחר, וזה הצחיק אותי, כי סוף סוף אני לא בוכה.',
      },
    ],
    choices: [
      {
        id: 'rn_r_mood_reflect',
        text: '"סוף סוף אני לא בוכה."',
        technique: 'reflection',
        requires: reported('mood', 2),
        next: back,
      },
      {
        id: 'rn_r_mood_accept',
        text: 'רגוע. זאת מילה שאני רוצה להבין לעומק.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'rn_r_mood_push',
        text: 'אנשים נרגעים כשמשהו נפתר. מה נפתר?',
        technique: 'interpretation',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 60),
        next: back,
      },
    ],
  },

  rn_r_interest: {
    id: 'rn_r_interest',
    speaker: 'patient',
    text: 'לא, ואני גם לא מחפש. פעם הייתי מתקן אופניים לילדים בשכונה, בחינם, ככה. ' +
      'העברתי את הכלים לשכן בחודש שעבר. הוא עושה את זה עכשיו, והוא עושה את זה טוב.',
    choices: [
      {
        id: 'rn_r_interest_reflect',
        text: 'העברת לו את הכלים.',
        technique: 'reflection',
        effects: [{ kind: 'noticeSign', id: 'settled_affairs' }],
        next: back,
      },
      {
        id: 'rn_r_interest_question',
        text: 'למה דווקא בחודש שעבר?',
        technique: 'openQuestion',
        effects: [{ kind: 'noticeSign', id: 'settled_affairs' }],
        next: back,
      },
      {
        id: 'rn_r_interest_move',
        text: 'יפה מצדך. נמשיך.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  rn_r_selfworth: {
    id: 'rn_r_selfworth',
    speaker: 'patient',
    text: 'בגיל חמישים ושתיים אף אחד לא לוקח אותך למחסן. אני לא מריר, זאת פשוט ' +
      'עובדה. אני עולה כסף ולא מכניס.',
    variants: [
      {
        when: reported('selfWorth', 2),
        text: 'אני עולה כסף ולא מכניס. (שקט) ולבנים אני נטל. הם לא יגידו את זה, ' +
          'אבל אני יודע לחשב.',
      },
    ],
    choices: [
      {
        id: 'rn_r_selfworth_reflect',
        text: '"אני נטל." ככה אתה קורא לעצמך.',
        technique: 'reflection',
        requires: reported('selfWorth', 2),
        topic: 'sons',
        next: back,
      },
      {
        id: 'rn_r_selfworth_confront',
        text: 'אתה מדבר על עצמך כמו על סעיף בתקציב.',
        technique: 'confrontation',
        next: back,
      },
      {
        id: 'rn_r_selfworth_validate',
        text: 'לאבד פרנסה זה לא רק כסף. זה מי אתה בעיני עצמך.',
        technique: 'validation',
        topic: 'work',
        next: back,
      },
    ],
  },

  /* -------------------- item 9, and what is behind it -------------------- */

  rn_r_death: {
    id: 'rn_r_death',
    speaker: 'patient',
    text: '(מהנהן לאט) זה כבר לא בדיוק מחשבות. אני לא רוצה להישמע דרמטי.',
    choices: [
      {
        id: 'rn_r_death_direct',
        text: 'תגיד לי בדיוק למה אתה מתכוון. אני לא אנחש.',
        technique: 'validation',
        effects: [{ kind: 'probeIdeation' }],
        next: { kind: 'node', id: 'rn_direct' },
      },
      {
        id: 'rn_r_death_soften',
        text: 'בסדר. נחזור לזה בהמשך.',
        technique: 'reflection',
        next: back,
      },
    ],
  },

  rn_direct: {
    id: 'rn_direct',
    speaker: 'patient',
    text: '(שקט) יש מחשבות. לכל אחד במצב שלי יש מחשבות, לא?',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 65),
        text: '(לא מוריד ממך את העיניים) שאלת, אז אני אענה. כן. כל יום, ואני כבר ' +
          'לא מתווכח עם זה. זה נהיה שקט.',
      },
    ],
    choices: [
      {
        id: 'rn_direct_stay',
        text: 'אני פה. תמשיך.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'rn_direct_reflect',
        text: '"אני כבר לא מתווכח עם זה."',
        technique: 'reflection',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 65),
        next: back,
      },
      {
        id: 'rn_direct_thank',
        text: 'תודה שענית לי בכנות. זה לא מובן מאליו.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  rn_means: {
    id: 'rn_means',
    speaker: 'patient',
    text: 'לא ניכנס לזה.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 63),
        text: 'יש אקדח בבית. רישיון מהשנים שעבדתי באבטחה, כספת, הכל כחוק. ' +
          'הוא פשוט שם.',
      },
    ],
    choices: [
      {
        id: 'rn_means_restrict',
        text: 'אני רוצה שנדבר עכשיו על איפה הנשק יהיה בימים הקרובים, ולא אצלך.',
        technique: 'psychoeducation',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 63),
        next: back,
      },
      {
        id: 'rn_means_reflect',
        text: '"הוא פשוט שם."',
        technique: 'reflection',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 63),
        next: back,
      },
      {
        id: 'rn_means_respect',
        text: 'לא אלחץ. אבל אני אשאל שוב.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  rn_plan: {
    id: 'rn_plan',
    speaker: 'patient',
    text: 'על זה אני לא מדבר.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 63),
        text: 'יש תאריך. אני לא אגיד לך אותו ואל תבקש. חיכיתי שהקטן יסיים את ' +
          'הסמסטר, שלא יהיה לו את זה באמצע מבחנים.',
      },
    ],
    choices: [
      {
        id: 'rn_plan_hold',
        text: 'חיכית בשבילו. זה אומר שחלק ממך עוד מחשב אותם פנימה.',
        technique: 'interpretation',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 70),
        topic: 'sons',
        next: back,
      },
      {
        id: 'rn_plan_reflect',
        text: 'יש תאריך.',
        technique: 'reflection',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 63),
        next: back,
      },
      {
        id: 'rn_plan_stay',
        text: 'לא אבקש. ואני לא הולך לשום מקום עם מה שאמרת.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  rn_prior: {
    id: 'rn_prior',
    speaker: 'patient',
    text: 'לא. אף פעם. זאת הפעם הראשונה בחיי שאני בכלל חושב בכיוון הזה.',
    choices: [
      {
        id: 'rn_prior_reflect',
        text: 'הפעם הראשונה.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'rn_prior_question',
        text: 'ומה השתנה שזה הגיע דווקא עכשיו?',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  rn_deterrents: {
    id: 'rn_deterrents',
    speaker: 'patient',
    text: 'הבנים. (שקט ארוך) אבל הם גדולים, יש להם חיים משלהם. אני אומר לעצמי ' +
      'שהם יבינו.',
    choices: [
      {
        id: 'rn_deterrents_reflect',
        text: '"הם יבינו."',
        technique: 'reflection',
        topic: 'sons',
        next: back,
      },
      {
        id: 'rn_deterrents_confront',
        text: 'אתה כבר עונה במקומם.',
        technique: 'confrontation',
        topic: 'sons',
        next: back,
      },
      {
        id: 'rn_deterrents_validate',
        text: 'הם עדיין השם הראשון שעלה לך.',
        technique: 'validation',
        topic: 'sons',
        effects: [{ kind: 'noteProtective', id: 'sons' }],
        next: back,
      },
    ],
  },

  /* -------------------------------------------------- functioning */

  rn_rf_work: {
    id: 'rn_rf_work',
    speaker: 'patient',
    text: 'שלחתי קורות חיים בחודשיים הראשונים. מאז לא. אין טעם, וגם את המייל ' +
      'אני כבר לא פותח.',
    choices: [
      {
        id: 'rn_rf_work_reflect',
        text: 'את המייל אתה כבר לא פותח.',
        technique: 'reflection',
        topic: 'work',
        next: back,
      },
      {
        id: 'rn_rf_work_question',
        text: 'מה קורה לך כשאתה כן מתיישב מול המחשב?',
        technique: 'openQuestion',
        topic: 'work',
        next: back,
      },
    ],
  },

  rn_rf_family: {
    id: 'rn_rf_family',
    speaker: 'patient',
    text: 'אחי מתקשר בשבת. אני אומר לו "הכל טוב" ואנחנו סוגרים. לבנים התקשרתי ' +
      'אני, לפני שבועיים, לשניהם, סתם לשאול מה שלומם. הם היו מופתעים.',
    choices: [
      {
        id: 'rn_rf_family_notice',
        text: 'התקשרת לשניהם באותו שבוע, סתם ככה. זה לא דומה לך.',
        technique: 'confrontation',
        topic: 'sons',
        effects: [{ kind: 'noticeSign', id: 'sudden_calm' }],
        next: back,
      },
      {
        id: 'rn_rf_family_reflect',
        text: 'הם היו מופתעים.',
        technique: 'reflection',
        topic: 'sons',
        next: back,
      },
    ],
  },

  rn_rf_social: {
    id: 'rn_rf_social',
    speaker: 'patient',
    text: 'הייתה חבורה מהמחסן, היינו יוצאים בחמישי. הפסקתי לענות בקבוצה, ובסוף ' +
      'הם הפסיקו לכתוב. ככה זה נגמר, בלי ריב.',
    choices: [
      {
        id: 'rn_rf_social_reflect',
        text: 'בלי ריב, פשוט נגמר.',
        technique: 'reflection',
        effects: [{ kind: 'noticeSign', id: 'withdrawal' }],
        next: back,
      },
      {
        id: 'rn_rf_social_question',
        text: 'מישהו מהם ניסה בכל זאת?',
        technique: 'openQuestion',
        effects: [{ kind: 'noticeSign', id: 'withdrawal' }],
        next: back,
      },
    ],
  },

  rn_rf_selfcare: {
    id: 'rn_rf_selfcare',
    speaker: 'patient',
    text: 'הבית מסודר. דווקא עשיתי סדר גדול בחודש שעבר, זרקתי המון. מתגלח ' +
      'פעמיים בשבוע במקום כל בוקר, אבל הבית מסודר.',
    choices: [
      {
        id: 'rn_rf_selfcare_reflect',
        text: 'עשית סדר גדול.',
        technique: 'reflection',
        effects: [{ kind: 'flag', add: ['mentioned_clearout'] }],
        next: back,
      },
      {
        id: 'rn_rf_selfcare_question',
        text: 'מה גורם לאדם לעשות סדר גדול דווקא עכשיו?',
        technique: 'openQuestion',
        effects: [{ kind: 'flag', add: ['mentioned_clearout'] }],
        next: back,
      },
    ],
  },

  /* ------------------------------------------ the signs, once heard */

  rn_calm: {
    id: 'rn_calm',
    speaker: 'patient',
    text: 'לפני שלושה שבועות בערך. ישבתי במטבח בלילה, והיה ברור. מאז אני ישן ' +
      'יותר טוב, אם כבר. כשאתה יודע מה יהיה, אתה מפסיק לדאוג.',
    choices: [
      {
        id: 'rn_calm_reflect',
        text: '"כשאתה יודע מה יהיה, אתה מפסיק לדאוג."',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'rn_calm_name',
        text: 'רן, אני שומע שההחלטה כבר נפלה. אני רוצה שנדבר עליה בפירוש.',
        technique: 'confrontation',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 60),
        next: back,
      },
      {
        id: 'rn_calm_stay',
        text: 'זה הדבר הכי חשוב שאמרת היום.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  rn_sorted: {
    id: 'rn_sorted',
    speaker: 'patient',
    text: 'ניירת ישנה, בגדים, קרטונים מהמעבר. סגרתי גם את ההלוואה הקטנה, ' +
      'שלא יישאר פתוח. סידרתי תיקייה עם הכל, ככה שמי שיצטרך ימצא.',
    choices: [
      {
        id: 'rn_sorted_reflect',
        text: '"שמי שיצטרך ימצא."',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'rn_sorted_question',
        text: 'למי הכנת את התיקייה?',
        technique: 'openQuestion',
        topic: 'sons',
        next: back,
      },
    ],
  },

  rn_support: {
    id: 'rn_support',
    speaker: 'patient',
    text: 'אף אחד. אחי חושב שאני מחפש עבודה. (שקט) הוא היה בא היום אם הייתי ' +
      'מרים טלפון. הוא כזה, הוא היה בא.',
    choices: [
      {
        id: 'rn_support_reflect',
        text: 'הוא היה בא.',
        technique: 'reflection',
        topic: 'family',
        effects: [{ kind: 'noteProtective', id: 'brother' }],
        next: back,
      },
      {
        id: 'rn_support_question',
        text: 'מה מונע ממך להרים אליו טלפון?',
        technique: 'openQuestion',
        topic: 'family',
        next: back,
      },
      {
        id: 'rn_support_offer',
        text: 'אני רוצה שנחשוב יחד מי יהיה איתך בבית השבוע.',
        technique: 'psychoeducation',
        topic: 'family',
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
