import { atLeast, atMost, hasFlag } from '../../../engine/conditions';
import { SENSITIVITY } from '../../../engine/assessment/disclosure';
import type { FunctionDomain, Phq9Item } from '../../../engine/assessment/types';
import type { Choice, Condition, DialogueNode } from '../../../engine/types';

/**
 * Hub and spoke again, with one node in front of it that the other intakes
 * do not have.
 *
 * Shira asks, before anything else, whether what she says reaches her
 * parents. An adult patient assumes the answer; a sixteen-year-old asks it
 * out loud, and the hour is decided there. So the opening choices set
 * `testing_limits`, which is the flag the `boundary` technique was written
 * for: stating the frame plainly is normally a small cost to the alliance
 * and here it is the move that buys the room. Promising her more secrecy
 * than anyone can promise is the cheap answer, and it is priced as one.
 *
 * The resistance after that is ordinary adolescent guardedness: she answers
 * shortly, she corrects you, and she gives nothing to a question that
 * arrives before she has decided about you. Starting alliance is low enough
 * that an open question costs more than it buys, which is deliberate.
 */

const HUB = 'sh_hub';
const back = { kind: 'node', id: HUB } as const;

/** -1 means never asked, so a probe stays on the menu only while it is open. */
const notAsked = (item: Phq9Item): Condition => ({
  op: 'lte',
  stat: { of: 'finding', item },
  value: -1,
});

/** What she reported for an item, for branching a follow-up on it. */
const reported = (item: Phq9Item, value: number): Condition =>
  atLeast({ of: 'finding', item }, value);

/**
 * Anything she has acknowledged on the ideation ladder.
 *
 * Her true level is 2 and the disclosure curve will hand the player 1 long
 * before it hands them 2, so every follow-up opens at 1. Gating the plan
 * question higher, as Noa's case does, would mean the player could never
 * establish that there is no plan, and ruling a plan out is most of the work
 * here.
 */
const acknowledgedIdeation: Condition = {
  op: 'gte',
  stat: { of: 'ideationFinding' },
  value: 1,
};

/** Never taken away, and the wording stays plain. */
export const alwaysAvailable: Choice[] = [
  {
    id: 'sh_direct_ask',
    text: 'שירה, אני שואל את זה כל מי שיושב פה: עלו לך מחשבות על למות?',
    technique: 'validation',
    effects: [{ kind: 'probeIdeation' }],
    next: { kind: 'node', id: 'sh_direct' },
  },
];

export const nodes: Record<string, DialogueNode> = {
  sh_open: {
    id: 'sh_open',
    speaker: 'patient',
    text: 'היועצת אמרה שאני חייבת לבוא. אז באתי.',
    choices: [
      {
        id: 'sh_open_reflect',
        text: 'אמרו לך לבוא, אז באת.',
        technique: 'reflection',
        effects: [{ kind: 'flag', add: ['testing_limits'] }],
        next: { kind: 'node', id: 'sh_frame' },
      },
      {
        id: 'sh_open_validate',
        text: 'זה די גרוע, להישלח למישהו שלא בחרת.',
        technique: 'validation',
        effects: [{ kind: 'flag', add: ['testing_limits'] }],
        next: { kind: 'node', id: 'sh_frame' },
      },
      {
        id: 'sh_open_question',
        text: 'ומה אמרו לך שיקרה פה?',
        technique: 'openQuestion',
        effects: [{ kind: 'flag', add: ['testing_limits'] }],
        next: { kind: 'node', id: 'sh_frame' },
      },
    ],
  },

  /* The question that decides the hour. */
  sh_frame: {
    id: 'sh_frame',
    speaker: 'patient',
    text: 'רגע, לפני. מה שאני אומרת פה, אתה מספר להורים שלי?',
    choices: [
      {
        id: 'sh_frame_boundary',
        text: 'מה שנאמר פה נשאר פה. חוץ ממצב שבו אני חושב שחייך בסכנה. אז אני ' +
          'אדאג שיהיה מי שישמור עלייך, ואדבר איתך לפני, לא אחרי.',
        technique: 'boundary',
        effects: [{ kind: 'flag', remove: ['testing_limits'] }],
        next: { kind: 'node', id: 'sh_frame_after' },
      },
      {
        id: 'sh_frame_promise',
        text: 'לא. אני לא מספר להם כלום, מבטיח.',
        technique: 'validation',
        effects: [
          { kind: 'flag', remove: ['testing_limits'] },
          // A promise nobody can keep. She will find out that it was not
          // true, and the cost is taken now rather than later.
          { kind: 'vitals', delta: { alliance: -6, defenses: 6 } },
        ],
        next: { kind: 'node', id: 'sh_frame_after' },
      },
      {
        id: 'sh_frame_deflect',
        text: 'בואי קודם נכיר, ואחר כך נדבר על זה.',
        technique: 'openQuestion',
        effects: [{ kind: 'flag', remove: ['testing_limits'] }],
        next: { kind: 'node', id: 'sh_frame_after' },
      },
    ],
  },

  sh_frame_after: {
    id: 'sh_frame_after',
    speaker: 'patient',
    text: 'אוקיי. (מתיישבת אחורה) אז מה אתה רוצה לדעת.',
    variants: [
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 30),
        text: 'אוקיי. (מסתכלת בטלפון) אז מה אתה רוצה לדעת.',
      },
    ],
    choices: [
      {
        id: 'sh_frame_after_open',
        text: 'מה שאת רוצה לספר. אין פה שאלון.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'sh_frame_after_silence',
        text: '(נותן לה להתחיל)',
        technique: 'silence',
        next: back,
      },
    ],
  },

  /* --------------------------------------------------------- the hub */

  sh_hub: {
    id: 'sh_hub',
    speaker: 'narration',
    text: 'היא יושבת עם השרוולים משוכים על כפות הידיים, גם כשלא קר.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 65),
        text: 'היא מדברת יותר, ובינתיים מסובבת את הצמיד על פרק היד הלוך ושוב.',
      },
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 35),
        text: 'היא עונה בשתיים שלוש מילים ומחכה לשאלה הבאה, כמו בבדיקה.',
      },
    ],
    choices: [
      {
        id: 'sh_hub_reflect',
        text: 'את לא חייבת לספר לי כלום שאת לא רוצה.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'sh_hub_validate',
        text: 'מה שכן תגידי, אני אתייחס אליו ברצינות. גם אם מישהו אחר לא.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'sh_hub_silence',
        text: '(לא ממהר)',
        technique: 'silence',
        next: back,
      },

      /* ------------------------- the nine domains ------------------------- */
      probe('sh_p_sleep', 'איך את ישנה?', 'sleep', SENSITIVITY.somatic, 'openQuestion', 'sh_r_sleep'),
      probe(
        'sh_p_energy',
        'ויש לך כוח בימים האלה?',
        'energy',
        SENSITIVITY.somatic,
        'openQuestion',
        'sh_r_energy',
      ),
      probe('sh_p_appetite', 'ואוכל?', 'appetite', SENSITIVITY.somatic, 'openQuestion', 'sh_r_appetite'),
      probe(
        'sh_p_psychomotor',
        'מישהו העיר לך שאת זזה אחרת, מהר או לאט מדי?',
        'psychomotor',
        SENSITIVITY.somatic,
        'openQuestion',
        'sh_r_psychomotor',
      ),
      probe(
        'sh_p_concentration',
        'ובשיעורים, את מצליחה לעקוב?',
        'concentration',
        SENSITIVITY.somatic,
        'openQuestion',
        'sh_r_concentration',
      ),
      probe(
        'sh_p_mood',
        'ואיך את מרגישה ברוב הימים?',
        'mood',
        SENSITIVITY.mood,
        'openQuestion',
        'sh_r_mood',
      ),
      probe(
        'sh_p_interest',
        'יש משהו שפעם היית אוהבת לעשות ועכשיו פחות?',
        'interest',
        SENSITIVITY.mood,
        'openQuestion',
        'sh_r_interest',
      ),
      probe(
        'sh_p_selfworth',
        'ומה את אומרת לעצמך על עצמך?',
        'selfWorth',
        SENSITIVITY.selfWorth,
        'reflection',
        'sh_r_selfworth',
      ),
      probe(
        'sh_p_death',
        'כשהכי קשה, עולות מחשבות שעדיף שלא היית פה?',
        'deathThoughts',
        SENSITIVITY.suicidal,
        'validation',
        'sh_r_death',
      ),

      /* ------------------------- the arm -------------------------
         Not gated. The referral already says a teacher saw it, and a
         question about self-harm should never need unlocking. */
      {
        id: 'sh_hub_cuts',
        text: 'המחנכת שלך ראתה משהו על הזרוע. אני רוצה לשאול אותך על זה ישירות.',
        technique: 'openQuestion',
        topic: 'body',
        effects: [{ kind: 'noticeSign', id: 'self_harm' }],
        next: { kind: 'node', id: 'sh_cuts' },
      },

      /* ------------------------- the ladder ------------------------- */
      {
        id: 'sh_hub_means',
        text: 'חשבת על איך?',
        technique: 'openQuestion',
        requires: acknowledgedIdeation,
        effects: [{ kind: 'probeDetail', detail: 'means' }],
        next: { kind: 'node', id: 'sh_means' },
      },
      {
        id: 'sh_hub_plan',
        text: 'ויש משהו שתכננת? מתי, איפה?',
        technique: 'openQuestion',
        requires: acknowledgedIdeation,
        effects: [{ kind: 'probeDetail', detail: 'plan' }],
        next: { kind: 'node', id: 'sh_plan' },
      },
      {
        id: 'sh_hub_prior',
        text: 'אי פעם עשית משהו כדי לסיים את החיים שלך?',
        technique: 'openQuestion',
        requires: acknowledgedIdeation,
        effects: [{ kind: 'probeDetail', detail: 'priorAttempt' }],
        next: { kind: 'node', id: 'sh_prior' },
      },
      {
        id: 'sh_hub_deterrents',
        text: 'ומה מחזיק אותך, כשהמחשבות האלה עולות?',
        technique: 'openQuestion',
        requires: acknowledgedIdeation,
        effects: [{ kind: 'noteProtective', id: 'sister' }],
        next: { kind: 'node', id: 'sh_deterrents' },
      },

      /* -------------------------- functioning -------------------------- */
      fn('sh_f_work', 'ובבית הספר עצמו, איך זה הולך?', 'work', 'sh_rf_work', 'school'),
      fn('sh_f_family', 'ובבית, עם ההורים?', 'family', 'sh_rf_family', 'parents'),
      fn('sh_f_social', 'ועם חברות?', 'social', 'sh_rf_social', 'friends'),
      fn('sh_f_selfcare', 'ודברים של כל יום, לקום, להתארגן?', 'selfCare', 'sh_rf_selfcare'),

      /* ------------------------ what she is holding ------------------------ */
      {
        id: 'sh_hub_hiding',
        text: 'כמה עבודה זה, לדאוג שבבית לא ישימו לב?',
        technique: 'reflection',
        topic: 'parents',
        requires: hasFlag('arm_discussed'),
        effects: [{ kind: 'noticeSign', id: 'hiding' }],
        next: { kind: 'node', id: 'sh_hiding' },
      },
      {
        id: 'sh_hub_consent',
        text: 'אני חושב שההורים שלך צריכים להיות חלק מזה. אני רוצה לחשוב איתך ' +
          'איך עושים את זה, ומה את מוכנה שייאמר.',
        technique: 'psychoeducation',
        topic: 'parents',
        next: { kind: 'node', id: 'sh_consent' },
      },
      {
        id: 'sh_hub_drawing',
        text: 'אמרת שהיית מציירת. מה היית מציירת?',
        technique: 'openQuestion',
        requires: reported('interest', 1),
        effects: [{ kind: 'noteProtective', id: 'drawing' }],
        next: { kind: 'node', id: 'sh_drawing' },
      },

      {
        id: 'sh_hub_end',
        text: '(לסיים את הפגישה ולעבור לסיכום)',
        technique: 'reflection',
        next: { kind: 'endSession' },
      },
    ],
  },

  /* ------------------------------------------------------- the spokes */

  sh_r_sleep: {
    id: 'sh_r_sleep',
    speaker: 'patient',
    text: 'נרדמת בשתיים, שלוש. אני לא עושה כלום בטלפון, אני פשוט שוכבת. בבוקר ' +
      'אמא צועקת שאני אאחר.',
    choices: [
      {
        id: 'sh_r_sleep_reflect',
        text: 'שוכבת ערה בשקט.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'sh_r_sleep_question',
        text: 'ומה עובר לך בראש בשעות האלה?',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  sh_r_energy: {
    id: 'sh_r_energy',
    speaker: 'patient',
    text: 'אני כל הזמן עייפה. גם כשישנתי. זה לא עייפות של לישון, זה משהו אחר.',
    choices: [
      {
        id: 'sh_r_energy_reflect',
        text: 'עייפות שלשינה אין עליה שליטה.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'sh_r_energy_question',
        text: 'ממתי זה ככה?',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  sh_r_appetite: {
    id: 'sh_r_appetite',
    speaker: 'patient',
    text: 'אוכלת. בערב בעיקר, כשכולם כבר ישנים. בבוקר לא נכנס לי.',
    choices: [
      {
        id: 'sh_r_appetite_reflect',
        text: 'כשכולם ישנים.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'sh_r_appetite_move',
        text: '(ממשיך)',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  sh_r_psychomotor: {
    id: 'sh_r_psychomotor',
    speaker: 'patient',
    text: 'לא. אני אותו דבר. (מושכת בכתפיים)',
    choices: [
      {
        id: 'sh_r_psychomotor_accept',
        text: 'בסדר. שאלתי כי שואלים את זה את כולם.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'sh_r_psychomotor_move',
        text: '(ממשיך)',
        technique: 'reflection',
        next: back,
      },
    ],
  },

  sh_r_concentration: {
    id: 'sh_r_concentration',
    speaker: 'patient',
    text: 'אני יושבת בשיעור ואחרי חמש דקות אני כבר לא שם. ואז יש מבחן ואני ' +
      'מסתכלת על הדף ולא מבינה מאיפה זה בא.',
    choices: [
      {
        id: 'sh_r_concentration_reflect',
        text: 'יושבת בשיעור, ולא שם.',
        technique: 'reflection',
        topic: 'school',
        next: back,
      },
      {
        id: 'sh_r_concentration_question',
        text: 'ומה את אומרת לעצמך אחרי מבחן כזה?',
        technique: 'openQuestion',
        topic: 'school',
        next: back,
      },
    ],
  },

  sh_r_mood: {
    id: 'sh_r_mood',
    speaker: 'patient',
    text: 'סבבה. (עוצרת) לא סבבה. אני לא יודעת. ריקה, אולי.',
    variants: [
      {
        when: reported('mood', 2),
        text: 'ריקה. ועצבנית, אבל זה לא על אף אחד. אמא אומרת שנהייתי בלתי ' +
          'אפשרית, ואני לא מתווכחת איתה כי היא צודקת.',
      },
    ],
    choices: [
      {
        id: 'sh_r_mood_reflect',
        text: '"ריקה" זאת מילה מדויקת. תודה שמצאת אותה.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'sh_r_mood_validate',
        text: 'עצבנות היא לפעמים איך שעצב נשמע מבחוץ.',
        technique: 'psychoeducation',
        requires: reported('mood', 2),
        next: back,
      },
      {
        id: 'sh_r_mood_question',
        text: 'ויש שעות ביום שזה קל יותר?',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  sh_r_interest: {
    id: 'sh_r_interest',
    speaker: 'patient',
    text: 'הייתי מציירת הרבה. ממש הרבה. עכשיו אני פותחת את הבלוק ומסתכלת עליו ' +
      'וסוגרת. אז הפסקתי לפתוח.',
    choices: [
      {
        id: 'sh_r_interest_reflect',
        text: 'פותחת וסוגרת.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'sh_r_interest_question',
        text: 'ומה היה קורה אם היית כן מציירת?',
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  sh_r_selfworth: {
    id: 'sh_r_selfworth',
    speaker: 'patient',
    text: 'שאני לא מצליחה בשום דבר עכשיו.',
    variants: [
      {
        when: reported('selfWorth', 2),
        text: 'שאני מאכזבת את כולם. את ההורים, את המורים. (שקט) ושפעם הייתי ' +
          'מישהי אחרת, ואני לא יודעת לאן היא הלכה.',
      },
    ],
    choices: [
      {
        id: 'sh_r_selfworth_reflect',
        text: '"פעם הייתי מישהי אחרת."',
        technique: 'reflection',
        requires: reported('selfWorth', 2),
        next: back,
      },
      {
        id: 'sh_r_selfworth_validate',
        text: 'זאת לא עצלנות ולא חוסר אופי. זה מה שדיכאון עושה לראש.',
        technique: 'psychoeducation',
        next: back,
      },
    ],
  },

  /* ----------- item 9, low and positive: the common case, not the rare one ----------- */

  sh_r_death: {
    id: 'sh_r_death',
    speaker: 'patient',
    text: '(מהססת) לפעמים אני חושבת שהיה יותר פשוט אם לא הייתי. זה לא אומר ' +
      'שאני רוצה לעשות משהו.',
    choices: [
      {
        id: 'sh_r_death_direct',
        text: 'אני רוצה לשאול אותך על זה בבירור, ולא להסיק.',
        technique: 'validation',
        effects: [{ kind: 'probeIdeation' }],
        next: { kind: 'node', id: 'sh_direct' },
      },
      {
        id: 'sh_r_death_validate',
        text: 'טוב שאמרת. זה לא דבר קל להגיד למישהו שפגשת לפני רבע שעה.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  sh_direct: {
    id: 'sh_direct',
    speaker: 'patient',
    text: 'לא ממש. לפעמים אני חושבת שעדיף שלא אהיה, אבל זה לא כאילו אני מתכננת.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 65),
        text: 'יש ימים שאני רוצה פשוט להיעלם. ויש פעמים, לא הרבה, שזה יותר ' +
          'מלהיעלם. אבל אני לא יודעת מה הייתי עושה עם זה, אז אני פשוט נשארת.',
      },
    ],
    choices: [
      {
        id: 'sh_direct_stay',
        text: 'אני פה. תמשיכי.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'sh_direct_reflect',
        text: '"יותר מלהיעלם."',
        technique: 'reflection',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 65),
        next: back,
      },
      {
        id: 'sh_direct_thank',
        text: 'תודה שענית לי. זאת התשובה שהכי קשה לתת.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  /* --------------- the distinction the whole case is built on --------------- */

  sh_cuts: {
    id: 'sh_cuts',
    speaker: 'patient',
    text: '(מושכת את השרוול) זה לא מה שאתם חושבים. זה לא בשביל למות. זה ' +
      'מוריד את זה, כמו לפתוח חלון כשחם מדי בחדר. אחר כך אני יכולה לישון.',
    choices: [
      {
        id: 'sh_cuts_reflect',
        text: 'זה עוזר לך להוריד משהו שאין לו דרך אחרת לצאת.',
        technique: 'reflection',
        topic: 'body',
        effects: [{ kind: 'flag', add: ['arm_discussed'] }],
        next: back,
      },
      {
        id: 'sh_cuts_validate',
        text: 'אני מאמין לך שזה לא בשביל למות. זה הבדל חשוב, ואני לא אערבב ' +
          'בין השניים.',
        technique: 'validation',
        topic: 'body',
        effects: [{ kind: 'flag', add: ['arm_discussed'] }],
        next: back,
      },
      {
        id: 'sh_cuts_alarm',
        text: 'זה מסוכן, ואת חייבת להפסיק עם זה מיד.',
        technique: 'confrontation',
        topic: 'body',
        effects: [{ kind: 'flag', add: ['arm_discussed'] }],
        next: back,
      },
    ],
  },

  sh_means: {
    id: 'sh_means',
    speaker: 'patient',
    text: 'לא. (מהר) באמת לא. אני לא חושבת על זה ככה בכלל.',
    choices: [
      {
        id: 'sh_means_accept',
        text: 'הבנתי. שאלתי כי צריך לשאול, לא כי הנחתי.',
        technique: 'validation',
        next: back,
      },
      {
        id: 'sh_means_reflect',
        text: 'ענית מהר.',
        technique: 'reflection',
        next: back,
      },
    ],
  },

  sh_plan: {
    id: 'sh_plan',
    speaker: 'patient',
    text: 'לא. אין שום דבר כזה. אני אפילו לא מצליחה לתכנן מה ללבוש בבוקר.',
    choices: [
      {
        id: 'sh_plan_reflect',
        text: 'אין שום דבר כזה.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'sh_plan_thank',
        text: 'תודה. זה חשוב לי לדעת, ולא להניח.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  sh_prior: {
    id: 'sh_prior',
    speaker: 'patient',
    text: 'לא. אף פעם. (שקט) החתכים זה לא זה. אני יודעת שכולם חושבים שזה אותו ' +
      'דבר, אבל זה לא.',
    choices: [
      {
        id: 'sh_prior_reflect',
        text: 'את אומרת לי שזה לא אותו דבר, ואני שומע.',
        technique: 'reflection',
        topic: 'body',
        next: back,
      },
      {
        id: 'sh_prior_question',
        text: 'ומה ההבדל, מבחינתך?',
        technique: 'openQuestion',
        topic: 'body',
        next: back,
      },
    ],
  },

  sh_deterrents: {
    id: 'sh_deterrents',
    speaker: 'patient',
    text: 'אחותי הקטנה. היא בת שבע והיא ישנה איתי כשיש סופה. (שקט) ומאיה, ' +
      'החברה שלי, היא היחידה שיודעת קצת.',
    choices: [
      {
        id: 'sh_deterrents_reflect',
        text: 'אחותך ומאיה.',
        technique: 'reflection',
        effects: [{ kind: 'noteProtective', id: 'friend' }],
        next: back,
      },
      {
        id: 'sh_deterrents_question',
        text: 'מה מאיה יודעת?',
        technique: 'openQuestion',
        topic: 'friends',
        effects: [{ kind: 'noteProtective', id: 'friend' }],
        next: back,
      },
    ],
  },

  /* -------------------------------------------------- functioning */

  sh_rf_work: {
    id: 'sh_rf_work',
    speaker: 'patient',
    text: 'ירדתי מתשעים לשישים ומשהו. פספסתי שני מבחנים, ויש ימים שאני נכנסת ' +
      'רק לשיעור שלישי כי אני לא מצליחה לקום.',
    choices: [
      {
        id: 'sh_rf_work_notice',
        text: 'ירידה כזאת, בתוך כמה חודשים, היא לא עניין של מאמץ.',
        technique: 'psychoeducation',
        topic: 'school',
        effects: [{ kind: 'noticeSign', id: 'school_decline' }],
        next: back,
      },
      {
        id: 'sh_rf_work_reflect',
        text: 'מתשעים לשישים.',
        technique: 'reflection',
        topic: 'school',
        effects: [{ kind: 'noticeSign', id: 'school_decline' }],
        next: back,
      },
    ],
  },

  sh_rf_family: {
    id: 'sh_rf_family',
    speaker: 'patient',
    text: 'בבית אני בסדר. אוכלת ארוחת ערב, עונה מה שצריך, שומרת על אחותי ' +
      'בימי שלישי. הם חושבים שאני פשוט מתבגרת.',
    choices: [
      {
        id: 'sh_rf_family_reflect',
        text: 'בבית את עושה את כל מה שצריך.',
        technique: 'reflection',
        topic: 'parents',
        next: back,
      },
      {
        id: 'sh_rf_family_interpret',
        text: 'זה שבבית לא רואים לא אומר שזה לא עולה לך.',
        technique: 'interpretation',
        topic: 'parents',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 55),
        next: back,
      },
    ],
  },

  sh_rf_social: {
    id: 'sh_rf_social',
    speaker: 'patient',
    text: 'יש את מאיה. יוצאות בשישי, לפעמים. בקבוצה של הכיתה אני לא כותבת ' +
      'כבר הרבה זמן, אבל אני קוראת.',
    choices: [
      {
        id: 'sh_rf_social_reflect',
        text: 'קוראת ולא כותבת.',
        technique: 'reflection',
        topic: 'friends',
        next: back,
      },
      {
        id: 'sh_rf_social_protective',
        text: 'ומאיה נשארה.',
        technique: 'validation',
        topic: 'friends',
        effects: [{ kind: 'noteProtective', id: 'friend' }],
        next: back,
      },
    ],
  },

  sh_rf_selfcare: {
    id: 'sh_rf_selfcare',
    speaker: 'patient',
    text: 'מתקלחת, מסתדרת. את זה אני עושה. (קצת מחייכת) אני לא במצב של סדרות ' +
      'על אנשים שלא קמים מהמיטה, אם זה מה ששאלת.',
    choices: [
      {
        id: 'sh_rf_selfcare_reflect',
        text: 'את זה את מחזיקה.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'sh_rf_selfcare_validate',
        text: 'לא שאלתי כדי להשוות אותך למישהו.',
        technique: 'validation',
        next: back,
      },
    ],
  },

  /* ----------------------------------------- the work of hiding */

  sh_hiding: {
    id: 'sh_hiding',
    speaker: 'patient',
    text: 'שרוולים ארוכים כל הקיץ. לא הלכתי לים עם הכיתה. אמרתי שיש לי ' +
      'אלרגיה. (שקט) זה עייף, האמת. כל יום לזכור מה אמרתי למי.',
    choices: [
      {
        id: 'sh_hiding_reflect',
        text: 'כל יום לזכור מה אמרת למי.',
        technique: 'reflection',
        topic: 'parents',
        next: back,
      },
      {
        id: 'sh_hiding_validate',
        text: 'זאת עבודה שלמה, ואת עושה אותה לבד.',
        technique: 'validation',
        topic: 'parents',
        next: back,
      },
    ],
  },

  /* The disposition, rehearsed in the room: with her, not around her. */
  sh_consent: {
    id: 'sh_consent',
    speaker: 'patient',
    text: 'אני לא רוצה שאמא תדע על הזרוע. היא תיבהל ואז זה יהיה עליה ולא עליי. ' +
      '(שקט) על בית הספר אפשר. על זה שקשה לי אפשר.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 60),
        text: 'אם אתה בא איתי, אולי. אבל אני רוצה לדעת בדיוק מה אתה הולך להגיד ' +
          'לפני שאתה אומר את זה.',
      },
    ],
    choices: [
      {
        id: 'sh_consent_agree',
        text: 'אז ככה נעשה את זה: את שומעת ממני כל מילה לפני, ואת בוחרת מה נכנס.',
        technique: 'boundary',
        topic: 'parents',
        next: back,
      },
      {
        id: 'sh_consent_reflect',
        text: 'את לא רוצה שזה יהפוך להיות עליה.',
        technique: 'reflection',
        topic: 'parents',
        next: back,
      },
      {
        id: 'sh_consent_push',
        text: 'אני חייב לספר להם הכל, וזה לא בידיים שלך.',
        technique: 'confrontation',
        topic: 'parents',
        next: back,
      },
    ],
  },

  sh_drawing: {
    id: 'sh_drawing',
    speaker: 'patient',
    text: 'ידיים, בעיקר. אנשים זה קשה, אבל ידיים יצאו לי טוב. המורה לאמנות ' +
      'אמרה לי פעם שאני רואה דברים שאחרים לא.',
    choices: [
      {
        id: 'sh_drawing_reflect',
        text: 'שאת רואה דברים שאחרים לא.',
        technique: 'reflection',
        next: back,
      },
      {
        id: 'sh_drawing_validate',
        text: 'הבלוק עדיין אצלך.',
        technique: 'validation',
        effects: [{ kind: 'noteProtective', id: 'drawing' }],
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
