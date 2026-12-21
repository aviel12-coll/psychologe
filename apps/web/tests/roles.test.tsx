import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  CASES,
  CRISIS_TITLE,
  ROLES,
  THERAPIST_ROLE,
  casesForRole,
  getRole,
  roleReady,
} from '@therapy-sim/engine';
import App from '../src/ui/App';

/**
 * The first two screens: choose a role, then choose a person in that role.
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
  it('opens on the role screen, listing every role', () => {
    render(<App />);
    for (const role of ROLES) expect(roleCard(role.label)).toBeTruthy();
    // Not the case list: no case is on this screen.
    for (const c of Object.values(CASES)) {
      expect(screen.queryByText(`${c.name}, ${c.age}`)).toBeNull();
    }
  });

  it('shows the crisis note and the fiction disclaimer before any case is opened', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: CRISIS_TITLE })).toBeTruthy();
    expect(screen.getByText('בדיה. לא כלי הדרכה קליני.')).toBeTruthy();
  });

  it('disables a role with no cases and marks it as in preparation', () => {
    render(<App />);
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
    await user.click(roleCard(getRole(THERAPIST_ROLE).label));
    await user.click(screen.getByRole('button', { name: /לבחירת תפקיד/ }));

    for (const role of ROLES) expect(roleCard(role.label)).toBeTruthy();
  });

  it.each(READY.map((r) => [r.id, r] as const))(
    'leaving a %s run returns to that role\'s case list, not the role screen',
    async (_id, role) => {
      const user = userEvent.setup();
      render(<App />);
      await user.click(roleCard(role.label));
      const first = casesForRole(CASES, role.id)[0]!;
      await user.click(caseCard(first.name, first.age));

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
    await user.click(roleCard(getRole(THERAPIST_ROLE).label));
    const arc = casesForRole(CASES, THERAPIST_ROLE).find((c) => c.mode !== 'assessment');
    expect(arc).toBeTruthy();
    await user.click(caseCard(arc!.name, arc!.age));
    expect(screen.getByRole('button', { name: 'התחל פגישה 1' })).toBeTruthy();
  });

  it('a teacher run is not blind: its first briefing is the classroom, not a diagnosis', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(roleCard(getRole('teacher').label));
    const student = casesForRole(CASES, 'teacher')[0]!;
    await user.click(caseCard(student.name, student.age));
    const first = student.sessions[0]!.briefing.split('\n')[0]!;
    expect(document.body.textContent).toContain(first);
    expect(screen.getByRole('button', { name: 'התחל מפגש 1' })).toBeTruthy();
  });
});
