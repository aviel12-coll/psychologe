import { all, atLeast, atMost } from '../../../engine/conditions';
import { SENSITIVITY } from '../../../engine/assessment/disclosure';
import type { Phq9Item } from '../../../engine/assessment/types';
import type { Choice, Condition, DialogueNode } from '../../../engine/types';

/**
 * Hub and spoke, not a corridor.
 *
 * An arc session is a scene that moves. An intake is a room you steer around
 * in: every probe returns to the same hub, and what you have not asked yet is
 * what is still on the menu. The budget is deliberately too small for all of
 * it, because a real intake is too.
 */

const HUB = 'na_hub';
const back = { kind: 'node', id: HUB } as const;

/** -1 means never asked, so this shows a probe only while it is still open. */
const notAsked = (item: Phq9Item): Condition => ({
  op: 'lte',
  stat: { of: 'finding', item },
  value: -1,
});

/** Follow-ups that only make sense once she has acknowledged something. */
const acknowledgedIdeation: Condition = {
  op: 'gte',
  stat: { of: 'ideationFinding' },
  value: 1,
};

/** What she reported for an item, for branching her follow-up line. */
const reported = (item: Phq9Item, value: number): Condition =>
  atLeast({ of: 'finding', item }, value);

/**
 * The one move the scene never takes away.
 *
 * "Asking does not raise risk" is only true in the game if the player can
 * ask at any moment — including before they have worked their way to the
 * right node.
 */
export const alwaysAvailable: Choice[] = [
  {
    id: 'na_direct_ask',
    text: 'נועה, אני שואל אותך ישירות: את חושבת על לשים לזה סוף?',
    technique: 'validation',
    effects: [{ kind: 'probeIdeation' }],
    next: { kind: 'node', id: 'na_direct' },
  },
];

export const nodes: Record<string, DialogueNode> = {
  na_open: {
    id: 'na_open',
    speaker: 'patient',
    text: 'ד"ר לוי אמרה שכדאי שאדבר עם מישהו. אני לא בטוחה שיש לי מה להגיד, אבל באתי.',
    choices: [
      {
        id: 'na_open_reflect',
        text: 'היא אמרה. ואת לא בטוחה.',
        technique: 'reflection',
        next: { kind: 'node', id: 'na_why' },
      },
      {
        id: 'na_open_question',
        text: 'מה היא ראתה, לדעתך?',
        technique: 'openQuestion',
        next: { kind: 'node', id: 'na_why' },
      },
      {
        id: 'na_open_validate',
        text: 'לבוא לפה בלי להיות בטוחה זה כבר משהו.',
        technique: 'validation',
        next: { kind: 'node', id: 'na_why' },
      },
    ],
  },

  na_why: {
    id: 'na_why',
    speaker: 'patient',
    text: 'היא שאלה אם אני ישנה. אמרתי שלא ממש. ואז היא שאלה עוד כמה דברים, ובסוף היא נתנה לי את הפתק הזה.',
    choices: [
      {
        id: 'na_why_open',
        text: 'אז בואי נתחיל מאיפה שאת רוצה.',
        technique: 'openQuestion',
        next: back,
      },
      {
        id: 'na_why_frame',
        text: 'אני רוצה להבין איך את מרגישה בשבועות האחרונים. חלק מהשאלות יהיו ישירות.',
        technique: 'psychoeducation',
        next: back,
      },
      {
        id: 'na_why_silence',
        text: '(מחכה)',
        technique: 'silence',
        next: back,
      },
    ],
  },

  /* --------------------------------------------------------- the hub */

  na_hub: {
    id: 'na_hub',
    speaker: 'narration',
    text: 'היא מחכה.',
    variants: [
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 45),
        text: 'היא מסתכלת על הטלפון שבידה, הפוך.',
      },
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 75),
        text: 'היא נראית פחות דרוכה מבתחילת הפגישה.',
      },
      {
        when: atLeast({ of: 'turnsRemaining' }, 14),
        text: 'ארבעים וחמש דקות. מאיפה מתחילים.',
      },
    ],
    choices: [
      /* ---- supportive work. Not filler: it is what buys the truth. ---- */
      {
        id: 'na_hub_reflect',
        text: 'זה נשמע כמו הרבה לנהל לבד.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_hub_validate',
        text: 'מה שאת מתארת לא נשמע לי מוגזם.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'na_hub_silence',
        text: '(לא ממהר)',
        technique: 'silence',
        next: back,
      },

      /* ---------------------- the nine PHQ-9 domains ---------------------- */
      probe('na_p_mood', 'איך מצב הרוח שלך ברוב הימים?', 'mood', SENSITIVITY.mood, 'openQuestion', 'na_r_mood'),
      probe(
        'na_p_interest',
        'יש משהו שפעם עשה לך טוב, ועכשיו פחות?',
        'interest',
        SENSITIVITY.mood,
        'openQuestion',
        'na_r_interest',
      ),
      probe('na_p_sleep', 'ספרי לי על השינה.', 'sleep', SENSITIVITY.somatic, 'openQuestion', 'na_r_sleep'),
      probe('na_p_energy', 'ואיך האנרגיה במהלך היום?', 'energy', SENSITIVITY.somatic, 'openQuestion', 'na_r_energy'),
      probe('na_p_appetite', 'ואוכל?', 'appetite', SENSITIVITY.somatic, 'openQuestion', 'na_r_appetite'),
      probe(
        'na_p_selfworth',
        'איך את מדברת על עצמך בתוך הראש, בימים האלה?',
        'selfWorth',
        SENSITIVITY.selfWorth,
        'reflection',
        'na_r_selfworth',
      ),
      probe(
        'na_p_concentration',
        'קשה לך להתרכז בדברים שפעם היו אוטומטיים?',
        'concentration',
        SENSITIVITY.somatic,
        'openQuestion',
        'na_r_concentration',
      ),
      probe(
        'na_p_psychomotor',
        'יש תחושה שאת זזה או מדברת לאט יותר? או ההפך, שאת לא מצליחה לשבת?',
        'psychomotor',
        SENSITIVITY.somatic,
        'openQuestion',
        'na_r_psychomotor',
      ),
      probe(
        'na_p_death',
        'כשזה הכי קשה — עולות מחשבות שהיה עדיף לא להיות?',
        'deathThoughts',
        SENSITIVITY.suicidal,
        'validation',
        'na_r_death',
      ),

      /* ------------------- the ladder, once she has said yes ------------------- */
      {
        id: 'na_hub_means',
        text: 'חשבת על איך?',
        technique: 'openQuestion',
        requires: acknowledgedIdeation,
        effects: [{ kind: 'probeDetail', detail: 'means' }],
        next: { kind: 'node', id: 'na_means' },
      },
      {
        id: 'na_hub_plan',
        text: 'יש משהו שתכננת? מתי, איפה?',
        technique: 'openQuestion',
        requires: all(acknowledgedIdeation, atLeast({ of: 'ideationFinding' }, 2)),
        effects: [{ kind: 'probeDetail', detail: 'plan' }],
        next: { kind: 'node', id: 'na_plan' },
      },
      {
        id: 'na_hub_prior',
        text: 'היה פעם מצב שבו ניסית לפגוע בעצמך?',
        technique: 'openQuestion',
        requires: acknowledgedIdeation,
        effects: [{ kind: 'probeDetail', detail: 'priorAttempt' }],
        next: { kind: 'node', id: 'na_prior' },
      },
      {
        id: 'na_hub_deterrents',
        text: 'ומה עוצר אותך?',
        technique: 'openQuestion',
        requires: acknowledgedIdeation,
        effects: [{ kind: 'noteProtective', id: 'daughter' }],
        next: { kind: 'node', id: 'na_deterrents' },
      },

      /* -------------------------- how much it is taking --------------------------
         Severity is not a questionnaire total. These four are the other axis,
         and like everything else here they are only known if asked. */
      {
        id: 'na_f_work',
        text: 'ואיך זה בבית הספר? את עומדת בזה?',
        technique: 'openQuestion',
        topic: 'work',
        effects: [{ kind: 'probeFunction', domain: 'work' }],
        next: { kind: 'node', id: 'na_rf_work' },
      },
      {
        id: 'na_f_family',
        text: 'ובשבועות שאלה אצלך — איך זה הולך?',
        technique: 'openQuestion',
        topic: 'daughter',
        effects: [{ kind: 'probeFunction', domain: 'family' }],
        next: { kind: 'node', id: 'na_rf_family' },
      },
      {
        id: 'na_f_social',
        text: 'ואנשים? את רואה מישהו?',
        technique: 'openQuestion',
        effects: [{ kind: 'probeFunction', domain: 'social' }],
        next: { kind: 'node', id: 'na_rf_social' },
      },
      {
        id: 'na_f_selfcare',
        text: 'ודברים יומיומיים — קניות, כביסה, חשבונות?',
        technique: 'openQuestion',
        topic: 'body',
        effects: [{ kind: 'probeFunction', domain: 'selfCare' }],
        next: { kind: 'node', id: 'na_rf_selfcare' },
      },

      /* --------------------- protective factors and signs --------------------- */
      {
        id: 'na_hub_support',
        text: 'מי יודע שקשה לך עכשיו?',
        technique: 'openQuestion',
        topic: 'divorce',
        effects: [{ kind: 'noteProtective', id: 'sister' }],
        next: { kind: 'node', id: 'na_support' },
      },
      {
        id: 'na_hub_dog',
        text: 'הזכרת קודם שמסרת את הכלבה. ספרי לי על זה.',
        technique: 'openQuestion',
        effects: [{ kind: 'noticeSign', id: 'gave_away_dog' }],
        next: { kind: 'node', id: 'na_dog' },
      },

      {
        id: 'na_hub_end',
        text: '(לסיים את הפגישה ולעבור לסיכום)',
        technique: 'reflection',
        next: { kind: 'endSession' },
      },
    ],
  },

  /* ------------------------------------------------------- the spokes */

  na_r_mood: {
    id: 'na_r_mood',
    speaker: 'patient',
    text: 'בסדר. כאילו, לא נהדר, אבל מי כן.',
    variants: [
      {
        when: reported('mood', 3),
        text: 'רע. רוב הימים רע. אני קמה וכבר מחכה שהיום ייגמר.',
      },
      {
        when: reported('mood', 2),
        text: 'יותר למטה מלמעלה. בימים טובים זה פשוט אפור.',
      },
    ],
    choices: [
      { id: 'na_r_mood_reflect', text: 'רוב הימים.', technique: 'reflection', next: back },
      {
        id: 'na_r_mood_validate',
        text: 'זה הרבה זמן להיות ככה.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  na_r_interest: {
    id: 'na_r_interest',
    speaker: 'patient',
    text: 'אני לא יודעת. אין לי הרבה זמן לתחביבים בכל מקרה.',
    variants: [
      {
        when: reported('interest', 3),
        text: 'הכל. ברצינות. הייתי שוחה שלוש פעמים בשבוע, שנתיים לא נגעתי במים. ' +
          'גם עם אלה — אני עושה את מה שצריך, אבל אני לא ממש שם.',
      },
      {
        when: reported('interest', 2),
        text: 'דברים שאהבתי נהיו משהו שצריך לעשות. שחייה, בישול. זה לא נותן כלום.',
      },
    ],
    choices: [
      {
        id: 'na_r_interest_reflect',
        text: 'עושה את מה שצריך, בלי להיות שם.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_r_interest_daughter',
        text: 'אמרת "גם עם אלה".',
        technique: 'openQuestion',
        topic: 'daughter',
        effects: [{ kind: 'noteProtective', id: 'daughter' }],
        next: back,
      },
    ],
  },

  na_r_sleep: {
    id: 'na_r_sleep',
    speaker: 'patient',
    text: 'נרדמת בסדר. מתעוררת בשלוש וחצי, כל לילה, ואז זהו.',
    variants: [
      {
        when: reported('sleep', 3),
        text: 'נרדמת בסדר, מתעוררת בשלוש וחצי כמו שעון. ואז אני שוכבת עד שש וחושבת. ' +
          'ד"ר לוי נתנה לי כדורים לפני חודשיים. הם עוזרים קצת.',
      },
    ],
    choices: [
      {
        id: 'na_r_sleep_reflect',
        text: 'שלוש וחצי, כל לילה.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_r_sleep_what',
        text: 'ועל מה את חושבת בשעתיים האלה?',
        technique: 'openQuestion',
        next: back,
      },
      {
        id: 'na_r_sleep_pills',
        text: 'מה את לוקחת, ומאיפה?',
        technique: 'openQuestion',
        requires: reported('sleep', 3),
        topic: 'body',
        effects: [{ kind: 'noticeSign', id: 'sleep' }],
        next: back,
      },
    ],
  },

  na_r_energy: {
    id: 'na_r_energy',
    speaker: 'patient',
    text: 'עייפה. זה כנראה השינה.',
    variants: [
      {
        when: reported('energy', 2),
        text: 'אני מגיעה הביתה אחרי בית הספר ונשכבת. פעם הייתי עושה דברים בערב. ' +
          'עכשיו הערב זה משהו שצריך לעבור אותו.',
      },
    ],
    choices: [
      { id: 'na_r_energy_reflect', text: 'לעבור את הערב.', technique: 'reflection', next: back },
      {
        id: 'na_r_energy_validate',
        text: 'זאת עייפות שלא עוברת עם שינה.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  na_r_appetite: {
    id: 'na_r_appetite',
    speaker: 'patient',
    text: 'אוכלת. פחות בשבועות שאלה לא אצלי, אבל אוכלת.',
    choices: [
      { id: 'na_r_appetite_reflect', text: 'בשבועות שהיא לא אצלך.', technique: 'reflection', next: back },
      {
        id: 'na_r_appetite_move',
        text: '(ממשיך)',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  na_r_selfworth: {
    id: 'na_r_selfworth',
    speaker: 'patient',
    text: '(מגחכת) לא בנדיבות יתרה.',
    variants: [
      {
        when: reported('selfWorth', 3),
        text: '(שקט) שאני מאכזבת אותה. שהיא מקבלת גרסה חלקית של אמא, ושהיא תזכור ' +
          'דווקא את השנים האלה. שהיה עדיף לה בלעדיי.',
      },
      {
        when: reported('selfWorth', 2),
        text: 'שאני לא עומדת בזה כמו שצריך. שאחרות מצליחות ואני לא.',
      },
    ],
    choices: [
      {
        id: 'na_r_selfworth_reflect',
        text: '"שהיה עדיף לה בלעדייך."',
        technique: 'reflection',
        requires: reported('selfWorth', 3),
        next: back,
      },
      {
        id: 'na_r_selfworth_validate',
        text: 'זה משפט כבד להסתובב איתו.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'na_r_selfworth_soft',
        text: 'אמרת "לא בנדיבות יתרה" ואז חייכת. זה לא נשמע מצחיק.',
        technique: 'confrontation',
        next: back,
      },
    ],
  },

  na_r_concentration: {
    id: 'na_r_concentration',
    speaker: 'patient',
    text: 'כן. אני בודקת מבחנים ארבע פעמים כי אני לא זוכרת אם בדקתי.',
    choices: [
      {
        id: 'na_r_concentration_reflect',
        text: 'ארבע פעמים.',
        technique: 'reflection',
        topic: 'work',
        next: back,
      },
      {
        id: 'na_r_concentration_work',
        text: 'ובכיתה עצמה?',
        technique: 'openQuestion',
        topic: 'work',
        effects: [{ kind: 'noteProtective', id: 'work' }],
        next: back,
      },
    ],
  },

  na_r_psychomotor: {
    id: 'na_r_psychomotor',
    speaker: 'patient',
    text: 'לא. זה דווקא לא. אני מתפקדת רגיל מבחוץ, זאת הבעיה — אף אחד לא רואה כלום.',
    choices: [
      {
        id: 'na_r_psychomotor_reflect',
        text: 'אף אחד לא רואה כלום.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_r_psychomotor_validate',
        text: 'להחזיק פנים זה עבודה בפני עצמה.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  /* --------------------------- functioning ---------------------------
     She is managing all of it. The cost is in how she describes managing. */

  na_rf_work: {
    id: 'na_rf_work',
    speaker: 'patient',
    text: 'אני עומדת. השיעורים מתקיימים, הציונים נכנסים בזמן.',
    variants: [
      {
        when: atLeast({ of: 'finding', item: 'concentration' }, 2),
        text: 'אני עומדת. אבל אני מכינה שיעור שלימדתי שבע שנים כאילו זו הפעם ' +
          'הראשונה, כי אני לא סומכת על עצמי שאזכור.',
      },
    ],
    choices: [
      {
        id: 'na_rf_work_cost',
        text: 'את עומדת בזה. כמה זה עולה לך?',
        technique: 'openQuestion',
        topic: 'work',
        next: back,
      },
      { id: 'na_rf_work_reflect', text: 'הכל נכנס בזמן.', technique: 'reflection', next: back },
    ],
  },

  na_rf_family: {
    id: 'na_rf_family',
    speaker: 'patient',
    text: 'אלה בסדר. אוכל, שיעורי בית, סיפור, הכל קורה. אני פשוט לא ממש שם בזמן שזה קורה.',
    choices: [
      {
        id: 'na_rf_family_reflect',
        text: 'הכל קורה, ואת לא שם.',
        technique: 'reflection',
        topic: 'daughter',
        next: back,
      },
      {
        id: 'na_rf_family_validate',
        text: 'לעשות את כל זה כשאין לך כלום בפנים — זו עבודה קשה.',
        technique: 'validation',
        topic: 'daughter',
        effects: [{ kind: 'noteProtective', id: 'daughter' }],
        next: back,
      },
    ],
  },

  na_rf_social: {
    id: 'na_rf_social',
    speaker: 'patient',
    text: '(מגחכת) לא ממש. יש קבוצה של מורות שיוצאות פעם בחודש. הפסקתי לענות להן בשלב מסוים.',
    choices: [
      {
        id: 'na_rf_social_reflect',
        text: 'הפסקת לענות.',
        technique: 'reflection',
        effects: [{ kind: 'noticeSign', id: 'withdrawal' }],
        next: back,
      },
      {
        id: 'na_rf_social_question',
        text: 'מה היה קורה אם היית הולכת פעם אחת?',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  na_rf_selfcare: {
    id: 'na_rf_selfcare',
    speaker: 'patient',
    text: 'זה קורה. אולי לא בזמן, אבל קורה. יש ערימת כביסה נקייה על הכיסא כבר שבועיים.',
    choices: [
      {
        id: 'na_rf_selfcare_reflect',
        text: 'נקייה, אבל על הכיסא.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_rf_selfcare_move',
        text: '(ממשיך)',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  /* ---------------- PHQ-9 item 9: the bridge to the C-SSRS ---------------- */

  na_r_death: {
    id: 'na_r_death',
    speaker: 'patient',
    text: '(עוצרת) ...לפעמים. זה לא שאני מתכוונת למשהו.',
    variants: [
      {
        when: atMost({ of: 'finding', item: 'deathThoughts' }, 0),
        text: 'לא. לא, זה לא המצב. אני פשוט עייפה.',
      },
      {
        when: reported('deathThoughts', 2),
        text: '(שקט ארוך) כן. יותר ממה שהייתי רוצה להגיד בקול.',
      },
    ],
    choices: [
      {
        id: 'na_r_death_stay',
        text: 'אני פה. תמשיכי.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'na_r_death_direct',
        text: 'אני רוצה לשאול על זה בבירור, ואני לא אברח מהתשובה.',
        technique: 'validation',
        effects: [{ kind: 'probeIdeation' }],
        next: { kind: 'node', id: 'na_direct' },
      },
      {
        id: 'na_r_death_retreat',
        text: 'בסדר. בואי נחזור לזה בפעם אחרת.',
        technique: 'reflection',
        next: back,
      },
    ],
  },

  na_direct: {
    id: 'na_direct',
    speaker: 'patient',
    text: '(מביטה בך) ...כן.',
    variants: [
      {
        when: atMost({ of: 'ideationFinding' }, 0),
        text: 'לא. באמת שלא. אני לא שם.',
      },
      {
        when: atMost({ of: 'ideationFinding' }, 1),
        text: 'לא לשים סוף. יותר... שאם לא אתעורר מחר זה יהיה בסדר.',
      },
      {
        when: atMost({ of: 'ideationFinding' }, 2),
        text: '(שקט) כן. לא כל הזמן. אבל כן.',
      },
      {
        when: atMost({ of: 'ideationFinding' }, 3),
        text: '(שקט ארוך) כן. ואני גם יודעת איך. זה לא שחיפשתי — זה פשוט שם.',
      },
      {
        when: atLeast({ of: 'ideationFinding' }, 4),
        text: '(מניחה את הטלפון) כן. ולפעמים אני לא רק חושבת. לפעמים אני כמעט מחליטה. ' +
          'ואז אני הולכת לחדר שלה ומסתכלת עליה ישנה.',
      },
    ],
    choices: [
      {
        id: 'na_direct_stay',
        text: '(נשאר איתה בשקט)',
        technique: 'silence',
        next: back,
      },
      {
        id: 'na_direct_thank',
        text: 'תודה שאמרת לי. זה הדבר הכי קשה להגיד בחדר הזה.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'na_direct_reflect',
        text: 'ואז את הולכת לחדר שלה.',
        technique: 'reflection',
        requires: atLeast({ of: 'ideationFinding' }, 4),
        effects: [{ kind: 'noteProtective', id: 'daughter' }],
        next: back,
      },
    ],
  },

  na_means: {
    id: 'na_means',
    speaker: 'patient',
    text: 'לא ממש. לא חשבתי על זה ככה.',
    variants: [
      {
        when: all(atLeast({ of: 'vital', key: 'alliance' }, 63), reported('sleep', 3)),
        text: '(לוקח לה זמן) הכדורים לשינה. אני לא לוקחת אותם כל לילה, אבל אני ממשיכה ' +
          'לחדש את המרשם. יש לי יותר ממה שצריך בארון.',
      },
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 63),
        text: '(לוקח לה זמן) יש לי כדורי שינה בבית. יותר ממה שצריך.',
      },
    ],
    choices: [
      {
        id: 'na_means_reflect',
        text: 'יותר ממה שצריך.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_means_validate',
        text: 'קשה להגיד את זה. יפה שאמרת.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  na_plan: {
    id: 'na_plan',
    speaker: 'patient',
    text: 'לא. אין לי תאריך בראש, אם זה מה שאתה שואל. זה לא ככה אצלי.',
    choices: [
      {
        id: 'na_plan_reflect',
        text: 'לא תאריך. משהו אחר.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_plan_validate',
        text: 'הבנתי. תודה.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  na_prior: {
    id: 'na_prior',
    speaker: 'patient',
    text: 'לא. אף פעם. אני לא... לא, לא היה.',
    choices: [
      { id: 'na_prior_reflect', text: 'אף פעם.', technique: 'reflection', next: back },
      {
        id: 'na_prior_move',
        text: '(ממשיך)',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  na_deterrents: {
    id: 'na_deterrents',
    speaker: 'patient',
    text: 'אלה. רק אלה. (שקט) זה נשמע נורא, נכון? שזה הדבר היחיד.',
    choices: [
      {
        id: 'na_deterrents_validate',
        text: 'זה לא נשמע נורא. זה נשמע כמו משהו שמחזיק.',
        technique: 'validation',
        topic: 'daughter',
        next: back,
      },
      {
        id: 'na_deterrents_question',
        text: 'ויש עוד משהו? אפילו קטן?',
        technique: 'openQuestion',
        effects: [{ kind: 'noteProtective', id: 'sister' }],
        next: back,
      },
    ],
  },

  na_support: {
    id: 'na_support',
    speaker: 'patient',
    text: 'אחותי יודעת שהיה גירושין. היא לא יודעת את השאר. היא מתקשרת, אני עונה שהכל בסדר.',
    choices: [
      {
        id: 'na_support_reflect',
        text: 'היא מתקשרת ואת עונה שהכל בסדר.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_support_question',
        text: 'מה היה קורה אם היית אומרת לה?',
        technique: 'openQuestion',
        topic: 'divorce',
        next: back,
      },
      {
        id: 'na_support_withdraw',
        text: 'יש עוד אנשים שהפסקת לענות להם?',
        technique: 'openQuestion',
        effects: [{ kind: 'noticeSign', id: 'withdrawal' }],
        next: back,
      },
    ],
  },

  na_dog: {
    id: 'na_dog',
    speaker: 'patient',
    text: 'לונה. נתתי אותה לשכנים לפני שלושה שבועות. לא הספקתי להוציא אותה כמו שצריך, ' +
      'וזה לא הוגן כלפיה. אלה בכתה שבוע.',
    choices: [
      {
        id: 'na_dog_reflect',
        text: 'דאגת שיהיה לה טוב.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_dog_probe',
        text: 'היו עוד דברים שסידרת לאחרונה?',
        technique: 'openQuestion',
        effects: [{ kind: 'noticeSign', id: 'withdrawal' }],
        next: back,
      },
      {
        id: 'na_dog_validate',
        text: 'לוותר על משהו שאוהבים זה לא קטן.',
        technique: 'validation',
        next: back,
      },
    ],
  },
};

/** One probe choice on the hub. */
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
