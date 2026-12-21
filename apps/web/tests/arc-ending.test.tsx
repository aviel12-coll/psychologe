import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import {
  MECHANIC_NOTE,
  ROLES,
  initGame,
  itay,
  reviewArc,
  roleForCase,
} from '@therapy-sim/engine';
import type { ArcReview, GameState, Outcome, SessionRecord, Vitals } from '@therapy-sim/engine';
import { ArcEnding } from '../src/ui/ArcEnding';

/**
 * The arc's ending, on screen.
 *
 * `review.test.ts` already proves what `reviewArc` returns. What it cannot
 * prove is that a renderer hands all of it over and adds nothing: the whole
 * object is in the component's hands, and `review.sessions[i].delta` is the
 * hidden model the player was deliberately never shown. The engine has no
 * way to stop a UI printing it.
 *
 * So these are the tests only a UI can make, the ones
 * `docs/blind-intake-and-arc-review.md` lists. They assert on rendered text
 * rather than on props, so a leak through a different route still fails
 * them.
 *
 * Until this component existed the ending was not rendered at all. Itay is
 * the roster's one therapy arc, and his run closed on the last hour's notes
 * under a heading, with no account of what happened across the six hours or
 * why it ended the way it did.
 */

afterEach(cleanup);

const ROLE = roleForCase(itay);

const vitals = (v: Partial<Vitals> = {}): Vitals => ({
  alliance: 40,
  distress: 40,
  insight: 20,
  defenses: 50,
  ...v,
});

/** A finished arc, described by what each hour did to the hidden model. */
function reviewOf(
  hours: { before?: Partial<Vitals>; after?: Partial<Vitals>; techniques?: SessionRecord['techniquesUsed'] }[],
  outcome: Outcome = 'completed',
): ArcReview {
  const history: SessionRecord[] = hours.map((h, i) => ({
    index: i,
    vitalsBefore: vitals(h.before),
    vitalsAfter: vitals(h.after ?? h.before),
    techniquesUsed: h.techniques ?? [],
    turnsUsed: 4,
  }));
  const state: GameState = {
    ...initGame(itay, 1),
    phase: 'case_closed',
    outcome,
    history,
    vitals: history[history.length - 1]?.vitalsAfter ?? vitals(),
  };
  const r = reviewArc(state, itay);
  if (!r) throw new Error('expected an arc review');
  return r;
}

/**
 * The rendered text, as a list of nodes rather than one string.
 *
 * `document.body.textContent` concatenates with nothing between, so a
 * heading "פגישה 1" followed by a leaked "50" reads as "פגישה 150", and any
 * pattern that requires a digit boundary stops matching. The first version
 * of the no-hidden-number test below did exactly that and passed while a
 * delta was on screen, which is how the joining was found.
 */
const parts = (): string[] => {
  const out: string[] = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.textContent?.trim();
    if (text) out.push(text);
  }
  return out;
};

const rendered = () => parts().join(' | ');

describe('the arc ending', () => {
  it('says what happened and why, in the engine words and order', () => {
    const review = reviewOf(
      [{ before: { alliance: 40 }, after: { alliance: 42 } }, { before: { alliance: 42 }, after: { alliance: 20 } }],
      'dropout',
    );
    render(<ArcEnding review={review} role={ROLE} heading="הוא הפסיק להגיע" />);

    expect(screen.getByRole('heading', { name: 'הוא הפסיק להגיע' })).toBeTruthy();
    for (const line of review.closing) expect(screen.getByText(line)).toBeTruthy();

    // In order, and the first line is the outcome and its cause.
    const text = rendered();
    let at = -1;
    for (const line of review.closing) {
      const next = text.indexOf(line);
      expect(next).toBeGreaterThan(at);
      at = next;
    }
  });

  it('names the hour the patient stopped after, rather than only that they did', () => {
    const review = reviewOf(
      [
        { before: { alliance: 40 }, after: { alliance: 40 } },
        { before: { alliance: 40 }, after: { alliance: 42 } },
        { before: { alliance: 42 }, after: { alliance: 12 } },
      ],
      'dropout',
    );
    render(<ArcEnding review={review} role={ROLE} heading="הוא הפסיק להגיע" />);
    expect(rendered()).toContain('הפגישה השלישית');
  });

  it('calls a meeting whatever the role calls it', () => {
    // The therapist's word for a meeting is פגישה, which is also the word
    // the engine's own defaults use, so a component that hardcoded it would
    // be indistinguishable on Itay. Rendered against the teacher's role, it
    // is not: a hardcoded word shows up as the wrong one.
    const teacher = ROLES.find((r) => r.id === 'teacher')!;
    expect(teacher.sessionNoun).not.toBe(ROLE.sessionNoun);

    const review = reviewOf([{ before: { alliance: 40 }, after: { alliance: 55 } }]);
    render(<ArcEnding review={review} role={teacher} heading="הוא נסגר" />);

    expect(screen.getByRole('heading', { name: `${teacher.sessionNoun} 1` })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: `${ROLE.sessionNoun} 1` })).toBeNull();
  });

  it('renders every hour, under the role name for a meeting', () => {
    const review = reviewOf([
      { before: { alliance: 40 }, after: { alliance: 55 } },
      { before: { alliance: 55 }, after: { alliance: 35 } },
      { before: { alliance: 35 }, after: { alliance: 36 } },
    ]);
    render(<ArcEnding review={review} role={ROLE} heading="סוף הקשת" />);

    expect(review.sessions).toHaveLength(3);
    for (const hour of review.sessions) {
      expect(
        screen.getByRole('heading', { name: `${ROLE.sessionNoun} ${hour.index + 1}` }),
        `no heading for hour ${hour.index}`,
      ).toBeTruthy();
      for (const note of hour.notes) expect(screen.getAllByText(note).length).toBeGreaterThan(0);
    }
  });

  it('needs no empty state, because an hour that moved nothing says so', () => {
    const review = reviewOf([{ before: { alliance: 40 }, after: { alliance: 40 } }]);
    // The engine's guarantee, which is why this component has no fallback.
    expect(review.sessions[0]!.notes.length).toBeGreaterThan(0);

    render(<ArcEnding review={review} role={ROLE} heading="סוף הקשת" />);
    expect(rendered()).toContain(review.sessions[0]!.notes[0]);
    expect(rendered()).not.toContain('undefined');
    expect(rendered()).not.toContain('null');
  });

  it('counts the moves and says they are counts', () => {
    const review = reviewOf([
      { before: { alliance: 40 }, techniques: ['validation', 'validation', 'openQuestion'] },
    ]);
    render(<ArcEnding review={review} role={ROLE} heading="סוף הקשת" />);

    for (const t of review.tally) {
      expect(screen.getByText(t.label)).toBeTruthy();
      expect(screen.getAllByText(String(t.count)).length).toBeGreaterThan(0);
    }
    expect(screen.getByText(MECHANIC_NOTE)).toBeTruthy();
  });

  /**
   * The rule the whole module is built around. `signals.ts` exists so the
   * player reads a person rather than a dashboard, and printing one of the
   * four hidden numbers at the end would turn the arc into the dashboard
   * they were not allowed to see.
   */
  it('prints no hidden number anywhere', () => {
    const odd: Vitals = { alliance: 31, distress: 73, insight: 67, defenses: 29 };
    const after: Vitals = { alliance: 81, distress: 14, insight: 53, defenses: 17 };
    const review = reviewOf([{ before: odd, after }]);

    // The deltas are on the object, which is the point: a UI may draw the
    // shape. None of them, and none of the endpoints, may be a character.
    //
    // Derived from the fixture rather than listed, because a list is a
    // guess: an earlier version of it named four deltas, three of which
    // were wrong, and printing `delta.insight` went undetected.
    const forbidden = new Set<number>([
      ...Object.values(odd),
      ...Object.values(after),
      ...Object.values(review.sessions[0]!.delta),
    ]);
    expect(forbidden).toContain(50);
    expect(forbidden).toContain(-14);
    // Nothing a renderer is allowed to show may be in the set, or the test
    // would be unsatisfiable rather than strict.
    for (const t of review.tally) expect(forbidden.has(t.count)).toBe(false);
    expect(forbidden.has(review.sessions.length)).toBe(false);

    render(<ArcEnding review={review} role={ROLE} heading="סוף הקשת" />);

    for (const n of forbidden) {
      const pattern = new RegExp(`(^|[^0-9-])${n}([^0-9]|$)`);
      for (const part of parts()) {
        expect(part, `rendered the hidden number ${n}`).not.toMatch(pattern);
      }
    }
  });

  it('does not turn the four arrivals into a rank', () => {
    const review = reviewOf([{ before: { alliance: 40 }, after: { alliance: 70, insight: 60 } }]);
    render(<ArcEnding review={review} role={ROLE} heading="סוף הקשת" />);

    // The id is a name for a situation, not a label for a player. Rendering
    // it, or a position derived from it, is the judgement review.ts refuses
    // to make.
    for (const id of ['nowhere', 'allianceOnly', 'insightAtCost', 'insightHeld']) {
      expect(rendered()).not.toContain(id);
    }
  });
});
