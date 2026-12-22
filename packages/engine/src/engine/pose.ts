import type { Vitals } from './types';

/**
 * What the figure is doing, as data.
 *
 * `readSignals` turns the hidden model into sentences. This turns the same
 * model into a posture, and the two have to agree, because they are on the
 * screen at once and a drawing that contradicts its own caption is worse
 * than no drawing. So every field here is banded on the same thresholds as
 * a band in `signals.ts`, and `tests/pose.test.ts` holds that: a figure
 * cannot show anything the sentence beside it did not already say.
 *
 * ## What this returns, and what it refuses to
 *
 * Enums. Not pixels, not colours, not a file name, not a duration in
 * milliseconds. The engine does not know that a renderer exists, let alone
 * that one of them is SVG and the other `react-native-svg`, and the moment
 * a number here means a transform the invariant is gone and the C++ port
 * has a layout engine in it. A renderer decides what `posture: 'forward'`
 * looks like; this decides that he is leaning in.
 *
 * It also refuses a continuous scalar, and that is the one deliberate
 * departure from the plan this was built from. A `settle: 0..1` for easing
 * a transition is convenient and it is the alliance with the decimal point
 * moved: a renderer that printed it, or drew a bar the width of it, would
 * have put the hidden model on the screen in a way the bands never do. The
 * fog of war is the product. Easing belongs to whoever is drawing, who can
 * see the pose change and has a clock of their own.
 *
 * `Vitals` rather than `GameState`, so this cannot start depending on the
 * phase, the transcript or the turn counter, and so a test can ask it about
 * a person who does not exist in any run.
 *
 * No `voice`. A posture is not gendered: there is no male way to sit on the
 * edge of a chair. The caption is where Hebrew forces the choice, and
 * `readSignals` already makes it.
 */

/** The whole body, from the alliance. How much of the room they are taking. */
export type Posture =
  /** Coat still on, angled at the door. */
  | 'withdrawn'
  /** On the edge of the chair. */
  | 'guarded'
  /** Back in the chair, weight down. */
  | 'settled'
  /** Leaning in, waiting on you. */
  | 'forward';

/** Where the eyes are. Also the alliance: it is the same band. */
export type Gaze = 'away' | 'flickers' | 'meets';

/** The chest. From distress, and only at the top of it. */
export type Breath = 'even' | 'shallow';

/** The hands, from distress at either end of the scale. */
export type Hands =
  /** In the lap, doing nothing in particular. */
  | 'rest'
  /** Turning the ring, over and over. */
  | 'ring'
  /** Open, slack, not holding anything. The flat end. */
  | 'slack';

/** The brow, from insight. The only channel where the face does any work. */
export type Brow =
  /** Nothing to read. */
  | 'flat'
  /** Describing the pattern, from the outside. */
  | 'knit'
  /** The moment it lands. */
  | 'lifted';

/** The mouth, from the defenses. Barely a shape at all. */
export type Mouth =
  /** A line. */
  | 'closed'
  /** Pressed, two words at a time. */
  | 'clipped'
  /** Open. Things are spilling. */
  | 'open';

export type Pose = {
  posture: Posture;
  gaze: Gaze;
  breath: Breath;
  hands: Hands;
  brow: Brow;
  mouth: Mouth;
  /**
   * The coat is still on.
   *
   * Its own field rather than part of `withdrawn`, because it is a layer a
   * renderer draws or does not, and because it is the one thing in the
   * picture a player can name out loud without being told. It comes off the
   * same band as the sentence about the coat.
   */
  coat: boolean;
};

/**
 * The resting figure: someone sitting there, telling you nothing.
 *
 * Exported because both renderers need something to draw before the first
 * turn and between cases, and because every test of "says no more than the
 * caption" is a comparison against this.
 */
export const NEUTRAL_POSE: Pose = {
  posture: 'settled',
  gaze: 'flickers',
  breath: 'even',
  hands: 'rest',
  brow: 'flat',
  mouth: 'closed',
  coat: false,
};

/*
 * The thresholds below are not independently chosen. Each one is a band in
 * `signals.ts`, copied deliberately rather than imported: the bands there
 * are a list of sentences with predicates attached, and exporting the
 * predicates to be reused here would make one list serve two purposes and
 * neither of them clearly. The agreement is held by test instead, which is
 * the only way it would survive someone editing one of the two files.
 */

export function readPose(v: Vitals): Pose {
  return {
    posture:
      v.alliance <= 20
        ? 'withdrawn'
        : v.alliance <= 45
          ? 'guarded'
          : v.alliance <= 70
            ? 'settled'
            : 'forward',

    /* Two bands, not four: the alliance sentence changes at 45 from a gaze
       that is averted to one that is sometimes met, and above 70 it is
       held. Below 45 the drawing must not distinguish 12 from 40, because
       the caption does not. */
    gaze: v.alliance <= 45 ? 'away' : v.alliance <= 70 ? 'flickers' : 'meets',

    breath: v.distress >= 75 ? 'shallow' : 'even',

    hands: v.distress >= 50 && v.distress < 75 ? 'ring' : v.distress < 25 ? 'slack' : 'rest',

    brow: v.insight >= 70 ? 'lifted' : v.insight >= 45 ? 'knit' : 'flat',

    /* The middle band of the defenses, answering a question other than the
       one asked, has no face in it. It is a sentence about content, and a
       mouth cannot show that a different question was answered. Left as the
       default on purpose: a pose that invented a shape for it would be the
       drawing claiming to know something the text does not. */
    mouth: v.defenses >= 70 ? 'clipped' : v.defenses < 25 ? 'open' : 'closed',

    coat: v.alliance <= 20,
  };
}

/**
 * Whether two poses would be drawn the same.
 *
 * For a renderer deciding whether anything changed this turn, so that the
 * figure holds still when the model moved inside a band. Without it the
 * natural implementation is to re-run the transition on every turn, and a
 * figure that twitches on a turn where nothing shifted is telling the
 * player that something did.
 */
export function samePose(a: Pose, b: Pose): boolean {
  return (
    a.posture === b.posture &&
    a.gaze === b.gaze &&
    a.breath === b.breath &&
    a.hands === b.hands &&
    a.brow === b.brow &&
    a.mouth === b.mouth &&
    a.coat === b.coat
  );
}
