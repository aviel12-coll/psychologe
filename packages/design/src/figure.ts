import type { Posture } from '@therapy-sim/engine';

/**
 * The patient, drawn.
 *
 * WHY THERE IS A FIGURE AT ALL, AND WHY IT HAS NO FACE
 *
 * The game's whole subject is reading a person: the vitals are hidden and
 * the player infers them from behaviour. Until now that behaviour arrived
 * only as sentences, so a game about noticing posture was asking the player
 * to read about posture. This draws it.
 *
 * These patients are fictional and the app says so on its first screen.
 * Nothing here may be a photograph or be mistaken for one, so the figure is
 * flat vector with no modelling, no texture and no face. That is not only a
 * safety rule being obeyed; it is the design. A drawn face would have to
 * decide what Yigal looks like, which is a claim about a person who does
 * not exist, and it would pull the player's attention to an expression
 * invented by whoever drew it. With no face, the posture *is* the
 * expression, which is exactly the thing the game is teaching.
 *
 * HOW A POSTURE IS CHOSEN
 *
 * Not from `alliance`. The thresholds live once, in the engine's signal
 * bands, and `postureOf()` reads the posture off the signals the player is
 * being shown. The figure and the sentence under it are the same fact, so
 * the figure cannot be leaning forward above a line that says he is
 * checking his watch.
 *
 * HOW IT IS COLOURED
 *
 * Not at all, here. Every shape names a role and the apps map those to
 * theme tokens, so the figure answers both themes and both colour schemes
 * without this file knowing a single colour. `accent` is deliberately not
 * among the roles: the accent is the player's own trace, and the patient is
 * not that.
 */

/**
 * Which token a shape takes. See the note above about `accent`.
 *
 * `near` is the arm closest to the viewer, and it exists because a figure
 * drawn in one flat tone fuses into a blob: the arm lies over the chest and
 * disappears into it. Two tones is how flat illustration has always solved
 * that, and here the second tone comes from the registry like everything
 * else, so the separation survives a theme change.
 */
export type FigureRole = 'figure' | 'near' | 'chair';

/**
 * A shape to draw. Two kinds, because the figure is built two ways.
 *
 * `limb` is a stroked path with a round cap and join, and the stroke width
 * is what gives the body its mass. That is the whole trick of this file: a
 * posture is a handful of joint positions, and the weight is added by the
 * renderer rather than drawn into an outline. It keeps the four postures
 * genuinely comparable, since nothing varies between them except where the
 * joints are, and it means a posture can be adjusted by moving a point
 * instead of by re-authoring a silhouette.
 */
export type FigureShape =
  | { kind: 'limb'; role: FigureRole; width: number; points: readonly P[] }
  | { kind: 'circle'; role: FigureRole; r: number; cx: number; cy: number };

/**
 * A square box, so the figure can sit in a square slot on a card and in a
 * wider one in session without two sets of coordinates.
 */
export const FIGURE_VIEWBOX = { width: 100, height: 100 } as const;

/** A joint, in viewBox units. */
type P = readonly [number, number];

/**
 * Where the body is. Facing left, which is forward on a right-to-left page.
 *
 * Eight points describe a seated person well enough for posture to read at
 * 40 pixels, which is the size that actually has to work: the figure is
 * small on a case card and only a little larger in session.
 */
type Joints = {
  head: P;
  neck: P;
  shoulder: P;
  elbow: P;
  hand: P;
  hip: P;
  knee: P;
  ankle: P;
  /** The front of the shoe. Short, but without it the leg ends in a stump
   *  and the whole figure stops reading as a person. */
  toe: P;
};

/**
 * Points rather than an SVG path string, and that is the decision that let
 * the phone keep its dependency list.
 *
 * A round-capped straight segment is the same shape as a rectangle of the
 * stroke's width, as long as the length, rotated about its midpoint, with
 * a border radius of half the width. So the web draws these as one `<svg>`
 * and React Native draws them as plain `View`s, from the same numbers, with
 * no drawing library on either side and nothing to keep in step. Had this
 * file emitted path strings, the phone would have needed `react-native-svg`
 * or a second drawing of the same person.
 */
export function limbPath(points: readonly P[]): string {
  return points.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
}

const line = (...points: P[]): readonly P[] => points;

/** Thicknesses, in viewBox units. The torso is the heaviest thing in the
 *  figure and the arm the lightest, which is roughly true of a person and
 *  is what stops the drawing reading as a stick figure. */
const TORSO = 17;
const THIGH = 13;
const SHIN = 9;
const ARM = 8;
const NECK = 7;
const HEAD = 9;

function body(j: Joints): FigureShape[] {
  return [
    // Back to front. The neck is drawn before the head so the head sits on
    // it rather than the join showing, and the near arm is last because it
    // is the thing in front of everything else.
    { kind: 'limb', role: 'figure', width: NECK, points: line(j.head, j.neck) },
    { kind: 'limb', role: 'figure', width: TORSO, points: line(j.neck, j.hip) },
    { kind: 'limb', role: 'figure', width: THIGH, points: line(j.hip, j.knee) },
    { kind: 'limb', role: 'figure', width: SHIN, points: line(j.knee, j.ankle) },
    { kind: 'limb', role: 'figure', width: SHIN, points: line(j.ankle, j.toe) },
    { kind: 'circle', role: 'figure', r: HEAD, cx: j.head[0], cy: j.head[1] },
    { kind: 'limb', role: 'near', width: ARM, points: line(j.shoulder, j.elbow, j.hand) },
  ];
}

/**
 * The chair. The same in every posture on purpose: it is the fixed thing
 * the body is read against, and a chair that moved with the sitter would
 * make the posture harder to see rather than easier.
 *
 * Thin, and in its own quieter role, so it never competes with the person
 * sitting on it.
 */
const CHAIR: FigureShape[] = [
  { kind: 'limb', role: 'chair', width: 3, points: line([32, 70], [72, 70]) },
  { kind: 'limb', role: 'chair', width: 3, points: line([70, 70], [70, 26]) },
  { kind: 'limb', role: 'chair', width: 3, points: line([36, 70], [36, 93]) },
  { kind: 'limb', role: 'chair', width: 3, points: line([68, 70], [68, 93]) },
];

/**
 * The four postures, as joints.
 *
 * Read the `hip` and `neck` of each against one another and the posture is
 * there in the numbers: `leaving` has the neck behind the hip, `forward`
 * has it a long way in front, and `edge` has the whole body shifted toward
 * the front of the seat.
 */
const POSTURES: Record<Posture, Joints> = {
  /*
   * Coat still on, checking the watch. Pushed back into the chair with the
   * head tipped back and away, feet drawn in under the seat, and the arm
   * folded up across the body to the other wrist. Everything points away
   * from the person asking.
   */
  leaving: {
    head: [64, 23],
    neck: [59, 38],
    shoulder: [59, 42],
    elbow: [56, 53],
    hand: [49, 48],
    hip: [60, 62],
    knee: [38, 66],
    ankle: [37, 90],
    toe: [30, 90],
    },

  /*
   * On the edge of the seat, gaze down and away, hands together in the lap.
   * Weight forward but the body closed: this is not the same as leaning in,
   * and the difference is the head, which here is low rather than up.
   */
  edge: {
    head: [38, 26],
    neck: [45, 38],
    shoulder: [45, 43],
    elbow: [42, 53],
    hand: [37, 60],
    hip: [48, 62],
    knee: [26, 66],
    ankle: [25, 90],
    toe: [18, 90],
    },

  /*
   * Back against the chair, shoulders down, head level, arm resting along
   * the thigh. Not open yet, but no longer braced.
   */
  settled: {
    head: [51, 22],
    neck: [55, 37],
    shoulder: [55, 41],
    elbow: [49, 53],
    hand: [41, 61],
    hip: [58, 62],
    knee: [32, 64],
    ankle: [31, 90],
    toe: [24, 90],
    },

  /*
   * Leaning forward, forearm down to the knee, head up. The one posture
   * where the head is ahead of the hips, which is the whole of what
   * "נשען קדימה" means and the reason it reads at a glance.
   */
  forward: {
    head: [34, 31],
    neck: [45, 41],
    shoulder: [47, 44],
    elbow: [41, 53],
    hand: [35, 60],
    hip: [60, 61],
    knee: [32, 62],
    ankle: [31, 90],
    toe: [24, 90],
    },
};

export function figureShapes(posture: Posture): FigureShape[] {
  return [...CHAIR, ...body(POSTURES[posture])];
}

/**
 * Every posture this module can draw. Exported for the test that holds it
 * to covering the engine's whole vocabulary, so a posture added to the
 * signal bands cannot quietly have no drawing.
 */
export const DRAWN_POSTURES = Object.keys(POSTURES) as Posture[];
