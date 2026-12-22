import { hasFlag } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

/** Session 2: the first avoidance he admits to out loud. */
export const session2: Record<string, DialogueNode> = {
  s2_open: {
    id: 's2_open',
    speaker: 'person',
    text: { he: 'אז. שבוע.', en: 'So. A week.' },
    variants: [
      {
        when: hasFlag('ruptured'),
        text: { he: 'חשבתי לבטל, אם להיות כנה. אבל באתי.', en: 'I thought about cancelling, if I\'m honest. But I came.' },
      },
      {
        when: hasFlag('saw_pattern'),
        text: {
          he: 'לא הצלחתי להוריד מהראש את מה שאמרת בסוף. זה הרגיז אותי קצת.',
          en: 'I couldn\'t get what you said at the end out of my head. It annoyed me a little.',
        },
      },
    ],
    choices: [
      {
        id: 's2_open_reflect',
        text: { he: 'באת.', en: 'You came.' },
        technique: 'reflection',
        next: { kind: 'node', id: 's2_mid' },
      },
      {
        id: 's2_open_question',
        text: { he: 'מה היה השבוע?', en: 'What was the week like?' },
        technique: 'openQuestion',
        next: { kind: 'node', id: 's2_mid' },
      },
      {
        id: 's2_open_repair',
        text: { he: 'הרגיז. ספר לי על החלק שהרגיז.', en: 'Annoyed. Tell me about the part that annoyed you.' },
        technique: 'openQuestion',
        topic: 'shame',
        requires: hasFlag('saw_pattern'),
        next: { kind: 'node', id: 's2_mid' },
      },
    ],
  },

  s2_mid: {
    id: 's2_mid',
    speaker: 'person',
    text: {
      he: 'הייתה ישיבה ביום שלישי. לא הלכתי. אמרתי שיש לי רופא שיניים.',
      en: 'There was a meeting on Tuesday. I didn\'t go. I said I had the dentist.',
    },
    choices: [
      {
        id: 's2_mid_question',
        text: { he: 'ומה עשית במקום?', en: 'And what did you do instead?' },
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
        text: {
          he: 'רופא שיניים. ואם אתה לא בטוח שתנצח, אל תשחק.',
          en: 'The dentist. And if you\'re not sure you\'ll win, don\'t play.',
        },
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
        text: { he: 'יום שלישי היה קשה.', en: 'Tuesday was a hard day.' },
        technique: 'validation',
        next: { kind: 'node', id: 's2_surface' },
      },
    ],
  },

  s2_deep: {
    id: 's2_deep',
    speaker: 'person',
    text: {
      he: 'ישבתי באוטו בחניון עד שהישיבה נגמרה. ארבעים דקות. ידעתי בדיוק מה אני עושה.',
      en: 'I sat in my car in the garage until the meeting was over. Forty minutes. I knew exactly what I was doing.',
    },
    choices: [
      {
        id: 's2_deep_silence',
        text: { he: '(שותק)', en: '(stays quiet)' },
        technique: 'silence',
        next: { kind: 'node', id: 's2_cost' },
      },
      {
        id: 's2_deep_reflect',
        text: { he: 'ידעת, ועדיין ישבת שם.', en: 'You knew, and you sat there anyway.' },
        technique: 'reflection',
        next: { kind: 'node', id: 's2_cost' },
      },
    ],
  },

  s2_surface: {
    id: 's2_surface',
    speaker: 'person',
    text: {
      he: 'עבדתי מהבית. היה בסדר. באמת, זה לא סיפור.',
      en: 'I worked from home. It was fine. Really, it\'s not a big deal.',
    },
    choices: [
      {
        id: 's2_surface_accept',
        text: { he: 'בסדר.', en: 'Fine.' },
        technique: 'reflection',
        next: { kind: 'node', id: 's2_close' },
      },
      {
        id: 's2_surface_push',
        text: { he: 'אתה אומר "זה לא סיפור" הרבה.', en: 'You say "it\'s not a big deal" a lot.' },
        technique: 'confrontation',
        next: { kind: 'node', id: 's2_cost' },
      },
    ],
  },

  s2_cost: {
    id: 's2_cost',
    speaker: 'person',
    text: {
      he: 'הם שלחו סיכום. מישהו אחר הציג את הקוד שלי. הוא עשה את זה טוב.',
      en: 'They sent out the notes. Someone else presented my code. He did a good job of it.',
    },
    choices: [
      {
        id: 's2_cost_question',
        text: { he: 'ואיך זה היה לקרוא את זה?', en: 'And what was it like to read that?' },
        technique: 'openQuestion',
        topic: 'work',
        next: { kind: 'node', id: 's2_close' },
      },
      {
        id: 's2_cost_validate',
        text: {
          he: 'לוותר על משהו ואז לראות מישהו אחר מקבל אותו — זה מר.',
          en: 'Giving something up and then watching someone else get it: that is bitter.',
        },
        technique: 'validation',
        topic: 'work',
        next: { kind: 'node', id: 's2_close' },
      },
      {
        id: 's2_cost_silence',
        text: { he: '(נותן לזה מקום)', en: '(gives it room)' },
        technique: 'silence',
        next: { kind: 'node', id: 's2_close' },
      },
    ],
  },

  s2_close: {
    id: 's2_close',
    speaker: 'narration',
    text: {
      he: 'הוא מושך את השרוולים מעל כפות הידיים. השעה כמעט נגמרה.',
      en: 'He pulls his sleeves down over his hands. The hour is nearly up.',
    },
    choices: [
      {
        id: 's2_close_end',
        text: { he: 'נמשיך מכאן בשבוע הבא.', en: 'We\'ll pick this up next week.' },
        technique: 'validation',
        next: { kind: 'endSession' },
      },
      {
        id: 's2_close_name',
        text: {
          he: 'לפני שתלך — שמנו לב לשני דברים שקרו לפני ביקורת. נחזור לזה.',
          en: 'Before you go: that\'s two things now that happened right before a review. We\'ll come back to it.',
        },
        technique: 'psychoeducation',
        effects: [
          {
            kind: 'delayed',
            afterSessions: 1,
            effects: [{ kind: 'vitals', delta: { insight: 4 } }],
            note: { he: 'הוא פתח את הפגישה בלשאול אם אתה זוכר מה אמרת בסוף.', en: 'He opened by asking whether you remembered what you said at the end.' },
          },
        ],
        next: { kind: 'endSession' },
      },
    ],
  },
};
