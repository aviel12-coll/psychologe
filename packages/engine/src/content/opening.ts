/**
 * Every word on the opening frame.
 *
 * ## For whoever owns the Hebrew
 *
 * This file is the whole of it. Change a line here and the opening says
 * something else; there is no string to chase in a component, in a
 * stylesheet or in a test, and no layout code to read first. The design
 * document that argued for this screen (`docs/opening.md`, section 4.4) is
 * explicit that every sentence in it was a proposal and that the Hebrew is
 * the owner's to overrule, the title line included.
 *
 * What is *not* a proposal is the shape, and it is worth knowing before
 * rewriting: one filled primary and one ghost secondary, both naming the
 * same door, so that the screen reads as two ways through one thing rather
 * than as two items on a list. `blind` and `choose` are therefore a pair.
 * If one of them stops mentioning the door, the other should too.
 *
 * ## Why these strings are here rather than in the web app
 *
 * Same argument as `roles.ts` and `crisis.ts` next door: the phone draws
 * this screen too, the third session in this chain is porting it, and two
 * builds disagreeing about the first sentence a player reads is the same
 * class of silent drift as two copies of a phone number. None of this is
 * game logic. No condition is evaluated and no state is read; it is content,
 * which is what this directory is for.
 */

export const OPENING = {
  /**
   * The anticipation device, stated in three words.
   *
   * The whole design rests on the claim that anticipation is built out of
   * withholding rather than out of noise, and this is the sentence that does
   * the withholding: somebody, not someone named; outside, not here yet.
   */
  title: 'מישהו מחכה בחוץ',

  /**
   * The honest frame under it, and honest about both ways in: a player who
   * takes the roster is also told what the shape of the hour is.
   */
  subtitle: 'שש פגישות, או אחת. אתה מגלה מי זה כשהוא נכנס.',

  /** The primary way in: a stranger, drawn. */
  blind: 'פתח את הדלת',

  /** The secondary way in: the roster, one press away and never defended. */
  choose: 'לבחור מי נכנס',

  /**
   * The way back to the roster, from the roster.
   *
   * It names the door rather than the opening, because the door is what the
   * player was looking at and "the opening frame" is not a thing anybody is
   * thinking about.
   */
  backToDoor: '← חזרה לדלת',

  /**
   * Where the other three roles live now.
   *
   * The role grid used to be the first screen, and the argument for keeping
   * every role listed, including the ones with nothing to play, is a good
   * one: a role that was always there and stops saying בהכנה reads as a
   * promise kept. What was wrong was the placement, because three of four
   * disabled is the wrong first fact about a product with eleven authored
   * cases. So the promise is kept and moved one press away, and this is the
   * control that leads to it.
   */
  roles: 'להתאמן בתפקיד אחר',

  /**
   * The disclaimer, which is the same sentence on all three screens that
   * carry it.
   *
   * It was written out at each call site before this; one of them would
   * eventually have been reworded alone. It belongs on the first screen
   * before any choice, it is the quietest type on that screen, and it is not
   * a modal, because a modal is dismissible and is therefore dismissed.
   */
  fiction: 'בדיה. לא כלי הדרכה קליני.',
} as const;
