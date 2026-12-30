import type { Posture } from '@therapy-sim/engine';

/**
 * The patient, drawn.
 *
 * WHY THERE IS A FIGURE AT ALL
 *
 * The game's whole subject is reading a person: the vitals are hidden and
 * the player infers them from behaviour. Until now that behaviour arrived
 * only as sentences, so a game about noticing posture was asking the player
 * to read about posture. This draws it.
 *
 * WHY IT IS A DRAWING AND NOT A DIAGRAM
 *
 * The first two attempts at this file built the figure out of straight
 * segments with round caps, because that shape is also a rounded rectangle
 * and the phone could therefore draw it with plain views and no drawing
 * library. It was a clever saving and it bought a stick figure. A jointed
 * armature reads as an armature however carefully the thicknesses are
 * chosen, and the thing the player is supposed to meet is a person.
 *
 * So this file is a small vector kit instead: Catmull-Rom curves through
 * authored points, limbs as tapered closed outlines rather than strokes,
 * and a head per patient. The phone pays for that with `react-native-svg`,
 * which is the dependency the earlier design existed to avoid. That was the
 * right trade to look at and the wrong one to keep: the dependency is in
 * Expo's own version table, and the alternative was shipping a diagram.
 *
 * WHAT IS SHARED AND WHAT IS NOT
 *
 * Everything here is points and path strings. Nothing is a colour and
 * nothing is a platform type. The apps map `FigureTone` to theme tokens and
 * hand the paths to their own renderer, so one set of coordinates serves
 * the phone and the web and a posture is adjusted in one place.
 *
 * These patients are fictional and the app says so on its first screen.
 * Flat tone, visible line, no modelling and no texture: nothing here may be
 * mistaken for a photograph of a real person, and the drawing is built so
 * that it cannot drift that way.
 *
 * WHY THE FACE CARRIES IDENTITY AND THE BODY CARRIES STATE
 *
 * A patient's face is the same face in every posture. Hair, glasses, a
 * beard, the set of the jaw: those say who this is, and they are authored
 * once per character and never vary. What varies is the body, and it varies
 * only with the posture the signals report. That split is what lets three
 * patients and four postures be twelve drawings without twelve drawings
 * being authored, and it is also true of people, which is the better
 * argument: you do not get a different face when you lean forward.
 *
 * HOW A POSTURE IS CHOSEN
 *
 * Not from `alliance`. The thresholds live once, in the engine's signal
 * bands, and `postureFor()` reads the posture off the signals the player is
 * being shown. The figure and the sentence under it are the same fact, so
 * the figure cannot be leaning forward above a line that says he is
 * checking his watch.
 */

/** A point, in viewBox units. */
type P = readonly [number, number];

/**
 * A square box, so the figure can sit in a square slot on a card and in a
 * wider one in session without two sets of coordinates.
 */
export const FIGURE_VIEWBOX = { width: 100, height: 100 } as const;

/**
 * The same drawing, cropped to what it is actually of.
 *
 * The square box above exists so a figure can sit in a square slot on a
 * card, and on a card the margin around it is right: a thumbnail wants air.
 * On the opening frame the figure is the subject rather than a thumbnail,
 * and the same square leaves a quarter of the frame's largest element empty.
 *
 * These numbers are the bounding box of the chair plus the tallest pose,
 * with a little room at the top for hair. They are one rectangle rather
 * than a per-pose fit on purpose: the whole point of the opening is that
 * the empty chair and the person who arrives in it are drawn into the same
 * box, and a crop that varied with the posture would move the chair between
 * the two frames, which is the one thing that design may not do.
 */
export const FIGURE_CROP = { x: 16, y: 14, width: 70, height: 82 } as const;

/**
 * Which colour a shape takes, named for what it is rather than for a value.
 *
 * Six roles, and the theme's `FigurePalette` says what each one is. Nothing
 * in this file is a colour, which is what lets one drawing serve two themes
 * and two colour schemes; and nothing here is an interface token either,
 * which is what lets the interface go on promising it is monochrome while
 * the patient is not.
 *
 * `hair` is its own role and not the line filled. It was the line, back
 * when the drawing had no colour, and the price was that hair inverted with
 * the scheme: a patient went grey at dusk. Hair is part of who somebody is,
 * so it is theirs now.
 *
 * `top` and `legs` rather than `shirt` and `trousers`, because the drawing
 * does not know whether Noa's is a blouse or a cardigan and should not
 * decide. Eyes and shoes are `ink`: they are the line, filled.
 *
 * The player's accent is deliberately absent. The accent is their own
 * trace, and the patient is not that.
 */
export type FigureTone = 'ink' | 'skin' | 'hair' | 'top' | 'legs' | 'chair';

/**
 * One shape to draw: a path, what fills it, what outlines it.
 *
 * A path string rather than points, because the curves are the point of
 * this file and a renderer that had to rebuild them would be a second
 * drawing of the same person. Both renderers are now dumb on purpose: they
 * choose colours for tones and do nothing else.
 */
export type FigureShape = {
  d: string;
  fill?: FigureTone;
  stroke?: FigureTone;
  /** Stroke width, in viewBox units. Ignored without `stroke`. */
  width?: number;
};

/**
 * Two line weights, because one is what a diagram has.
 *
 * `OUTLINE` carries the silhouette and `DETAIL` carries everything inside
 * it. The ratio is what tells the eye which lines describe the form and
 * which describe a feature, and it is the cheapest thing in this file that
 * makes the result look drawn rather than plotted.
 */
const OUTLINE = 2;
const DETAIL = 1.3;

/* ------------------------------------------------------------------ *
 * The kit
 * ------------------------------------------------------------------ */

/** Two decimals is under half a pixel at any size this is drawn at. */
const f = (n: number): string => (Math.round(n * 100) / 100).toString();

/**
 * A smooth path through the given points, as cubic Béziers.
 *
 * Catmull-Rom with the standard sixth-of-the-span control points, which
 * passes through every authored point rather than near it. That is what
 * makes the shapes below editable: a jaw is moved by moving the jaw, not by
 * solving for a handle.
 */
function smooth(points: readonly P[], closed: boolean): string {
  const n = points.length;
  if (n < 2) return '';

  const at = (i: number): P => {
    const j = closed ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i));
    return points[j] ?? [0, 0];
  };

  const head = at(0);
  let d = `M${f(head[0])} ${f(head[1])}`;

  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2[0])} ${f(p2[1])}`;
  }

  return closed ? `${d} Z` : d;
}

/**
 * A limb, as a closed tapered outline.
 *
 * The spine is where the bone is and the widths are how thick the body is
 * at each of those points; the outline is the two offset sides joined up
 * and smoothed. Taper is the whole difference between a limb and a tube,
 * and a tube is what the previous two attempts drew.
 *
 * The ends come out rounded rather than cut off, because the smoothing runs
 * across the two corner points at each end, and that is also what a brush
 * does.
 */
function limb(spine: readonly P[], widths: readonly number[]): string {
  const near: P[] = [];
  const far: P[] = [];

  for (let i = 0; i < spine.length; i++) {
    const here = spine[i] ?? [0, 0];
    const before = spine[Math.max(0, i - 1)] ?? here;
    const after = spine[Math.min(spine.length - 1, i + 1)] ?? here;

    const dx = after[0] - before[0];
    const dy = after[1] - before[1];
    const len = Math.hypot(dx, dy) || 1;
    const half = (widths[i] ?? widths[widths.length - 1] ?? 1) / 2;

    // The normal, which is the direction the body has width in.
    const nx = (-dy / len) * half;
    const ny = (dx / len) * half;

    near.push([here[0] + nx, here[1] + ny]);
    far.push([here[0] - nx, here[1] - ny]);
  }

  return smooth([...near, ...far.reverse()], true);
}

/** An oval, as points, so it transforms like everything else. */
function oval(cx: number, cy: number, rx: number, ry: number, steps = 12): P[] {
  const out: P[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
}

/**
 * Move authored points into the figure.
 *
 * The head and the collar are drawn in their own local space and placed:
 * the head around the skull's centre, the collar around the base of the
 * neck. Baking the transform into the points here, rather than emitting a
 * `transform` attribute, is what keeps the two renderers identical. React
 * Native's SVG and the browser's agree about `d` and have disagreed about
 * almost everything else this repository has asked them both to do.
 */
function place(points: readonly P[], at: P, angle: number, scale: number): P[] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return points.map(([x, y]) => {
    const sx = x * scale;
    const sy = y * scale;
    return [at[0] + sx * c - sy * s, at[1] + sx * s + sy * c] as P;
  });
}

const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const shift = (p: P, dx: number, dy: number): P => [p[0] + dx, p[1] + dy];

/** The angle of a→b, for placing a thing along the body rather than on it. */
const angleOf = (a: P, b: P): number => Math.atan2(b[1] - a[1], b[0] - a[0]);

/* ------------------------------------------------------------------ *
 * The body
 * ------------------------------------------------------------------ */

/**
 * Where the body is, in a posture. Facing left, which is forward on a
 * right-to-left page.
 *
 * Nine points and a head angle. That is few enough to author four of by
 * hand and compare, and the comparison is the thing: these four postures
 * are read against each other, so they have to be the same drawing moved
 * rather than four drawings.
 */
type Pose = {
  head: P;
  neck: P;
  shoulder: P;
  elbow: P;
  wrist: P;
  hip: P;
  knee: P;
  ankle: P;
  /** The front of the shoe. */
  toe: P;
  /**
   * The absolute angle of the head, not one relative to the spine.
   *
   * Absolute because that is the observation. A patient leaning forward
   * with his head up is looking at you; the same lean with the head down is
   * someone studying the floor, and those are different people to be in a
   * room with. Tying the head to the spine would have collapsed them.
   */
  tilt: number;
};

/**
 * How a particular person is built.
 *
 * Small multipliers rather than a second set of joints, so that build never
 * becomes a way to accidentally author a fifth posture.
 */
type Build = {
  /** Torso and limb thickness. */
  bulk: number;
  /** Head size. */
  head: number;
};

/**
 * The four postures, as poses.
 *
 * Read `neck` against `hip` in each and the posture is already there in the
 * numbers: `leaving` has the neck behind the hip, `forward` has it a long
 * way in front, and `edge` has the whole body shifted toward the front of
 * the seat.
 */
const POSES: Record<Posture, Pose> = {
  /*
   * Coat still on, checking the watch. Pushed back into the chair, chin
   * lifted and turned away, feet drawn in under the seat, the near arm
   * folded up across the body to the other wrist. Everything points away
   * from the person asking.
   */
  leaving: {
    head: [65, 23],
    neck: [61, 36],
    shoulder: [61, 40],
    elbow: [59, 52],
    wrist: [49, 48],
    hip: [61, 62],
    knee: [38, 65],
    ankle: [37, 88],
    toe: [29, 89],
    tilt: 0.22,
  },

  /*
   * On the edge of the seat, gaze down and away, hands together in the lap.
   * Weight forward but the body closed, which is not the same as leaning
   * in: the difference is the head, low here rather than up.
   */
  edge: {
    head: [41, 23],
    neck: [46, 36],
    shoulder: [46, 40],
    elbow: [45, 52],
    wrist: [38, 58],
    hip: [49, 62],
    knee: [27, 65],
    ankle: [26, 88],
    toe: [18, 89],
    tilt: -0.28,
  },

  /*
   * Back against the chair, shoulders down, head level, arm resting along
   * the thigh. Not open yet, but no longer braced.
   */
  settled: {
    head: [53, 21],
    neck: [56, 35],
    shoulder: [56, 39],
    elbow: [54, 52],
    wrist: [43, 57],
    hip: [59, 62],
    knee: [33, 64],
    ankle: [32, 88],
    toe: [24, 89],
    tilt: -0.02,
  },

  /*
   * Leaning forward, forearm down to the knee, head up. The one posture
   * where the head is ahead of the hips, which is the whole of what
   * "נשען קדימה" means and the reason it reads at a glance.
   */
  forward: {
    head: [39, 30],
    neck: [49, 39],
    shoulder: [51, 42],
    elbow: [48, 53],
    wrist: [38, 59],
    hip: [60, 61],
    knee: [33, 62],
    ankle: [32, 88],
    toe: [24, 89],
    tilt: -0.1,
  },
};

/**
 * The chair. The same in every posture on purpose: it is the fixed thing
 * the body is read against, and a chair that moved with the sitter would
 * make the posture harder to see rather than easier.
 *
 * Thin, and in its own quieter tone, so it never competes with the person
 * sitting on it.
 */
const CHAIR: FigureShape[] = [
  // Four strokes and no silhouette. A filled chair drawn behind a filled
  // person is two masses competing, and the one the player is meant to
  // read is the person; a chair in outline stays furniture.
  { d: smooth([[29, 73], [72, 72.6]], false), stroke: 'chair', width: 3.2 },
  { d: smooth([[70, 73], [71, 50], [69.5, 27]], false), stroke: 'chair', width: 3.2 },
  { d: smooth([[33, 73], [33, 93]], false), stroke: 'chair', width: 3.2 },
  { d: smooth([[70, 73], [70, 93]], false), stroke: 'chair', width: 3.2 },
];

/**
 * The chair with nobody in it.
 *
 * The opening frame needs the room before the person arrives, and the only
 * thing in this file that is furniture rather than anatomy is the chair.
 * This is an extraction and not new art: `figureShapes()` below returns
 * exactly these four shapes first, and `tests/figure.test.ts` holds the two
 * to agreeing, so an empty chair cannot drift away from the chair somebody
 * is sitting in.
 *
 * A copy, because a caller that pushed onto the returned array would be
 * editing every figure the process draws afterwards, and the bug would look
 * like a rendering fault.
 */
export function chairShapes(): FigureShape[] {
  return CHAIR.map((shape) => ({ ...shape }));
}

/** A leg, from the hip to the toe: thigh, shin and shoe. */
function leg(p: Pose, bulk: number, tone: FigureTone): FigureShape[] {
  const thigh = limb(
    [p.hip, lerp(p.hip, p.knee, 0.5), p.knee],
    [15.5 * bulk, 13.5 * bulk, 11 * bulk],
  );
  const shin = limb(
    [p.knee, lerp(p.knee, p.ankle, 0.55), p.ankle],
    [11 * bulk, 9 * bulk, 7.5 * bulk],
  );

  // The shoe, as its own shape rather than another segment. A foot is the
  // one part of a seated figure that is nothing like a tapered tube, and
  // leaving it as one is what made the earlier drawings end in a stump.
  const heel: P = shift(p.ankle, 2.5, 3.2);
  const shoe = smooth(
    [
      shift(p.ankle, 2.2, -2.5),
      heel,
      [p.toe[0] + 1.5, p.toe[1] + 3.4],
      [p.toe[0] - 1.2, p.toe[1] + 2.2],
      [p.toe[0] - 0.5, p.toe[1] - 1],
      shift(p.ankle, -2.6, -2.2),
    ],
    true,
  );

  return [
    { d: thigh, fill: tone, stroke: 'ink', width: OUTLINE },
    { d: shin, fill: tone, stroke: 'ink', width: OUTLINE },
    { d: shoe, fill: 'ink', stroke: 'ink', width: OUTLINE },
  ];
}

/**
 * An arm, from the shoulder to the hand.
 *
 * Short sleeves, and that is a drawing decision before it is a wardrobe
 * one. Three of the four postures put a forearm across the body, and an
 * arm in the same tone as the chest it lies on is a pair of lines that read
 * as a crease. Bare forearm against clothed chest is a tone change, which
 * is how flat illustration has always separated a near limb from the mass
 * behind it.
 */
function arm(p: Pose, bulk: number, sleeve: FigureTone): FigureShape[] {
  const upper = limb(
    [p.shoulder, lerp(p.shoulder, p.elbow, 0.55), p.elbow],
    [12.5 * bulk, 9.5 * bulk, 8 * bulk],
  );
  const fore = limb(
    [p.elbow, lerp(p.elbow, p.wrist, 0.5), p.wrist],
    [8 * bulk, 6.8 * bulk, 5.4 * bulk],
  );

  // The hand, which is a shape and not a dot: a dot at the end of a forearm
  // is the thing that reads as a pin.
  const a = angleOf(p.elbow, p.wrist);
  const hand = smooth(place(oval(1.8, 0, 3, 2.5, 10), p.wrist, a, 1), true);

  return [
    { d: upper, fill: sleeve, stroke: 'ink', width: OUTLINE },
    { d: fore, fill: 'skin', stroke: 'ink', width: OUTLINE },
    { d: hand, fill: 'skin', stroke: 'ink', width: OUTLINE },
  ];
}

/** The torso, as a tapered trunk from the seat to the base of the neck. */
function torso(p: Pose, bulk: number): FigureShape {
  const spine = [p.hip, lerp(p.hip, p.neck, 0.36), lerp(p.hip, p.neck, 0.72), p.neck];
  return {
    d: limb(spine, [19 * bulk, 20.5 * bulk, 21 * bulk, 11.5 * bulk]),
    fill: 'top',
    stroke: 'ink',
    width: OUTLINE,
  };
}

/* ------------------------------------------------------------------ *
 * The faces
 * ------------------------------------------------------------------ */

/**
 * A head, in its own space: the origin is the centre of the skull, x runs
 * to the right, and the face looks toward negative x.
 *
 * Three-quarter rather than profile, which costs a far eye and a little
 * foreshortening and buys a person who is in the room with you rather than
 * one being observed from the side. The skull is about 23 units across and
 * 25 tall, so a head is around a quarter of the seated figure: a touch
 * larger than a person's, which is what drawn characters have always done
 * and is the only reason a face survives being 16 pixels wide on a case
 * card.
 */
const SKULL: readonly P[] = [
  [0.5, -12.6],
  [-6, -11.4],
  [-10, -7],
  [-11.4, -1],
  [-11, 4],
  [-8, 8.4],
  [-3.6, 10.8],
  [2, 10],
  [6.4, 7],
  [9.4, 2],
  [10.5, -4],
  [7, -10.4],
];

/** The ear, drawn before the hair so that hair can cover it. */
const EAR: readonly P[] = oval(5.8, 0.6, 2.3, 3.3, 10);

/** The nose: an interior line, which is how three-quarter views draw one. */
const NOSE: readonly P[] = [
  [-8.4, 0.2],
  [-10.4, 2.8],
  [-8.2, 3.8],
];

/**
 * A face, as the parts that are the same for everyone.
 *
 * The eyes are filled rather than outlined, and that is a size decision:
 * at a case card's scale an outlined eye is a grey smudge and a filled one
 * is still an eye.
 */
type Eyes = {
  /** The eye on the near side of the turn, and the foreshortened far one. */
  near: P;
  far: P;
  /** How open the eyes are. Lowered, in the postures that look away. */
  open: number;
};

type Face = {
  /** Filled ink, over the skull. The strongest thing saying who this is. */
  hair: readonly P[];
  /** A second ink mass: a bun, a beard. Drawn after the hair. */
  extras?: readonly { points: readonly P[]; closed: boolean; stroke?: boolean }[];
  /** Round, or a V, or a collar. In torso space: see `collar()`. */
  neckline: readonly P[];
  /** Two lenses and a bridge, for the one patient who wears them. */
  glasses?: boolean;
  /**
   * What the mouth is drawn in. `ink` on skin for most faces, and `skin` on
   * the one face where a beard has already filled that part of the head: a
   * dark line on a dark mass is nothing, and the opening of a mouth in a
   * beard is lighter than the beard anyway.
   */
  mouth?: FigureTone;
  build: Build;
};

/**
 * Itay, 29, software engineer.
 *
 * Short hair with the fringe still in it, and glasses, which are doing more
 * work than they look: they are the one identity cue in this set that
 * survives being drawn at sixteen pixels, and he is the patient the player
 * meets first.
 */
const ITAY: Face = {
  hair: [
    [-11, -3.5],
    [-12.2, -8],
    [-6.5, -13.5],
    [1, -14],
    [7.5, -11.5],
    [11.5, -5],
    [11.8, 1],
    [9, -1.5],
    [5, -6.5],
    [-0.5, -9],
    [-5, -8.2],
    [-8, -6.2],
    [-10.2, -7],
  ],
  neckline: [
    [-5, 4],
    [0, 6.5],
    [5, 4],
  ],
  glasses: true,
  build: { bulk: 1, head: 0.84 },
};

/**
 * Noa, 34, biology teacher.
 *
 * Hair taken back off the face into a low knot, with one strand that got
 * away. The knot is the silhouette cue and the strand is the thing that
 * stops the silhouette looking severe; between them they are the whole
 * difference between this head and a smaller version of the next one.
 */
const NOA: Face = {
  hair: [
    [-10.8, -4.6],
    [-11.8, -8.4],
    [-6, -13.5],
    [1.5, -13.8],
    [8, -11],
    [11.8, -4.5],
    [11.6, 2],
    [8.5, 0],
    [5, -5],
    [-0.5, -7.5],
    [-5.5, -6.5],
    [-9.2, -6],
  ],
  extras: [
    // The knot, behind the nape.
    { points: oval(13.4, 4.6, 4.6, 4.2, 12), closed: true },
    // The strand, in front of the ear.
    { points: [[-9.8, -2.5], [-11.6, 2], [-10.4, 5.8]], closed: false, stroke: true },
  ],
  neckline: [
    [-4.5, 3.5],
    [0, 8.5],
    [4.5, 3.5],
  ],
  build: { bulk: 0.88, head: 0.8 },
};

/**
 * Yigal, 58, self-employed electrician of twenty-five years.
 *
 * A receded hairline and a short full beard, and he is drawn heavier than
 * the other two. He is written as the patient nothing about whom looks
 * urgent, and the drawing has to agree with that: a figure the player reads
 * as solid and unremarkable is the figure they stop looking at, which is
 * the mistake his case exists to catch.
 */
const YIGAL: Face = {
  hair: [
    [-5.5, -7.6],
    [-3, -11],
    [2, -12.6],
    [7.5, -11],
    [11.4, -5],
    [11.4, 2.5],
    [8.5, 0.5],
    [6.5, -4],
    [2, -6.6],
    [-2.5, -6.4],
  ],
  extras: [
    {
      points: [
        [6.8, 1.8],
        [8.4, 7.2],
        [3, 11.8],
        [-4, 12.8],
        [-9.6, 9.6],
        [-11.2, 5.2],
        [-9.6, 3.6],
        [-5, 4.6],
        [0.5, 4],
        [4.4, 1.4],
      ],
      closed: true,
    },
  ],
  mouth: 'skin',
  neckline: [
    [-6, 3],
    [-2.5, 7],
    [0, 3.5],
    [2.5, 7],
    [6, 3],
  ],
  build: { bulk: 1.14, head: 0.86 },
};

/**
 * Avi, 23, eighteen months out of the army and between jobs.
 *
 * Cropped close, the way it was cut for him and has been ever since. The
 * hair sits nearer the skull than anyone else's here, which is the whole
 * cue: at card size he is the one with no hair silhouette at all, and that
 * reads young and unfussed rather than styled.
 *
 * Nothing in the drawing is prickly. He is written as the patient whose
 * irritability a player misreads as character, and a figure drawn to look
 * difficult would hand that over before he opens his mouth.
 */
const AVI: Face = {
  hair: [
    [-10.4, -6.4],
    [-11.2, -9.6],
    [-6, -13.6],
    [1, -14],
    [7.6, -11.6],
    [11.2, -5.6],
    [11.4, 0],
    [9.4, -2.6],
    [6.6, -7.4],
    [1, -10],
    [-4.6, -9.6],
    [-8.6, -8.6],
  ],
  neckline: [
    [-5.5, 3.5],
    [0, 7],
    [5.5, 3.5],
  ],
  build: { bulk: 0.95, head: 0.84 },
};

/**
 * Bracha, 71, widowed seven months ago after forty-eight years.
 *
 * Short and set, with the volume a weekly appointment puts in it. She is
 * the one patient who is entirely cooperative, and the hair agrees: it is
 * the only head here that has been arranged on purpose.
 *
 * Drawn smaller in the body and slightly smaller in the head than the
 * other adults. Her case is the one where the judgement is the whole task,
 * so nothing about the figure is allowed to look frail enough to answer
 * the question for the player.
 */
const BRACHA: Face = {
  hair: [
    [-10.2, -6.6],
    [-12.4, -10.2],
    [-6.5, -15],
    [1.5, -15.2],
    [9, -12.4],
    [13, -5.4],
    [12.6, 2.4],
    [9.6, -0.6],
    [6.4, -6.4],
    [0.5, -9],
    [-5, -8.4],
    [-8.8, -8],
  ],
  extras: [
    // One set curl in front of the ear, which is what keeps the mass from
    // reading as a cap pulled on.
    { points: [[-9.4, -4], [-11.4, -1], [-9.8, 1.6]], closed: false, stroke: true },
  ],
  neckline: [
    [-5, 3],
    [-2, 6],
    [0, 3.2],
    [2, 6],
    [5, 3],
  ],
  build: { bulk: 0.92, head: 0.82 },
};

/**
 * Dana, 31, four months after her daughter was born.
 *
 * Hair up and off her neck, high and quick, with what did not make it into
 * the knot left at the front. Noa's knot is low at the nape and tidy;
 * this one is above the ear and is not, and at sixteen pixels that
 * difference in where the mass sits is the whole of what tells them apart.
 *
 * It is also the only thing in the drawing that is allowed to look tired.
 * She is written as the patient who is doing everything right at enormous
 * cost, and a figure that looked exhausted would be the app answering the
 * question the functioning axis exists to ask.
 */
const DANA: Face = {
  hair: [
    [-10.6, -5.2],
    [-11.6, -9.2],
    [-6, -14],
    [1.5, -14.2],
    [8.4, -11.4],
    [12, -5],
    [11.8, 1.6],
    [8.8, -0.4],
    [5.4, -5.4],
    [-0.5, -8],
    [-5.8, -7],
    [-9.4, -6.6],
  ],
  extras: [
    // The knot, high and behind rather than low at the nape.
    { points: oval(10.6, -9.4, 4.4, 4, 12), closed: true },
    // What got away from it, at the temple.
    { points: [[-10.2, -5.8], [-12.4, -2], [-11, 2.4]], closed: false, stroke: true },
  ],
  neckline: [
    [-6, 3],
    [0, 7.5],
    [6, 3],
  ],
  build: { bulk: 0.95, head: 0.82 },
};

/**
 * Ran, 52, twenty-two years in warehouse logistics, let go in February.
 *
 * Thinning on top and kept short, no beard. He and Yigal are the two
 * middle-aged men and they have to be told apart at a glance, so the beard
 * is Yigal's alone and Ran keeps a bare jaw.
 *
 * He is the case where the room looks fine, and the figure is drawn to
 * look fine: tidy, upright, unremarkable. That is not a decoration on the
 * case, it is the case. A player who reads the affect instead of asking
 * the plain questions leaves with a signed form, and the drawing has to be
 * one of the things that lets them make that mistake.
 */
const RAN: Face = {
  hair: [
    [-6.5, -8.6],
    [-3.5, -11.6],
    [2, -12.8],
    [7.6, -11.2],
    [11.6, -5.2],
    [11.6, 2],
    [9, 0],
    [7, -4.4],
    [2.5, -7.2],
    [-3, -7.4],
  ],
  neckline: [
    [-6, 3],
    [-2.5, 7],
    [0, 3.5],
    [2.5, 7],
    [6, 3],
  ],
  build: { bulk: 1.06, head: 0.85 },
};

/**
 * Shira, 16, referred by the school counsellor.
 *
 * Long, and that is the only silhouette in this set that leaves the head
 * entirely: it falls past the jaw onto the shoulder, so she is the one
 * patient recognisable at card size from the outline alone. Drawn with a
 * larger head on a smaller body than the adults, which is most of what
 * reads as sixteen.
 *
 * She is drawn in the same short sleeves as everyone else, deliberately.
 * Long sleeves would be a true detail about her and the wrong thing to
 * put in a picture: the cuts on her arm are what the hour is for the
 * player to ask about, and the mouth above is drawn level in every posture
 * for exactly the same reason. The figure reports the body, not the file.
 */
const SHIRA: Face = {
  hair: [
    [-10.8, -4],
    [-12, -9],
    [-6, -14.4],
    [2, -14.6],
    [9, -11.6],
    [12.6, -4.4],
    [12.4, 3],
    [9.6, 1],
    [5.6, -4.6],
    [-0.5, -7.4],
    [-6, -6.8],
    [-9.6, -5.6],
  ],
  extras: [
    // The length, down the back and over the shoulder. Drawn with the head
    // and therefore after the trunk, which is the order that puts hair in
    // front of a shoulder instead of behind it.
    {
      points: [
        [10.4, -2],
        [13.6, 4],
        [13.8, 11],
        [11.6, 17.4],
        [6.6, 18.6],
        [7.4, 12.6],
        [7.6, 5.6],
        [6.4, 0.4],
      ],
      closed: true,
    },
  ],
  neckline: [
    [-5, 3.5],
    [0, 7],
    [5, 3.5],
  ],
  build: { bulk: 0.84, head: 0.88 },
};

/**
 * Alon, 14, ninth grade, back row of a literature class.
 *
 * The youngest on the roster, and the build carries almost all of it: the
 * smallest body under the largest head here. Fourteen is not a short adult,
 * and getting that ratio right matters more than anything drawn on the
 * face.
 *
 * The fringe is long enough to be in the way and is not tidied, which is
 * the one thing about him a drawing is allowed to say. He is written as
 * tired rather than hostile, and the figure must not editorialise past
 * that: his opening vitals already put him slumped and off your eye, so
 * the posture says it and the face does not have to.
 */
const ALON: Face = {
  hair: [
    [-11.4, -3.4],
    [-12.4, -8.6],
    [-6.4, -14.2],
    [1.6, -14.6],
    [8.6, -11.8],
    [12, -5],
    [11.8, 1.4],
    [9, -0.8],
    [5.4, -5.4],
    [-1.4, -6.4],
    [-7.4, -4.6],
    [-10.4, -2.2],
  ],
  neckline: [
    [-5.5, 3.5],
    [0, 7],
    [5.5, 3.5],
  ],
  build: { bulk: 0.78, head: 0.92 },
};

/**
 * Doron, 44, who booked the appointment himself and brought his own
 * formulation with him.
 *
 * Neat, and the neatness is the point: a side parting that somebody put
 * there on purpose. He is articulate, cooperative and pleasant, and every
 * one of those is a reason the hour can go nowhere, so he is the patient
 * who must not look like he needs anything. He is the third clean-shaven
 * man here, which is why the parting carries him: Ran is thinning, Avi is
 * cropped, and this is a full head of hair with a line in it.
 */
const DORON: Face = {
  hair: [
    [-10.8, -6.2],
    [-11.8, -10],
    [-6, -14.2],
    [1.6, -14.4],
    [8.4, -11.6],
    [12, -5],
    [11.8, 1.2],
    [9, -1.4],
    [6, -6.4],
    [0.5, -9.4],
    [-5, -9],
    [-8.8, -8],
  ],
  extras: [
    // The parting, a single stroke. At card size it is one pixel of
    // intent, and it is the difference between combed and merely short.
    { points: [[-4.6, -10.6], [1.6, -11.6], [7, -10.4]], closed: false, stroke: true },
  ],
  neckline: [
    [-6, 3],
    [-2.5, 7],
    [0, 3.5],
    [2.5, 7],
    [6, 3],
  ],
  build: { bulk: 1.02, head: 0.85 },
};

/**
 * Hana, 49, whose mother has lived with her for three years.
 *
 * Hair to the jaw and tucked behind the ear, which is the fifth distinct
 * way of wearing it in this set and had to be: Noa's knot is low, Dana's
 * is high, Shira's is long and loose and Bracha's is short and set. A bob
 * is the one length left that reads at card size.
 *
 * Drawn as somebody who is managing, because she is. Her position is that
 * she does not have a problem, she has a situation, and she is not wrong
 * about the situation; a figure that looked worn down would decide that
 * for the player, and this case exists because the score understates the
 * life rather than the other way round.
 */
const HANA: Face = {
  hair: [
    [-10.8, -4.8],
    [-12, -9],
    [-6.2, -14],
    [1.6, -14.2],
    [8.6, -11.4],
    [12.4, -4.6],
    [12.4, 4.4],
    [9.6, 2.2],
    [6.6, -4],
    [0, -7.6],
    [-5.6, -7],
    [-9.4, -6.2],
  ],
  extras: [
    // The ear left out of it, which is what stops a bob reading as a helmet.
    { points: [[-9.8, -3.2], [-11.2, 0.4], [-9.6, 3.4]], closed: false, stroke: true },
  ],
  neckline: [
    [-4.5, 3.5],
    [0, 8],
    [4.5, 3.5],
  ],
  build: { bulk: 0.94, head: 0.82 },
};

/**
 * Lior, 37, eleven years driving a city bus.
 *
 * A moustache and nothing else on the jaw, which is the only facial hair
 * in this set that is not Yigal's full beard. At the size this is read, a
 * beard is a mass and a moustache is a mark, and the two silhouettes do
 * not collide.
 *
 * Otherwise unremarkable on purpose. He has priced every answer before
 * sitting down and he can tell when he is being managed; the hour turns on
 * being told the truth about the limits of the room, not on anything his
 * face is doing.
 */
const LIOR: Face = {
  hair: [
    [-10.4, -6.8],
    [-11.4, -10],
    [-5.8, -13.8],
    [1.4, -14.2],
    [8, -11.6],
    [11.6, -5.4],
    [11.6, 0.4],
    [9.2, -2.2],
    [6.4, -7],
    [0.6, -9.6],
    [-4.8, -9.2],
    [-8.6, -8.4],
  ],
  extras: [
    {
      points: [
        [-10.6, 3.2],
        [-6.6, 2.6],
        [-2.8, 3.4],
        [-3.6, 5.2],
        [-7, 4.8],
        [-10.2, 5],
      ],
      closed: true,
    },
  ],
  neckline: [
    [-6, 3],
    [-2.5, 7],
    [0, 3.5],
    [2.5, 7],
    [6, 3],
  ],
  build: { bulk: 1.04, head: 0.84 },
};

const FACES: Record<CharacterId, Face> = {
  alon: ALON,
  avi: AVI,
  bracha: BRACHA,
  dana: DANA,
  doron: DORON,
  hana: HANA,
  itay: ITAY,
  lior: LIOR,
  noa: NOA,
  ran: RAN,
  shira: SHIRA,
  yigal: YIGAL,
};

/**
 * Who there is a drawing of.
 *
 * Patient ids rather than a general vocabulary of faces, because a face is
 * authored for a particular person who has an age, a trade and a reason for
 * being in the room. A fourth patient gets a fourth face, drawn for them.
 */
export type CharacterId =
  | 'alon'
  | 'avi'
  | 'bracha'
  | 'dana'
  | 'doron'
  | 'hana'
  | 'itay'
  | 'lior'
  | 'noa'
  | 'ran'
  | 'shira'
  | 'yigal';

export const CHARACTER_IDS: readonly CharacterId[] = [
  'alon',
  'avi',
  'bracha',
  'dana',
  'doron',
  'hana',
  'itay',
  'lior',
  'noa',
  'ran',
  'shira',
  'yigal',
];

/**
 * The drawing for a case, or nothing.
 *
 * `null` rather than a default face, and that is the important half of this
 * function. A patient with no drawing falls back to the lettered mark,
 * which says nothing it does not know; a default face would say that a new
 * patient looks like Itay, which for half the possible patients is a claim
 * the app has no business making. A test holds the three authored cases to
 * having a face, so this returning `null` is a real absence rather than a
 * silent one.
 */
export function characterFor(caseId: string): CharacterId | null {
  return (CHARACTER_IDS as readonly string[]).includes(caseId) ? (caseId as CharacterId) : null;
}

/** The eyes, lowered or level according to where the posture is looking. */
function eyesFor(posture: Posture): Eyes {
  // `edge` is looking at the floor and `leaving` is looking past you. Both
  // get narrowed eyes, from the same band the posture came from, so the
  // gaze and the sentence about the gaze cannot disagree either.
  const open = posture === 'edge' ? 0.62 : posture === 'leaving' ? 0.76 : 1;
  return { near: [-6.3, 0.2], far: [-0.4, -0.2], open };
}

/** Everything inside the skull, plus the skull itself. */
function headShapes(face: Face, posture: Posture, at: P, tilt: number): FigureShape[] {
  const k = face.build.head;
  const put = (points: readonly P[]) => place(points, at, tilt, k);
  const eyes = eyesFor(posture);

  const out: FigureShape[] = [
    { d: smooth(put(EAR), true), fill: 'skin', stroke: 'ink', width: DETAIL },
    { d: smooth(put(SKULL), true), fill: 'skin', stroke: 'ink', width: OUTLINE },
  ];

  // Features, under the hair, so a fringe can fall over a brow.
  for (const e of [eyes.near, eyes.far] as const) {
    const wide = e === eyes.near;
    out.push({
      d: smooth(put(oval(e[0], e[1], wide ? 1.45 : 1.1, 1.7 * eyes.open, 10)), true),
      fill: 'ink',
    });
    out.push({
      d: smooth(
        put([
          [e[0] - (wide ? 2 : 1.5), e[1] - 3.6],
          [e[0], e[1] - 4.3],
          [e[0] + (wide ? 1.8 : 1.4), e[1] - 3.7],
        ]),
        false,
      ),
      stroke: 'ink',
      width: DETAIL,
    });
  }

  out.push({ d: smooth(put(NOSE), false), stroke: 'ink', width: DETAIL });

  out.push({ d: smooth(put(face.hair), true), fill: 'hair', stroke: 'ink', width: DETAIL });

  for (const extra of face.extras ?? []) {
    out.push(
      extra.stroke
        ? { d: smooth(put(extra.points), extra.closed), stroke: 'hair', width: DETAIL }
        : { d: smooth(put(extra.points), extra.closed), fill: 'hair', stroke: 'ink', width: DETAIL },
    );
  }

  // The mouth, after the hair and the beard rather than before, because on
  // the bearded face it is drawn *on* the beard. Level, in every posture:
  // this figure reports what the body is doing, and a drawn smile or frown
  // would be the app telling the player what it has just asked them to
  // work out for themselves.
  out.push({
    d: smooth(put([[-8.8, 6], [-6.6, 6.8], [-4.6, 6.2]]), false),
    stroke: face.mouth ?? 'ink',
    width: DETAIL,
  });

  if (face.glasses) {
    for (const e of [eyes.near, eyes.far] as const) {
      const wide = e === eyes.near;
      out.push({
        d: smooth(put(oval(e[0], e[1] - 0.2, wide ? 3.4 : 2.8, 3, 10)), true),
        stroke: 'ink',
        width: DETAIL,
      });
    }
    out.push({
      d: smooth(put([[eyes.near[0] + 3.4, eyes.near[1] - 0.6], [eyes.far[0] - 2.8, eyes.far[1] - 0.8]]), false),
      stroke: 'ink',
      width: DETAIL,
    });
    // The arm of the glasses, back to the ear. Small, and the thing that
    // stops them reading as two circles drawn on a face.
    out.push({
      d: smooth(put([[eyes.near[0] - 3.4, eyes.near[1] - 1.4], [1, -4], [5.4, -1.6]]), false),
      stroke: 'ink',
      width: DETAIL,
    });
  }

  return out;
}

/**
 * The neckline, placed on the torso.
 *
 * Authored in a space whose origin is the base of the neck and whose y runs
 * down the spine, then rotated onto whatever the spine is doing in this
 * posture. A collar drawn in figure coordinates would have to be authored
 * four times and would still slide off the chest in the posture nobody
 * checked.
 */
function collar(face: Face, p: Pose): FigureShape {
  const down = angleOf(p.neck, p.hip) - Math.PI / 2;
  return {
    d: smooth(place(face.neckline, p.neck, down, face.build.bulk), false),
    stroke: 'ink',
    width: DETAIL,
  };
}

/**
 * Every shape in one figure, back to front.
 *
 * The order is the drawing: the far leg and the far arm go down before the
 * trunk so the trunk covers them, the head goes on after the neck so the
 * join never shows, and the near arm is last because it is in front of
 * everything. Getting that wrong does not raise anything; it just quietly
 * produces a person whose arm is inside their chest.
 */
export function figureShapes(character: CharacterId, posture: Posture): FigureShape[] {
  const face = FACES[character];
  const p = POSES[posture];
  const bulk = face.build.bulk;

  // The far leg, a little behind and a little up. One leg is what the
  // earlier versions drew, and a seated figure with one leg reads as a
  // figure missing a leg rather than as a profile. There is no far arm: in
  // a three-quarter view it is behind the trunk, and drawing it bought
  // nothing but a lump at the back of the shoulder.
  const behind: Pose = {
    ...p,
    hip: shift(p.hip, 3, -1),
    knee: shift(p.knee, 4.5, -3),
    ankle: shift(p.ankle, 5, -2.5),
    toe: shift(p.toe, 5, -2.5),
  };

  const neck = limb(
    [shift(p.head, (p.neck[0] - p.head[0]) * 0.45, (p.neck[1] - p.head[1]) * 0.45), p.neck],
    [6.5 * bulk, 9 * bulk],
  );

  return [
    // Through `chairShapes()` rather than the constant, so the chair the
    // opening frame draws on its own and the chair under a sitting person
    // are the same four strokes by construction and not by coincidence.
    ...chairShapes(),
    ...leg(behind, bulk, 'legs'),
    { d: neck, fill: 'skin', stroke: 'ink', width: OUTLINE },
    ...leg(p, bulk, 'legs'),
    torso(p, bulk),
    collar(face, p),
    ...headShapes(face, posture, p.head, p.tilt),
    ...arm(p, bulk, 'top'),
  ];
}

/**
 * Every posture this module can draw. Exported for the test that holds it
 * to covering the engine's whole vocabulary, so a posture added to the
 * signal bands cannot quietly have no drawing.
 */
export const DRAWN_POSTURES = Object.keys(POSES) as Posture[];
