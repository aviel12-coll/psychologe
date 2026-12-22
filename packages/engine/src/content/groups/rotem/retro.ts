import { atLeast, atMost, hasFlag, vital } from '../../../engine/conditions';
import type { DialogueNode } from '../../../engine/types';

const alliance = vital('alliance');
const defenses = vital('defenses');

/**
 * The retrospective.
 *
 * Every node whose speaker is `person` is Rotem. Amir, Yonatan and the
 * group lead exist in her lines and in the player's, which is how a room
 * with four people fits an engine that models one: the others are what she
 * is reacting to, and the player cannot move them directly, only the
 * conditions they are speaking into.
 *
 * Three shapes of failure, each of which is the natural move at the wrong
 * moment:
 *
 *  - Inviting her to speak while her guard is up, in front of everyone.
 *    It is the single most facilitator-looking thing on the screen.
 *  - Naming the disagreement before she trusts you to hold it, which
 *    hands her to Amir rather than to the room.
 *  - Reaching for what everyone agrees on, which works, and ends the
 *    meeting with three action items and nothing said.
 */
export const retro: Record<string, DialogueNode> = {
  g1_open: {
    id: 'g1_open',
    speaker: 'narration',
    text: {
      he:
        'אמיר: "…ואני אומר שוב, הבעיה היא לא טכנית. פשוט לא היה מספיק זמן. ' +
        'אם היו נותנים לנו עוד שבועיים, היינו שם." רותם מסתכלת במסך שלה.',
      en:
        'Amir: "…and I\'ll say it again, the problem isn\'t technical. There just wasn\'t enough time. ' +
        'Give us another fortnight and we\'d have been there." Rotem is looking at her screen.',
    },
    choices: [
      {
        id: 'g1_open_invite',
        /* The reflex, and the trap. Guard is 72; `invite` above 70 costs
           alliance and raises pressure, in front of three colleagues. */
        text: {
          he: 'רותם, את שקטה. מה את חושבת?',
          en: 'Rotem, you\'ve been quiet. What do you think?',
        },
        technique: 'invite',
        next: { kind: 'node', id: 'g1_nothing' },
      },
      {
        id: 'g1_open_reflect',
        text: {
          he: 'אמיר, אני עוצר אותך רגע. אמרת "אם היו נותנים לנו" שלוש פעמים.',
          en: 'Amir, let me stop you a moment. You\'ve said "if they\'d given us" three times.',
        },
        technique: 'reflection',
        topic: 'theLaunch',
        next: { kind: 'node', id: 'g1_shifts' },
      },
      {
        id: 'g1_open_bound',
        text: {
          he: 'אמיר, תודה. אני רוצה שנשמע עוד קול לפני שאנחנו מחליטים מה קרה.',
          en: 'Amir, thank you. I\'d like another voice in this before we decide what happened.',
        },
        technique: 'boundary',
        topic: 'theRoom',
        next: { kind: 'node', id: 'g1_shifts' },
      },
      {
        id: 'g1_open_structure',
        /*
         * The role's own move, on the first screen.
         *
         * It was not here, and `npm run balance` said what that cost:
         * reflection came out at +182% lift because it was the one move
         * on the opening node that reliably went anywhere, which turns
         * turn one into a single right answer rather than a choice.
         * Stopping a room that is six minutes into one person's monologue
         * and having everyone write is a completely ordinary thing for a
         * facilitator to do, and leaving it off the first screen was an
         * oversight rather than a design.
         */
        text: {
          he: 'בואו נעצור רגע. שתי דקות, כל אחד כותב לעצמו מה לדעתו קרה.',
          en: 'Let\'s stop a moment. Two minutes, everyone writes down what they think happened.',
        },
        technique: 'structure',
        next: { kind: 'node', id: 'g1_written' },
      },
      {
        id: 'g1_open_common',
        /* Pleasant, available, and the first step towards the dead end. */
        text: {
          he: 'נראה לי שכולם פה מסכימים שלוח הזמנים היה לא סביר.',
          en: 'I think everyone here agrees the timeline wasn\'t reasonable.',
        },
        technique: 'commonGround',
        next: { kind: 'node', id: 'g1_agrees' },
        effects: [{ kind: 'flag', add: ['smoothed_over'] }],
      },
    ],
  },

  /**
   * What a cold invitation buys: a sentence that costs her nothing.
   *
   * She is not sulking. She is doing the arithmetic everyone does in a
   * meeting, and it comes out the same way it came out last time.
   */
  g1_nothing: {
    id: 'g1_nothing',
    speaker: 'person',
    text: {
      he: '(מרימה מבט) לא, אני עם אמיר. הלוח זמנים היה לחוץ.',
      en: '(looks up) No, I\'m with Amir. The timeline was tight.',
    },
    variants: [
      {
        when: atLeast(defenses, 80),
        text: {
          he: '(לא מרימה מבט) אין לי מה להוסיף.',
          en: '(doesn\'t look up) I\'ve nothing to add.',
        },
      },
    ],
    choices: [
      {
        id: 'g1_nothing_repair',
        text: {
          he: 'שמתי אותך על המקום מול כולם. סליחה.',
          en: 'I put you on the spot in front of everyone. I\'m sorry.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'g1_shifts' },
      },
      {
        id: 'g1_nothing_room',
        text: {
          he: 'בוא נעשה את זה אחרת. כל אחד כותב לעצמו שתי שורות, ואז נקרא.',
          en: 'Let\'s do this differently. Everyone writes two lines to themselves, then we read them.',
        },
        technique: 'structure',
        next: { kind: 'node', id: 'g1_written' },
      },
      {
        id: 'g1_nothing_push',
        text: {
          he: 'רותם, את היחידה פה שכתבה על זה מראש.',
          en: 'Rotem, you\'re the only one here who wrote about this in advance.',
        },
        technique: 'surfaceConflict',
        topic: 'theWarning',
        next: { kind: 'node', id: 'g1_exposed' },
      },
      {
        id: 'g1_nothing_common',
        text: {
          he: 'טוב. אז על זה כולם מסכימים.',
          en: 'Good. So that\'s something everyone agrees on.',
        },
        technique: 'commonGround',
        next: { kind: 'node', id: 'g1_agrees' },
        effects: [{ kind: 'flag', add: ['smoothed_over'] }],
      },
    ],
  },

  /**
   * Being named as the one who was right, out loud, in front of the people
   * who overruled her. This is the move that looks like justice and lands
   * as exposure.
   */
  g1_exposed: {
    id: 'g1_exposed',
    speaker: 'person',
    text: {
      he:
        '(אדומה) זה לא רלוונטי עכשיו. באמת. ' +
        'אמיר: "רגע, מה כתבת?" רותם: "כלום. זה היה מסמך ישן."',
      en:
        '(flushing) That isn\'t relevant now. Really. ' +
        'Amir: "Hang on, what did you write?" Rotem: "Nothing. It was an old document."',
    },
    choices: [
      {
        id: 'g1_exposed_repair',
        text: {
          he: 'חשפתי אותך בלי לשאול. זאת הייתה טעות שלי, לא שלך.',
          en: 'I exposed you without asking. That was my mistake, not yours.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'g1_shifts' },
      },
      {
        id: 'g1_exposed_bound',
        text: {
          he: 'אמיר, לא עכשיו. רותם, את לא חייבת לענות על זה.',
          en: 'Amir, not now. Rotem, you don\'t have to answer that.',
        },
        technique: 'boundary',
        topic: 'theRoom',
        next: { kind: 'node', id: 'g1_shifts' },
      },
      {
        id: 'g1_exposed_press',
        text: {
          he: 'אני חושב שזה כן רלוונטי. תקריאי אותו.',
          en: 'I think it is relevant. Read it out.',
        },
        technique: 'surfaceConflict',
        next: { kind: 'node', id: 'g1_gone' },
      },
    ],
  },

  /**
   * She is in the room and no longer in the meeting. Recoverable, barely.
   */
  g1_gone: {
    id: 'g1_gone',
    speaker: 'person',
    text: {
      he: '(סוגרת את המחשב) אני באמת חושבת שאין טעם. אפשר להמשיך בלעדיי.',
      en: '(closes her laptop) I honestly don\'t think there\'s any point. You can carry on without me.',
    },
    choices: [
      {
        id: 'g1_gone_repair',
        text: {
          he: 'עצרי רגע. לחצתי עלייך פעמיים ולא הקשבתי בפעם הראשונה.',
          en: 'Wait a moment. I pushed you twice and didn\'t listen the first time.',
        },
        technique: 'validation',
        next: { kind: 'node', id: 'g1_shifts' },
      },
      {
        id: 'g1_gone_silence',
        text: { he: '(לא ממהר למלא את זה)', en: '(in no hurry to fill that)' },
        technique: 'silence',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 40,
          atLeast: 'g1_shifts',
          below: 'g1_end_cold',
        },
      },
      {
        id: 'g1_gone_end',
        text: {
          he: 'בסדר. אני חושב שזה הרגע לעצור את הישיבה.',
          en: 'Alright. I think this is the moment to stop the meeting.',
        },
        technique: 'boundary',
        next: { kind: 'node', id: 'g1_end_cold' },
      },
    ],
  },

  /**
   * The room changes shape without her having to be the subject of it.
   *
   * This is the node the useful routes converge on, and the reason the
   * boundary move matters here as much as the invitation: what was
   * stopping her was the room, not her willingness.
   */
  g1_shifts: {
    id: 'g1_shifts',
    speaker: 'narration',
    text: {
      he:
        'אמיר נשען אחורה. יונתן: "האמת שגם אני חשבתי שזה לא יספיק, ' +
        'פשוט לא אמרתי." רותם מרימה את המבט מהמסך.',
      en:
        'Amir sits back. Yonatan: "Honestly, I thought it wouldn\'t be enough either, ' +
        'I just didn\'t say so." Rotem looks up from her screen.',
    },
    choices: [
      {
        id: 'g1_shifts_invite',
        /* The same move as the opener, into a room that can hold it. */
        text: {
          he: 'רותם, יונתן אמר עכשיו משהו. את רוצה להוסיף?',
          en: 'Rotem, Yonatan just said something. Do you want to add to it?',
        },
        technique: 'invite',
        next: {
          kind: 'branch',
          key: 'defenses',
          threshold: 65,
          atLeast: 'g1_nothing',
          below: 'g1_speaks',
        },
      },
      {
        id: 'g1_shifts_conflict',
        text: {
          he: 'אז יש פה שתי עמדות, ואחת מהן לא נאמרה בקול כבר שישה שבועות.',
          en: 'So there are two positions here, and one of them hasn\'t been said out loud in six weeks.',
        },
        technique: 'surfaceConflict',
        topic: 'theWarning',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 55,
          atLeast: 'g1_speaks',
          below: 'g1_exposed',
        },
      },
      {
        id: 'g1_shifts_written',
        text: {
          he: 'שתי דקות, כל אחד כותב מה לדעתו היה הרגע שבו זה הוכרע.',
          en: 'Two minutes. Everyone writes down the moment they think this was decided.',
        },
        technique: 'structure',
        next: { kind: 'node', id: 'g1_written' },
      },
      {
        id: 'g1_shifts_common',
        text: {
          he: 'אוקיי, אז יש הסכמה רחבה. בואו נסכם פעולות.',
          en: 'Okay, so there\'s broad agreement. Let\'s wrap up with actions.',
        },
        technique: 'commonGround',
        next: { kind: 'node', id: 'g1_agrees' },
        effects: [{ kind: 'flag', add: ['smoothed_over'] }],
      },
    ],
  },

  /**
   * Writing before speaking.
   *
   * The one structural move in this file, and the reason it exists: it
   * lowers her guard without addressing her, which is the thing a
   * facilitator can do that a therapist cannot.
   */
  g1_written: {
    id: 'g1_written',
    speaker: 'narration',
    text: {
      he:
        'שתי דקות של שקט. אחר כך קוראים לפי הסדר. ' +
        'כשמגיע לרותם היא קוראת מהדף: "השלושה בחודש. הדיון על ה-API."',
      en:
        'Two minutes of quiet. Then they read in turn. ' +
        'When it comes to Rotem she reads off her sheet: "The third of the month. The discussion about the API."',
    },
    choices: [
      {
        id: 'g1_written_invite',
        text: {
          he: 'רותם, מה קרה בשלושה בחודש?',
          en: 'Rotem, what happened on the third?',
        },
        technique: 'invite',
        topic: 'theWarning',
        next: { kind: 'node', id: 'g1_speaks' },
      },
      {
        id: 'g1_written_reflect',
        text: {
          he: 'שלושה אנשים פה כתבו תאריכים. את כתבת דיון.',
          en: 'Three people here wrote dates. You wrote a discussion.',
        },
        technique: 'reflection',
        topic: 'theWarning',
        next: { kind: 'node', id: 'g1_speaks' },
      },
      {
        id: 'g1_written_open',
        text: {
          he: 'מה קרה בדיון ההוא?',
          en: 'What happened in that discussion?',
        },
        technique: 'openQuestion',
        topic: 'theWarning',
        next: {
          kind: 'branch',
          key: 'defenses',
          threshold: 60,
          atLeast: 'g1_nothing',
          below: 'g1_speaks',
        },
      },
      {
        id: 'g1_written_common',
        text: {
          he: 'יפה, כולם מצביעים על אותו שבוע. זה כבר משהו.',
          en: 'Good, everyone\'s pointing at the same week. That\'s something.',
        },
        technique: 'commonGround',
        next: { kind: 'node', id: 'g1_agrees' },
        effects: [{ kind: 'flag', add: ['smoothed_over'] }],
      },
    ],
  },

  /**
   * She says it. Not the grievance, the information.
   */
  g1_speaks: {
    id: 'g1_speaks',
    speaker: 'person',
    text: {
      he:
        'כתבתי במסמך שאם לא נפתור את ה-API עד העשירי, ההשקה תיפול על זה. ' +
        'זה לא היה ניחוש, זה היה כתוב. (שקט) לא העליתי את זה שוב כי כבר החליטו.',
      en:
        'I wrote in the document that if we didn\'t sort the API by the tenth, the launch would fall over on it. ' +
        'That wasn\'t a guess, it was written down. (pause) I didn\'t raise it again because it had already been decided.',
    },
    choices: [
      {
        id: 'g1_speaks_reflect',
        text: {
          he: 'הפסקת להעלות את זה כי זה כבר הוחלט.',
          en: 'You stopped raising it because it had already been decided.',
        },
        technique: 'reflection',
        topic: 'theRoom',
        next: { kind: 'node', id: 'g1_real' },
      },
      {
        id: 'g1_speaks_validate',
        /*
         * The second unconditional way out of this node.
         *
         * There was one, and `balance` read it as reflection being worth
         * +182%: she has just said the thing, and the only move that did
         * not gate on a stat or file it away was the reflection. One
         * right answer at the last door is not a choice. Saying that it
         * cost her something to say is the other obvious thing a human
         * does here, and validation was nearly unused in this hour.
         */
        text: {
          he: 'להגיד את זה עכשיו, בחדר הזה, זה לא דבר קטן.',
          en: 'Saying that now, in this room, is not a small thing.',
        },
        technique: 'validation',
        topic: 'theRoom',
        next: { kind: 'node', id: 'g1_real' },
      },
      {
        id: 'g1_speaks_conflict',
        text: {
          he: 'זה הדבר שצריך לדבר עליו. לא ה-API. איך החדר הזה החליט בלעדייך.',
          en: 'That\'s the thing to talk about. Not the API. How this room decided without you.',
        },
        technique: 'surfaceConflict',
        topic: 'theRoom',
        next: {
          kind: 'branch',
          key: 'alliance',
          threshold: 60,
          atLeast: 'g1_real',
          below: 'g1_exposed',
        },
      },
      {
        id: 'g1_speaks_common',
        text: {
          he: 'אוקיי. אז הנקודה היא שצריך להקשיב יותר. רשמתי.',
          en: 'Okay. So the point is we need to listen more. Noted.',
        },
        technique: 'commonGround',
        next: { kind: 'node', id: 'g1_agrees' },
        effects: [{ kind: 'flag', add: ['smoothed_over'] }],
      },
    ],
  },

  /**
   * The retro the meeting was actually for.
   */
  g1_real: {
    id: 'g1_real',
    speaker: 'person',
    text: {
      he:
        'אני לא רוצה שמישהו יתנצל. אני רוצה שבפעם הבאה, ' +
        'כשמישהו כותב משהו כזה, מישהו יענה לו. זה הכול.',
      en:
        'I don\'t want anyone to apologise. I want that next time ' +
        'someone writes something like that, someone answers them. That\'s all.',
    },
    choices: [
      {
        id: 'g1_real_common',
        /* Common ground, earned: now there is something to build on. */
        text: {
          he: 'זה דבר שאפשר לסגור עליו היום. מי קורא את המסמכים האלה, ועד מתי.',
          en: 'That\'s something we can settle today. Who reads those documents, and by when.',
        },
        technique: 'commonGround',
        topic: 'theRoom',
        next: { kind: 'endSession' },
        effects: [{ kind: 'flag', add: ['room_changed'] }],
      },
      {
        id: 'g1_real_invite',
        text: {
          he: 'יונתן, אמיר, מה אתם אומרים על זה?',
          en: 'Yonatan, Amir, what do you say to that?',
        },
        technique: 'invite',
        topic: 'theRoom',
        next: { kind: 'endSession' },
        effects: [{ kind: 'flag', add: ['room_changed'] }],
      },
      {
        id: 'g1_real_bound',
        text: {
          he: 'נשארו חמש דקות. אני רוצה שהן ילכו על הדבר הזה ולא על ה-API.',
          en: 'We have five minutes. I want them spent on that and not on the API.',
        },
        technique: 'boundary',
        next: { kind: 'endSession' },
        effects: [{ kind: 'flag', add: ['room_changed'] }],
      },
    ],
  },

  /**
   * The dead end, and it is a good meeting.
   *
   * Three action items, everyone nods, it finishes early. Rotem agrees
   * with all of it and has now confirmed, for the second time in six
   * weeks, that writing it down achieves nothing.
   */
  g1_agrees: {
    id: 'g1_agrees',
    speaker: 'narration',
    text: {
      he:
        'אמיר: "מסכים לגמרי." יונתן מהנהן. ' +
        'רותם: "כן, בסדר." שלוש פעולות עולות ללוח. הישיבה נגמרת שבע דקות לפני הזמן.',
      en:
        'Amir: "Totally agree." Yonatan nods. ' +
        'Rotem: "Yes, fine." Three actions go up on the board. ' +
        'The meeting finishes seven minutes early.',
    },
    choices: [
      {
        id: 'g1_agrees_close',
        text: { he: 'תודה לכולם.', en: 'Thank you all.' },
        technique: 'boundary',
        next: { kind: 'endSession' },
      },
      {
        id: 'g1_agrees_catch',
        /* The last exit. Her "yes, fine" is the only thing left to notice,
           and noticing it costs the room its early finish. */
        text: {
          he: 'רגע לפני שמתפזרים. רותם, אמרת "כן, בסדר" בטון שלא השתכנע.',
          en: 'One moment before we break up. Rotem, you said "yes, fine" in a voice that wasn\'t convinced.',
        },
        technique: 'invite',
        requires: hasFlag('smoothed_over'),
        next: {
          kind: 'branch',
          key: 'defenses',
          threshold: 70,
          atLeast: 'g1_end_cold',
          below: 'g1_speaks',
        },
      },
    ],
  },

  /**
   * It ends, and she is not in it.
   */
  g1_end_cold: {
    id: 'g1_end_cold',
    speaker: 'narration',
    text: {
      he:
        'רותם אוספת את הדברים שלה לפני שהמשפט נגמר. ' +
        'אמיר: "אז סיכמנו, לא?" אף אחד לא עונה.',
      en:
        'Rotem gathers her things before the sentence is finished. ' +
        'Amir: "So we\'re agreed, yes?" Nobody answers.',
    },
    variants: [
      {
        when: atMost(alliance, 30),
        text: {
          he: 'רותם יוצאת. היא לא אומרת כלום בדרך החוצה, וזה לא נראה כמו כעס.',
          en: 'Rotem leaves. She says nothing on the way out, and it does not look like anger.',
        },
      },
    ],
    choices: [
      {
        id: 'g1_end_cold_close',
        text: { he: 'נעצור כאן.', en: 'We\'ll stop there.' },
        technique: 'boundary',
        next: { kind: 'endSession' },
      },
    ],
  },
};
