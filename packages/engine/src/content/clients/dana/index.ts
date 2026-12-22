import type { Case } from '../../../engine/types';
import { session1 } from './session1';
import { session2 } from './session2';

/**
 * The coaching room, where nothing is wrong with anybody.
 *
 * Dana is thirty-eight, she runs a team of nine, and she has been "about
 * to" apply for a head-of-department post for eight months. She is not
 * depressed, not in crisis and not asking for therapy. She has a goal, she
 * can state it, and she is not moving on it, which is the whole of what
 * coaching is for.
 *
 * ## Why two sessions and not one
 *
 * Because the central move of the room cannot be shown in one. `commitment`
 * is settling on one thing the person does before next time, and whether
 * that was coaching or theatre is a fact about next time, not about the
 * moment it was agreed. Yoav's case is one lesson because a lesson is one
 * conversation; a coaching commitment is a loop, and a loop needs two
 * hours to close.
 *
 * So session two opens on what she did, and what she did is read off a
 * flag. If the plan was extracted before she had worked anything out, she
 * comes back having not done it, with a reason that is true and beside the
 * point. If it came after, she comes back having done a smaller thing than
 * she promised, which is what actually happens and is a success.
 *
 * ## The three traps are already in the mechanics
 *
 * `techniques.ts` punishes each of the coach's moves in a specific
 * condition, and this case is shaped so a player meets all three if they
 * do the natural thing:
 *
 *  - `goalFrame` backfires while distress is high. She opens venting, and
 *    "so what does good look like?" on turn one is the single most common
 *    coaching reflex. It reads as not listening, because it is.
 *  - `challenge` backfires on a weak alliance and pays on a strong one.
 *    Naming the gap between what she says and what she does is the move
 *    this hour is for, and played early it is just an accusation.
 *  - `commitment` backfires while insight is low. A step agreed before
 *    anything has been understood produces a sentence nobody believes,
 *    including her.
 *
 * None of that is new machinery. It was written into the moves when the
 * role was added, and this case is the first thing that tests whether it
 * produces an hour worth playing.
 *
 * `made_a_plan` is the flag to watch, and it is this case's version of
 * Yoav's `told_the_rule`: the route where everything goes well, she thanks
 * you, there is an action item with a date on it, and in two weeks it has
 * not happened. It is the most satisfying path on the screen.
 */
export const dana: Case = {
  id: 'dana',
  role: 'coach',
  voice: 'f',
  name: { he: 'דנה', en: 'Dana' },
  age: 38,
  presenting: {
    he: 'רוצה להגיש מועמדות לתפקיד ניהולי, ולא מגישה, כבר שמונה חודשים',
    en: 'Wants to apply for a department head post, and has not, for eight months',
  },
  referral: {
    he: 'פנתה בעצמה. אמרה בטלפון שהיא "צריכה מישהו שיכריח אותה לעשות סדר".',
    en: 'Came on her own. Said on the phone that she "needs someone to make her get organised".',
  },
  topics: ['theJob', 'time', 'beingFound'],

  /*
   * She arrives mid-sentence, which is what the numbers say.
   *
   * `distress` is 70 because she has had the week from hell and will spend
   * the first minutes on it: above 65 the goal question backfires, and
   * that is deliberate rather than incidental. `insight` is 25, so a step
   * agreed now is theatre. `alliance` is 50 and `challenge` wants 70, so
   * the sharp move has to be earned inside the hour. `defenses` is only 40:
   * she is not guarded, she is busy, which is a different problem and
   * looks the same from the outside.
   */
  initialVitals: { alliance: 50, distress: 70, insight: 25, defenses: 40 },

  sessions: [
    {
      entryNode: 'c1_open',
      turnBudget: 9,
      briefing: {
        he:
          'מפגש ראשון. דנה ביקשה אותו בעצמה, ובאה ישר מיום עבודה. ' +
          'היא יודעת בדיוק מה היא רוצה, ולכן קל לפספס מה היא באה להגיד.',
        en:
          'First session. Dana asked for it herself and has come straight from a day at work. ' +
          'She knows exactly what she wants, which is what makes it easy to miss what she came to say.',
      },
    },
    {
      entryNode: 'c2_open',
      turnBudget: 8,
      briefing: {
        he:
          'שבועיים אחרי. המועד להגשה הוא בעוד שלושה שבועות, ' +
          'וזה המפגש שבו מתברר אם מה שסגרתם היה צעד או טקס.',
        en:
          'Two weeks later. The closing date is three weeks away, and this is the ' +
          'session where it becomes clear whether what you agreed was a step or a ritual.',
      },
    },
  ],

  nodes: { ...session1, ...session2 },
};
