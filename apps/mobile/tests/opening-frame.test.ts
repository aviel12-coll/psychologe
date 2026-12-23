import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The rules that exist only in the component, read off disk.
 *
 * Same route and same reason as `apps/web/tests/rtl.test.tsx` and the second
 * half of `apps/web/tests/opening.test.tsx`: some of what a screen promises
 * is a property of its layout rather than of anything it computes, and a
 * `@keyframes` that loops is invisible to a renderer and visible to a regex.
 * On the phone that is a larger share of the whole, because the layout *is*
 * the fix for the one rule this screen must not break, and because this
 * repository cannot mount a React Native tree in the same vitest run as the
 * web app's tests - `vitest.config.ts` explains why.
 *
 * So these are blunt instruments on purpose. Each one guards a decision that
 * a later, entirely reasonable-looking edit would undo, and each says which
 * decision and why, because a regex with no argument next to it is the kind
 * of test people delete.
 */

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

const FRAME = read('apps/mobile/src/screens/Opening.tsx');
const MOTION = read('apps/mobile/src/motion.ts');
const CHOREOGRAPHY = read('apps/mobile/src/opening/choreography.ts');
const FIGURE = read('apps/mobile/src/components/Figure.tsx');

/** Everything outside a comment, so an argument cannot fail its own test. */
function code(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

describe('the files were actually read', () => {
  it('found all four', () => {
    for (const source of [FRAME, MOTION, CHOREOGRAPHY, FIGURE]) {
      expect(source.length).toBeGreaterThan(1000);
    }
  });
});

/**
 * THE CHAIR MUST NOT MOVE WHEN THE DOOR OPENS.
 *
 * The acceptance criterion. The web session found it failing two independent
 * ways and its handover states the structural rule the phone has to satisfy:
 * the chair's offset must not be a function of anything below it, and it
 * warns in as many words that a `flex: 1` spacer above the chair fails this
 * exactly as a centred column did.
 *
 * Under Yoga that is the whole of the fix, because Yoga lays a column out from
 * the top: a chair whose offset is a fixed padding plus a window-derived
 * ceiling cannot be reached by anything underneath it, and a flex spacer is
 * precisely a height that is whatever is left after everything else has been
 * measured. So the rule is a statement about where the spacers are, and this
 * is where it is enforced; `opening.test.ts` holds the arithmetic half, which
 * is that `chairTop` has no parameter that could carry the caption.
 */
describe('the chair', () => {
  const body = code(FRAME);

  it('has every flex spacer below the seat and none above it', () => {
    const seat = body.indexOf('onLayout={onSeatLayout}');
    expect(seat, 'the seat is no longer where this test thinks it is').toBeGreaterThan(-1);

    const spacers = [...body.matchAll(/<View style=\{s\.slack\} \/>/g)].map((m) => m.index!);
    expect(spacers.length, 'the slack is no longer one spacer').toBe(1);
    for (const at of spacers) {
      expect(at, 'a flex spacer above the seat makes the chair a function of the caption')
        .toBeGreaterThan(seat);
    }
    // The seat's own box is a size and not a share of anything, so it cannot
    // be squeezed by what grows under it either.
    expect(body).toMatch(/style=\{\{ width: seat\.width, height: seat\.height \}\}/);
  });

  it('never centres the column, which is the failure the web measured', () => {
    /*
     * A centred column is the obvious way to compose this frame and it is the
     * way the chair moves: the web session measured 22px of travel from 45px
     * of extra text below the chair. `justifyContent` anywhere on this
     * column - centre, space-between, flex-end - makes every child's offset a
     * function of the total content height, which is a function of the
     * caption, which is what changes.
     */
    expect(body).toMatch(/column: \{\s*flexGrow: 1,/);
    expect(body).not.toMatch(/column: \{[^}]*justifyContent/);
  });

  it('takes its offset from the window and not from a layout it measured', () => {
    // `ceiling` and `seatBox` are functions of the window alone. A frame that
    // had started measuring itself - a state set from an `onLayout`, a
    // `measure` call, a height remembered between renders - would be a frame
    // whose chair could move the first time the caption changed under it.
    expect(body).toMatch(/const air = ceiling\(window\)/);
    expect(body).not.toMatch(/useState[^)]*height/i);
    expect(body).not.toMatch(/\.measure(InWindow|Layout)?\(/);
  });

  it('never re-creates the chair across the door', () => {
    /*
     * The other half, and the one the design document says a careless build
     * crosses: today's doorway lives inside `Session`, which mounts after a
     * case is chosen, so a build that navigated would cross a React remount at
     * exactly the moment the eye is on the chair. This one does not navigate:
     * `<Chair>` is rendered unconditionally, in one place, with props that do
     * not mention the arrival, so React has nothing to unmount it for.
     */
    const chairs = [...body.matchAll(/<Chair\b[^>]*\/>/g)];
    expect(chairs.length, 'there should be exactly one chair in this frame').toBe(1);
    expect(chairs[0]![0]).toBe('<Chair size={seat.width} crop />');
    // And it is not inside a branch on the arrival.
    expect(body).not.toMatch(/run &&[\s\S]{0,200}<Chair/);
  });

  it('keeps the chair and the person in one box, on one viewBox', () => {
    // Registered by construction rather than by two sets of coordinates
    // agreeing. One `viewBox` in the whole renderer is what says so.
    expect([...code(FIGURE).matchAll(/viewBox=/g)]).toHaveLength(1);
    expect(code(FIGURE)).toMatch(/shapes=\{chairShapes\(\)\}/);
    expect(code(FIGURE)).toMatch(/shapes=\{figureShapes\(character, posture\)\}/);
  });
});

/**
 * NOTHING LOOPS.
 *
 * The single most important instruction in the design document and the one a
 * later change is most likely to undo, because a breathing gradient is the
 * most tempting thing anybody can add to a screen like this. It is also the
 * line between this product and a wellness app: an ambient loop is the product
 * in Calm, and here it would be a thing the player watches instead of looking
 * through, minutes before somebody in distress says something hard.
 */
describe('the motion rules', () => {
  const sources = { frame: code(FRAME), motion: code(MOTION) };

  it('runs no animation forever, and none that reverses', () => {
    for (const [name, source] of Object.entries(sources)) {
      expect(source, `${name} loops`).not.toMatch(/Animated\.loop/);
      expect(source, `${name} sets an iteration count`).not.toMatch(/\biterations\b/);
      expect(source, `${name} drives motion off a clock`).not.toMatch(/setInterval|requestAnimationFrame/);
    }
  });

  it('stays inside React Native\u2019s own Animated', () => {
    /*
     * This app carries no animation library on purpose and the opening did not
     * earn one. Every beat is an opacity or a transform, which is what the
     * native driver takes, so the whole sequence runs off the JavaScript
     * thread with no dependency at all. A library would have bought
     * declarative layout animation and springs, and this design wants neither:
     * nothing in it overshoots, nothing bounces, and nothing animates a layout
     * property.
     */
    const manifest = JSON.parse(read('apps/mobile/package.json')) as {
      dependencies: Record<string, string>;
    };
    for (const name of Object.keys(manifest.dependencies)) {
      expect(name, 'an animation library arrived').not.toMatch(/reanimated|moti|lottie|spring/i);
    }
    expect(sources.motion).toMatch(/useNativeDriver: true/);
    expect(sources.motion).not.toMatch(/useNativeDriver: false/);
  });

  it('never animates a layout property', () => {
    // What makes the native driver available at all, and also what keeps the
    // chair still: a width or a height inside an animated style is a reflow
    // once per frame, and a reflow is how something above it moves.
    expect(sources.frame).not.toMatch(/(width|height|margin|padding)\w*: *the(Door|Entrance)/);
    expect(sources.frame).not.toMatch(/Animated\.(Value|timing)[\s\S]{0,80}(width|height):/);
  });

  it('is skippable from the first frame', () => {
    /*
     * A second's motion is pleasant once and an obstacle on the fortieth cold
     * start, and being able to cut it short is the only thing that makes a
     * motion of that length defensible. There is no document to listen to
     * here, so it is the responder system: a capture handler that runs on the
     * first touch anywhere and then declines the responder, so the press still
     * reaches the button it landed on.
     */
    expect(sources.frame).toMatch(/onStartShouldSetResponderCapture=\{skip\}/);
    expect(sources.frame).toMatch(/theEntrance\.finish\(\)/);
    expect(sources.frame).toMatch(/theDoor\.finish\(\)/);
    // And the skip lands on the final frame rather than on nothing: `finish`
    // sets every driver to 1, which is the value every beat animates to.
    expect(sources.motion).toMatch(/setValue\(1\)/);
  });

  it('asks the switch, and asks it for both sequences', () => {
    expect(sources.frame).toMatch(/const \{ reduce, known \} = useMotionPreference\(\)/);
    expect(sources.frame).toMatch(/entranceCue\(reduce\)/);
    expect(sources.frame).toMatch(/doorCue\(reduce\)/);
  });

  it('waits for the switch\u2019s answer before it starts anything', () => {
    /*
     * Reduce Motion can only be read asynchronously, so the first render does
     * not have the answer, and a sequence started before it arrives is a
     * sequence that ignores it: the entrance is most of the way through by the
     * time a promise resolves. This was found by watching the screen with the
     * switch on and seeing the full sequence play, which nothing in the types
     * or in the tests above could have caught.
     */
    expect(sources.frame).toMatch(/run: known && play === 'entrance'/);
    expect(sources.frame).toMatch(/run: known && play === 'door'/);
    // And a frame that is already composed does not wait, because it has
    // nothing to begin.
    expect(sources.frame).toMatch(/still: !entrance/);
  });

  it('composes the still frame at construction rather than correcting it', () => {
    /*
     * An effect runs after the first paint, so a frame composed by `setValue`
     * in one would flash its unanimated state for a frame first - on a screen
     * whose whole point is a composed first impression, the one glitch nobody
     * would forgive. A frame the player has seen before is therefore born
     * finished rather than corrected into it.
     */
    expect(sources.motion).toMatch(/new Animated\.Value\(still \? 1 : 0\)/);
  });

  it('does not light the room before anybody knocks', () => {
    /*
     * Under Reduce Motion the door's light and shade are placed rather than
     * animated - but they are still the door's. Placing them at mount would
     * have the wedge of light across the frame while the chair is empty, which
     * says somebody is already in the room. Seen in the harness: the first
     * version did exactly that.
     */
    expect(sources.motion).toMatch(/if \(!still && !run\) return;/);
  });
});

/**
 * Where the words come from.
 *
 * `packages/engine/src/content/opening.ts` is the whole of the opening's
 * Hebrew, and its header says why it is there rather than in the web app: the
 * phone draws this screen too, and two builds disagreeing about the first
 * sentence a player reads is the same class of silent drift as two copies of a
 * phone number. A literal here would be exactly that drift, and it would look
 * completely harmless in a diff.
 */
describe('the words', () => {
  it('has no Hebrew of its own anywhere in the frame', () => {
    const literals = [...code(FRAME).matchAll(/[\u0590-\u05FF]+/g)].map((m) => m[0]);
    expect(literals, `the frame is saying something the engine has not been told about`).toEqual(
      [],
    );
  });

  it('takes the role\u2019s sentences from the role and not from the case', () => {
    // `appointmentLine` and `startSessionLabel` were in the web app until the
    // web session moved them out for this port. A phone that wrote its own
    // would have been the third copy.
    expect(code(FRAME)).toMatch(/appointmentLine\(run\.patientCase, run\.role\)/);
    expect(code(FRAME)).toMatch(/startSessionLabel\(run\.role, 0, isAssessment\(run\.patientCase\)\)/);
  });

  it('gives the player nothing clinical before they have said a word', () => {
    // The frame may show the referral, which is the front desk's knowledge,
    // and `blindIntake` is the positive list that decides what that means. A
    // frame reaching past it - at the presenting complaint, the topics, the
    // formulation - would be the blind run leaking through its own contract.
    expect(code(FRAME)).toMatch(/blindIntake\(run\.patientCase\)/);
    expect(code(FRAME)).not.toMatch(/\.presenting\b/);
    expect(code(FRAME)).not.toMatch(/\.topics\b/);
    expect(code(FRAME)).not.toMatch(/briefingFor/);
  });
});

/**
 * The two physical directions, and why they are allowed.
 *
 * `theme.ts` forbids logical edges on this platform and says why: the layout
 * engine is never flipped, so `paddingStart` and `borderStartWidth` resolve to
 * the left - where a Hebrew line ends - and `react-native-web` bakes them down
 * to physical CSS at build time regardless of direction. This frame has two
 * values that are physical and cannot be otherwise, and both are deliberate:
 * the light is anchored to the right because the start edge in this app is
 * always the right, and the arriving figure's `translateX` is positive for the
 * same reason. Nothing will catch those if somebody ever makes the app
 * bidirectional, which is why each carries a comment saying so.
 */
describe('direction', () => {
  it('uses no logical edge anywhere', () => {
    expect(code(FRAME)).not.toMatch(/\b(padding|margin|border|inset)(Start|End)\b/);
    expect(code(FRAME)).not.toMatch(/\bdirection: *'rtl'/);
  });

  it('anchors the door to the start edge, physically and on purpose', () => {
    expect(code(FRAME)).toMatch(/light: \{[^}]*right: 0/);
    // And the comment is there, because the test above cannot find this one.
    expect(FRAME).toMatch(/start edge in this app is always the\s*\*?\s*right/);
  });

  it('carries the direction on every line of type', () => {
    /*
     * The cost of not flipping the layout engine: a `Text` without a direction
     * falls back to the device locale, which on an English phone silently
     * reorders any line that mixes Hebrew with digits or punctuation - and the
     * person's name and age on this frame is exactly such a line.
     */
    const texts = [...code(FRAME).matchAll(/<Text\s+style=\{\[([^\]]*)\]\}/g)];
    expect(texts.length).toBeGreaterThan(3);
    for (const [, style] of texts) {
      expect(style, 'a line of type with no direction set').toMatch(/rtl(Center)?\b/);
    }
  });
});
