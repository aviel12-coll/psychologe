import { describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach } from 'vitest';
import {
  CASES,
  OPENING,
  ROLES,
  THERAPIST_ROLE,
  blindIntake,
  casesForRole,
  roleReady,
  briefingFor,
  initGame,
  intakeRevealed,
  loadCase,
} from '@therapy-sim/engine';
import type { GameState } from '@therapy-sim/engine';
import App from '../src/ui/App';

/**
 * The picker used to answer the hour's question before the player had said
 * a word: name, referral, the patient's first line, and then the complaint
 * in the quietest type on the card. A player who reads "ירידה במצב רוח,
 * קשיי שינה, ירידה בתפקוד" off a card is not assessing anybody.
 *
 * `docs/blind-intake-and-arc-review.md` lists the tests only a UI can make,
 * because the engine cannot enforce any of this: the UI holds the whole
 * `PatientCase` object and reaching past `blindIntake` works. These are
 * those tests. They assert on rendered text rather than on which props a
 * component was handed, so a leak through a different route still fails
 * them.
 */

afterEach(cleanup);

/**
 * The app writes a save on every turn now, and jsdom keeps one
 * `localStorage` for the whole file. Without this, the first test that
 * opens a case leaves a save behind and every test after it opens on the
 * resume screen rather than on the role picker, which is the app behaving
 * correctly and the suite lying about what it rendered.
 */
beforeEach(() => localStorage.clear());


/**
 * The picker is the third screen now: the opening frame, then the role
 * list, then the people in that role. Each ready role's picker is opened in
 * turn, so every case is checked on the screen that actually lists it.
 *
 * The therapist's roster is also one press from the opening, by its second
 * way in, and that route is covered in `opening.test.tsx`. This one goes the
 * long way round on purpose: it is the route every role has.
 */
async function openPicker(label: string) {
  const user = userEvent.setup();
  const view = render(<App />);
  await user.click(screen.getByRole('button', { name: OPENING.roles }));
  await user.click(screen.getByRole('button', { name: new RegExp(`^${label}[.,]`) }));
  return view;
}
const READY = ROLES.filter((r) => roleReady(CASES, r.id));

/** Blind runs are a therapist's; see Session in App.tsx. */
const THERAPY = casesForRole(CASES, THERAPIST_ROLE);

/** Every clinical string the blind screens are not allowed to render. */
function secrets() {
  const out: string[] = [];
  for (const c of Object.values(CASES)) {
    out.push(c.presenting);
    out.push(...c.topics);
  }
  return out;
}

describe('the picker gives nothing away', () => {
  it.each(READY.map((r) => [r.id, r] as const))('%s: renders no presenting clause', async (_, role) => {
    await openPicker(role.label);
    const body = document.body.textContent ?? '';
    for (const c of Object.values(CASES)) {
      expect(body, `${c.id} complaint is on the picker`).not.toContain(c.presenting);
    }
  });

  it.each(READY.map((r) => [r.id, r] as const))('%s: renders no referral', async (_, role) => {
    await openPicker(role.label);
    const body = document.body.textContent ?? '';
    for (const c of Object.values(CASES)) {
      expect(body, `${c.id} referral is on the picker`).not.toContain(c.referral);
    }
  });

  it.each(READY.map((r) => [r.id, r] as const))(
    '%s: still names every one of its people, because a blank card is the wrong blind',
    async (_, role) => {
      await openPicker(role.label);
      for (const c of casesForRole(CASES, role.id)) {
        // getAllBy, not getBy: the card's own text and the button wrapping it
        // both match, which is not a duplicate name on screen.
        expect(screen.getAllByText(`${c.name}, ${c.age}`).length).toBeGreaterThan(0);
      }
    },
  );

  it.each(READY.map((r) => [r.id, r] as const))('%s: has one pressable per person', async (_, role) => {
    const { container } = await openPicker(role.label);
    const choices = container.querySelector('.choices');
    expect(choices).toBeTruthy();
    expect(within(choices as HTMLElement).getAllByRole('button')).toHaveLength(
      casesForRole(CASES, role.id).length,
    );
  });
});

/**
 * The engine half, asserted here too because these are the invariants the
 * screens above are built on. If `blind` ever stopped defaulting through
 * the picker, the UI tests would still pass against a non-blind run.
 */
describe('a run started from the picker is blind', () => {
  const blind = (id: string): GameState => initGame(loadCase(id), 1, { blind: true });

  it('withholds the first briefing entirely', () => {
    for (const id of THERAPY.map((c) => c.id)) {
      expect(briefingFor(blind(id), loadCase(id)), `${id} briefing leaked`).toBeNull();
    }
  });

  it('gives the briefing back on later sessions', () => {
    const c = loadCase('noa');
    const later: GameState = { ...blind('noa'), sessionIndex: 1 };
    // Only meaningful for a case that has a second session to brief.
    if (c.sessions.length > 1) expect(briefingFor(later, c)).not.toBeNull();
  });

  it('holds the reveal back until the run is over', () => {
    expect(intakeRevealed(blind('noa'))).toBe(false);
  });

  it('releases the reveal at a debrief and at a closed case', () => {
    for (const phase of ['debrief', 'case_closed'] as const) {
      expect(intakeRevealed({ ...blind('noa'), phase })).toBe(true);
    }
  });

  /**
   * Dropout is an outcome with a cause, not a loss condition. A player
   * whose patient stopped coming has earned the answer to the question the
   * run was asking just as much as one who finished.
   */
  it('releases the reveal after a dropout too', () => {
    const dropped: GameState = { ...blind('noa'), phase: 'case_closed', outcome: 'dropout' };
    expect(intakeRevealed(dropped)).toBe(true);
  });

  /** The doorway screen's allowlist must not grow a clinical field. */
  it('exposes nothing clinical through blindIntake', () => {
    const forbidden = secrets();
    for (const c of Object.values(CASES)) {
      const text = JSON.stringify(blindIntake(c));
      for (const s of forbidden) {
        if (s.length < 4) continue;
        expect(text, `${c.id} intake carries "${s}"`).not.toContain(s);
      }
    }
  });
});
