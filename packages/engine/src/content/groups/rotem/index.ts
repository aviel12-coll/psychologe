import type { Case } from '../../../engine/types';
import { retro } from './retro';

/**
 * A room with four people in it, and one engine that tracks one.
 *
 * This is the case that looked like it needed new machinery and did not,
 * so the reasoning is worth writing down rather than discovering later.
 *
 * ## Why the four numbers belong to one participant
 *
 * The engine holds one set of vitals and one speaker called `person`. The
 * obvious reading is that a group case therefore needs four of everything,
 * and that reading is wrong, because it is not what a facilitator is
 * actually tracking. In a room where one person is taking all the air, the
 * live question is not the average state of the group. It is whether the
 * one who has gone quiet is still in the conversation, and that is one
 * person's trust, pressure, understanding and guard.
 *
 * So the vitals are Rotem's. Amir is weather: he is loud in the narration,
 * he interrupts, he is not unreasonable, and the player cannot move him
 * directly. `roles.ts` already wrote the stake that way, before there was
 * a case to put under it: if she leaves feeling steamrolled, she will not
 * speak at the next session.
 *
 * The cost of this is honest and worth stating: a facilitator who wrecks
 * the room for everyone else while handling Rotem perfectly gets a good
 * score. If that turns out to matter, the fix is a second set of vitals
 * for the room, not a second engine, and nothing here would have to move.
 *
 * ## What the hour is
 *
 * A retrospective after a launch that went badly. Rotem raised the exact
 * risk six weeks ago, in writing, and was overruled. She has not said so,
 * and she is not going to, because saying it now sounds like gloating and
 * she has decided it is not worth the cost. The meeting is forty minutes
 * from ending on "we need better communication", which is what a room
 * says when the thing it cannot say is in it.
 *
 * `smoothed_over` is the flag, and it is this case's `told_the_rule`:
 * everyone leaves agreeing, the retro produces three action items, and
 * the one person who knew is now certain that knowing is not worth it.
 */
export const rotem: Case = {
  id: 'rotem',
  role: 'facilitator',
  voice: 'f',
  name: { he: 'רותם', en: 'Rotem' },
  age: 31,
  presenting: {
    he: 'העלתה את הסיכון הזה בכתב לפני שישה שבועות, והפסיקה לדבר בישיבות מאז',
    en: 'Raised this exact risk in writing six weeks ago, and has not spoken in a meeting since',
  },
  referral: {
    he: 'רטרו אחרי השקה שנכשלה. ארבעה בחדר. את הישיבה ביקש מנהל הקבוצה.',
    en: 'A retrospective after a failed launch. Four people in the room. The group lead asked for it.',
  },
  topics: ['theLaunch', 'theWarning', 'theRoom'],

  /*
   * `defenses` is 72, and the two above the backfire line are the design.
   *
   * `invite` costs alliance and adds pressure above 70 guard, so the
   * facilitator's first instinct ("Rotem, you've been quiet, what do you
   * think?") is a mistake in front of three colleagues, and it is a
   * mistake that is invisible from the chair. The guard has to come down
   * before the invitation, which is a fact about rooms rather than a rule
   * of this game.
   *
   * `alliance` is 45, below what `surfaceConflict` wants, so naming the
   * disagreement cold also fails. `distress` at 58 is under the line where
   * `commonGround` backfires, so reaching for agreement works at the open:
   * it is the pleasant move, it is available, and it is how the hour gets
   * to its dead end.
   */
  initialVitals: { alliance: 45, distress: 58, insight: 30, defenses: 72 },

  sessions: [
    {
      entryNode: 'g1_open',
      turnBudget: 9,
      briefing: {
        he:
          'רטרו, ארבעים דקות. אמיר מדבר כבר שש דקות. ' +
          'רותם לא אמרה כלום, והיא היחידה בחדר שהזהירה מראש.',
        en:
          'A retro, forty minutes. Amir has been talking for six. ' +
          'Rotem has said nothing, and she is the only one in the room who warned them.',
      },
    },
  ],

  nodes: { ...retro },
};
