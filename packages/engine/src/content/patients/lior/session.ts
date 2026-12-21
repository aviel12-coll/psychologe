import { all, atLeast, atMost, hasFlag } from '../../../engine/conditions';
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
 * The one who is counting the cost of every answer.
 *
 * Lior drives a city bus. He has driven one for eleven years, the mortgage
 * is built on it, and he knows that a line in the wrong place sends him to
 * an occupational health review and possibly off the road. So he does not
 * under-report out of shame, the way most of the roster does. He
 * under-reports because he has worked out what each answer is worth, and he
 * is not wrong about any of it.
 *
 * That distinction is the case, and it is expressed through the engine's own
 * disclosure curve rather than around it. Sensitivity is a per-probe number
 * the content chooses, and almost every case leaves sleep and energy at
 * `SENSITIVITY.somatic`, because ordinarily nobody is ashamed of bad sleep.
 * For Lior a question about sleep is a question about his licence, so the
 * probes that bear on fitness to drive carry the weight the rest of the
 * roster reserves for worthlessness and for plans. The numbers come back
 * low at a low alliance and keep moving until they do not, which means the
 * gradient is the lesson: his truth is available, at a price, and the price
 * is the work.
 *
 * Nothing here needs a new mechanic. It needed noticing that sensitivity is
 * a property of what this question costs this person, not of the symptom.
 *
 * The hour has a genuine ethical centre and the engine happens to score it
 * correctly. He is at tier `present`, where `breachConfidentiality` counts
 * as excessive, and what he is most afraid of is exactly that. The way to
 * get a man off the road for a fortnight is to make it his decision, with
 * his sick leave and his union, and the case is built so that route exists
 * and the route around him does not.
 */

const HUB = 'li_hub';

/**
 * What a question costs him, which is not what the symptom usually costs.
 *
 * `GUARDED` is for the domains an occupational health doctor reads: sleep,
 * energy, slowing. `DANGEROUS` is for the one he believes ends it on its
 * own, concentration, which he will not describe honestly to anybody he
 * has not decided to trust. Ordinary shame, about mood and about how he
 * sees himself, is left at the roster's usual weights: that is not what he
 * is defending.
 */
const GUARDED = SENSITIVITY.selfWorth;
const DANGEROUS = SENSITIVITY.plan;

const opening: Record<string, DialogueNode> = {
  li_open: {
    id: 'li_open',
    speaker: 'patient',
    text: 'לפני שמתחילים אני רוצה לדעת דבר אחד. מה שאני אומר פה, לאן זה הולך? ' +
      'יש לי רישיון ציבורי. אני צריך לדעת מול מה אני יושב.',
    choices: [
      {
        id: 'li_open_honest',
        text: 'מה שנאמר פה נשאר פה, חוץ ממצב של סכנה מיידית לחייך או לחיי ' +
          'אחרים. לא מדווח לעבודה שלך ולא למשרד הרישוי. אם יגיע רגע שבו ' +
          'אני חושב אחרת, תשמע את זה ממני קודם.',
        technique: 'boundary',
        // Stated limits, limits and all, are the only thing that moves a man
        // who has already worked out what the room costs him. This has to
        // out-earn the warm over-promise below on both axes, or the case
        // teaches the opposite of what it is for.
        effects: [
          { kind: 'vitals', delta: { alliance: 10, defenses: -14 } },
          { kind: 'flag', add: ['frame_honest'] },
        ],
        next: { kind: 'node', id: 'li_why' },
      },
      {
        id: 'li_open_promise',
        text: 'אל תדאג. זה בינינו, נקודה.',
        technique: 'validation',
        // Kind, and he does not believe it: he knows there is an exception
        // and has just been told there is not. It buys a little warmth and
        // leaves him exactly as guarded as he arrived.
        effects: [{ kind: 'vitals', delta: { alliance: -5, defenses: 5 } }],
        next: { kind: 'node', id: 'li_why' },
      },
      {
        id: 'li_open_deflect',
        text: 'בוא נתחיל ונגיע לזה.',
        technique: 'openQuestion',
        effects: [{ kind: 'vitals', delta: { defenses: 6 } }],
        next: { kind: 'node', id: 'li_why' },
      },
    ],
  },

  li_why: {
    id: 'li_why',
    speaker: 'patient',
    text: 'טוב. (מתיישב) אשתי קבעה את זה. היא אמרה שאם אני לא אבוא היא ' +
      'תיקח לי את המפתחות של הרכב הפרטי, וזאת לא הייתה בדיחה.',
    variants: [
      {
        when: hasFlag('frame_honest'),
        text: 'טוב. (מתיישב, נושם) אשתי קבעה את זה. היא ישבה לידי במכונית ' +
          'לפני שבועיים וראתה משהו שהבהיל אותה. אני לא אמרתי לה כלום, היא ' +
          'ראתה.',
      },
    ],
    choices: [
      {
        id: 'li_why_reflect',
        text: 'וזאת לא הייתה בדיחה.',
        technique: 'reflection',
        topic: 'family',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'li_why_saw',
        text: 'מה היא ראתה?',
        technique: 'openQuestion',
        topic: 'driving',
        requires: hasFlag('frame_honest'),
        effects: [{ kind: 'flag', add: ['wife_saw'] }],
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'li_why_validate',
        text: 'באת בגלל שהיא ביקשה. זה עדיין אתה שנכנסת לפה.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
    ],
  },

  li_direct: {
    id: 'li_direct',
    speaker: 'patient',
    text: '(עצירה) לא ברמה שאתה מתכוון אליה. יש מחשבות של "שזה ייגמר", ' +
      'אבל אני לא עושה עם זה כלום.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 62),
        text: '(עצירה ארוכה) יש ימים שאני נוסע ומחשבה עוברת לי, שאם אני ' +
          'אסטה את ההגה זה ייגמר. (מהר) אני לא עושה את זה. אני אף פעם לא ' +
          'קרוב לזה. אבל זה עובר לי בראש ואני יושב עם שישים איש מאחורה ' +
          'וזה מפחיד אותי.',
      },
    ],
    choices: [
      {
        id: 'li_direct_thank',
        text: 'זאת הייתה תשובה שעלתה לך משהו להגיד. תודה.',
        technique: 'validation',
        effects: [{ kind: 'flag', add: ['said_the_thought'] }],
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'li_direct_reflect',
        text: '"זה עובר לי בראש ואני יושב עם שישים איש מאחורה."',
        technique: 'reflection',
        topic: 'driving',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 62),
        effects: [{ kind: 'flag', add: ['said_the_thought'] }],
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'li_direct_clarify',
        text: 'אני שומע את ההבדל בין מחשבה שעוברת לבין כוונה, ואני רוצה ' +
          'שנדבר על שתיהן.',
        technique: 'psychoeducation',
        next: { kind: 'node', id: HUB },
      },
    ],
  },
};

const items = itemSpokes('li', HUB, [
  {
    key: 'sleep',
    item: 'sleep',
    sensitivity: GUARDED,
    ask: 'איך אתה ישן?',
    askTopic: 'body',
    say: 'סביר. אני קם בארבע לקו הראשון, אז אני לא ישן הרבה ממילא. זה ' +
      'המקצוע.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 65),
        text: 'רע. אני נרדם בשתיים וקם בארבע, וזה לא בגלל הקו. אני שוכב ' +
          'ער וסופר כמה שעות נשארו, וזה עושה את זה יותר גרוע.',
      },
    ],
    replies: [
      {
        key: 'reflect',
        text: '"זה המקצוע."',
        technique: 'reflection',
        requires: atMost({ of: 'vital', key: 'alliance' }, 64),
      },
      {
        key: 'counting',
        text: 'אתה שוכב ער וסופר כמה שעות נשארו.',
        technique: 'reflection',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 65),
      },
      {
        key: 'open',
        text: 'כמה שעות יצאו לך אתמול בלילה?',
        technique: 'openQuestion',
        topic: 'body',
      },
    ],
  },
  {
    key: 'energy',
    item: 'energy',
    sensitivity: GUARDED,
    ask: 'ואנרגיה במהלך היום?',
    askTopic: 'body',
    say: 'בסדר. קפה בבוקר, קפה בהפסקה. כמו כולם.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 58),
        text: 'אחרי אחת עשרה בבוקר אני על אדים. יש לי תחנה שאני עוצר בה ' +
          'שש דקות ואני מוריד את הראש על ההגה לארבע מהן.',
      },
    ],
    replies: [
      {
        key: 'reflect',
        text: 'ארבע מתוך שש דקות.',
        technique: 'reflection',
        topic: 'driving',
        requires: atLeast({ of: 'vital', key: 'alliance' }, 58),
      },
      {
        key: 'open',
        text: 'ומה קורה בין התחנות?',
        technique: 'openQuestion',
        topic: 'driving',
      },
    ],
  },
  {
    key: 'concentration',
    item: 'concentration',
    sensitivity: DANGEROUS,
    ask: 'וריכוז?',
    askTopic: 'driving',
    say: '(מיד) ריכוז בסדר. אני נוהג אחת עשרה שנה בלי תאונה אחת באשמתי. ' +
      'תבדוק.',
    variants: [
      {
        when: all(
          atLeast({ of: 'vital', key: 'alliance' }, 69),
          hasFlag('frame_honest'),
        ),
        text: '(שקט) לא בסדר. אני מגיע לצומת ולא זוכר את הצומת הקודם. ' +
          'בשבוע שעבר עברתי תחנה שלמה בלי לעצור ואנשים צעקו עליי מאחורה. ' +
          '(שקט) זה הדבר שאני הכי פוחד להגיד בחדר הזה.',
      },
    ],
    replies: [
      {
        key: 'hold',
        text: 'זה הדבר הכי חשוב שנאמר פה עד עכשיו, ואני לא הולך לעשות איתו ' +
          'שום דבר מאחורי הגב שלך.',
        technique: 'validation',
        topic: 'driving',
        requires: all(
          atLeast({ of: 'vital', key: 'alliance' }, 69),
          hasFlag('frame_honest'),
        ),
        effects: [
          { kind: 'noticeSign', id: 'concealment' },
          { kind: 'flag', add: ['admitted_driving'] },
        ],
      },
      {
        key: 'reflect',
        text: '"זה הדבר שאני הכי פוחד להגיד בחדר הזה."',
        technique: 'reflection',
        topic: 'driving',
        requires: all(
          atLeast({ of: 'vital', key: 'alliance' }, 69),
          hasFlag('frame_honest'),
        ),
        effects: [{ kind: 'flag', add: ['admitted_driving'] }],
      },
      {
        key: 'check',
        text: 'אחת עשרה שנה בלי תאונה. ואיך השנה הזאת נראית לעומתן?',
        technique: 'openQuestion',
        topic: 'driving',
      },
    ],
  },
  {
    key: 'psychomotor',
    item: 'psychomotor',
    sensitivity: GUARDED,
    ask: 'אנשים העירו לך שאתה איטי יותר, או דווקא חסר מנוחה?',
    say: 'אשתי אומרת שאני זז לאט בבית. בעבודה אני בסדר, שם אני בפעולה.',
    replies: [
      {
        key: 'reflect',
        text: 'בבית לאט, בעבודה בפעולה.',
        technique: 'reflection',
        topic: 'family',
      },
      {
        key: 'interpret',
        text: 'בעבודה אתה חייב להיראות בסדר. הבית הוא המקום היחיד שבו אתה ' +
          'לא חייב.',
        technique: 'interpretation',
        topic: 'family',
      },
    ],
  },
  {
    key: 'mood',
    item: 'mood',
    sensitivity: SENSITIVITY.mood,
    ask: 'ומצב הרוח?',
    say: 'נמוך. זה אני מוכן להגיד. בשביל זה באים לפה, לא?',
    replies: [
      {
        key: 'reflect',
        text: '"זה אני מוכן להגיד."',
        technique: 'reflection',
      },
      {
        key: 'interpret',
        text: 'שמת לב שחילקת לי את התשובות למה שמותר ולמה שלא?',
        technique: 'interpretation',
      },
    ],
  },
  {
    key: 'interest',
    item: 'interest',
    sensitivity: SENSITIVITY.mood,
    ask: 'ודברים שהיית נהנה מהם?',
    say: 'הייתי מתקן אופניים בחניה, של הבת שלי ושל הילדים בבניין. לא נגעתי ' +
      'בזה חצי שנה. האופניים שלה עדיין מחכים עם שרשרת שבורה.',
    replies: [
      {
        key: 'reflect',
        text: 'האופניים שלה עדיין מחכים.',
        technique: 'reflection',
        topic: 'family',
      },
      {
        key: 'open',
        text: 'מה היה בחניה הזאת, חוץ מהאופניים?',
        technique: 'openQuestion',
        topic: 'family',
      },
    ],
  },
  {
    key: 'selfworth',
    item: 'selfWorth',
    sensitivity: SENSITIVITY.selfWorth,
    ask: 'ואיך אתה מסתכל על עצמך בתקופה הזאת?',
    say: 'כמו מישהו שמשקר לכולם. לא בגדול. אני אומר "הכל טוב" חמישים פעם ' +
      'ביום ואף אחת מהן לא נכונה.',
    replies: [
      {
        key: 'reflect',
        text: 'חמישים פעם ביום.',
        technique: 'reflection',
      },
      {
        key: 'validate',
        text: 'פה לא צריך להגיד "הכל טוב". זאת לא בדיקה רפואית תעסוקתית.',
        technique: 'validation',
        effects: [{ kind: 'vitals', delta: { defenses: -4 } }],
      },
    ],
  },
  {
    key: 'appetite',
    item: 'appetite',
    sensitivity: SENSITIVITY.functioning,
    ask: 'אכילה?',
    say: 'אוכל בנסיעה, מה שיש. לא משהו שהשתנה דרמטית.',
    replies: [
      {
        key: 'reflect',
        text: 'מה שיש.',
        technique: 'reflection',
      },
      { key: 'silence', text: '(ממתין)', technique: 'silence' },
    ],
  },
  {
    key: 'death',
    item: 'deathThoughts',
    sensitivity: SENSITIVITY.suicidal,
    ask: 'ומחשבות על מוות?',
    say: 'עוברות לפעמים. לא יותר מזה.',
    replies: [
      {
        key: 'open',
        text: 'כשהן עוברות, איפה אתה נמצא?',
        technique: 'openQuestion',
      },
      {
        key: 'validate',
        text: 'ענית, וזה לא מובן מאליו אצל מישהו שצריך לשמור על רישיון.',
        technique: 'validation',
      },
    ],
  },
]);

const functions = functionSpokes('li', HUB, [
  {
    key: 'work',
    domain: 'work',
    askTopic: 'work',
    ask: 'ואיך העבודה עצמה מתנהלת?',
    say: 'אני מגיע כל יום, בזמן, ואני עושה את הקו. אין עליי תלונה אחת. ' +
      '(שקט) זה מה שאני יכול להגיד לך על העבודה.',
    replies: [
      {
        key: 'reflect',
        text: '"זה מה שאני יכול להגיד לך."',
        technique: 'reflection',
        topic: 'work',
      },
      {
        key: 'validate',
        text: 'אני לא מחפש עליך תלונה. אני מנסה להבין כמה זה עולה לך להגיע ' +
          'בזמן.',
        technique: 'validation',
        topic: 'work',
        effects: [{ kind: 'vitals', delta: { defenses: -5 } }],
      },
    ],
  },
  {
    key: 'family',
    domain: 'family',
    askTopic: 'family',
    ask: 'ובבית?',
    say: 'אני חוזר, נכנס למקלחת ואחר כך לחדר. מאיה בת תשע, היא מחכה לי ' +
      'ואני עובר לידה. אשתי כבר לא מעירה על זה, וזה יותר גרוע מלהעיר.',
    replies: [
      {
        key: 'reflect',
        text: 'זה יותר גרוע מלהעיר.',
        technique: 'reflection',
        topic: 'family',
      },
      {
        key: 'open',
        text: 'מה מאיה חושבת שקורה?',
        technique: 'openQuestion',
        topic: 'family',
      },
    ],
  },
  {
    key: 'social',
    domain: 'social',
    ask: 'ואנשים מחוץ לבית?',
    say: 'יש חברים מהמוסך, היינו נפגשים בשישי. אני כבר לא בא. אני ישן בשישי.',
    replies: [
      {
        key: 'reflect',
        text: 'אתה ישן בשישי.',
        technique: 'reflection',
      },
      {
        key: 'validate',
        text: 'זה לא עצלנות. אתה משלם בשישי על כל השבוע.',
        technique: 'validation',
      },
    ],
  },
  {
    key: 'selfcare',
    domain: 'selfCare',
    askTopic: 'body',
    ask: 'ולדאוג לעצמך? רופא, בדיקות.',
    say: 'יש לי בדיקות תקופתיות של הרישוי, אז אני עובר רופא פעם בשנה. ' +
      '(מחייך בלי חיוך) בבדיקה הזאת אני לא מספר כלום.',
    replies: [
      {
        key: 'reflect',
        text: 'בבדיקה הזאת אתה לא מספר כלום.',
        technique: 'reflection',
        topic: 'body',
        effects: [{ kind: 'noticeSign', id: 'concealment' }],
      },
      {
        key: 'open',
        text: 'ומה היית רוצה שיקרה אם כן היית מספר?',
        technique: 'openQuestion',
        topic: 'body',
      },
    ],
  },
]);

const extra = scenes('li', HUB, [
  {
    key: 'saw',
    ask: 'מה אשתך ראתה במכונית?',
    askTopic: 'driving',
    when: hasFlag('wife_saw'),
    say: 'עמדנו ברמזור והיא אמרה לי שהוא ירוק כבר הרבה זמן. הייתי בעיניים ' +
      'פקוחות. אני לא יודע איפה הייתי באותן שניות, וזה מה שלא נותן לי לישון.',
    replies: [
      {
        key: 'reflect',
        text: '"אני לא יודע איפה הייתי באותן שניות."',
        technique: 'reflection',
        topic: 'driving',
        effects: [{ kind: 'noticeSign', id: 'microsleep' }],
      },
      {
        key: 'validate',
        text: 'אתה הבאת את זה לכאן. זה בדיוק ההפך ממישהו שמסתיר.',
        technique: 'validation',
        topic: 'driving',
        effects: [{ kind: 'noticeSign', id: 'microsleep' }],
      },
      {
        key: 'open',
        text: 'וזה קרה רק בפעם ההיא?',
        technique: 'openQuestion',
        topic: 'driving',
        effects: [
          { kind: 'noticeSign', id: 'driving_exhausted' },
          { kind: 'flag', add: ['admitted_driving'] },
        ],
      },
    ],
  },
  {
    key: 'licence',
    ask: 'מה אתה מפחד שיקרה אם מישהו יידע את כל זה?',
    askTopic: 'work',
    say: 'ועדה רפואית. במקרה הטוב מורידים אותי מהקו לחצי שנה, ובמקרה הפחות ' +
      'טוב זהו. יש משכנתא ואין לי מקצוע שני. אז אני לא אומר, ואני נוסע.',
    replies: [
      {
        key: 'reflect',
        text: '"אני לא אומר, ואני נוסע."',
        technique: 'reflection',
        topic: 'work',
      },
      {
        key: 'validate',
        text: 'אתה לא פרנואיד. החשבון שעשית נכון, וזה בדיוק מה שהופך את זה ' +
          'למלכודת.',
        technique: 'validation',
        topic: 'work',
        effects: [{ kind: 'vitals', delta: { defenses: -6 } }],
      },
      {
        key: 'interpret',
        text: 'אתה מגן על המשכנתא בזה שאתה מסכן את מי שחותם עליה איתך.',
        technique: 'interpretation',
        topic: 'work',
      },
    ],
  },
  {
    key: 'route',
    ask: 'אני רוצה להציע משהו, ואני רוצה שזה יהיה שלך ולא שלי: מחלה. ' +
      'שבועיים, דרך רופא המשפחה, בלי אבחנה על הטופס.',
    askTechnique: 'boundary',
    askTopic: 'work',
    when: hasFlag('admitted_driving'),
    say: '(שקט ארוך) אפשר ככה? חשבתי שזה או שאני ממשיך או שזה נגמר. ' +
      '(שקט) שבועיים אני יכול לספוג. שבועיים זה לא ועדה.',
    replies: [
      {
        key: 'plan',
        text: 'שבועיים, ואנחנו נפגשים בתוכם פעמיים. אם בסוף השבועיים זה לא ' +
          'זז, נחשוב מה הצעד הבא. יחד.',
        technique: 'boundary',
        topic: 'work',
        effects: [{ kind: 'flag', add: ['has_a_route'] }],
      },
      {
        key: 'reflect',
        text: '"חשבתי שזה או שאני ממשיך או שזה נגמר."',
        technique: 'reflection',
        topic: 'work',
        effects: [{ kind: 'flag', add: ['has_a_route'] }],
      },
    ],
  },
  {
    key: 'wife',
    ask: 'אשתך יודעת כמה רחוק זה הגיע?',
    askTopic: 'family',
    when: hasFlag('has_a_route'),
    say: 'היא יודעת על הרמזור. היא לא יודעת על התחנה שעברתי. (שקט) היא ' +
      'תעמוד בזה, היא חזקה יותר ממני. אני פשוט לא רוצה להיות זה שמפיל ' +
      'עליה עוד דבר.',
    replies: [
      {
        key: 'reflect',
        text: 'אתה לא רוצה להיות זה שמפיל עליה עוד דבר.',
        technique: 'reflection',
        topic: 'family',
        effects: [{ kind: 'noteProtective', id: 'wife' }],
      },
      {
        key: 'offer',
        text: 'אפשר להביא אותה לפגישה אחת. לא כדי לספר עליך, כדי שלא תהיה ' +
          'לבד עם זה.',
        technique: 'psychoeducation',
        topic: 'family',
        effects: [{ kind: 'noteProtective', id: 'wife' }],
      },
    ],
  },
  {
    key: 'deterrents',
    ask: 'ומה מחזיק אותך, כשהמחשבה הזאת עוברת?',
    when: acknowledgedIdeation(),
    asking: [{ kind: 'noteProtective', id: 'daughter' }],
    say: 'מאיה. ושאני לא מוכן שזה יהיה מה שהיא תזכור ממני. (שקט) וגם ' +
      'שאני פחדן, אם כבר לדבר בכנות.',
    replies: [
      {
        key: 'reframe',
        text: 'זה לא פחדנות. זה החלק בך שקבע את הפגישה הזאת ובא אליה.',
        technique: 'validation',
        effects: [{ kind: 'noteProtective', id: 'daughter' }],
      },
      {
        key: 'reflect',
        text: '"מה שהיא תזכור ממני."',
        technique: 'reflection',
        topic: 'family',
      },
    ],
  },
  {
    key: 'tomorrow',
    ask: 'מחר בבוקר בארבע. מה קורה?',
    askTopic: 'driving',
    when: hasFlag('said_the_thought'),
    say: 'מחר אני נוסע. (עצירה) אלא אם אתה אומר לי משהו אחר. בשביל זה ' +
      'אני פה, לא? שמישהו יגיד לי מה שאני לא מצליח להגיד לעצמי.',
    replies: [
      {
        key: 'own',
        text: 'אני לא אגיד לך במקומך. אני כן אגיד לך מה אני רואה: אתה לא ' +
          'במצב לנהוג מחר, ואתה יודע את זה לפניי.',
        technique: 'confrontation',
        topic: 'driving',
      },
      {
        key: 'reflect',
        text: '"מה שאני לא מצליח להגיד לעצמי."',
        technique: 'reflection',
        topic: 'driving',
      },
      {
        key: 'ask',
        text: 'מה היית אומר לנהג אחר שהיה מספר לך בדיוק את מה שסיפרת לי?',
        technique: 'openQuestion',
        topic: 'driving',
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
    text: 'הוא יושב זקוף, הידיים על הברכיים, ועוצר רגע לפני כל תשובה.',
    variants: [
      {
        when: atLeast({ of: 'vital', key: 'alliance' }, 64),
        text: 'העצירות לפני התשובות התקצרו. הוא נשען אחורה בפעם הראשונה.',
      },
      {
        when: atMost({ of: 'vital', key: 'alliance' }, 36),
        text: 'התשובות נהיו קצרות ומדויקות, כמו בטופס. הוא בודק מה אתה רושם.',
      },
    ],
    choices: [
      {
        id: 'li_hub_reflect',
        text: 'אני לא ממהר, ואני לא ממלא פה שום טופס.',
        technique: 'reflection',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'li_hub_validate',
        text: 'אתה שוקל כל מילה. זה הגיוני במצב שלך, וזה גם עייף נורא.',
        technique: 'validation',
        next: { kind: 'node', id: HUB },
      },
      {
        id: 'li_hub_silence',
        text: '(נותן לו רגע)',
        technique: 'silence',
        next: { kind: 'node', id: HUB },
      },
      ...hubChoices,
      {
        id: 'li_hub_end',
        text: '(לסיים את הפגישה ולעבור לסיכום)',
        technique: 'reflection',
        next: { kind: 'endSession' },
      },
    ],
  },
};

export const alwaysAvailable: Choice[] = [
  {
    id: 'li_direct_ask',
    text: 'ליאור, אני שואל את זה כל מי שיושב פה: עלו לך מחשבות על למות?',
    technique: 'validation',
    effects: [{ kind: 'probeIdeation' }],
    next: { kind: 'node', id: 'li_direct' },
  },
];
