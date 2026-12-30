import { describe, expect, it } from 'vitest';
import {
  CASES,
  OPENING,
  THERAPIST_ROLE,
  casesForRole,
  isAssessment,
  postureFor,
  roleForCase,
  startSessionLabel,
} from '@therapy-sim/engine';
import { FIGURE_CROP, characterFor, chairShapes, figureShapes } from '@therapy-sim/design';
import {
  DOOR,
  DOOR_OPEN,
  ENTRANCE,
  REDUCED,
  SEAT_HEADROOM,
  SEAT_VIEWBOX,
  ceiling,
  chairTop,
  doorCue,
  endOf,
  entranceCue,
  seatBox,
} from '../src/opening/choreography';
import { DOOR_CASES, drawStranger, enterTheRoom, openOn } from '../src/opening/run';

/**
 * The phone's opening, held to the same three things the web's is.
 *
 * `apps/web/tests/opening.test.tsx` names them and calls them acceptance
 * criteria rather than advice: the chair must not move when the door opens,
 * nothing may loop once the frame settles, and reduced motion must be a
 * composed still version rather than the same screen with the animation
 * switched off.
 *
 * What is deliberately not here is anything that needs a rendered tree. The
 * reason is in `vitest.config.ts` and it is a property of this repository
 * rather than a shortcut: two React majors live here at once, so no single
 * vitest run can mount a React Native tree beside the web app's tests. The
 * phone's answer was to put the rules where a renderer is not needed to check
 * them. This file is the rules; `opening-frame.test.ts` next door is the
 * component, read off disk, for the handful that only exist in a layout.
 *
 * The one thing neither file can do is measure a pixel. That was done by hand
 * against a real layout engine and the numbers are in the handover, the same
 * division of labour the web session arrived at.
 */

const THERAPY = casesForRole(CASES, THERAPIST_ROLE);

/** Two phones the numbers below were checked against. */
const TALL = { width: 390, height: 844 };
const SHORT = { width: 375, height: 667 };

describe('who is behind the door', () => {
  it('draws from the therapist cases and from nothing else', () => {
    expect(DOOR_CASES).toEqual(THERAPY);
    expect(DOOR_CASES.length).toBeGreaterThan(0);
    // And there really are other roles to have excluded, or this asserts
    // nothing: the day a second role gets cases, the filter starts mattering.
    expect(Object.keys(CASES).length).toBeGreaterThan(DOOR_CASES.length);
  });

  it('has the patient in hand before anything animates', () => {
    const run = drawStranger(1234);

    // No promise, no null, nothing to wait for. This is what lets the opening
    // have no loading state in it at all, which is the point rather than an
    // optimisation: the door cannot be a door if it has to wait.
    expect(run.patientCase).toBeTruthy();
    expect(DOOR_CASES).toContain(run.patientCase);
    expect(run.state.caseId).toBe(run.patientCase.id);
  });

  it('opens on a blind run, whether the person was drawn or chosen', () => {
    expect(drawStranger(7).state.blind).toBe(true);
    expect(openOn(THERAPY[0]!.id, 7).state.blind).toBe(true);
  });

  it('gives two draws of one patient two different runs', () => {
    /*
     * The gotcha the design document names: a reducer's initial state is
     * computed once per mount, so two blind draws that landed on the same
     * patient would reuse the first mount and silently replay the first run.
     * The seed is in the key because the seed is what makes them two runs.
     */
    const first = drawStranger(11);
    const again = openOn(first.patientCase.id, 12);

    expect(again.patientCase.id).toBe(first.patientCase.id);
    expect(again.key).not.toBe(first.key);
  });

  it('walks into an hour that has already started', () => {
    const run = drawStranger(99);
    const started = enterTheRoom(run);

    // The door *was* the briefing, so the frame hands `Session` a state with
    // the start already applied rather than a second copy of the doorway card.
    expect(run.state.phase).toBe('briefing');
    expect(started.phase).toBe('in_session');
    expect(started.blind).toBe(true);
    expect(started.caseId).toBe(run.patientCase.id);
  });

  it('names the way in the way the role names it', () => {
    const run = drawStranger(5);
    const label = startSessionLabel(run.role, 0, isAssessment(run.patientCase));

    expect(label.length).toBeGreaterThan(0);
    expect(run.role).toBe(roleForCase(run.patientCase));
  });

  /**
   * Every word on the frame comes from the engine.
   *
   * The whole reason `content/opening.ts` exists is that the phone draws this
   * screen too and two builds disagreeing about the first sentence a player
   * reads is the same class of silent drift as two copies of a phone number.
   * The component is held to taking them from there in `opening-frame.test.ts`;
   * this is the other half, which is that they are all actually in there.
   */
  it('has a string in the engine for everything the frame says', () => {
    for (const key of ['title', 'subtitle', 'blind', 'choose', 'fiction', 'backToDoor'] as const) {
      expect(OPENING[key], `${key} is missing from the opening's content`).toBeTruthy();
    }
    // The two ways in are a pair and both name the same door, which is the
    // one thing section 4.4 of the design document says is not a proposal.
    expect(OPENING.blind).toContain('דלת');
    expect(OPENING.choose).toContain('נכנס');
  });
});

describe('the choreography', () => {
  it('is the phone\u2019s own numbers and not the web\u2019s', () => {
    /*
     * The four motion tokens were deliberately left in the web's stylesheet
     * rather than shared, and the argument sits next to `OWN_PROPERTIES` in
     * `packages/design/tests/css.test.ts`: time is a property of perception
     * and of the medium, and 8px over 260ms on a phone at arm's length is not
     * the same gesture as 8px on a monitor at twice the distance.
     *
     * So this test exists to fail if somebody later "fixes" the duplication by
     * copying the web's numbers across, which would be the one change that
     * looks like tidying and is actually the mistake the separation was for.
     */
    expect(ENTRANCE.seat.duration).not.toBe(260);
    expect(DOOR.light.duration).not.toBe(620);
    expect(ENTRANCE.seat.travel).toBeLessThan(8);
    expect(DOOR.person.travel).toBeLessThan(18);
  });

  it('keeps the shape of the web\u2019s sequence', () => {
    // The order is the argument and it is not negotiable the way the numbers
    // are. The room arrives before the words, the two ways in are staggered,
    // and the disclaimer is last because it is a statement about the thing you
    // have just been shown.
    expect(ENTRANCE.floor.delay).toBe(0);
    expect(ENTRANCE.seat.delay).toBe(0);
    expect(ENTRANCE.words.delay).toBeGreaterThan(ENTRANCE.seat.delay);
    expect(ENTRANCE.blind.delay).toBeGreaterThan(ENTRANCE.words.delay);
    expect(ENTRANCE.foot.delay).toBeGreaterThan(ENTRANCE.choose.delay);

    // 30 to 80ms is the band practitioner guidance gives for a useful
    // stagger, and the difference between "two buttons appeared" and "there
    // are two of these, and this one first".
    const stagger = ENTRANCE.choose.delay - ENTRANCE.blind.delay;
    expect(stagger).toBeGreaterThanOrEqual(30);
    expect(stagger).toBeLessThanOrEqual(80);
  });

  it('never asks the player to watch type move', () => {
    // Moving type is the most common way an opening starts to feel like a
    // marketing page, and a sentence that slides is a sentence you watch
    // instead of read.
    expect(ENTRANCE.words.travel).toBe(0);
    expect(ENTRANCE.foot.travel).toBe(0);
    expect(DOOR.arriving.travel).toBe(0);
    expect(DOOR.leaving.travel).toBe(0);
  });

  it('keeps every beat small, and the door the only long one', () => {
    for (const [name, beat] of Object.entries(ENTRANCE)) {
      expect(beat.travel, `${name} travels too far for this amplitude`).toBeLessThanOrEqual(6);
      expect(beat.duration, `${name} is over the interface ceiling`).toBeLessThanOrEqual(300);
    }
    // The door is the one motion in the app over the 300ms ceiling, and that
    // ceiling is about motion a player waits through on the way to a task.
    // The door is not on the way to the content, it is the content.
    expect(DOOR.light.duration).toBeGreaterThan(300);
    expect(endOf(ENTRANCE)).toBeLessThan(1000);
  });

  it('settles, and then the screen is still', () => {
    // Nothing here is a loop and nothing here is open-ended: both sequences
    // have an end, which is what makes "after one second the screen is still"
    // a fact about the code rather than a hope.
    expect(endOf(ENTRANCE)).toBeGreaterThan(0);
    expect(endOf(DOOR)).toBeGreaterThan(0);
    expect(Number.isFinite(endOf(ENTRANCE))).toBe(true);
  });
});

/**
 * REDUCED MOTION IS A COMPOSITION, NOT A DISABLEMENT.
 *
 * These are different things and only one of them is a design. The standard
 * is already set in `motion.ts`, where the patient's line arrives at its final
 * opacity with the switch on: the same information without the movement,
 * rather than a feature turned off. The opening has to meet it.
 *
 * The test is that the reduced cue does two things rather than one. It
 * replaces the beats, and it *places* what it stopped animating - a cue whose
 * reduced form only had fewer beats in it would be the screen with the
 * animation switched off, which is what this is written to prevent.
 */
describe('reduced motion', () => {
  it('replaces the entrance with one fade of the composed frame', () => {
    const quiet = entranceCue(true);

    expect(Object.keys(quiet.beats)).toEqual(['frame']);
    expect(quiet.beats.frame).toEqual(REDUCED.frame);
    // And everything the five beats used to carry is simply there.
    for (const name of ['floor', 'seat', 'words', 'blind', 'choose', 'foot'] as const) {
      expect(quiet.placed, `${name} was dropped rather than placed`).toContain(name);
    }
  });

  it('still opens the door, because somebody came in is information', () => {
    const quiet = doorCue(true);

    // A player who asked for less motion must not get a cut where everybody
    // else gets an event.
    expect(quiet.beats.person).toBeTruthy();
    expect(quiet.beats.leaving).toBeTruthy();
    expect(quiet.beats.arriving).toBeTruthy();
    // What goes is the travel and the widening: the light is at its open
    // width from the first frame and the shade already carries the weight.
    expect(quiet.placed).toContain('light');
    expect(quiet.placed).toContain('shade');
  });

  it('removes position change and leaves nothing travelling', () => {
    const beats = [...Object.values(entranceCue(true).beats), ...Object.values(doorCue(true).beats)];
    expect(beats.length).toBeGreaterThan(0);
    for (const beat of beats) expect(beat!.travel).toBe(0);
  });

  it('takes the stagger out, because a stagger is time', () => {
    // Time is what somebody who asked for less motion is asking for less of.
    for (const beat of Object.values(REDUCED)) expect(beat.delay).toBe(0);
  });

  it('is the app\u2019s ordinary fade and not a shortened sequence', () => {
    // 200ms is `duration.base` in theme.ts, the same fade the transcript uses.
    // The still frame should feel like the rest of the app.
    for (const beat of Object.values(REDUCED)) expect(beat.duration).toBe(200);
  });

  it('names every state it reaches as a value the frame can simply hold', () => {
    /*
     * The house rule: every state is reachable with no animation at all, and a
     * state that only exists partway through a sequence is a bug. The open
     * door is the test of it, because it is the one value that is both an
     * endpoint and a still state: `DOOR_OPEN` is what the widening resolves to
     * and also what the reduced version is simply set to.
     */
    expect(DOOR_OPEN).toBeGreaterThan(0);
    expect(DOOR_OPEN).toBeLessThan(1);
    expect(doorCue(true).placed).toContain('light');
    expect(doorCue(false).beats.light).toBeTruthy();
  });
});

/**
 * THE CHAIR MUST NOT MOVE WHEN THE DOOR OPENS.
 *
 * The acceptance criterion, and the one the handover from the web session
 * says is most likely to go wrong. Its second half is a layout problem and
 * under Yoga it has a different shape than it does under CSS, because Yoga has
 * no way to centre a column's contents and no `svh` to measure against. The
 * answer here is structural: everything above the chair is a constant or a
 * function of the window, and all the slack lives below it.
 *
 * What makes that checkable is the signature. `chairTop` takes the window and
 * the status bar and nothing else - there is no parameter describing the
 * caption, the buttons or the disclaimer - so no change to any of them can
 * reach the chair. The other half of the rule, that no flex spacer sits above
 * the seat, is in `opening-frame.test.ts`, because it exists only in the
 * component's own layout.
 */
describe('the chair', () => {
  it('sits where the window puts it, and nowhere else', () => {
    // Twice, with nothing changed. The point is not that a pure function is
    // pure; it is that there is no argument here that *could* carry the
    // caption's height, which is the thing that moved the chair on the web.
    expect(chairTop(TALL, 47)).toBe(chairTop(TALL, 47));
    expect(chairTop(TALL, 47)).not.toBe(chairTop(SHORT, 20));
    expect(chairTop(TALL, 47)).toBeGreaterThan(0);
  });

  it('is below the status bar on every phone checked', () => {
    for (const win of [TALL, SHORT, { width: 320, height: 568 }]) {
      for (const bar of [0, 20, 47, 59]) {
        expect(chairTop(win, bar)).toBeGreaterThan(bar);
      }
    }
  });

  it('leaves the disclaimer somewhere to be on a short phone', () => {
    /*
     * The seat's height limit is what makes this true, and it is the limit
     * that actually binds: a seat sized from the width alone leaves a 375x667
     * screen with almost nothing at the foot, and the disclaimer is the one
     * thing on this frame that is not allowed to go off the bottom.
     *
     * The numbers below are the real type scale's: a title and a subtitle, two
     * buttons at the 44dp minimum with a gap, and a line of micro type.
     */
    const caption = 130;
    const ways = 2 * 48 + 12;
    const foot = 28;
    for (const win of [TALL, SHORT, { width: 320, height: 568 }]) {
      const used = chairTop(win, 20) + seatBox(win).height + caption + ways + foot + 20;
      expect(win.height - used, `nothing left at the foot of ${win.width}x${win.height}`)
        .toBeGreaterThan(0);
    }
  });

  it('gives the chair and the person the same box', () => {
    // Registered by construction rather than by two sets of coordinates
    // agreeing: one viewBox, one width, one aspect ratio, both drawings.
    const seat = seatBox(TALL);
    expect(seat.width).toBeGreaterThan(0);
    expect(seat.height).toBe(Math.round((seat.width * SEAT_VIEWBOX.height) / SEAT_VIEWBOX.width));
  });
});

/**
 * The headroom, which is the one thing the phone cannot do the web's way.
 *
 * `FIGURE_CROP` is sized to the chair and deliberately not to every figure;
 * `packages/design/tests/figure.test.ts` says so and explains that both
 * renderers declare `overflow: visible` so a head drawn above the box paints
 * into the room. That is true of the web's `<svg>` and is not available here:
 * `react-native-svg` clips to the `<Svg>` on both native platforms. So the box
 * gets the air instead of the drawing being let out of it.
 */
describe('the crop', () => {
  it('keeps the chair inside the box it is drawn in', () => {
    for (const shape of chairShapes()) {
      for (const [, , py] of shape.d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)) {
        expect(Number(py)).toBeGreaterThanOrEqual(SEAT_VIEWBOX.y);
        expect(Number(py)).toBeLessThanOrEqual(SEAT_VIEWBOX.y + SEAT_VIEWBOX.height);
      }
    }
  });

  it('holds every patient this frame can actually draw', () => {
    /*
     * This is the assertion that earns the headroom. Without it the phone
     * would shave the top off every arriving patient, because the opening
     * posture of every drawn case in the roster today reaches above
     * `FIGURE_CROP`'s top edge - which was measured, not assumed, and is
     * between 2.8 and 6.6 viewBox units.
     *
     * Only the opening posture, because that is the only one this frame ever
     * draws: in session the figure is in the signals band at the square.
     */
    let worst = 0;
    for (const c of DOOR_CASES) {
      const who = characterFor(c.id);
      if (!who) continue;
      for (const shape of figureShapes(who, postureFor(c.initialVitals))) {
        const pen = (shape.width ?? 0) / 2;
        for (const [, , py] of shape.d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)) {
          const top = Number(py) - pen;
          expect(top, `${c.id} is cut off at the top of the seat box`).toBeGreaterThanOrEqual(
            SEAT_VIEWBOX.y,
          );
          worst = Math.max(worst, FIGURE_CROP.y - top);
        }
      }
    }
    // And the headroom is not more generous than it needs to be. A box with
    // room to spare is empty air at the top of the largest element on the
    // screen, which is what the crop existed to remove in the first place.
    expect(worst).toBeGreaterThan(0);
    expect(SEAT_HEADROOM - worst).toBeLessThan(4);
  });

  it('is still tighter than the square a card uses', () => {
    expect(SEAT_VIEWBOX.height).toBeLessThan(100);
    expect(SEAT_VIEWBOX.width).toBeLessThan(100);
  });
});

describe('the seat', () => {
  it('is bounded three ways, and the height is what binds on a short phone', () => {
    expect(seatBox({ width: 2000, height: 2000 }).width).toBe(300);
    // 30% of the height on a tall phone; 70% of the width on a narrow one.
    expect(seatBox(TALL).width).toBe(Math.round(TALL.height * 0.3));
    expect(seatBox({ width: 320, height: 1200 }).width).toBe(Math.round(320 * 0.7));
  });

  it('has a ceiling above it on the shortest window there is', () => {
    expect(ceiling({ width: 320, height: 100 })).toBe(24);
    expect(ceiling(TALL)).toBeGreaterThan(24);
  });
});
