import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  CASES,
  ROLES,
  THERAPIST_ROLE,
  casesForRole,
  getRole,
  loadCase,
  pickCase,
  roleDrawLabel,
  roleReady,
} from '@therapy-sim/engine';
import App from '../src/ui/App';

/**
 * Pressing one button and meeting whoever is next.
 *
 * The roster screen asks the player to choose between strangers, which is a
 * draw they perform by hand while being told it was a decision. The draw
 * button is the honest version of the same move, and the engine has had
 * `startBlindRun` for it since blind intake landed with nothing calling it.
 *
 * What only a UI test can check is the wiring: that the button draws
 * through the engine with the seed the app generated, that it cannot reach
 * past the role the player chose, and that the run it opens is the blind
 * one rather than a fresh game built from scratch two screens later. The
 * last of those is the failure mode worth the file: every screen would look
 * right and the run would quietly not be the one that was drawn.
 */

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** The app saves every turn, and jsdom keeps one localStorage per file. */
beforeEach(() => localStorage.clear());

const READY = ROLES.filter((r) => roleReady(CASES, r.id));

async function openPicker(label: string) {
  const user = userEvent.setup();
  const view = render(<App />);
  await user.click(screen.getByRole('button', { name: new RegExp(`^${label}[.,]`) }));
  return { user, ...view };
}

/**
 * The person a draw lands on, worked out the way the app does it: one
 * `Math.random()` for the seed, then the engine's draw over the roster of
 * the role that was opened.
 */
function expectedDraw(roleId: string, random: number) {
  return pickCase(casesForRole(CASES, roleId), Math.floor(random * 1e9)).patientCase;
}

describe('the draw is offered, in the room the player chose', () => {
  it.each(READY.map((r) => [r.id, r] as const))('%s: offers it in its own words', async (_, role) => {
    await openPicker(role.label);
    expect(screen.getByRole('button', { name: roleDrawLabel(role) })).toBeTruthy();
    expect(screen.getByText(role.drawNote)).toBeTruthy();
    // The roster is still there: sitting with somebody again is a real
    // intention, not a worse version of the first button.
    expect(screen.getAllByText(`${casesForRole(CASES, role.id)[0]!.name}, ${casesForRole(CASES, role.id)[0]!.age}`).length).toBeGreaterThan(0);
  });

  it.each(READY.map((r) => [r.id, r] as const))(
    '%s: draws somebody from this role and nobody else',
    async (_, role) => {
      const roster = casesForRole(CASES, role.id);
      const { user } = await openPicker(role.label);
      await user.click(screen.getByRole('button', { name: roleDrawLabel(role) }));

      const body = document.body.textContent ?? '';
      const met = roster.filter((c) => body.includes(`${c.name}, ${c.age}`));
      expect(met, 'the draw opened on exactly one of this role\'s people').toHaveLength(1);
      for (const c of Object.values(CASES)) {
        if (roster.includes(c)) continue;
        expect(body, `${c.id} belongs to another role`).not.toContain(`${c.name}, ${c.age}`);
      }
    },
  );
});

describe('the draw is the engine\'s', () => {
  /**
   * Two different values, so a button that ignored the seed and always
   * opened the first case on the roster could not pass both. The expected
   * person is computed rather than named: what is under test is that the
   * app draws the way `startBlindRun` does, not which case a literal seed
   * happens to select today.
   */
  it.each([0.07, 0.42, 0.91])('follows the seed it generated (%s)', async (random) => {
    vi.spyOn(Math, 'random').mockReturnValue(random);
    const role = getRole(THERAPIST_ROLE);
    const expected = expectedDraw(role.id, random);

    const { user } = await openPicker(role.label);
    await user.click(screen.getByRole('button', { name: roleDrawLabel(role) }));

    expect(screen.getAllByText(`${expected.name}, ${expected.age}`).length).toBeGreaterThan(0);
  });

  /**
   * The point of going through `startBlindRun` rather than opening the
   * picked case as a fresh game: the patient is the run's first random
   * draw, so the saved run has to start at the cursor after it. A game that
   * started at zero would replay that same number as the session's first
   * weighted branch.
   */
  it('hands the session the run it drew, cursor and all', async () => {
    const random = 0.42;
    vi.spyOn(Math, 'random').mockReturnValue(random);
    const role = getRole(THERAPIST_ROLE);
    const { patientCase, cursor } = pickCase(casesForRole(CASES, role.id), Math.floor(random * 1e9));

    const { user } = await openPicker(role.label);
    await user.click(screen.getByRole('button', { name: roleDrawLabel(role) }));

    // The save is written on mount, and it is the whole of the run.
    const saved = JSON.parse(localStorage.getItem('therapy-sim:save:v1') ?? '{}');
    expect(saved.caseId).toBe(patientCase.id);
    expect(saved.seed).toBe(Math.floor(random * 1e9));
    expect(saved.rngCursor).toBe(cursor);
    expect(saved.blind).toBe(true);
  });
});

describe('what a drawn run shows and withholds', () => {
  it('says nothing clinical about anybody, in the therapist\'s room', async () => {
    const role = getRole(THERAPIST_ROLE);
    const { user } = await openPicker(role.label);
    await user.click(screen.getByRole('button', { name: roleDrawLabel(role) }));

    const body = document.body.textContent ?? '';
    for (const c of Object.values(CASES)) {
      expect(body, `${c.id} complaint is on screen`).not.toContain(c.presenting);
      expect(body, `${c.id} first briefing is on screen`).not.toContain(c.sessions[0]!.briefing);
    }
  });

  /**
   * The predicate, end to end. A teacher's first briefing is the classroom,
   * which lesson and who sits where; withholding it would hide the room
   * rather than a formulation, so a drawn run in that room is not blind and
   * the note is on the screen the draw opens.
   */
  it('still briefs a teacher, because the lesson plan is not a diagnosis', async () => {
    const teacher = ROLES.find((r) => r.id === 'teacher')!;
    if (!roleReady(CASES, teacher.id)) return;

    const { user } = await openPicker(teacher.label);
    await user.click(screen.getByRole('button', { name: roleDrawLabel(teacher) }));

    const body = document.body.textContent ?? '';
    const roster = casesForRole(CASES, teacher.id);
    const met = roster.find((c) => body.includes(`${c.name}, ${c.age}`))!;
    expect(body).toContain(loadCase(met.id).sessions[0]!.briefing);
  });

  /**
   * Backing out of a drawn run and picking somebody by name has to build
   * that person's own fresh game. Leaving the drawn state in place would
   * open the chosen card onto the drawn patient's run, which is the kind of
   * bug that looks like the picker being broken.
   */
  it('does not carry the drawn run into a case chosen afterwards', async () => {
    const role = getRole(THERAPIST_ROLE);
    const { user } = await openPicker(role.label);
    await user.click(screen.getByRole('button', { name: roleDrawLabel(role) }));

    await user.click(screen.getByRole('button', { name: new RegExp(role.backToList.replace('←', '').trim()) }));

    const chosen = casesForRole(CASES, role.id)[0]!;
    await user.click(screen.getByRole('button', { name: `${chosen.name}, ${chosen.age}` }));

    const saved = JSON.parse(localStorage.getItem('therapy-sim:save:v1') ?? '{}');
    expect(saved.caseId).toBe(chosen.id);
    expect(saved.rngCursor).toBe(0);
  });
});
