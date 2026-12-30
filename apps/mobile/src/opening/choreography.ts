import { FIGURE_CROP } from '@therapy-sim/design';

/**
 * The opening's time and space, as numbers rather than as a component.
 *
 * Everything in this file is a plain value or a pure function of the window,
 * and that is what lets the phone's opening be tested at all. There is no
 * `react-native` import here and there must not be one: `apps/mobile/tests`
 * runs in plain node inside the repository's single `vitest run`, alongside
 * the engine and the registry, and the moment this file reaches for
 * `Animated` or `Dimensions` it stops being testable there. The component
 * that spends these numbers is `src/screens/Opening.tsx`; the argument for
 * the choreography they describe is `docs/opening.md` section 4.2.
 *
 * ## Why the numbers are the phone's own and not the web's
 *
 * The web build keeps its four motion tokens in `styles.css` and
 * `packages/design/tests/css.test.ts` says why next to the pattern that
 * permits them: a theme owns taste, and time is not taste. Time is a
 * property of perception and of the medium, and the registry already refuses
 * to share type sizes between the two apps for the same reason. So the
 * choreography - what moves, in what order, with what stagger - is what
 * ported, and every number below was re-derived here.
 *
 * What changed, and why:
 *
 * - **Travel comes down**, 8px to 6, 6px to 4, 18px to 12. A phone is held at
 *   roughly half a monitor's distance, so a dp of travel subtends about twice
 *   the visual angle. The web's 8px at arm's length is the phone's 6px at
 *   reading distance; carrying the number across would have made the quietest
 *   motion in the design the loudest thing on the screen.
 * - **Time comes down less than travel does**, 260ms to 220. Perceived speed
 *   is distance over time, so a strictly proportional cut would have given
 *   195ms, and a motion that is both shorter and faster stops reading as a
 *   motion at all: under about 200ms an opacity rise reads as a flicker
 *   rather than as an arrival. 220 keeps a margin over that floor while
 *   still being quicker than the web's, which is right - a phone opening is
 *   crossed on every cold launch and a web page is loaded occasionally.
 * - **The stagger comes down to 50ms** from 60, which is still inside the 30
 *   to 80ms band practitioner guidance gives. The whole sequence is
 *   compressed, and a stagger that stayed at 60 inside a shorter sequence
 *   would have been a larger share of it than the web's was of its own.
 * - **The door comes down to 520ms** from 620. It stays well over the 300ms
 *   ceiling interface motion is held to, for the reason the design document
 *   gives: the door is not on the way to the content, it is the content, and
 *   a door takes as long as a door takes. But the once-per-run argument is
 *   weaker on a phone than on the web, because a phone app is opened far more
 *   often than a page is loaded, so the same gesture is spent a little
 *   faster. 520ms is still unmistakably a door and 400 would not be.
 *
 * `duration` in `theme.ts` is deliberately not the home for any of this. That
 * object is the app's interface motion - a press, a line settling - and the
 * door is the one thing in the app that is longer than its ceiling. An
 * opening that borrowed the interface's durations would be an opening
 * pretending to be interface.
 */

/**
 * One thing moving, once.
 *
 * `travel` is a magnitude in dp and never a direction: which axis it is on,
 * and which way along it, belongs to the element and is stated where the
 * element is drawn. The two axes in this design mean different things - the
 * room rises into place, and the person arrives sideways through the door -
 * and a signed number here would have hidden that behind a minus sign.
 */
export type Beat = {
  /** When it starts, measured from the start of the sequence. */
  delay: number;
  duration: number;
  /** How far it travels, in dp. Zero for a beat that only fades. */
  travel: number;
};

/**
 * The entrance: the room, then the words, then the two ways in, then the
 * disclaimer. Five beats inside nine tenths of a second, and then the screen
 * is still and never moves again.
 *
 * The order is the whole argument and it is not negotiable the way the
 * numbers are. The room arrives before the words so the type reads as a
 * caption on a place rather than as a loading screen about to be replaced.
 * The words only fade and never travel, because a sentence that slides is a
 * sentence you watch instead of read. The two ways in are staggered so the
 * screen says "there are two of these, and this one first" rather than "two
 * buttons appeared". The disclaimer is last because it is a statement about
 * the thing you have just been shown, and one that painted first would read
 * as a warning label on the software.
 */
export const ENTRANCE = {
  floor: { delay: 0, duration: 220, travel: 0 },
  seat: { delay: 0, duration: 220, travel: 6 },
  words: { delay: 150, duration: 260, travel: 0 },
  blind: { delay: 440, duration: 200, travel: 4 },
  choose: { delay: 490, duration: 200, travel: 4 },
  foot: { delay: 640, duration: 200, travel: 0 },
} as const satisfies Record<string, Beat>;

/**
 * The door, which is light rather than a drawn door.
 *
 * `light` is the one beat on the ease-in-out curve, because it is a thing
 * moving on screen rather than a thing entering it. `person` travels toward
 * the start edge - the right, in Hebrew - which is also the way every pose in
 * the figure kit is already facing. `shade` widens under the arrival instead
 * of fading in with it: the chair had weight before anybody sat in it, so a
 * shade that blinked out and back would be the one wrong note at exactly the
 * moment the eye is on the chair.
 *
 * `leaving` and `arriving` are the two halves of the caption's crossfade: the
 * title and the two ways in go, the person's name and referral and the way
 * into the hour come.
 */
export const DOOR = {
  light: { delay: 0, duration: 520, travel: 0 },
  person: { delay: 120, duration: 400, travel: 12 },
  shade: { delay: 120, duration: 400, travel: 0 },
  leaving: { delay: 0, duration: 140, travel: 0 },
  arriving: { delay: 220, duration: 260, travel: 0 },
} as const satisfies Record<string, Beat>;

/**
 * Reduce Motion on, and this is a composed frame rather than a disabled one.
 *
 * The standard is already set in `motion.ts`, where the patient's line
 * arrives at its final opacity with the switch on: the same information
 * without the movement, not a feature turned off. The opening has to meet it,
 * and the guidance the design document followed says the same thing - reduced
 * motion means fewer and gentler animations rather than none, and what should
 * go is position change rather than everything.
 *
 * So the five staggered beats are *replaced* by one fade of the whole frame.
 * Every travel is gone and so is the stagger, because a stagger is time and
 * time is what somebody who asked for less motion is asking for less of. The
 * door survives as a crossfade, because "somebody came in" is information and
 * removing it would hand a player who asked for less motion a cut where
 * everybody else gets an event; what goes is the travel, the widening and the
 * shade's settling, all of which are simply at their final values from the
 * first frame.
 *
 * 200ms, which is `duration.base` in `theme.ts` and the same fade the
 * transcript already uses. That is the point: this frame is not part of the
 * opening's choreography, it is the app's ordinary fade standing in for it,
 * and it should feel like the rest of the app rather than like a shortened
 * version of something louder.
 */
export const REDUCED = {
  /** The entrance: one fade of the composed frame. */
  frame: { delay: 0, duration: 200, travel: 0 },
  /** The door: the chair with nobody in it becomes the chair with somebody. */
  person: { delay: 0, duration: 200, travel: 0 },
  leaving: { delay: 0, duration: 200, travel: 0 },
  arriving: { delay: 0, duration: 200, travel: 0 },
} as const satisfies Record<string, Beat>;

/**
 * The curves, as control points, so the component can hand them to
 * `Easing.bezier` and this file can stay free of `react-native`.
 *
 * Not the platform's own easings. `Easing.out(Easing.ease)` is weak enough
 * that a 220ms rise reads as a 220ms delay rather than as an arrival, which
 * is the same complaint the web build makes about the browser's `ease-out`.
 * And never an ease-in anywhere: it delays the moment the player is watching
 * for, which is the opposite of what any of this is for.
 */
export type Curve = readonly [number, number, number, number];

export const EASE_OUT: Curve = [0.23, 1, 0.32, 1];
export const EASE_IN_OUT: Curve = [0.77, 0, 0.175, 1];

/**
 * Where each sequence ends, which is also where a skip lands.
 *
 * Not a duplicate of a timer anywhere: the sequences report their own
 * completion, and these exist so that a *skip* has somewhere to jump to and
 * so that a test can say how long the player is asked to wait. Every value a
 * beat animates to is a value the frame can hold with no animation at all,
 * which is the house rule and what makes the skip free.
 */
export function endOf(beats: Partial<Record<string, Beat>>): number {
  const all = Object.values(beats).filter((b): b is Beat => b !== undefined);
  return Math.max(0, ...all.map((b) => b.delay + b.duration));
}

/* ----------------------------------------------------------------- space */

/**
 * How much of the frame's width the door lets light across, once open.
 *
 * The same 38% as the web, and this one really is a proportion rather than a
 * distance: it is a share of the frame, so it scales with the screen and
 * needs no re-derivation. It is stated here as the still value the widening
 * resolves to, rather than only as the end of an animation, because a state
 * that exists only partway through a sequence is a bug by this app's rules.
 */
export const DOOR_OPEN = 0.38;

/** The contact shade before anybody has sat down, as a share of its width. */
export const SHADE_EMPTY = 0.86;

/** How tall the floor is, as a share of the frame. */
export const FLOOR = 0.34;

/**
 * The air the drawing needs above the crop, in viewBox units.
 *
 * This is the one place the phone cannot do what the web does. `FIGURE_CROP`
 * is sized to the chair and deliberately not to every figure: a few of the
 * poses reach above its top edge, and on the web the `<svg>` is declared
 * `overflow: visible` so a head drawn above the box paints into the room.
 * `react-native-svg` clips to the `<Svg>` on both native platforms and there
 * is no honest way to ask it not to, so a phone that used the crop exactly
 * would shave the top off every arriving patient - and the opening posture of
 * every drawn case in the roster today reaches above it, by between 2.8 and
 * 6.6 units.
 *
 * So the box is given the headroom instead of the drawing being allowed out
 * of it. 8 is comfortably over the worst overhang, and it is added to the
 * chair's box and the person's box identically, which is the thing that
 * actually matters: the two drawings stay registered to each other, because
 * they are still the same shapes in the same viewBox in the same box.
 *
 * It is paid for in `chairTop` below, which measures the air above the
 * *chair* rather than above the box, so the composition is the web's.
 */
export const SEAT_HEADROOM = 8;

/** The box both drawings are painted into: the shared crop, plus headroom. */
export const SEAT_VIEWBOX = {
  x: FIGURE_CROP.x,
  y: FIGURE_CROP.y - SEAT_HEADROOM,
  width: FIGURE_CROP.width,
  height: FIGURE_CROP.height + SEAT_HEADROOM,
} as const;

/** The window the frame is composed into. */
export type Window = { width: number; height: number };

/** The seat box, in dp. */
export type Seat = {
  width: number;
  height: number;
  /** Empty air at the top of the box, above the chair. */
  headroom: number;
};

/**
 * How big the chair is.
 *
 * Three limits rather than one, same as the web and for mostly the same
 * reasons, but all three re-derived: on a phone the frame is the whole screen
 * rather than a band inside a page, so the figure can take more of the width
 * and has less height to spare.
 *
 * - 300dp, because past that the drawing is bigger than it was ever drawn to
 *   be and the strokes start to read as outlines.
 * - 70% of the width, which leaves a gutter either side wide enough that the
 *   chair sits *in* the room rather than wedged across it. The web uses 62%
 *   of a viewport that is usually much wider than the column it draws in; a
 *   phone's frame is the whole screen, so the subject can take more of it.
 * - 30% of the height, which is the limit that actually binds on a short
 *   phone and is the one that was tuned rather than chosen. A seat sized from
 *   the width alone leaves a 375x667 screen with nothing at the foot, so the
 *   disclaimer goes off the bottom the first time somebody turns their text
 *   size up; 34% was tried first and still overflowed that screen. At 30% it
 *   has about forty dp of floor left and a 390x844 screen has about a hundred
 *   and forty, which is the composition the design document asks for: the
 *   free space falls at the foot, and empty floor under a chair is where
 *   emptiness is the subject.
 */
export function seatBox(window: Window): Seat {
  const width = Math.round(Math.min(300, window.width * 0.7, window.height * 0.3));
  return {
    width,
    height: Math.round((width * SEAT_VIEWBOX.height) / SEAT_VIEWBOX.width),
    headroom: Math.round((width * SEAT_HEADROOM) / SEAT_VIEWBOX.width),
  };
}

/**
 * The air above the room, measured from the window and from nothing else.
 *
 * `8%` so the ceiling is proportional to the screen rather than fixed, with a
 * floor of 24dp (`spacing.xl`, restated rather than imported because
 * `theme.ts` imports `react-native` and this file may not) so a very short
 * window still has a ceiling rather than a chair touching the status bar.
 */
export function ceiling(window: Window): number {
  return Math.max(24, Math.round(window.height * 0.08));
}

/**
 * WHERE THE CHAIR IS, AND WHY NOTHING BELOW IT CAN REACH IT.
 *
 * This is the one rule the opening must not break: the chair may not move by
 * a pixel when the door opens. The web session found it failing two
 * independent ways and fixed both; one of them was a remount and is a React
 * problem, and the other is this one, which is a layout problem and is
 * different under Yoga than it is under CSS.
 *
 * On the web the frame is a centred column, so the caption growing from a
 * title and a subtitle to a name, a referral and an appointment pushed the
 * chair 22px up - measured, not guessed. The web's answer was to measure the
 * air above the chair from the viewport (`max(var(--space-5), 8svh)`) instead
 * of letting it fall out of centring.
 *
 * Under Yoga the same answer has a different shape, because Yoga has no
 * `align-content` to centre a column's contents and no `svh` to measure
 * against. What it has is a flex column laid out from the top, and the rule
 * is therefore structural:
 *
 *   **Everything above the chair is a constant or a function of the window.
 *   All the slack lives below the chair.**
 *
 * That is what this function is. It takes the window and the status bar and
 * nothing else - there is no parameter here that describes the caption, the
 * buttons, the disclaimer or anything else under the chair, so no change to
 * any of them can reach it. A `flex: 1` spacer *above* the chair would break
 * this exactly as the centred column did, because a flex spacer's height is
 * the leftover after everything else has been measured, which is to say a
 * function of the content below. `Opening.tsx` puts its spacers under the
 * seat for that reason and `apps/mobile/tests/opening-frame.test.ts` refuses
 * one above it.
 *
 * Two arguments and no third. The help control is the only other thing in
 * the ceiling and it is positioned absolutely rather than laid out above the
 * chair, which is worth 44dp of a phone's height and also keeps one more
 * thing out of this sum.
 *
 * The headroom is subtracted, not added: the box the drawing sits in is
 * taller than the drawing by `SEAT_HEADROOM` (see above), and what should be
 * a fixed distance from the top of the window is the top of the *chair*, not
 * the top of its box.
 */
export function chairTop(window: Window, statusBar: number): number {
  return statusBar + ceiling(window) - seatBox(window).headroom;
}

/* ------------------------------------------------------------ the cues */

/**
 * Everything on the frame that time touches.
 *
 * One flat set of names rather than one per sequence, because reduced motion
 * crosses the two: with the switch on, the door's light and contact shade
 * stop being animated and become part of the composition, and a type that
 * kept the sequences apart could not say that.
 */
export type Cue<K extends string> = {
  /** What animates, and when. */
  beats: Partial<Record<K, Beat>>;
  /** Which curve each beat takes. `EASE_OUT` where this says nothing. */
  curves?: Partial<Record<K, Curve>>;
  /**
   * What is simply *there*, at its final value, from the first frame.
   *
   * This field is the difference between a composed still frame and the same
   * screen with the animation switched off, and it is why reduced motion here
   * is a design rather than an absence. A player who asked for less motion
   * does not get a shorter version of the door; they get a room whose light is
   * already on.
   */
  placed: readonly K[];
};

/** Every name on the entrance. */
export type EntranceCue = 'frame' | keyof typeof ENTRANCE;
/** Every name on the door. */
export type DoorCue = keyof typeof DOOR;

/**
 * The entrance, as it will actually be played.
 *
 * With Reduce Motion on, the five beats are replaced by one fade of the whole
 * frame and every part of the room is placed rather than animated. Note what
 * that means for the frame's own geometry: nothing in the still version is a
 * state the frame reaches only partway through a keyframe, because there are
 * no keyframes in it at all.
 */
export function entranceCue(reduce: boolean): Cue<EntranceCue> {
  if (reduce) {
    return {
      beats: { frame: REDUCED.frame },
      placed: ['floor', 'seat', 'words', 'blind', 'choose', 'foot'],
    };
  }
  return { beats: ENTRANCE, placed: ['frame'] };
}

/**
 * The door, as it will actually be played.
 *
 * With Reduce Motion on the door still opens, because "somebody came in" is
 * information. What goes is every travel and every widening: the light is at
 * its open width from the first frame and the shade is already carrying the
 * weight, so what is left is one crossfade from an empty chair to an occupied
 * one.
 */
export function doorCue(reduce: boolean): Cue<DoorCue> {
  if (reduce) {
    return {
      beats: { person: REDUCED.person, leaving: REDUCED.leaving, arriving: REDUCED.arriving },
      placed: ['light', 'shade'],
    };
  }
  return { beats: DOOR, curves: { light: EASE_IN_OUT }, placed: [] };
}
