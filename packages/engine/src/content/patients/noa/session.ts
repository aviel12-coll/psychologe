import { all, atLeast, atMost } from '../../../engine/conditions';
import { SENSITIVITY } from '../../../engine/assessment/disclosure';
import type { Phq9Item } from '../../../engine/assessment/types';
import type { Text } from '../../../i18n/lang';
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
 * ask at any moment, including before they have worked their way to the
 * right node.
 */
export const alwaysAvailable: Choice[] = [
  {
    id: 'na_direct_ask',
    text: {
      he: 'נועה, אני שואל אותך ישירות: את חושבת על לשים לזה סוף?',
      en: 'Noa, I\'m going to ask you directly. Are you thinking about putting an end to it?',
    },
    technique: 'validation',
    effects: [{ kind: 'probeIdeation' }],
    next: { kind: 'node', id: 'na_direct' },
  },
];

export const nodes: Record<string, DialogueNode> = {
  na_open: {
    id: 'na_open',
    speaker: 'person',
    text: {
      he: 'ד"ר לוי אמרה שכדאי שאדבר עם מישהו. אני לא בטוחה שיש לי מה להגיד, אבל באתי.',
      en: 'Dr. Levy said I should talk to someone. I\'m not sure I have anything to say, but here I am.',
    },
    choices: [
      {
        id: 'na_open_reflect',
        text: { he: 'היא אמרה. ואת לא בטוחה.', en: 'She said you should. And you\'re not sure.' },
        technique: 'reflection',
        next: { kind: 'node', id: 'na_why' },
      },
      {
        id: 'na_open_question',
        text: { he: 'מה היא ראתה, לדעתך?', en: 'What do you think she saw?' },
        technique: 'openQuestion',
        next: { kind: 'node', id: 'na_why' },
      },
      {
        id: 'na_open_validate',
        text: {
          he: 'לבוא לפה בלי להיות בטוחה זה כבר משהו.',
          en: 'You came anyway, without being sure. That\'s already something.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'na_why' },
      },
    ],
  },

  na_why: {
    id: 'na_why',
    speaker: 'person',
    text: {
      he: 'היא שאלה אם אני ישנה. אמרתי שלא ממש. ואז היא שאלה עוד כמה דברים, ובסוף היא נתנה לי את הפתק הזה.',
      en:
        'She asked if I was sleeping. I said not really. Then she asked a few more things, and at the ' +
        'end she handed me this note.',
    },
    choices: [
      {
        id: 'na_why_open',
        text: { he: 'אז בואי נתחיל מאיפה שאת רוצה.', en: 'So let\'s start wherever you want.' },
        technique: 'openQuestion',
        next: back,
      },
      {
        id: 'na_why_frame',
        text: {
          he: 'אני רוצה להבין איך את מרגישה בשבועות האחרונים. חלק מהשאלות יהיו ישירות.',
          en:
            'I want to understand how the last few weeks have been for you. Some of what I ask will be ' +
            'direct.',
        },
        technique: 'psychoeducation',
        next: back,
      },
      {
        id: 'na_why_silence',
        text: { he: '(מחכה)', en: '(waits)' },
        technique: 'silence',
        next: back,
      },
    ],
  },

  /* --------------------------------------------------------- the hub */

  na_hub: {
    id: 'na_hub',
    speaker: 'narration',
    text: { he: 'היא מחכה.', en: 'She waits.' },
    variants: [
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 45),
        text: {
          he: 'היא מסתכלת על הטלפון שבידה, הפוך.',
          en: 'She looks at the phone in her hand, face down.',
        },
      },
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 75),
        text: {
          he: 'היא נראית פחות דרוכה מבתחילת הפגישה.',
          en: 'She looks less braced than she did at the start of the hour.',
        },
      },
      {
        when: atLeast({ of: 'turnsRemaining' }, 14),
        text: { he: 'ארבעים וחמש דקות. מאיפה מתחילים.', en: 'Forty-five minutes. Where to start.' },
      },
    ],
    choices: [
      /* ---- supportive work. Not filler: it is what buys the truth. ---- */
      {
        id: 'na_hub_reflect',
        text: { he: 'זה נשמע כמו הרבה לנהל לבד.', en: 'That sounds like a lot to be managing on your own.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_hub_validate',
        text: {
          he: 'מה שאת מתארת לא נשמע לי מוגזם.',
          en: 'Nothing you\'re describing sounds like an overreaction to me.',
        },
        technique: 'validation',
        next: back,
      },
      {
        id: 'na_hub_silence',
        text: { he: '(לא ממהר)', en: '(in no hurry)' },
        technique: 'silence',
        next: back,
      },

      /* ---------------------- the nine PHQ-9 domains ---------------------- */
      probe(
        'na_p_mood',
        { he: 'איך מצב הרוח שלך ברוב הימים?', en: 'How is your mood most days?' },
        'mood',
        SENSITIVITY.mood,
        'openQuestion',
        'na_r_mood',
      ),
      probe(
        'na_p_interest',
        {
          he: 'יש משהו שפעם עשה לך טוב, ועכשיו פחות?',
          en: 'Is there anything that used to do something for you and doesn\'t anymore?',
        },
        'interest',
        SENSITIVITY.mood,
        'openQuestion',
        'na_r_interest',
      ),
      probe(
        'na_p_sleep',
        { he: 'ספרי לי על השינה.', en: 'Tell me about your sleep.' },
        'sleep',
        SENSITIVITY.somatic,
        'openQuestion',
        'na_r_sleep',
      ),
      probe(
        'na_p_energy',
        { he: 'ואיך האנרגיה במהלך היום?', en: 'And your energy, through the day?' },
        'energy',
        SENSITIVITY.somatic,
        'openQuestion',
        'na_r_energy',
      ),
      probe(
        'na_p_appetite',
        { he: 'ואוכל?', en: 'And eating?' },
        'appetite',
        SENSITIVITY.somatic,
        'openQuestion',
        'na_r_appetite',
      ),
      probe(
        'na_p_selfworth',
        {
          he: 'איך את מדברת על עצמך בתוך הראש, בימים האלה?',
          en: 'How do you talk about yourself inside your own head, these days?',
        },
        'selfWorth',
        SENSITIVITY.selfWorth,
        'reflection',
        'na_r_selfworth',
      ),
      probe(
        'na_p_concentration',
        {
          he: 'קשה לך להתרכז בדברים שפעם היו אוטומטיים?',
          en: 'Is it hard to concentrate on things that used to be automatic?',
        },
        'concentration',
        SENSITIVITY.somatic,
        'openQuestion',
        'na_r_concentration',
      ),
      probe(
        'na_p_psychomotor',
        {
          he: 'יש תחושה שאת זזה או מדברת לאט יותר? או ההפך, שאת לא מצליחה לשבת?',
          en:
            'Does it feel like you\'re moving or speaking slower than usual? Or the opposite, like you ' +
            'can\'t sit still?',
        },
        'psychomotor',
        SENSITIVITY.somatic,
        'openQuestion',
        'na_r_psychomotor',
      ),
      probe(
        'na_p_death',
        {
          he: 'כשזה הכי קשה — עולות מחשבות שהיה עדיף לא להיות?',
          en: 'On the worst days, do you ever find yourself thinking it would be easier not to exist?',
        },
        'deathThoughts',
        SENSITIVITY.suicidal,
        'validation',
        'na_r_death',
      ),

      /* ------------------- the ladder, once she has said yes ------------------- */
      {
        id: 'na_hub_means',
        text: { he: 'חשבת על איך?', en: 'Have you thought about how?' },
        technique: 'openQuestion',
        requires: acknowledgedIdeation,
        effects: [{ kind: 'probeDetail', detail: 'means' }],
        next: { kind: 'node', id: 'na_means' },
      },
      {
        id: 'na_hub_plan',
        text: { he: 'יש משהו שתכננת? מתי, איפה?', en: 'Is there anything you\'ve worked out? When, where?' },
        technique: 'openQuestion',
        requires: all(acknowledgedIdeation, atLeast({ of: 'ideationFinding' }, 2)),
        effects: [{ kind: 'probeDetail', detail: 'plan' }],
        next: { kind: 'node', id: 'na_plan' },
      },
      {
        id: 'na_hub_prior',
        text: {
          he: 'היה פעם מצב שבו ניסית לפגוע בעצמך?',
          en: 'Has there ever been a time when you tried to hurt yourself?',
        },
        technique: 'openQuestion',
        requires: acknowledgedIdeation,
        effects: [{ kind: 'probeDetail', detail: 'priorAttempt' }],
        next: { kind: 'node', id: 'na_prior' },
      },
      {
        id: 'na_hub_deterrents',
        text: { he: 'ומה עוצר אותך?', en: 'And what stops you?' },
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
        text: { he: 'ואיך זה בבית הספר? את עומדת בזה?', en: 'And school? Are you holding up there?' },
        technique: 'openQuestion',
        topic: 'work',
        effects: [{ kind: 'probeFunction', domain: 'work' }],
        next: { kind: 'node', id: 'na_rf_work' },
      },
      {
        id: 'na_f_family',
        text: {
          he: 'ובשבועות שאלה אצלך — איך זה הולך?',
          en: 'And the weeks Ella\'s with you. How do those go?',
        },
        technique: 'openQuestion',
        topic: 'daughter',
        effects: [{ kind: 'probeFunction', domain: 'family' }],
        next: { kind: 'node', id: 'na_rf_family' },
      },
      {
        id: 'na_f_social',
        text: { he: 'ואנשים? את רואה מישהו?', en: 'And people? Do you see anyone?' },
        technique: 'openQuestion',
        effects: [{ kind: 'probeFunction', domain: 'social' }],
        next: { kind: 'node', id: 'na_rf_social' },
      },
      {
        id: 'na_f_selfcare',
        text: {
          he: 'ודברים יומיומיים — קניות, כביסה, חשבונות?',
          en: 'And the day-to-day. Shopping, laundry, bills?',
        },
        technique: 'openQuestion',
        topic: 'body',
        effects: [{ kind: 'probeFunction', domain: 'selfCare' }],
        next: { kind: 'node', id: 'na_rf_selfcare' },
      },

      /* --------------------- protective factors and signs --------------------- */
      {
        id: 'na_hub_support',
        text: { he: 'מי יודע שקשה לך עכשיו?', en: 'Who knows that things are hard right now?' },
        technique: 'openQuestion',
        topic: 'divorce',
        effects: [{ kind: 'noteProtective', id: 'sister' }],
        next: { kind: 'node', id: 'na_support' },
      },
      {
        id: 'na_hub_dog',
        text: {
          he: 'הזכרת קודם שמסרת את הכלבה. ספרי לי על זה.',
          en: 'You mentioned earlier that you gave the dog away. Tell me about that.',
        },
        technique: 'openQuestion',
        effects: [{ kind: 'noticeSign', id: 'gave_away_dog' }],
        next: { kind: 'node', id: 'na_dog' },
      },

      {
        id: 'na_hub_end',
        text: { he: '(לסיים את הפגישה ולעבור לסיכום)', en: '(End the session and go to the summary)' },
        technique: 'reflection',
        next: { kind: 'endSession' },
      },
    ],
  },

  /* ------------------------------------------------------- the spokes */

  na_r_mood: {
    id: 'na_r_mood',
    speaker: 'person',
    text: { he: 'בסדר. כאילו, לא נהדר, אבל מי כן.', en: 'Fine. I mean, not great, but who is.' },
    variants: [
      {
        when: reported('mood', 3),
        text: {
          he: 'רע. רוב הימים רע. אני קמה וכבר מחכה שהיום ייגמר.',
          en: 'Bad. Most days are bad. I wake up already waiting for the day to be over.',
        },
      },
      {
        when: reported('mood', 2),
        text: {
          he: 'יותר למטה מלמעלה. בימים טובים זה פשוט אפור.',
          en: 'More down than up. On a good day it\'s just grey.',
        },
      },
    ],
    choices: [
      {
        id: 'na_r_mood_reflect',
        text: { he: 'רוב הימים.', en: 'Most days.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_r_mood_validate',
        text: { he: 'זה הרבה זמן להיות ככה.', en: 'That\'s a long time to be living like that.' },
        technique: 'validation',
        next: back,
      },
    ],
  },

  na_r_interest: {
    id: 'na_r_interest',
    speaker: 'person',
    text: {
      he: 'אני לא יודעת. אין לי הרבה זמן לתחביבים בכל מקרה.',
      en: 'I don\'t know. I don\'t have much time for hobbies either way.',
    },
    variants: [
      {
        when: reported('interest', 3),
        text: {
          he: 'הכל. ברצינות. הייתי שוחה שלוש פעמים בשבוע, שנתיים לא נגעתי במים. ' +
            'גם עם אלה — אני עושה את מה שצריך, אבל אני לא ממש שם.',
          en:
            'Everything. Honestly. I used to swim three times a week, and I haven\'t been in the water in ' +
            'two years. Even with Ella. I do what needs doing, but I\'m not really there.',
        },
      },
      {
        when: reported('interest', 2),
        text: {
          he: 'דברים שאהבתי נהיו משהו שצריך לעשות. שחייה, בישול. זה לא נותן כלום.',
          en: 'Things I loved turned into things to get done. Swimming, cooking. None of it gives me anything.',
        },
      },
    ],
    choices: [
      {
        id: 'na_r_interest_reflect',
        text: { he: 'עושה את מה שצריך, בלי להיות שם.', en: 'Doing what needs doing, without being there.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_r_interest_daughter',
        text: { he: 'אמרת "גם עם אלה".', en: 'You said "even with Ella."' },
        technique: 'openQuestion',
        topic: 'daughter',
        effects: [{ kind: 'noteProtective', id: 'daughter' }],
        next: back,
      },
    ],
  },

  na_r_sleep: {
    id: 'na_r_sleep',
    speaker: 'person',
    text: {
      he: 'נרדמת בסדר. מתעוררת בשלוש וחצי, כל לילה, ואז זהו.',
      en: 'I fall asleep fine. I wake up at three thirty, every night, and that\'s it.',
    },
    variants: [
      {
        when: reported('sleep', 3),
        text: {
          he: 'נרדמת בסדר, מתעוררת בשלוש וחצי כמו שעון. ואז אני שוכבת עד שש וחושבת. ' +
            'ד"ר לוי נתנה לי כדורים לפני חודשיים. הם עוזרים קצת.',
          en:
            'I fall asleep fine, then I\'m awake at three thirty like clockwork. And then I lie there until ' +
            'six, thinking. Dr. Levy gave me pills two months ago. They help a little.',
        },
      },
    ],
    choices: [
      {
        id: 'na_r_sleep_reflect',
        text: { he: 'שלוש וחצי, כל לילה.', en: 'Three thirty. Every night.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_r_sleep_what',
        text: { he: 'ועל מה את חושבת בשעתיים האלה?', en: 'And what do you think about, in those two hours?' },
        technique: 'openQuestion',
        next: back,
      },
      {
        id: 'na_r_sleep_pills',
        text: { he: 'מה את לוקחת, ומאיפה?', en: 'What are you taking, and where do you get it?' },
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
    speaker: 'person',
    text: { he: 'עייפה. זה כנראה השינה.', en: 'Tired. That\'s probably the sleep.' },
    variants: [
      {
        when: reported('energy', 2),
        text: {
          he: 'אני מגיעה הביתה אחרי בית הספר ונשכבת. פעם הייתי עושה דברים בערב. ' +
            'עכשיו הערב זה משהו שצריך לעבור אותו.',
          en:
            'I get home from school and lie down. I used to do things in the evening. Now the evening is ' +
            'something to get through.',
        },
      },
    ],
    choices: [
      {
        id: 'na_r_energy_reflect',
        text: { he: 'לעבור את הערב.', en: 'Getting through the evening.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_r_energy_validate',
        text: { he: 'זאת עייפות שלא עוברת עם שינה.', en: 'That\'s the kind of tired that sleep doesn\'t fix.' },
        technique: 'validation',
        next: back,
      },
    ],
  },

  na_r_appetite: {
    id: 'na_r_appetite',
    speaker: 'person',
    text: {
      he: 'אוכלת. פחות בשבועות שאלה לא אצלי, אבל אוכלת.',
      en: 'I eat. Less in the weeks Ella isn\'t with me, but I eat.',
    },
    choices: [
      {
        id: 'na_r_appetite_reflect',
        text: { he: 'בשבועות שהיא לא אצלך.', en: 'The weeks she isn\'t with you.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_r_appetite_move',
        text: { he: '(ממשיך)', en: '(moves on)' },
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  na_r_selfworth: {
    id: 'na_r_selfworth',
    speaker: 'person',
    text: { he: '(מגחכת) לא בנדיבות יתרה.', en: '(a dry laugh) Not generously.' },
    variants: [
      {
        when: reported('selfWorth', 3),
        text: {
          he: '(שקט) שאני מאכזבת אותה. שהיא מקבלת גרסה חלקית של אמא, ושהיא תזכור ' +
            'דווקא את השנים האלה. שהיה עדיף לה בלעדיי.',
          en:
            '(quietly) That I\'m letting her down. That she\'s getting a partial version of a mother, and ' +
            'that these are the years she\'ll remember. That she\'d be better off without me.',
        },
      },
      {
        when: reported('selfWorth', 2),
        text: {
          he: 'שאני לא עומדת בזה כמו שצריך. שאחרות מצליחות ואני לא.',
          en: 'That I\'m not handling it the way I should. That other women manage and I don\'t.',
        },
      },
    ],
    choices: [
      {
        id: 'na_r_selfworth_reflect',
        text: { he: '"שהיה עדיף לה בלעדייך."', en: '"She\'d be better off without you."' },
        technique: 'reflection',
        requires: reported('selfWorth', 3),
        next: back,
      },
      {
        id: 'na_r_selfworth_validate',
        text: { he: 'זה משפט כבד להסתובב איתו.', en: 'That\'s a heavy sentence to be carrying around.' },
        technique: 'validation',
        next: back,
      },
      {
        id: 'na_r_selfworth_soft',
        text: {
          he: 'אמרת "לא בנדיבות יתרה" ואז חייכת. זה לא נשמע מצחיק.',
          en: 'You said "not generously," and then you smiled. It didn\'t sound funny.',
        },
        technique: 'confrontation',
        next: back,
      },
    ],
  },

  na_r_concentration: {
    id: 'na_r_concentration',
    speaker: 'person',
    text: {
      he: 'כן. אני בודקת מבחנים ארבע פעמים כי אני לא זוכרת אם בדקתי.',
      en: 'Yes. I grade the same tests four times because I can\'t remember whether I already did.',
    },
    choices: [
      {
        id: 'na_r_concentration_reflect',
        text: { he: 'ארבע פעמים.', en: 'Four times.' },
        technique: 'reflection',
        topic: 'work',
        next: back,
      },
      {
        id: 'na_r_concentration_work',
        text: { he: 'ובכיתה עצמה?', en: 'And in the classroom itself?' },
        technique: 'openQuestion',
        topic: 'work',
        effects: [{ kind: 'noteProtective', id: 'work' }],
        next: back,
      },
    ],
  },

  na_r_psychomotor: {
    id: 'na_r_psychomotor',
    speaker: 'person',
    text: {
      he: 'לא. זה דווקא לא. אני מתפקדת רגיל מבחוץ, זאת הבעיה — אף אחד לא רואה כלום.',
      en:
        'No. That part, no. From the outside I function normally, and that\'s the problem. Nobody sees ' +
        'a thing.',
    },
    choices: [
      {
        id: 'na_r_psychomotor_reflect',
        text: { he: 'אף אחד לא רואה כלום.', en: 'Nobody sees a thing.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_r_psychomotor_validate',
        text: { he: 'להחזיק פנים זה עבודה בפני עצמה.', en: 'Keeping up the front is a job in itself.' },
        technique: 'validation',
        next: back,
      },
    ],
  },

  /* --------------------------- functioning ---------------------------
     She is managing all of it. The cost is in how she describes managing. */

  na_rf_work: {
    id: 'na_rf_work',
    speaker: 'person',
    text: {
      he: 'אני עומדת. השיעורים מתקיימים, הציונים נכנסים בזמן.',
      en: 'I\'m holding up. The lessons happen, the grades go in on time.',
    },
    variants: [
      {
        when: atLeast({ of: 'finding', item: 'concentration' }, 2),
        text: {
          he: 'אני עומדת. אבל אני מכינה שיעור שלימדתי שבע שנים כאילו זו הפעם ' +
            'הראשונה, כי אני לא סומכת על עצמי שאזכור.',
          en:
            'I\'m holding up. But I prepare a lesson I\'ve taught for seven years as if it were the first ' +
            'time, because I don\'t trust myself to remember it.',
        },
      },
    ],
    choices: [
      {
        id: 'na_rf_work_cost',
        text: { he: 'את עומדת בזה. כמה זה עולה לך?', en: 'You\'re holding up. What is that costing you?' },
        technique: 'openQuestion',
        topic: 'work',
        next: back,
      },
      {
        id: 'na_rf_work_reflect',
        text: { he: 'הכל נכנס בזמן.', en: 'Everything goes in on time.' },
        technique: 'reflection',
        next: back,
      },
    ],
  },

  na_rf_family: {
    id: 'na_rf_family',
    speaker: 'person',
    text: {
      he: 'אלה בסדר. אוכל, שיעורי בית, סיפור, הכל קורה. אני פשוט לא ממש שם בזמן שזה קורה.',
      en:
        'Ella\'s fine. Dinner, homework, a story, it all happens. I\'m just not really there while it\'s ' +
        'happening.',
    },
    choices: [
      {
        id: 'na_rf_family_reflect',
        text: { he: 'הכל קורה, ואת לא שם.', en: 'It all happens, and you\'re not there.' },
        technique: 'reflection',
        topic: 'daughter',
        next: back,
      },
      {
        id: 'na_rf_family_validate',
        text: {
          he: 'לעשות את כל זה כשאין לך כלום בפנים — זו עבודה קשה.',
          en: 'Doing all of that with nothing left inside you. That\'s hard work.',
        },
        technique: 'validation',
        topic: 'daughter',
        effects: [{ kind: 'noteProtective', id: 'daughter' }],
        next: back,
      },
    ],
  },

  na_rf_social: {
    id: 'na_rf_social',
    speaker: 'person',
    text: {
      he: '(מגחכת) לא ממש. יש קבוצה של מורות שיוצאות פעם בחודש. הפסקתי לענות להן בשלב מסוים.',
      en:
        '(a dry laugh) Not really. There\'s a group of teachers who go out once a month. At some point I ' +
        'stopped answering them.',
    },
    choices: [
      {
        id: 'na_rf_social_reflect',
        text: { he: 'הפסקת לענות.', en: 'You stopped answering.' },
        technique: 'reflection',
        effects: [{ kind: 'noticeSign', id: 'withdrawal' }],
        next: back,
      },
      {
        id: 'na_rf_social_question',
        text: { he: 'מה היה קורה אם היית הולכת פעם אחת?', en: 'What would happen if you went once?' },
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  na_rf_selfcare: {
    id: 'na_rf_selfcare',
    speaker: 'person',
    text: {
      he: 'זה קורה. אולי לא בזמן, אבל קורה. יש ערימת כביסה נקייה על הכיסא כבר שבועיים.',
      en:
        'It gets done. Maybe not on time, but it gets done. There\'s a pile of clean laundry on the chair ' +
        'that\'s been there two weeks.',
    },
    choices: [
      {
        id: 'na_rf_selfcare_reflect',
        text: { he: 'נקייה, אבל על הכיסא.', en: 'Clean, but on the chair.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_rf_selfcare_move',
        text: { he: '(ממשיך)', en: '(moves on)' },
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  /* ---------------- PHQ-9 item 9: the bridge to the C-SSRS ---------------- */

  na_r_death: {
    id: 'na_r_death',
    speaker: 'person',
    text: {
      he: '(עוצרת) ...לפעמים. זה לא שאני מתכוונת למשהו.',
      en: '(stops) ...Sometimes. It\'s not that I mean anything by it.',
    },
    variants: [
      {
        when: atMost({ of: 'finding', item: 'deathThoughts' }, 0),
        text: {
          he: 'לא. לא, זה לא המצב. אני פשוט עייפה.',
          en: 'No. No, it isn\'t like that. I\'m just tired.',
        },
      },
      {
        when: reported('deathThoughts', 2),
        text: {
          he: '(שקט ארוך) כן. יותר ממה שהייתי רוצה להגיד בקול.',
          en: '(a long silence) Yes. More than I\'d want to say out loud.',
        },
      },
    ],
    choices: [
      {
        id: 'na_r_death_stay',
        text: { he: 'אני פה. תמשיכי.', en: 'I\'m here. Keep going.' },
        technique: 'validation',
        next: back,
      },
      {
        id: 'na_r_death_direct',
        text: {
          he: 'אני רוצה לשאול על זה בבירור, ואני לא אברח מהתשובה.',
          en: 'I want to ask you about this plainly, and I won\'t flinch at the answer.',
        },
        technique: 'validation',
        effects: [{ kind: 'probeIdeation' }],
        next: { kind: 'node', id: 'na_direct' },
      },
      {
        id: 'na_r_death_retreat',
        text: { he: 'בסדר. בואי נחזור לזה בפעם אחרת.', en: 'All right. Let\'s come back to it another time.' },
        technique: 'reflection',
        next: back,
      },
    ],
  },

  na_direct: {
    id: 'na_direct',
    speaker: 'person',
    text: { he: '(מביטה בך) ...כן.', en: '(looks at you) ...Yes.' },
    variants: [
      {
        when: atMost({ of: 'ideationFinding' }, 0),
        text: { he: 'לא. באמת שלא. אני לא שם.', en: 'No. Really, no. I\'m not there.' },
      },
      {
        when: atMost({ of: 'ideationFinding' }, 1),
        text: {
          he: 'לא לשים סוף. יותר... שאם לא אתעורר מחר זה יהיה בסדר.',
          en: 'Not putting an end to it. More that... if I didn\'t wake up tomorrow, that would be fine.',
        },
      },
      {
        when: atMost({ of: 'ideationFinding' }, 2),
        text: { he: '(שקט) כן. לא כל הזמן. אבל כן.', en: '(quietly) Yes. Not all the time. But yes.' },
      },
      {
        when: atMost({ of: 'ideationFinding' }, 3),
        text: {
          he: '(שקט ארוך) כן. ואני גם יודעת איך. זה לא שחיפשתי — זה פשוט שם.',
          en: '(a long silence) Yes. And I know how, too. It\'s not that I went looking. It\'s just there.',
        },
      },
      {
        when: atLeast({ of: 'ideationFinding' }, 4),
        text: {
          he: '(מניחה את הטלפון) כן. ולפעמים אני לא רק חושבת. לפעמים אני כמעט מחליטה. ' +
            'ואז אני הולכת לחדר שלה ומסתכלת עליה ישנה.',
          en:
            '(puts the phone down) Yes. And sometimes it isn\'t only thinking. Sometimes I come close to ' +
            'deciding. And then I go into her room and look at her sleeping.',
        },
      },
    ],
    choices: [
      {
        id: 'na_direct_stay',
        text: { he: '(נשאר איתה בשקט)', en: '(stays with her in the silence)' },
        technique: 'silence',
        next: back,
      },
      {
        id: 'na_direct_thank',
        text: {
          he: 'תודה שאמרת לי. זה הדבר הכי קשה להגיד בחדר הזה.',
          en: 'Thank you for telling me. That\'s the hardest thing there is to say in this room.',
        },
        technique: 'validation',
        next: back,
      },
      {
        id: 'na_direct_reflect',
        text: { he: 'ואז את הולכת לחדר שלה.', en: 'And then you go into her room.' },
        technique: 'reflection',
        requires: atLeast({ of: 'ideationFinding' }, 4),
        effects: [{ kind: 'noteProtective', id: 'daughter' }],
        next: back,
      },
    ],
  },

  na_means: {
    id: 'na_means',
    speaker: 'person',
    text: { he: 'לא ממש. לא חשבתי על זה ככה.', en: 'Not really. I haven\'t thought about it that way.' },
    variants: [
      {
        when: all(atLeast({ of: 'vital', key: 'alliance' }, 63), reported('sleep', 3)),
        text: {
          he: '(לוקח לה זמן) הכדורים לשינה. אני לא לוקחת אותם כל לילה, אבל אני ממשיכה ' +
            'לחדש את המרשם. יש לי יותר ממה שצריך בארון.',
          en:
            '(it takes her a moment) The sleeping pills. I don\'t take them every night, but I keep renewing ' +
            'the prescription. There\'s more in the cabinet than anyone needs.',
        },
      },
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 63),
        text: {
          he: '(לוקח לה זמן) יש לי כדורי שינה בבית. יותר ממה שצריך.',
          en: '(it takes her a moment) I have sleeping pills at home. More than anyone needs.',
        },
      },
    ],
    choices: [
      {
        id: 'na_means_reflect',
        text: { he: 'יותר ממה שצריך.', en: 'More than anyone needs.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_means_validate',
        text: { he: 'קשה להגיד את זה. יפה שאמרת.', en: 'That\'s hard to say out loud. I\'m glad you did.' },
        technique: 'validation',
        next: back,
      },
    ],
  },

  na_plan: {
    id: 'na_plan',
    speaker: 'person',
    text: {
      he: 'לא. אין לי תאריך בראש, אם זה מה שאתה שואל. זה לא ככה אצלי.',
      en: 'No. There\'s no date in my head, if that\'s what you\'re asking. That isn\'t how it works with me.',
    },
    choices: [
      {
        id: 'na_plan_reflect',
        text: { he: 'לא תאריך. משהו אחר.', en: 'Not a date. Something else.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_plan_validate',
        text: { he: 'הבנתי. תודה.', en: 'Understood. Thank you.' },
        technique: 'validation',
        next: back,
      },
    ],
  },

  na_prior: {
    id: 'na_prior',
    speaker: 'person',
    text: { he: 'לא. אף פעם. אני לא... לא, לא היה.', en: 'No. Never. I\'m not... no, there wasn\'t.' },
    choices: [
      {
        id: 'na_prior_reflect',
        text: { he: 'אף פעם.', en: 'Never.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_prior_move',
        text: { he: '(ממשיך)', en: '(moves on)' },
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  na_deterrents: {
    id: 'na_deterrents',
    speaker: 'person',
    text: {
      he: 'אלה. רק אלה. (שקט) זה נשמע נורא, נכון? שזה הדבר היחיד.',
      en: 'Ella. Only Ella. (quiet) That sounds awful, doesn\'t it. That it\'s the only thing.',
    },
    choices: [
      {
        id: 'na_deterrents_validate',
        text: {
          he: 'זה לא נשמע נורא. זה נשמע כמו משהו שמחזיק.',
          en: 'It doesn\'t sound awful. It sounds like something that holds.',
        },
        technique: 'validation',
        topic: 'daughter',
        next: back,
      },
      {
        id: 'na_deterrents_question',
        text: { he: 'ויש עוד משהו? אפילו קטן?', en: 'Is there anything else? Even something small?' },
        technique: 'openQuestion',
        effects: [{ kind: 'noteProtective', id: 'sister' }],
        next: back,
      },
    ],
  },

  na_support: {
    id: 'na_support',
    speaker: 'person',
    text: {
      he: 'אחותי יודעת שהיה גירושין. היא לא יודעת את השאר. היא מתקשרת, אני עונה שהכל בסדר.',
      en:
        'My sister knows about the divorce. She doesn\'t know the rest. She calls, I tell her ' +
        'everything\'s fine.',
    },
    choices: [
      {
        id: 'na_support_reflect',
        text: {
          he: 'היא מתקשרת ואת עונה שהכל בסדר.',
          en: 'She calls, and you tell her everything\'s fine.',
        },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_support_question',
        text: { he: 'מה היה קורה אם היית אומרת לה?', en: 'What would happen if you told her?' },
        technique: 'openQuestion',
        topic: 'divorce',
        next: back,
      },
      {
        id: 'na_support_withdraw',
        text: { he: 'יש עוד אנשים שהפסקת לענות להם?', en: 'Are there other people you\'ve stopped answering?' },
        technique: 'openQuestion',
        effects: [{ kind: 'noticeSign', id: 'withdrawal' }],
        next: back,
      },
    ],
  },

  na_dog: {
    id: 'na_dog',
    speaker: 'person',
    text: {
      he: 'לונה. נתתי אותה לשכנים לפני שלושה שבועות. לא הספקתי להוציא אותה כמו שצריך, ' +
        'וזה לא הוגן כלפיה. אלה בכתה שבוע.',
      en:
        'Luna. I gave her to the neighbours three weeks ago. I wasn\'t getting her out the way she needed, ' +
        'and that isn\'t fair to her. Ella cried for a week.',
    },
    choices: [
      {
        id: 'na_dog_reflect',
        text: { he: 'דאגת שיהיה לה טוב.', en: 'You made sure she\'d be all right.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'na_dog_probe',
        text: {
          he: 'היו עוד דברים שסידרת לאחרונה?',
          en: 'Have there been other things you\'ve been putting in order lately?',
        },
        technique: 'openQuestion',
        effects: [{ kind: 'noticeSign', id: 'withdrawal' }],
        next: back,
      },
      {
        id: 'na_dog_validate',
        text: {
          he: 'לוותר על משהו שאוהבים זה לא קטן.',
          en: 'Giving up something you love isn\'t a small thing.',
        },
        technique: 'validation',
        next: back,
      },
    ],
  },
};

/** One probe choice on the hub. */
function probe(
  id: string,
  text: Text,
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
