import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  CASES,
  CRISIS_TITLE,
  OPENING,
  ROLES,
  THERAPIST_ROLE,
  casesForRole,
  getRole,
  isAssessment,
  roleReady,
  startSessionLabel,
} from '@therapy-sim/engine';
import App from '../src/ui/App';

/**
 * The role list and the roster: choose a role, then choose a person in it.
 *
 * Neither is the first screen any more. The opening frame is, and the role
 * list is one quiet press under it; `openRoles` below is that press, and it
 * is in every test here rather than hidden in a `beforeEach` so that each
 * one still reads as the route a player takes.
 *
 * Nothing here hard-codes how many cases a role has or which roles are
 * ready. Those are the engine's answers and they change every time a case
 * lands, so every expectation is derived from `ROLES`, `roleReady` and
 * `casesForRole`. The test asserts that the screen agrees with the registry,
 * which is the contract, rather than with today's registry.
 */

// No globals in this run, so Testing Library's automatic cleanup is not
// installed. See `button.test.tsx`.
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
 * Reach the role list, which now sits one press under the opening frame.
 *
 * The argument for keeping every role listed, the ones with nothing to play
 * included, did not change and is tested below exactly as it was. What
 * changed is where the list lives: three of four disabled is the wrong first
 * fact about a product with eleven authored cases, so the promise is kept and
 * the roadmap is findable rather than first.
 */
async function openRoles(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: OPENING.roles }));
}

/** A role card, found by the label its accessible name starts with. */
function roleCard(label: string): HTMLButtonElement {
  return screen.getByRole('button', { name: new RegExp(`^${label}[.,]`) }) as HTMLButtonElement;
}

/** A case card, by its accessible name, which is exactly "name, age". */
function caseCard(name: string, age: number): HTMLElement {
  return screen.getByRole('button', { name: `${name}, ${age}` });
}

const READY = ROLES.filter((r) => roleReady(CASES, r.id));
const UNREADY = ROLES.filter((r) => !roleReady(CASES, r.id));

describe('role selection', () => {
  it('is one press from the opening, and lists every role', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openRoles(user);
    for (const role of ROLES) expect(roleCard(role.label)).toBeTruthy();
    // Not the case list: no case is on this screen.
    for (const c of Object.values(CASES)) {
      expect(screen.queryByText(`${c.name}, ${c.age}`)).toBeNull();
    }
  });

  /**
   * Asserted against the screen the app actually opens on, which is now the
   * opening frame rather than this one. Both carry them, and both have to:
   * the crisis note has to be on the page before anybody opens a case, and
   * the disclaimer before any choice at all.
   */
  it('shows the crisis note and the fiction disclaimer before any case is opened', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: CRISIS_TITLE })).toBeTruthy();
    expect(screen.getByText(OPENING.fiction)).toBeTruthy();
  });

  it('disables a role with no cases and marks it as in preparation', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openRoles(user);
    for (const role of UNREADY) {
      const card = roleCard(role.label);
      expect(card.disabled).toBe(true);
      expect(within(card).getByText('בהכנה')).toBeTruthy();
    }
    for (const role of READY) {
      const card = roleCard(role.label);
      expect(card.disabled).toBe(false);
      expect(within(card).queryByText('בהכנה')).toBeNull();
    }
  });

  it('choosing the therapist shows exactly the therapist cases', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openRoles(user);
    const therapist = getRole(THERAPIST_ROLE);
    await user.click(roleCard(therapist.label));

    expect(screen.getByRole('heading', { level: 1, name: therapist.pickerTitle })).toBeTruthy();
    const mine = casesForRole(CASES, THERAPIST_ROLE);
    expect(mine.length).toBeGreaterThan(0);
    // The card is a person and nothing else (see blind.test.tsx); the
    // appointment wording moved to the doorway screen.
    for (const c of mine) expect(caseCard(c.name, c.age)).toBeTruthy();
    for (const c of Object.values(CASES).filter((c) => !mine.includes(c))) {
      expect(screen.queryByText(`${c.name}, ${c.age}`)).toBeNull();
    }
  });

  it.each(READY.map((r) => [r.id, r] as const))(
    'choosing %s shows its own title and only its own cases',
    async (_id, role) => {
      const user = userEvent.setup();
      render(<App />);
      await openRoles(user);
      await user.click(roleCard(role.label));

      expect(screen.getByRole('heading', { level: 1, name: role.pickerTitle })).toBeTruthy();
      const mine = casesForRole(CASES, role.id);
      for (const c of mine) expect(caseCard(c.name, c.age)).toBeTruthy();
      for (const c of Object.values(CASES).filter((c) => !mine.includes(c))) {
        expect(screen.queryByText(`${c.name}, ${c.age}`)).toBeNull();
      }
    },
  );

  it('back from a case list returns to the role screen', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openRoles(user);
    await user.click(roleCard(getRole(THERAPIST_ROLE).label));
    await user.click(screen.getByRole('button', { name: /לבחירת תפקיד/ }));

    for (const role of ROLES) expect(roleCard(role.label)).toBeTruthy();
  });

  it.each(READY.map((r) => [r.id, r] as const))(
    'leaving a %s run returns to that role\'s case list, not the role screen',
    async (_id, role) => {
      const user = userEvent.setup();
      render(<App />);
      await openRoles(user);
      await user.click(roleCard(role.label));
      const first = casesForRole(CASES, role.id)[0]!;
      await user.click(caseCard(first.name, first.age));
      // A role the door is for opens on the frame rather than in the run, so
      // the way into the hour is one more press. A role that is not blind
      // goes straight to its briefing, as it always did. The label is the
      // engine's, because an assessment hour has no number to count.
      const start = screen.queryByRole('button', {
        name: startSessionLabel(role, 0, isAssessment(first)),
      });
      if (start) await user.click(start);

      // In the session, with the role's own way back.
      expect(
        screen.getByRole('heading', { level: 1, name: `${first.name}, ${first.age}` }),
      ).toBeTruthy();
      await user.click(screen.getByRole('button', { name: role.backToList }));

      expect(screen.getByRole('heading', { level: 1, name: role.pickerTitle })).toBeTruthy();
    },
  );

  it('a therapist arc keeps its start button wording', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openRoles(user);
    await user.click(roleCard(getRole(THERAPIST_ROLE).label));
    const arc = casesForRole(CASES, THERAPIST_ROLE).find((c) => c.mode !== 'assessment');
    expect(arc).toBeTruthy();
    await user.click(caseCard(arc!.name, arc!.age));
    expect(screen.getByRole('button', { name: 'התחל פגישה 1' })).toBeTruthy();
  });

  it('a teacher run is not blind: its first briefing is the classroom, not a diagnosis', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openRoles(user);
    await user.click(roleCard(getRole('teacher').label));
    const student = casesForRole(CASES, 'teacher')[0]!;
    await user.click(caseCard(student.name, student.age));
    const first = student.sessions[0]!.briefing.split('\n')[0]!;
    expect(document.body.textContent).toContain(first);
    expect(screen.getByRole('button', { name: 'התחל מפגש 1' })).toBeTruthy();
  });
});
