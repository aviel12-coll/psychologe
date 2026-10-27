import { hasFlag } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

/** Session 2 — the first avoidance he admits to out loud. */
export const session2: Record<string, DialogueNode> = {
  s2_open: {
    id: 's2_open',
    speaker: 'patient',
    text: 'אז. שבוע.',
    variants: [
      {
        when: hasFlag('ruptured'),
        text: 'חשבתי לבטל, אם להיות כנה. אבל באתי.',
      },
      {
        when: hasFlag('saw_pattern'),
        text: 'לא הצלחתי להוריד מהראש את מה שאמרת בסוף. זה הרגיז אותי קצת.',
      },
    ],
    choices: [
      {
        id: 's2_open_reflect',
        text: 'באת.',
        technique: 'reflection',
        next: { kind: 'node', id: 's2_mid' },
      },
      {
        id: 's2_open_question',
        text: 'מה היה השבוע?',
        technique: 'openQuestion',
        next: { kind: 'node', id: 's2_mid' },
      },
      {
        id: 's2_open_repair',
        text: 'הרגיז. ספר לי על החלק שהרגיז.',
        technique: 'openQuestion',
        topic: 'shame',
        requires: hasFlag('saw_pattern'),
        next: { kind: 'node', id: 's2_mid' },
      },
    ],
  },

  s2_mid: {
    id: 's2_mid',
    speaker: 'patient',
    text: 'הייתה ישיבה ביום שלישי. לא הלכתי. אמרתי שיש לי רופא שיניים.',
    choices: [
      {
        id: 's2_mid_question',
        text: 'ומה עשית במקום?',
        technique: 'openQuestion',
        topic: 'work',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 55,
          atLeast: 's2_deep',
          below: 's2_surface',
        },
      },
      {
        id: 's2_mid_confront',
        text: 'רופא שיניים. ואם אתה לא בטוח שתנצח, אל תשחק.',
        technique: 'confrontation',
        topic: 'father',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 60,
          atLeast: 's2_deep',
          below: 's2_surface',
        },
      },
      {
        id: 's2_mid_validate',
        text: 'יום שלישי היה קשה.',
        technique: 'validation',
        next: { kind: 'node', id: 's2_surface' },
      },
    ],
  },

  s2_deep: {
    id: 's2_deep',
    speaker: 'patient',
    text: 'ישבתי באוטו בחניון עד שהישיבה נגמרה. ארבעים דקות. ידעתי בדיוק מה אני עושה.',
    choices: [
      {
        id: 's2_deep_silence',
        text: '(שותק)',
        technique: 'silence',
        next: { kind: 'node', id: 's2_cost' },
      },
      {
        id: 's2_deep_reflect',
        text: 'ידעת, ועדיין ישבת שם.',
        technique: 'reflection',
        next: { kind: 'node', id: 's2_cost' },
      },
    ],
  },

  s2_surface: {
    id: 's2_surface',
    speaker: 'patient',
    text: 'עבדתי מהבית. היה בסדר. באמת, זה לא סיפור.',
    choices: [
      {
        id: 's2_surface_accept',
        text: 'בסדר.',
        technique: 'reflection',
        next: { kind: 'node', id: 's2_close' },
      },
      {
        id: 's2_surface_push',
        text: 'אתה אומר "זה לא סיפור" הרבה.',
        technique: 'confrontation',
        next: { kind: 'node', id: 's2_cost' },
      },
    ],
  },

  s2_cost: {
    id: 's2_cost',
    speaker: 'patient',
    text: 'הם שלחו סיכום. מישהו אחר הציג את הקוד שלי. הוא עשה את זה טוב.',
    choices: [
      {
        id: 's2_cost_question',
        text: 'ואיך זה היה לקרוא את זה?',
        technique: 'openQuestion',
        topic: 'work',
        next: { kind: 'node', id: 's2_close' },
      },
      {
        id: 's2_cost_validate',
        text: 'לוותר על משהו ואז לראות מישהו אחר מקבל אותו — זה מר.',
        technique: 'validation',
        topic: 'work',
        next: { kind: 'node', id: 's2_close' },
      },
      {
        id: 's2_cost_silence',
        text: '(נותן לזה מקום)',
        technique: 'silence',
        next: { kind: 'node', id: 's2_close' },
      },
    ],
  },

  s2_close: {
    id: 's2_close',
    speaker: 'narration',
    text: 'הוא מושך את השרוולים מעל כפות הידיים. השעה כמעט נגמרה.',
    choices: [
      {
        id: 's2_close_end',
        text: 'נמשיך מכאן בשבוע הבא.',
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 's2_close_name',
        text: 'לפני שתלך — שמנו לב לשני דברים שקרו לפני ביקורת. נחזור לזה.',
        technique: 'psychoeducation',
        effects: [
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 4 } }],
            note: 'הוא פתח את הפגישה בלשאול אם אתה זוכר מה אמרת בסוף.',
          },
        ],
        next: { kind: 'endSession' },
      },
    ],
  },
};
