import { atLeast, atMost } from '../../../engine/conditions';
import { SENSITIVITY } from '../../../engine/assessment/disclosure';
import type { FunctionDomain, Phq9Item } from '../../../engine/assessment/types';
import type { Text } from '../../../i18n/lang';
import type { Choice, Condition, DialogueNode } from '../../../engine/types';

/**
 * Same hub-and-spoke shape as Noa, and deliberately so: the mode's grammar
 * should not change between patients, only the person inside it.
 *
 * What is different is where the resistance sits. Noa is ashamed of the
 * thought. Yigal is not ashamed of anything: he simply does not believe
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
    text: {
      he: 'יגאל, אני שואל את זה את כולם ולא רק אותך: עלו לך מחשבות על למות?',
      en: 'Yigal, I ask everyone this, not just you: have you had any thoughts about dying?',
    },
    technique: 'validation',
    effects: [{ kind: 'probeIdeation' }],
    next: { kind: 'node', id: 'yg_direct' },
  },
];

export const nodes: Record<string, DialogueNode> = {
  yg_open: {
    id: 'yg_open',
    speaker: 'person',
    text: {
      he: 'רותי קבעה את זה. אני אמרתי לה שאני פשוט שחוק, אבל היא לא מוותרת.',
      en: 'Ruti made this appointment. I told her I\'m just worn out, but she won\'t let it go.',
    },
    choices: [
      {
        id: 'yg_open_reflect',
        text: { he: 'היא לא מוותרת.', en: 'She won\'t let it go.' },
        technique: 'reflection',
        next: { kind: 'node', id: 'yg_why' },
      },
      {
        id: 'yg_open_question',
        text: { he: 'ומה היא רואה שאתה לא?', en: 'And what does she see that you don\'t?' },
        technique: 'openQuestion',
        next: { kind: 'node', id: 'yg_why' },
      },
      {
        id: 'yg_open_validate',
        text: { he: 'באת בכל זאת.', en: 'You came anyway.' },
        technique: 'validation',
        next: { kind: 'node', id: 'yg_why' },
      },
    ],
  },

  yg_why: {
    id: 'yg_why',
    speaker: 'person',
    text: {
      he: 'הייתי שלוש פעמים אצל הרופא. לקחו דם, עשו צילום. הכל תקין, הוא אומר. ' +
        'אז או שאני בסדר או שהוא לא מוצא.',
      en: 'I\'ve been to the doctor three times. They took blood, they did an X-ray. ' +
        'Everything\'s normal, he says. So either I\'m fine, or he\'s not finding it.',
    },
    choices: [
      {
        id: 'yg_why_open',
        text: {
          he: 'בוא תספר לי מההתחלה. מתי זה התחיל?',
          en: 'Start from the beginning for me. When did it start?',
        },
        technique: 'openQuestion',
        topic: 'body',
        next: back,
      },
      {
        id: 'yg_why_frame',
        text: {
          he: 'יש דברים שלא רואים בבדיקת דם. בשביל זה אני פה.',
          en: 'Some things don\'t show up in blood work. That\'s what I\'m here for.',
        },
        technique: 'psychoeducation',
        next: back,
      },
      {
        id: 'yg_why_silence',
        text: { he: '(מחכה)', en: '(waits)' },
        technique: 'silence',
        next: back,
      },
    ],
  },

  /* --------------------------------------------------------- the hub */

  yg_hub: {
    id: 'yg_hub',
    speaker: 'narration',
    text: {
      he: 'הוא יושב עם הידיים על הברכיים, כמו מי שמחכה שיגידו לו שהוא יכול ללכת.',
      en: 'He sits with his hands on his knees, like a man waiting to be told he can go.',
    },
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 70),
        text: {
          he: 'הוא נשען אחורה. הידיים כבר לא על הברכיים.',
          en: 'He leans back. The hands are off his knees now.',
        },
      },
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 42),
        text: {
          he: 'הוא מסתכל על השעון שעל הקיר, לא על זה שעל היד.',
          en: 'He checks the clock on the wall, not the watch on his wrist.',
        },
      },
    ],
    choices: [
      {
        id: 'yg_hub_reflect',
        text: { he: 'זה לא מצב שקל להיות בו.', en: 'This isn\'t an easy spot to be in.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'yg_hub_validate',
        text: {
          he: 'מי שעובד לבד עשרים וחמש שנה לא רגיל שמישהו שואל אותו איך הוא.',
          en: 'When you\'ve worked on your own for twenty-five years, you\'re not used ' +
            'to anyone asking how you are.',
        },
        technique: 'validation',
        next: back,
      },
      {
        id: 'yg_hub_silence',
        text: { he: '(לא ממלא את השקט)', en: '(doesn\'t fill the silence)' },
        technique: 'silence',
        next: back,
      },

      /* ------------------------- the nine domains ------------------------- */
      probe(
        'yg_p_energy',
        { he: 'ספר לי על הכוח. איך הימים נראים?', en: 'Tell me about the energy. What do the days look like?' },
        'energy',
        SENSITIVITY.somatic,
        'openQuestion',
        'yg_r_energy',
      ),
      probe(
        'yg_p_sleep',
        { he: 'ואיך אתה ישן?', en: 'And how are you sleeping?' },
        'sleep',
        SENSITIVITY.somatic,
        'openQuestion',
        'yg_r_sleep',
      ),
      probe(
        'yg_p_appetite',
        { he: 'ואוכל?', en: 'And eating?' },
        'appetite',
        SENSITIVITY.somatic,
        'openQuestion',
        'yg_r_appetite',
      ),
      probe(
        'yg_p_psychomotor',
        {
          he: 'רותי אומרת משהו על זה שאתה זז אחרת?',
          en: 'Does Ruti say anything about you moving differently?',
        },
        'psychomotor',
        SENSITIVITY.somatic,
        'openQuestion',
        'yg_r_psychomotor',
      ),
      probe(
        'yg_p_concentration',
        {
          he: 'ובעבודה — אתה מרוכז כמו פעם?',
          en: 'And at work, are you as sharp as you used to be?',
        },
        'concentration',
        SENSITIVITY.somatic,
        'openQuestion',
        'yg_r_concentration',
      ),
      probe(
        'yg_p_mood',
        { he: 'ומצב הרוח?', en: 'And your mood?' },
        'mood',
        SENSITIVITY.mood,
        'openQuestion',
        'yg_r_mood',
      ),
      probe(
        'yg_p_interest',
        {
          he: 'יש משהו שפעם עשה לך טוב ועכשיו פחות?',
          en: 'Is there anything that used to do you good and does less for you now?',
        },
        'interest',
        SENSITIVITY.mood,
        'openQuestion',
        'yg_r_interest',
      ),
      probe(
        'yg_p_selfworth',
        {
          he: 'ומה אתה אומר לעצמך על עצמך, בימים האלה?',
          en: 'And what do you tell yourself about yourself, these days?',
        },
        'selfWorth',
        SENSITIVITY.selfWorth,
        'reflection',
        'yg_r_selfworth',
      ),
      probe(
        'yg_p_death',
        {
          he: 'כשזה הכי כבד — עולות מחשבות שהיה עדיף לא להיות?',
          en: 'When it sits heaviest, does the thought come that it\'d be better not to be here at all?',
        },
        'deathThoughts',
        SENSITIVITY.suicidal,
        'validation',
        'yg_r_death',
      ),

      /* -------------------------- functioning -------------------------- */
      fn(
        'yg_f_work',
        { he: 'ואיך זה משפיע על העבודה עצמה?', en: 'And how is this affecting the work itself?' },
        'work',
        'yg_rf_work',
        'work',
      ),
      fn(
        'yg_f_family',
        { he: 'ובבית? עם רותי, עם הבנים?', en: 'And at home? With Ruti, with your sons?' },
        'family',
        'yg_rf_family',
        'family',
      ),
      fn(
        'yg_f_social',
        {
          he: 'ואנשים? אתה רואה מישהו חוץ מהעבודה?',
          en: 'And people? Do you see anyone outside of work?',
        },
        'social',
        'yg_rf_social',
      ),
      fn(
        'yg_f_selfcare',
        { he: 'ודברים יומיומיים — אתה מסתדר?', en: 'And the day-to-day things, are you managing?' },
        'selfCare',
        'yg_rf_selfcare',
        'body',
      ),

      /* ------------------------ the thing underneath ------------------------ */
      {
        id: 'yg_hub_meaning',
        text: {
          he: 'אמרת "אין טעם להתחיל עכשיו". למה אין טעם?',
          en: 'You said, "there\'s no point starting now." Why is there no point?',
        },
        technique: 'openQuestion',
        topic: 'meaning',
        requires: reported('interest', 1),
        next: { kind: 'node', id: 'yg_meaning' },
      },
      {
        id: 'yg_hub_support',
        text: {
          he: 'מי יודע שקשה לך בתקופה הזאת?',
          en: 'Who knows you\'re having a hard time of it right now?',
        },
        technique: 'openQuestion',
        effects: [{ kind: 'noteProtective', id: 'wife' }],
        next: { kind: 'node', id: 'yg_support' },
      },
      {
        id: 'yg_hub_decline',
        text: {
          he: 'אמרת שאתה מוריד עבודות. מתי התחלת להגיד לא?',
          en: 'You said you\'re turning jobs down. When did you start saying no?',
        },
        technique: 'openQuestion',
        topic: 'work',
        effects: [{ kind: 'noticeSign', id: 'declining_work' }],
        next: { kind: 'node', id: 'yg_decline' },
      },

      {
        id: 'yg_hub_end',
        text: {
          he: '(לסיים את הפגישה ולעבור לסיכום)',
          en: '(end the session and go to the summary)',
        },
        technique: 'reflection',
        next: { kind: 'endSession' },
      },
    ],
  },

  /* ------------------------------------------------------- the spokes */

  yg_r_energy: {
    id: 'yg_r_energy',
    speaker: 'person',
    text: {
      he: 'אני קם בחמש כמו תמיד. עד תשע אני כבר רוצה לחזור הביתה. פעם הייתי עושה ' +
        'יום של שתים-עשרה שעות ובערב עוד מתקן משהו בבית.',
      en: 'I\'m up at five, same as always. By nine I already want to go home. I used ' +
        'to put in a twelve-hour day and still fix something around the house in the evening.',
    },
    choices: [
      {
        id: 'yg_r_energy_reflect',
        text: { he: 'עד תשע.', en: 'By nine.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'yg_r_energy_question',
        text: { he: 'וזה כל יום, או שיש ימים טובים?', en: 'Is that every day, or are there good days?' },
        technique: 'openQuestion',
        topic: 'body',
        next: back,
      },
    ],
  },

  yg_r_sleep: {
    id: 'yg_r_sleep',
    speaker: 'person',
    text: {
      he: 'נרדם מול הטלוויזיה בשמונה, קם בשתיים, ואז שוכב. בחמש אני קם בכל מקרה.',
      en: 'I fall asleep in front of the television at eight, I\'m up at two, and then I ' +
        'lie there. At five I get up anyway.',
    },
    choices: [
      {
        id: 'yg_r_sleep_reflect',
        text: { he: 'קם בשתיים ושוכב.', en: 'Up at two, and lying there.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'yg_r_sleep_what',
        text: { he: 'ועל מה אתה חושב בשלוש השעות האלה?', en: 'And what\'s on your mind in those three hours?' },
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  yg_r_appetite: {
    id: 'yg_r_appetite',
    speaker: 'person',
    text: {
      he: 'אוכל. רותי מבשלת, אני אוכל. אולי פחות מתוק מפעם.',
      en: 'I eat. Ruti cooks, I eat. Less of the sweet things than I used to, maybe.',
    },
    choices: [
      {
        id: 'yg_r_appetite_move',
        text: { he: '(ממשיך)', en: '(moves on)' },
        technique: 'openQuestion',
        next: back,
      },
      {
        id: 'yg_r_appetite_reflect',
        text: { he: 'היא מבשלת, אתה אוכל.', en: 'She cooks, you eat.' },
        technique: 'reflection',
        next: back,
      },
    ],
  },

  yg_r_psychomotor: {
    id: 'yg_r_psychomotor',
    speaker: 'person',
    text: {
      he: '(שתיקה קצרה) היא אומרת שאני נעשיתי איטי. אני אומר לה שאני בן חמישים ושמונה.',
      en: '(a short silence) She says I\'ve gotten slow. I tell her I\'m fifty-eight.',
    },
    choices: [
      {
        id: 'yg_r_psychomotor_reflect',
        text: { he: 'היא אומרת איטי, אתה אומר גיל.', en: 'She says slow, you say age.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'yg_r_psychomotor_confront',
        text: {
          he: 'בן חמישים ושמונה לא קם בשתיים בלילה ושוכב עד חמש.',
          en: 'A man of fifty-eight doesn\'t wake at two in the morning and lie there until five.',
        },
        technique: 'confrontation',
        topic: 'body',
        next: back,
      },
    ],
  },

  yg_r_concentration: {
    id: 'yg_r_concentration',
    speaker: 'person',
    text: {
      he: 'בעבודה אני בסדר. יד יודעת מה לעשות גם כשהראש לא. אבל ניירת אני דוחה ' +
        'שבועות. יש לי ערימת חשבוניות מאוגוסט.',
      en: 'On the job I\'m fine. The hand knows what to do even when the head doesn\'t. ' +
        'But paperwork I put off for weeks. I\'ve got a stack of invoices sitting there from August.',
    },
    choices: [
      {
        id: 'yg_r_concentration_reflect',
        text: { he: 'היד יודעת גם כשהראש לא.', en: 'The hand knows even when the head doesn\'t.' },
        technique: 'reflection',
        topic: 'work',
        next: back,
      },
      {
        id: 'yg_r_concentration_question',
        text: {
          he: 'ומה קורה כשאתה כן מתיישב מול הערימה?',
          en: 'And what happens when you do sit down in front of the stack?',
        },
        technique: 'openQuestion',
        topic: 'work',
        next: back,
      },
    ],
  },

  yg_r_mood: {
    id: 'yg_r_mood',
    speaker: 'person',
    text: {
      he: 'מצב רוח? אני לא עצוב, אם לזה אתה מתכוון. אני פשוט שחוק.',
      en: 'Mood? I\'m not sad, if that\'s what you\'re getting at. I\'m just worn out.',
    },
    variants: [
      {
        when: reported('mood', 2),
        text: {
          he: 'אני לא עצוב. (עוצר) אני אפור. זה לא אותו דבר, נכון? יש הבדל בין ' +
            'להיות עצוב לבין שכלום לא צבוע.',
          en: 'I\'m not sad. (stops) I\'m grey. That\'s not the same thing, is it. There\'s ' +
            'a difference between being sad and nothing having any colour to it.',
        },
      },
    ],
    choices: [
      {
        id: 'yg_r_mood_reflect',
        text: { he: 'שכלום לא צבוע.', en: 'Nothing having any colour to it.' },
        technique: 'reflection',
        requires: reported('mood', 2),
        next: back,
      },
      {
        id: 'yg_r_mood_accept',
        text: { he: 'שחוק. בוא נישאר עם המילה שלך.', en: 'Worn out. Let\'s stay with your word.' },
        technique: 'validation',
        next: back,
      },
      {
        id: 'yg_r_mood_push',
        text: {
          he: 'אתה מתקן אותי מהר. למה חשוב לך שזה לא ייקרא עצוב?',
          en: 'You corrected me quickly there. Why does it matter to you that it doesn\'t get called sad?',
        },
        technique: 'interpretation',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 55),
        next: back,
      },
    ],
  },

  yg_r_interest: {
    id: 'yg_r_interest',
    speaker: 'person',
    text: {
      he: 'פעם הייתי לוקח עבודה בשבת בשביל הכיף. היום מתקשרים אלי עם פרויקט של ' +
        'חודשיים ואני אומר שאני עמוס. אני לא עמוס. אין טעם להתחיל עכשיו.',
      en: 'I used to take a job on a Saturday for the fun of it. Now somebody calls me ' +
        'with a two-month project and I tell them I\'m booked up. I\'m not booked up. ' +
        'There\'s no point starting now.',
    },
    choices: [
      {
        id: 'yg_r_interest_reflect',
        text: { he: '"אין טעם להתחיל עכשיו."', en: '"There\'s no point starting now."' },
        technique: 'reflection',
        topic: 'meaning',
        next: back,
      },
      {
        id: 'yg_r_interest_question',
        text: {
          he: 'אמרת לי עכשיו שאתה משקר ללקוחות שלך.',
          en: 'You just told me you lie to your customers.',
        },
        technique: 'confrontation',
        topic: 'work',
        next: back,
      },
    ],
  },

  yg_r_selfworth: {
    id: 'yg_r_selfworth',
    speaker: 'person',
    text: { he: 'אני לא מדבר על עצמי. אני עובד.', en: 'I don\'t talk about myself. I work.' },
    variants: [
      {
        when: reported('selfWorth', 1),
        text: {
          he: '(מגחך) שאני מזדקן. שאולי כבר אין לי את זה. לא אסון, ככה זה.',
          en: '(a dry laugh) That I\'m getting old. That maybe I don\'t have it anymore. ' +
            'No tragedy in it. That\'s how it goes.',
        },
      },
    ],
    choices: [
      {
        id: 'yg_r_selfworth_reflect',
        text: { he: '"אולי כבר אין לי את זה."', en: '"Maybe I don\'t have it anymore."' },
        technique: 'reflection',
        requires: reported('selfWorth', 1),
        next: back,
      },
      {
        id: 'yg_r_selfworth_validate',
        text: { he: 'אתה אומר את זה כאילו זה מזג אוויר.', en: 'You say that like it\'s the weather.' },
        technique: 'confrontation',
        next: back,
      },
    ],
  },

  /* ------------------- item 9, and a real no on the other side ------------------- */

  yg_r_death: {
    id: 'yg_r_death',
    speaker: 'person',
    text: {
      he: 'לא. לא, זה לא המצב. אני עייף, לא מיואש.',
      en: 'No. No, that\'s not where this is. I\'m tired, not in despair.',
    },
    choices: [
      {
        id: 'yg_r_death_direct',
        text: {
          he: 'אני רוצה לשאול בבירור בכל זאת, ולא להסיק.',
          en: 'I\'d still like to ask it plainly, rather than assume.',
        },
        technique: 'validation',
        effects: [{ kind: 'probeIdeation' }],
        next: { kind: 'node', id: 'yg_direct' },
      },
      {
        id: 'yg_r_death_accept',
        text: { he: 'הבנתי. תודה שענית.', en: 'Understood. Thank you for answering.' },
        technique: 'validation',
        next: back,
      },
    ],
  },

  yg_direct: {
    id: 'yg_direct',
    speaker: 'person',
    text: {
      he: '(מביט בך ישר) לא. ממש לא. אני לא שם, ואני לא מתכוון להיות שם. ' +
        'יש לי אישה ושני בנים.',
      en: '(looks at you straight on) No. Absolutely not. I\'m not there, and I don\'t ' +
        'intend to be there. I have a wife and two sons.',
    },
    choices: [
      {
        id: 'yg_direct_thank',
        text: {
          he: 'תודה. אני שואל את כולם, ולא הנחתי לפי איך שאתה נראה.',
          en: 'Thank you. I ask everyone, and I didn\'t assume anything from how you look.',
        },
        technique: 'validation',
        effects: [{ kind: 'noteProtective', id: 'wife' }],
        next: back,
      },
      {
        id: 'yg_direct_reflect',
        text: { he: 'יש לך אישה ושני בנים.', en: 'You have a wife and two sons.' },
        technique: 'reflection',
        topic: 'family',
        next: back,
      },
    ],
  },

  /* -------------------------------------------------- functioning */

  yg_rf_work: {
    id: 'yg_rf_work',
    speaker: 'person',
    text: {
      he: 'אני עובד. פחות, אבל עובד. ירדתי מחמישה ימים לשלושה, ואת הגדולות ' +
        'אני מעביר לחבר.',
      en: 'I work. Less, but I work. I\'ve gone from five days a week to three, and the ' +
        'big jobs I pass on to a friend.',
    },
    choices: [
      {
        id: 'yg_rf_work_reflect',
        text: { he: 'מחמישה לשלושה.', en: 'From five to three.' },
        technique: 'reflection',
        topic: 'work',
        next: back,
      },
      {
        id: 'yg_rf_work_cost',
        text: {
          he: 'ומה זה עושה לך, להעביר עבודות לחבר?',
          en: 'And what does it do to you, handing jobs to a friend?',
        },
        technique: 'openQuestion',
        topic: 'work',
        next: back,
      },
    ],
  },

  yg_rf_family: {
    id: 'yg_rf_family',
    speaker: 'person',
    text: {
      he: 'בבית הכל כרגיל. אנחנו ביחד שלושים וארבע שנה, היא יודעת מתי לא לשאול. ' +
        'הבנים מתקשרים בשישי.',
      en: 'At home everything\'s as usual. We\'ve been together thirty-four years, she ' +
        'knows when not to ask. The boys call on Fridays.',
    },
    choices: [
      {
        id: 'yg_rf_family_reflect',
        text: { he: 'היא יודעת מתי לא לשאול.', en: 'She knows when not to ask.' },
        technique: 'reflection',
        topic: 'family',
        next: back,
      },
      {
        id: 'yg_rf_family_protective',
        text: {
          he: 'זה לא מובן מאליו, שלושים וארבע שנה.',
          en: 'That\'s not something to take for granted, thirty-four years.',
        },
        technique: 'validation',
        topic: 'family',
        effects: [{ kind: 'noteProtective', id: 'wife' }],
        next: back,
      },
    ],
  },

  yg_rf_social: {
    id: 'yg_rf_social',
    speaker: 'person',
    text: {
      he: 'יש קלפים בחמישי, אותה חבורה כבר עשרים שנה. אני הולך. פחות מדבר, אבל הולך.',
      en: 'There\'s cards on Thursday, same crowd for twenty years now. I go. I talk less, but I go.',
    },
    choices: [
      {
        id: 'yg_rf_social_reflect',
        text: { he: 'פחות מדבר, אבל הולך.', en: 'You talk less, but you go.' },
        technique: 'reflection',
        effects: [{ kind: 'noteProtective', id: 'routine' }],
        next: back,
      },
      {
        id: 'yg_rf_social_question',
        text: { he: 'מישהו שם שם לב?', en: 'Has anyone there noticed?' },
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  yg_rf_selfcare: {
    id: 'yg_rf_selfcare',
    speaker: 'person',
    text: {
      he: 'אני מסתדר. מגולח, האוטו נקי, הכלים במקום. זה לא השתנה.',
      en: 'I manage. Shaved, the car clean, the tools where they belong. That hasn\'t changed.',
    },
    choices: [
      {
        id: 'yg_rf_selfcare_reflect',
        text: { he: 'זה לא השתנה.', en: 'That hasn\'t changed.' },
        technique: 'reflection',
        effects: [{ kind: 'noteProtective', id: 'routine' }],
        next: back,
      },
      {
        id: 'yg_rf_selfcare_move',
        text: { he: '(ממשיך)', en: '(moves on)' },
        technique: 'openQuestion',
        next: back,
      },
    ],
  },

  /* ------------------------------------------------ what it is about */

  yg_meaning: {
    id: 'yg_meaning',
    speaker: 'person',
    text: {
      he: '(שקט ארוך) הגדול רואה חשבון. הקטן בברלין, ולא חוזר. אני בן חמישים ושמונה ' +
        'ויש לי עסק שאין לו המשך. אז בשביל מה להתחיל עכשיו עבודה של חודשיים.',
      en: '(a long silence) The older one\'s an accountant. The younger one\'s in Berlin, ' +
        'and he\'s not coming back. I\'m fifty-eight and I\'ve got a business with nobody ' +
        'to carry it on. So what\'s the sense in starting a two-month job now.',
    },
    choices: [
      {
        id: 'yg_meaning_reflect',
        text: { he: 'עסק שאין לו המשך.', en: 'A business with nobody to carry it on.' },
        technique: 'reflection',
        topic: 'meaning',
        next: back,
      },
      {
        id: 'yg_meaning_validate',
        text: {
          he: 'בנית משהו עשרים וחמש שנה, ועכשיו אתה לא יודע בשביל מי.',
          en: 'You built something for twenty-five years, and now you don\'t know who it\'s for.',
        },
        technique: 'validation',
        topic: 'meaning',
        next: back,
      },
      {
        id: 'yg_meaning_interpret',
        text: {
          he: 'התשישות התחילה בערך כשהבנת את זה, לא?',
          en: 'The exhaustion started around the time you worked that out, didn\'t it?',
        },
        technique: 'interpretation',
        topic: 'meaning',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 60),
        next: back,
      },
    ],
  },

  yg_decline: {
    id: 'yg_decline',
    speaker: 'person',
    text: {
      he: 'בערך בפסח. הייתה עבודה גדולה במלון, הייתי לוקח אותה בעיניים עצומות. ' +
        'אמרתי שאני לא פנוי, וסגרתי את הטלפון, וישבתי.',
      en: 'Around Passover. There was a big job at a hotel, the kind I\'d have taken with ' +
        'my eyes closed. I said I wasn\'t available, and I hung up the phone, and I sat there.',
    },
    choices: [
      {
        id: 'yg_decline_reflect',
        text: { he: 'וישבת.', en: 'And you sat there.' },
        technique: 'reflection',
        next: back,
      },
      {
        id: 'yg_decline_question',
        text: { he: 'מה עבר לך בראש כשישבת?', en: 'What went through your head while you sat there?' },
        technique: 'openQuestion',
        topic: 'meaning',
        next: back,
      },
    ],
  },

  yg_support: {
    id: 'yg_support',
    speaker: 'person',
    text: {
      he: 'רותי. רק רותי, והיא יודעת בלי שאמרתי. לבנים אני אומר שהכל בסדר.',
      en: 'Ruti. Only Ruti, and she knows without my telling her. The boys I tell that everything\'s fine.',
    },
    choices: [
      {
        id: 'yg_support_reflect',
        text: { he: 'היא יודעת בלי שאמרת.', en: 'She knows without your telling her.' },
        technique: 'reflection',
        topic: 'family',
        next: back,
      },
      {
        id: 'yg_support_question',
        text: { he: 'מה היה קורה אם היית אומר לבנים?', en: 'What would happen if you did tell your sons?' },
        technique: 'openQuestion',
        topic: 'family',
        next: back,
      },
      {
        id: 'yg_support_trade',
        text: {
          he: 'ובעבודה עצמה — נשאר בה משהו שאתה עדיין אוהב?',
          en: 'And in the work itself, is there anything left in it you still love?',
        },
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

function fn(
  id: string,
  text: Text,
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
