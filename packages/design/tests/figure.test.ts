import { describe, expect, it } from 'vitest';
import { CASES } from '@therapy-sim/engine';
import { postureFor } from '@therapy-sim/engine';
import type { Posture } from '@therapy-sim/engine';
import {
  CHARACTER_IDS,
  DRAWN_POSTURES,
  FIGURE_CROP,
  FIGURE_VIEWBOX,
  chairShapes,
  characterFor,
  figureShapes,
} from '../src/figure';

/**
 * What a drawing can get wrong without anything failing.
 *
 * The figure has no runtime of its own: it is a pure function from a name
 * and a posture to a list of path strings, and every way it can break is a
 * way that still renders. A `NaN` in a coordinate makes a path the browser
 * silently drops. A posture added to the engine's signal bands with no
 * drawing behind it throws only on the save where a patient first reaches
 * that band. A patient added with no face falls back to the lettered mark,
 * which is correct, but the three authored patients falling back would be a
 * regression nobody would see in a test suite that only ran the engine.
 *
 * So these tests are deliberately about the things an eye cannot check and
 * a screenshot cannot either.
 */

describe('the drawn patients', () => {
  /**
   * The roster grows faster than the drawings do, and the comment above says
   * why that is fine: a patient with no face gets the lettered mark, which
   * is correct. What would be a regression is a face going missing, or a
   * drawing outliving the patient it was drawn for, and neither of those is
   * visible in a suite that only runs the engine. So this checks the
   * drawings against the roster rather than the roster against the drawings.
   */
  it('keeps a face for every patient it has drawn', () => {
    expect(CHARACTER_IDS.length).toBeGreaterThan(0);
    for (const id of CHARACTER_IDS) {
      expect(characterFor(id), `lost the drawing for ${id}`).not.toBeNull();
      expect(CASES[id], `${id} is drawn but is no longer in the roster`).toBeDefined();
    }
  });

  it('has no face for a patient it has never been told about', () => {
    expect(characterFor('someone-else')).toBeNull();
    expect(characterFor('')).toBeNull();
  });

  /*
   * The opening posture of every authored case has to be one this module
   * can draw, and it is the one place the two packages actually meet: the
   * engine decides the posture and this package decides whether there is a
   * drawing of it.
   */
  it('can draw the posture every case opens in', () => {
    for (const c of Object.values(CASES)) {
      expect(DRAWN_POSTURES).toContain(postureFor(c.initialVitals));
    }
  });
});

describe('the postures', () => {
  /*
   * Exhaustive over the engine's vocabulary. `Posture` is a union, so this
   * list is checked by the compiler for being too wide and by this test for
   * being too narrow: a posture added to the signal bands and not drawn
   * fails here rather than on the first save that reaches that band.
   */
  it('covers every posture the signals can report', () => {
    const everyPosture: Posture[] = ['leaving', 'edge', 'settled', 'forward'];
    expect([...DRAWN_POSTURES].sort()).toEqual([...everyPosture].sort());
  });

  it('carries the head forward and back with the posture', () => {
    // Facing left, so forward is a smaller x. The highest point of any of
    // these figures is the top of the head, so where that point sits across
    // the box is where the head is, and the order of the four is the whole
    // of what the player is meant to read at a glance from across a card.
    const head = (p: Posture) => crown(figureShapes('itay', p));
    expect(head('forward')).toBeLessThan(head('edge'));
    expect(head('edge')).toBeLessThan(head('settled'));
    expect(head('settled')).toBeLessThan(head('leaving'));
  });
});

describe('every shape of every figure', () => {
  const all = CHARACTER_IDS.flatMap((c) =>
    DRAWN_POSTURES.map((p) => ({ c, p, shapes: figureShapes(c, p) })),
  );

  it('is drawn, and drawn in a stated tone', () => {
    for (const { c, p, shapes } of all) {
      expect(shapes.length, `${c}/${p}`).toBeGreaterThan(20);
      for (const shape of shapes) {
        expect(shape.d.startsWith('M'), `${c}/${p}: ${shape.d.slice(0, 20)}`).toBe(true);
        // A shape with neither is invisible, which is the one bug in this
        // file that costs nothing at runtime and shows up as a hole.
        expect(shape.fill ?? shape.stroke, `${c}/${p}: shape with no tone`).toBeDefined();
        if (shape.stroke) expect(shape.width, `${c}/${p}: stroke with no width`).toBeGreaterThan(0);
      }
    }
  });

  /*
   * Every coordinate finite and inside the box.
   *
   * `NaN` is the failure this is really for: a browser drops a path
   * containing one without a word, so a geometry change that divides by a
   * zero-length segment would simply make a limb disappear. The bounds are
   * the second half of it, because a figure drawn outside its viewBox is
   * clipped rather than reported.
   */
  it('stays inside the box it is drawn in', () => {
    const room = 4; // The outline's own width can sit proud of the edge.
    for (const { c, p, shapes } of all) {
      for (const shape of shapes) {
        for (const n of shape.d.match(/-?\d+(\.\d+)?/g) ?? []) {
          const v = Number(n);
          expect(Number.isFinite(v), `${c}/${p}: ${shape.d.slice(0, 30)}`).toBe(true);
          expect(v, `${c}/${p}`).toBeGreaterThan(-room);
          expect(v, `${c}/${p}`).toBeLessThan(FIGURE_VIEWBOX.width + room);
        }
      }
    }
  });

  /*
   * Three people rather than one person three times.
   *
   * The faces are what distinguish the patients, and they are authored as
   * point lists that could be copied between characters by an edit meant to
   * fix one of them. Same posture, different patient, different drawing.
   */
  it('draws a different person for each patient', () => {
    for (const p of DRAWN_POSTURES) {
      const drawings = CHARACTER_IDS.map((c) => figureShapes(c, p).map((s) => s.d).join());
      expect(new Set(drawings).size, `${p} is drawn the same for more than one patient`).toBe(
        CHARACTER_IDS.length,
      );
    }
  });

  /*
   * One face per person, in every posture.
   *
   * A patient does not get a different face when they lean forward, and the
   * code that places the head could easily make them: the head is rotated
   * by the posture's own tilt, so a change there could drift into the
   * features. What must not vary is which features are there.
   */
  it('gives each patient the same number of parts in every posture', () => {
    for (const c of CHARACTER_IDS) {
      const counts = DRAWN_POSTURES.map((p) => figureShapes(c, p).length);
      expect(new Set(counts).size, `${c} is built differently in different postures`).toBe(1);
    }
  });
});

/**
 * How far across the box the top of the head is.
 *
 * Read off the drawing rather than from the pose table, because the pose
 * table is not exported and should not be: what this test is about is the
 * figure a player sees, and a posture that was authored leaning forward but
 * drawn leaning back would pass any test that asked the table.
 */
function crown(shapes: readonly { d: string }[]): number {
  let best = Number.POSITIVE_INFINITY;
  let x = NaN;
  for (const shape of shapes) {
    for (const [, px, py] of shape.d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)) {
      if (Number(py) < best) {
        best = Number(py);
        x = Number(px);
      }
    }
  }
  return x;
}

/**
 * The empty chair, which the opening frame draws before anybody arrives.
 *
 * An extraction rather than new art, and this is what holds it to that. The
 * whole design of the opening rests on the empty chair and the chair with
 * somebody in it being the same chair to the pixel: if they ever differ, the
 * door stops reading as a door and starts reading as a cut, and nothing else
 * in the suite would notice, because both would still render a chair.
 */
describe('the chair on its own', () => {
  it('is exactly the chair a seated figure is drawn in', () => {
    const alone = chairShapes();
    expect(alone.length).toBeGreaterThan(0);

    for (const who of CHARACTER_IDS) {
      for (const posture of DRAWN_POSTURES) {
        const seated = figureShapes(who, posture);
        // Back to front: the chair is drawn first, so a person is laid over
        // furniture rather than behind it.
        expect(seated.slice(0, alone.length), `${who}/${posture}`).toEqual(alone);
      }
    }
  });

  it('is only the chair, and all of it', () => {
    // Every shape it returns is furniture, and nothing furniture-toned is
    // left behind in the figure. Filtering on the tone is how this was
    // extracted in the first place; this is the assertion that the filter was
    // complete, which `.slice()` above cannot see on its own.
    const alone = chairShapes();
    for (const shape of alone) {
      expect(shape.fill ?? shape.stroke).toBe('chair');
    }
    const seated = figureShapes('itay', 'settled');
    expect(seated.filter((s) => s.fill === 'chair' || s.stroke === 'chair')).toEqual(alone);
  });

  it('cannot be edited through the array it hands back', () => {
    // A caller that pushed onto it would otherwise be editing every figure
    // the process draws afterwards, and the bug would look like a rendering
    // fault rather than like aliasing.
    const first = chairShapes();
    first.push({ d: 'M0 0', stroke: 'chair' });
    first[0]!.d = 'M9 9';
    const second = chairShapes();
    expect(second).toHaveLength(first.length - 1);
    expect(second[0]!.d).not.toBe('M9 9');
  });

  /**
   * The crop the opening frame draws both of them in.
   *
   * It has to hold the chair, with room for the pen, because the chair is the
   * subject of the frame before anybody arrives and a clipped chair leg would
   * be the first thing a player saw. It does not have to hold every figure,
   * and this is the assertion that says so out loud rather than leaving the
   * next reader to wonder: a few of the poses reach above the top of it, both
   * renderers set `overflow: visible` on the `<svg>` deliberately, and a head
   * drawn a little above the box therefore paints into the room rather than
   * being cut off. `apps/web/tests/opening.test.tsx` holds the stylesheet to
   * keeping that true, because it is what makes this crop safe.
   */
  it('holds the chair, pen and all', () => {
    const { x, y, width, height } = FIGURE_CROP;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(FIGURE_VIEWBOX.width);
    expect(y + height).toBeLessThanOrEqual(FIGURE_VIEWBOX.height);

    // Half the widest stroke in the kit, so a line centred on the boundary
    // does not count as fitting when half of it is outside.
    const pen = 3.2 / 2;
    for (const shape of chairShapes()) {
      for (const [, px, py] of shape.d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)) {
        expect(Number(px)).toBeGreaterThanOrEqual(x + pen);
        expect(Number(px)).toBeLessThanOrEqual(x + width - pen);
        expect(Number(py)).toBeGreaterThanOrEqual(y + pen);
        expect(Number(py)).toBeLessThanOrEqual(y + height - pen);
      }
    }
  });

  /**
   * And it is tighter than the square, which is the only reason it exists.
   *
   * A crop that had drifted back out to the full viewBox would letterbox the
   * subject of the opening frame in a quarter of empty box and nothing would
   * fail. The square is still right on a card, where the figure is a
   * thumbnail and the margin is what makes it read as one.
   */
  it('is tighter than the square a card uses', () => {
    expect(FIGURE_CROP.width).toBeLessThan(FIGURE_VIEWBOX.width);
    expect(FIGURE_CROP.height).toBeLessThan(FIGURE_VIEWBOX.height);
  });
});
