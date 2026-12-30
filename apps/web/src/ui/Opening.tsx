import { useEffect, useRef, useState } from 'react';
import { characterFor } from '@therapy-sim/design';
import {
  OPENING,
  appointmentLine,
  blindIntake,
  isAssessment,
  postureFor,
  startSessionLabel,
} from '@therapy-sim/engine';
import type { PatientCase, RoleDefinition } from '@therapy-sim/engine';
import { Button } from './Button';
import { Chair, Figure } from './Figure';
import { Presence } from './Presence';

/**
 * The first screen: a room with an empty chair in it.
 *
 * The argument for every number and every beat below is in
 * `docs/opening.md`; this is the build of it. The short version is that the
 * brief asked for an opening that feels like a game and for one that feels
 * like Calm, and those read as opposites only if you assume a game's
 * anticipation is made of noise. It is made of withholding, and this game
 * already owns the strongest withholding device available to it: the blind
 * intake means a stranger can be behind the door and the player told
 * nothing. So calm governs amplitude (nothing travels more than eight
 * pixels, nothing is loud, nothing loops) and the game governs structure
 * (one subject, four beats in order, one irreversible event).
 *
 * WHAT THE PLAYER SEES
 *
 * The room, then the words, then the two ways in, then the disclaimer: four
 * beats inside a second, and then the screen is completely still. Pressing
 * the filled button draws a patient and opens the door on this same frame.
 * Pressing the ghost one goes to the roster, and choosing there comes back
 * to this frame and opens the same door.
 *
 * ## The chair does not move, and here is how
 *
 * This is the thing the design document says is most likely to go wrong, and
 * it has two halves, which fail for different reasons.
 *
 * *No remount.* The door is a change of props on this component and never a
 * navigation. `<Chair>` is rendered with the same props on both sides of it,
 * in the same position in the same element, so React never unmounts it: the
 * chair the player is looking at after the door is literally the same DOM
 * node, and no amount of re-layout can move a node that nothing re-created.
 * The remount into `Session` still happens, but it happens later, on a
 * second deliberate press, when the whole screen changes and nobody is
 * watching the chair. The hazard was removed rather than survived; aligning
 * two React trees to the pixel across a remount would have been the other
 * answer and it is the one that breaks silently when a padding changes.
 *
 * *No reflow.* Everything the door adds is out of flow: the light, the
 * floor and the contact shade are absolutely positioned, and the arriving
 * figure is a second SVG inside the seat box, which has a fixed aspect
 * ratio. The two regions whose *content* changes, the words and the ways in,
 * are grid stacks: both states are in the DOM at once, in one cell, so each
 * region's height is the taller of the two in both states and does not
 * change when they swap. That is also what makes the crossfade possible,
 * and it is why the outgoing block is hidden with `visibility` rather than
 * unmounted: `visibility: hidden` keeps the box, which is the point, while
 * still taking the element out of the tab order and the accessibility tree.
 *
 * ## Nothing loops
 *
 * There is no idle animation, no breathing gradient, no drift and no cursor
 * parallax anywhere in this component or in the rules it uses, and that is
 * the single rule the whole design rests on. A reviewer can check it by
 * watching the screen stay still. An ambient loop is the product in a
 * meditation app; here it would be a thing the player watches instead of
 * looking through, five minutes before somebody in distress says something
 * hard.
 */

/** Who has arrived, once the door has been opened on somebody. */
export type Arrival = {
  patientCase: PatientCase;
  role: RoleDefinition;
};

/**
 * Which sequence is running, if any.
 *
 * `still` is not "finished"; it is the composed frame with no animation on
 * it at all, and it is what a skipped entrance, a finished entrance and a
 * reduced-motion entrance all arrive at. Every state this component can be
 * in is reachable with no animation, which is the house rule for motion in
 * this app and the test the reduced-motion version has to pass: a state that
 * only exists partway through a keyframe is a bug.
 */
type Play = 'entrance' | 'door' | 'still';

/*
 * When each sequence is over, in milliseconds.
 *
 * These mirror the delays and durations in `styles.css` and exist for one
 * reason: to take the `animation` property off the frame once there is
 * nothing left to animate, so that a later re-render cannot restart a
 * keyframe. They are not what makes the timing; the stylesheet is. If a beat
 * moves there and not here, the only consequence is that the attribute flips
 * late, which is why this duplication is tolerable and a shared constant
 * injected into CSS would not be worth the machinery.
 */
const ENTRANCE_MS = 1000;
const DOOR_MS = 760;

export function Opening({
  arrival,
  entrance,
  onBlind,
  onChoose,
  onRoles,
  onEnter,
}: {
  /** Null until the door has been opened on somebody. */
  arrival: Arrival | null;
  /**
   * Whether to play the entrance.
   *
   * False when the player has already been here in this page load: the
   * sequence is pleasant once and an obstacle on the fortieth time, and the
   * way back out of a run lands here. Skippability covers the first time;
   * this covers every time after it.
   */
  entrance: boolean;
  /** Draw a stranger and open the door on them. */
  onBlind: () => void;
  /** Go to the roster, which is the same door with the names showing. */
  onChoose: () => void;
  /** The other three roles, which are still listed and still in preparation. */
  onRoles: () => void;
  /** Leave the frame and begin the hour. */
  onEnter: () => void;
}) {
  const [play, setPlay] = useState<Play>(entrance ? 'entrance' : 'still');
  const started = useRef<HTMLDivElement>(null);

  // The door is a prop arriving, not an event, so that the frame cannot get
  // into a state where somebody is in the chair and the light is shut.
  useEffect(() => {
    if (arrival) setPlay('door');
  }, [arrival]);

  /*
   * Move the focus to the way in, since the button that was under it is gone.
   *
   * `preventScroll`, and that is not belt and braces: without it the browser
   * scrolls the newly focused button into view, and because the frame is
   * taller than the viewport it scrolls the whole composition away at exactly
   * the moment the door is opening. Caught by looking at it. The button is
   * already on screen; there is nothing to scroll to.
   *
   * Through the wrapper rather than through a ref on `Button`, which does not
   * forward one, and `autoFocus` is not an option for the same reason it
   * caused the bug: it has no way to ask for no scroll.
   */
  useEffect(() => {
    if (!arrival) return;
    started.current?.querySelector('button')?.focus({ preventScroll: true });
  }, [arrival]);

  /*
   * Skippable from the first frame.
   *
   * Any pointer down, Enter or Space during a sequence ends it and leaves
   * every element in its final state, which costs nothing because the final
   * state is a state the frame can be in anyway. A motion of about a second
   * is only defensible if it can be cut short.
   *
   * `pointerdown` and not `click`: the skip has to land on the press rather
   * than on the release, and a player who presses one of the two buttons
   * gets the skip and the press, in that order, which is the right order.
   */
  useEffect(() => {
    if (play === 'still') return;

    const done = () => setPlay('still');
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') done();
    };
    const timer = window.setTimeout(done, play === 'door' ? DOOR_MS : ENTRANCE_MS);

    window.addEventListener('pointerdown', done);
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', done);
      window.removeEventListener('keydown', onKey);
    };
  }, [play]);

  const intake = arrival ? blindIntake(arrival.patientCase) : null;
  const drawn = intake ? characterFor(intake.caseId) : null;

  return (
    <section className="room" data-play={play}>
      {/*
        The door, which is light rather than a drawn door.

        There is no door in the art and adding one would mean a second asset
        in a different idiom from `figure.ts`, plus a swinging rectangle in
        SVG, which is a three-dimensional effect with no perspective to hold
        it up. Light costs one gradient, and it is the only depth technique
        that works in both colour schemes: `room`, the default theme, emits
        `--card-shadow: none`, so a design built on shadow would have no
        depth at all in the theme most players see.

        `open` is the still state the widening resolves to, and it is on the
        element from the first frame of the door rather than being added at
        the end, so a skip mid-widen lands on exactly the same width.
      */}
      <div className={'room-light' + (arrival ? ' open' : '')} />
      <div className="room-floor" />

      {/*
        The seat. One box, two drawings, one viewBox: the chair and whoever
        arrives in it are registered to each other by construction rather
        than by two sets of coordinates agreeing.
      */}
      <div className="room-seat">
        <div className="room-shade" />
        <div className="room-chair">
          <Chair crop />
        </div>
        {arrival && (
          <div className="room-person">
            {drawn ? (
              <Figure
                character={drawn}
                posture={postureFor(arrival.patientCase.initialVitals)}
                crop
              />
            ) : (
              /*
                Somebody the kit has never drawn. Every case on the roster
                today has a face, so this is for the thirteenth, and it is
                the lettered plate the roster already falls back to rather
                than a stand-in face: the app does not get to invent what a
                patient it was never told about looks like. An empty chair
                would be worse than either, because the door would have
                opened on nobody.
              */
              <Presence name={arrival.patientCase.name} />
            )}
          </div>
        )}
      </div>

      <div className="room-words">
        {/*
          The words before the door. Hidden rather than unmounted once it is
          open: the box is what holds the chair still, and `visibility`
          keeps a box while taking the element out of the tab order and the
          accessibility tree. `aria-hidden` says the same thing out loud,
          because the one thing worse than a hidden heading is a hidden
          heading a screen reader still reads out.
        */}
        <div className="room-said" data-shown={!arrival} aria-hidden={arrival ? true : undefined}>
          <h1 className="room-title">{OPENING.title}</h1>
          <p className="room-sub">{OPENING.subtitle}</p>
        </div>

        {/*
          And after it: who it is, why they are in the building, and how long
          the appointment is. The referral is the front desk's knowledge and
          not a formulation, which is `blindIntake`'s whole contract. Their
          own first line is deliberately absent: it should land in the
          transcript when they say it, not be read off a frame in advance.
        */}
        <div className="room-said" data-shown={!!arrival} aria-hidden={arrival ? undefined : true}>
          {intake && arrival && (
            <>
              {/*
                A heading, because it is the heading of this frame: the title
                line it replaced is a heading and is now `aria-hidden`, so
                exactly one is ever exposed. Set quietly all the same. The
                referral under it is the sentence worth reading, and a name
                set large is a label on a file.
              */}
              <h1 className="room-who">
                {intake.name}, {intake.age}
              </h1>
              <p className="room-referral">{intake.referral}</p>
              <p className="muted room-appointment">
                {appointmentLine(arrival.patientCase, arrival.role)}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="room-ways">
        {/*
          Two ways through one door, and deliberately unequal. Blind is the
          game and choosing is the study aid: a student revising a particular
          presentation wants the roster and should have it one press away
          and never have to defend the choice, and somebody meeting this
          product for the first time should meet a stranger, because that is
          what the engine was extended to provide and nothing offered it.
        */}
        <div className="room-said" data-shown={!arrival} aria-hidden={arrival ? true : undefined}>
          <Button variant="ink" onClick={onBlind}>
            {OPENING.blind}
          </Button>
          <Button variant="ghost" onClick={onChoose}>
            {OPENING.choose}
          </Button>
        </div>

        {/*
          Once the door is open there is one thing to do and no way back, and
          that is the design rather than an omission. The draw is the one
          irreversible event in the opening; a control that closed the door
          and drew again would turn a stranger arriving into a reroll, which
          is the slot machine this whole document argues against. The way out
          of a person you did not want is the way out of any run: start it and
          leave it, which the session header already offers.

          The focus is moved here, because the button the player just pressed
          is gone and focus would otherwise fall back to the document. See the
          effect above for why it is done by hand rather than with
          `autoFocus`.
        */}
        {arrival && (
          <div className="room-said" data-shown ref={started}>
            <Button variant="ink" onClick={onEnter}>
              {startSessionLabel(arrival.role, 0, isAssessment(arrival.patientCase))}
            </Button>
          </div>
        )}
      </div>

      <div className="room-foot">
        {/*
          The disclaimer, and it arrives last on purpose: it is a statement
          about the thing you have just been shown, and a disclaimer that
          paints before the product reads as a warning label on the software.
          A line of type in the normal flow, not a footer, not a modal and not
          an info icon, because a modal is dismissible and is therefore
          dismissed, usually unread.

          It stays through the door, which is why it is not one of the stacked
          pairs above: it is true of both frames.
        */}
        <p className="room-fiction">{OPENING.fiction}</p>

        {/*
          Where the other three roles went. Quiet, under everything, and
          still a promise: every role stays listed, including the ones with
          nothing to play, and the day a second role has cases this control
          gains weight on its own without anything else here changing.

          It goes once the door is open, for the same reason there is no way
          back from the door: a control that led off this frame after a
          stranger had arrived would be a way to put them back outside. Hidden
          and not unmounted, because the foot's height holds the chair still
          exactly as the two regions above it do.
        */}
        <div className="room-said" data-shown={!arrival} aria-hidden={arrival ? true : undefined}>
          <Button variant="ghost" size="sm" onClick={onRoles}>
            {OPENING.roles}
          </Button>
        </div>
      </div>
    </section>
  );
}
