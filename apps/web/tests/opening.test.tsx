import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  CASES,
  CRISIS_TITLE,
  OPENING,
  ROLES,
  SAVE_KEY,
  THERAPIST_ROLE,
  casesForRole,
  deserialize,
  isAssessment,
  roleReady,
  startSessionLabel,
  roleForCase,
} from '@therapy-sim/engine';
import App from '../src/ui/App';

/**
 * The opening frame, held to the three things it is most likely to get
 * wrong.
 *
 * `docs/opening.md` names them and the session that built this was asked to
 * treat them as acceptance criteria rather than as advice: the chair must not
 * move when the door opens, nothing may loop after the frame settles, and
 * reduced motion must be a composed still version rather than the same screen
 * with the animation switched off. Two of the three are checkable here and
 * one is not, so this file is in two halves: contracts asserted against the
 * rendered app, and contracts asserted against the stylesheet, because a
 * `@keyframes` that loops is invisible to jsdom and visible to a regex.
 *
 * What is deliberately *not* here is anything about a pixel. jsdom resolves
 * no layout, so "the chair is at the same coordinates" cannot be asked of it;
 * what can be asked, and is the stronger half of the answer anyway, is
 * whether the chair's DOM node survived the door at all. The measured version
 * was run by hand in a real browser and is written up in the handover.
 */

afterEach(cleanup);

/** See the note in `blind.test.tsx`: one `localStorage` for the whole file. */
beforeEach(() => localStorage.clear());

const THERAPY = casesForRole(CASES, THERAPIST_ROLE);

/** The chair, which is the only `<svg>` on the frame before the door. */
function chairNode(): Element {
  const found = document.querySelector('.room-chair svg');
  expect(found, 'no chair on the opening frame').toBeTruthy();
  return found as Element;
}

describe('the opening frame', () => {
  it('says it is fiction before offering any choice at all', () => {
    render(<App />);

    const fiction = screen.getByText(OPENING.fiction);
    const blind = screen.getByRole('button', { name: OPENING.blind });

    // Both on the first screen, which is the whole requirement. The order in
    // the document is the order a screen reader reads, and the disclaimer
    // comes after the thing it is about on purpose; what matters is that it
    // is never behind a press.
    expect(fiction).toBeTruthy();
    expect(blind).toBeTruthy();
  });

  it('offers two ways through one door, and nothing else to decide', () => {
    render(<App />);

    expect(screen.getByRole('button', { name: OPENING.blind })).toBeTruthy();
    expect(screen.getByRole('button', { name: OPENING.choose })).toBeTruthy();
    // No case is on this screen: the roster is the other way in, not this one.
    for (const c of Object.values(CASES)) {
      expect(screen.queryByText(`${c.name}, ${c.age}`)).toBeNull();
    }
  });

  it('keeps the crisis note on the first screen, below the frame', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: CRISIS_TITLE })).toBeTruthy();
  });

  /**
   * The promise section 4.1 of the design document moved rather than dropped.
   * Every role is still listed and the unready ones are still marked, one
   * press from the opening; `roles.test.tsx` owns the detail of that screen.
   */
  it('keeps every role reachable, in preparation ones included', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: OPENING.roles }));

    for (const role of ROLES) {
      expect(screen.getByRole('button', { name: new RegExp(`^${role.label}[.,]`) })).toBeTruthy();
    }
    expect(ROLES.some((r) => !roleReady(CASES, r.id))).toBe(true);
  });

  it('gives nothing clinical away, before the door or after it', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: OPENING.blind }));

    const body = document.body.textContent ?? '';
    for (const c of Object.values(CASES)) {
      expect(body, `${c.id} complaint is on the opening frame`).not.toContain(c.presenting);
      for (const topic of c.topics) {
        expect(body, `${c.id} carries the topic "${topic}"`).not.toContain(topic);
      }
    }
  });
});

/**
 * Skippable from the first frame.
 *
 * The one piece of game-side guidance the design document found stated
 * outright rather than inferred: an intro has to be skippable from the very
 * first frame, because a beautiful intro you cannot skip becomes an obstacle
 * on the second visit. A second's motion is pleasant once and tiresome on the
 * fortieth load, and being able to cut it short is the only thing that makes
 * a motion of that length defensible.
 */
describe('the entrance', () => {
  /** Which sequence the frame says it is playing, if any. */
  function playing(): string | null {
    return document.querySelector('.room')!.getAttribute('data-play');
  }

  it('plays on the first load of the page', () => {
    render(<App />);
    expect(playing()).toBe('entrance');
  });

  it('is over the moment a key is pressed', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(playing()).toBe('entrance');

    await user.keyboard('{Enter}');

    expect(playing()).toBe('still');
  });

  it('is over the moment the screen is pressed, and the press still lands', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Pressing one of the two ways in skips the entrance *and* opens the
    // door, in that order, which is the behaviour a player who pressed a
    // button expects: the skip must not eat their press.
    await user.click(screen.getByRole('button', { name: OPENING.blind }));

    expect(document.querySelector('.room-person svg')).toBeTruthy();
  });

  /**
   * And it does not play again on the way back out of a run. Skippability
   * covers the first time; this covers every time after it, which is the
   * other way the same frame gets seen over and over. A fresh page load is a
   * fresh first impression and gets the entrance again.
   */
  it('does not replay when the player comes back to the frame', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: OPENING.roles }));
    await user.click(screen.getByRole('button', { name: OPENING.backToDoor }));

    expect(playing()).toBe('still');
  });
});

describe('the door', () => {
  /**
   * The acceptance criterion, in the strongest form jsdom can state.
   *
   * The hazard the design document names is that the doorway lives inside
   * `Session`, which mounts after a case is chosen, so a careless build
   * crosses a React remount at exactly the moment the eye is on the chair.
   * This build does not cross it: the door is a prop change on one mounted
   * component, and the way to prove that is node identity. If the chair were
   * re-created, even into identical markup at identical coordinates, this
   * assertion would fail, and a build that passes it cannot have animated a
   * freshly mounted element.
   */
  it('does not re-create the chair', async () => {
    const user = userEvent.setup();
    render(<App />);

    const before = chairNode();
    await user.click(screen.getByRole('button', { name: OPENING.blind }));
    const after = chairNode();

    expect(after).toBe(before);
  });

  it('puts somebody in the chair without taking the chair away', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: OPENING.blind }));

    expect(document.querySelector('.room-chair svg')).toBeTruthy();
    expect(document.querySelector('.room-person svg')).toBeTruthy();
  });

  /**
   * Hidden, not unmounted, and the difference is the point: the outgoing
   * block keeps its box so that the regions below the chair do not change
   * height, which is the second half of the chair not moving. `aria-hidden`
   * is what stops a screen reader from reading a title that is no longer on
   * the screen.
   */
  it('keeps the frame it left behind, hidden and out of the accessibility tree', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: OPENING.blind }));

    const title = document.querySelector('.room-title');
    expect(title, 'the title block was unmounted, which lets the chair move').toBeTruthy();
    expect(title!.closest('.room-said')!.getAttribute('aria-hidden')).toBe('true');
    expect(title!.closest('.room-said')!.getAttribute('data-shown')).toBe('false');
  });

  /**
   * One heading at a time, and it names whoever arrived.
   *
   * The title line is still in the document after the door, because its box
   * is what holds the chair still, so without `aria-hidden` the frame would
   * expose two level-one headings and the first of them would be a sentence
   * that is no longer on the screen. Focus moves to the way in for the same
   * reason: the button the player pressed is gone.
   */
  it('exposes one heading, and it is the person', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: OPENING.blind }));

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]!.textContent).toMatch(/\d/);
    expect(headings[0]!.textContent).not.toBe(OPENING.title);
    // And the focus went with it: the button the player pressed is hidden
    // now, so leaving focus on it would drop a keyboard player back to the
    // top of the document at the moment the frame changed under them.
    const start = document.querySelector('.room-ways .room-said[data-shown="true"] button');
    expect(document.activeElement).toBe(start);
  });

  it('opens on a stranger, and the run it opens is blind', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: OPENING.blind }));

    // Whoever was drawn is named on the frame, which is the one thing a
    // blind run is never blind about: you are not handed an anonymous
    // person. Exactly one of the therapist's cases is on screen.
    const named = THERAPY.filter((c) =>
      (document.body.textContent ?? '').includes(`${c.name}, ${c.age}`),
    );
    expect(named).toHaveLength(1);
    const drawn = named[0]!;

    // And the hour it leads into is blind, asserted through the save rather
    // than through a prop: the save is the whole of a run, so a frame that
    // handed `Session` a sighted game would be caught here however it did it.
    await user.click(
      screen.getByRole('button', {
        name: startSessionLabel(roleForCase(drawn), 0, isAssessment(drawn)),
      }),
    );
    const raw = localStorage.getItem(SAVE_KEY);
    expect(raw).not.toBeNull();
    const saved = deserialize(raw!);
    expect(saved.caseId).toBe(drawn.id);
    expect(saved.blind).toBe(true);
    // Started, and not sitting on a second copy of the doorway: the door was
    // the briefing.
    expect(saved.phase).toBe('in_session');
  });

  it('opens on the same frame when the person was chosen rather than drawn', async () => {
    const user = userEvent.setup();
    render(<App />);

    const before = chairNode();
    await user.click(screen.getByRole('button', { name: OPENING.choose }));
    const wanted = THERAPY[0]!;
    await user.click(screen.getByRole('button', { name: `${wanted.name}, ${wanted.age}` }));

    // Back on the opening frame with the door open on the person they
    // picked, which is the claim that these are two ways through one thing
    // rather than two screens. The chair is a new node here and has to be:
    // the roster really did replace the frame in between.
    expect(document.querySelector('.room-person svg')).toBeTruthy();
    expect(document.body.textContent).toContain(wanted.referral);
    expect(before.isConnected).toBe(false);
  });
});

/**
 * The two rules that live in the stylesheet, read off disk.
 *
 * Same route and same reason as `rtl.test.tsx` next door: `?raw` comes back
 * empty under vitest and `import.meta.url` is an http URL in jsdom, so the
 * length check below guards every assertion after it.
 */
describe('the motion rules', () => {
  const CSS = readFileSync(resolve(process.cwd(), 'apps/web/src/ui/styles.css'), 'utf8');

  it('actually read the stylesheet', () => {
    expect(CSS.length).toBeGreaterThan(1000);
  });

  /**
   * NOTHING LOOPS.
   *
   * The single most important instruction in the design document, and the
   * one a later change is most likely to undo, because a breathing gradient
   * is the most tempting thing anybody can add to a screen like this. It is
   * also the line between this product and a wellness app: an ambient loop is
   * the product in Calm, and here it would be a thing the player watches
   * instead of looking through, minutes before somebody in distress says
   * something hard.
   *
   * Asserted on the properties rather than on a count of animations, so a
   * sixth keyframe is free and an infinite one is not.
   */
  it('runs no animation forever, and none that reverses', () => {
    const rules = CSS.replace(/\/\*[\s\S]*?\*\//g, '');

    expect(rules).not.toMatch(/\binfinite\b/);
    expect(rules).not.toMatch(/animation-iteration-count\s*:/);
    expect(rules).not.toMatch(/\balternate(-reverse)?\b/);
    // A loop can also be spelled as a very large count.
    expect(rules).not.toMatch(/animation[^;}]*\s\d{3,}\s*(?:;|\})/);
  });

  /**
   * Reduced motion is a composition, not a disablement.
   *
   * These are different things and only one of them is a design. The test
   * for it is that the reduced-motion block does two things rather than one:
   * it takes the five staggered beats off the elements inside the frame, and
   * it gives the frame itself a single fade to replace them. A block that
   * only contained `animation: none` would be the screen with the animation
   * switched off, which is what this is written to prevent.
   */
  it('replaces the entrance under reduced motion rather than removing it', () => {
    const at = CSS.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(at).toBeGreaterThan(-1);
    const block = CSS.slice(at);

    // The beats are taken off the elements that had them.
    expect(block).toMatch(/\[data-play='entrance'\]\s+\.room-seat/);
    // And the frame itself is given one fade in their place.
    expect(block).toMatch(/\[data-play='entrance'\]\s*\{\s*animation:\s*appear/);
    // The door survives as a crossfade, because "somebody came in" is
    // information: a reduced-motion player must not get a cut where
    // everybody else gets an event.
    expect(block).toMatch(/\[data-play='door'\]\s+\.room-person/);
    expect(block).toMatch(/animation:\s*appear\s+200ms/);
  });

  /**
   * What makes `FIGURE_CROP` safe.
   *
   * A few of the poses reach above the top of the crop the opening frame
   * draws them in, and `packages/design/tests/figure.test.ts` says so rather
   * than pretending otherwise. The reason it does not matter is this
   * declaration: the `<svg>` does not clip, so a head drawn a little above
   * the box paints into the room. Remove it and the crop starts cutting hair
   * off in one posture of one character, which is exactly the kind of thing
   * nobody looks for.
   */
  it('lets the drawing paint outside its box', () => {
    expect(CSS).toMatch(/\.figure\s*\{[^}]*overflow:\s*visible/);
    expect(CSS).toMatch(/\.room-seat svg\s*\{[^}]*overflow:\s*visible/);
  });

  /**
   * Every state is reachable with no animation at all.
   *
   * The house rule for motion in this app, and what makes a skip free: the
   * light's open width is a static declaration that the widening keyframe
   * resolves to, rather than a value that only exists at the end of a
   * keyframe. If these two ever disagree, a skipped door lands somewhere the
   * frame cannot otherwise be.
   */
  it('states the open door as a still value and not only as a keyframe', () => {
    const open = /\.room-light\.open\s*\{\s*inline-size:\s*([^;]+);/.exec(CSS);
    const widen = /@keyframes widen\s*\{[\s\S]*?to\s*\{\s*inline-size:\s*([^;]+);/.exec(CSS);

    expect(open?.[1]).toBeTruthy();
    expect(widen?.[1]).toBe(open?.[1]);
  });
});
