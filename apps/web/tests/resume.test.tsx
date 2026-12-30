import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OPENING, SAVE_KEY, initGame, itay, noa, serialize } from '@therapy-sim/engine';
import type { GameState } from '@therapy-sim/engine';
import App from '../src/ui/App';

/**
 * Coming back to a run.
 *
 * The browser half of saving sat in `src/app/save.ts` with nothing
 * importing it, so the web build had no save and no resume: closing the tab
 * ended the run, while the same run on the phone survived the screen
 * locking. The engine's format, its migration chain and this adapter were
 * all written and tested; only the wiring was missing.
 *
 * Two of these tests are about the save being read and written at all. The
 * rest are about the resume screen keeping its mouth shut: it is the one
 * screen that knows which case a blind run is, and a helpful summary of
 * where you left off would hand over the complaint the run exists to
 * withhold, on the way back in, before a word is said.
 */

afterEach(cleanup);
beforeEach(() => localStorage.clear());

/** A save on disk, exactly as the engine writes one. */
function put(state: GameState): void {
  localStorage.setItem(SAVE_KEY, serialize(state));
}

const midRun = (): GameState => ({
  ...initGame(itay, 7, { blind: true }),
  phase: 'session_summary',
  sessionIndex: 2,
});

describe('a saved run', () => {
  it('is offered rather than resumed or discarded for you', async () => {
    put(midRun());
    render(<App />);

    expect(screen.getByRole('heading', { name: 'עצרת באמצע' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'להמשיך משם' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'להתחיל מחדש' })).toBeTruthy();
    // And not the opening frame, which is what the app opens on otherwise.
    expect(screen.queryByRole('heading', { name: OPENING.title })).toBeNull();
  });

  it('comes back at the point it stopped, not at the beginning', async () => {
    const user = userEvent.setup();
    put(midRun());
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'להמשיך משם' }));

    // The third session, because the save was taken after the second. A
    // fresh game would offer the first.
    expect(screen.getByRole('button', { name: 'התחל פגישה 3' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: `${itay.name}, ${itay.age}` })).toBeTruthy();
  });

  it('is thrown away only when the player says so', async () => {
    const user = userEvent.setup();
    put(midRun());
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'להתחיל מחדש' }));

    expect(screen.getByRole('heading', { name: OPENING.title })).toBeTruthy();
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
  });

  /**
   * The save starts when the hour does, which is one press later than it
   * used to be: choosing somebody now opens the door on the opening frame,
   * and the run is only mounted when the player steps through it. A tab
   * closed while a stranger is standing in the doorway has nothing to save,
   * which is the honest answer rather than a regression.
   */
  it('is written as the run goes, so a closed tab is not a lost run', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();

    await user.click(screen.getByRole('button', { name: OPENING.choose }));
    await user.click(screen.getByRole('button', { name: `${itay.name}, ${itay.age}` }));
    await user.click(screen.getByRole('button', { name: 'התחל פגישה 1' }));

    const raw = localStorage.getItem(SAVE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw!).caseId).toBe(itay.id);
  });
});

describe('the resume screen', () => {
  /**
   * The screen that knows who it is. Everything else on the way into a
   * blind run has been stripped of the clinical clause, and this one is
   * handed the whole case id.
   */
  it('says who, and nothing a blind run was keeping from the player', () => {
    put({ ...initGame(noa, 3, { blind: true }), phase: 'in_session' });
    render(<App />);

    expect(screen.getByText(`${noa.name}, ${noa.age}`)).toBeTruthy();

    const text = document.body.textContent ?? '';
    expect(text).not.toContain(noa.presenting);
    for (const topic of noa.topics) expect(text).not.toContain(topic);
  });

  it('says where in the run it stopped', () => {
    put({ ...initGame(itay, 7, { blind: true }), phase: 'in_session' });
    render(<App />);
    expect(screen.getByText(/באמצע הפגישה/)).toBeTruthy();
  });

  it('prints no hidden number', () => {
    // The four vitals are the dashboard the player is never shown, and a
    // save carries them. A screen summarizing "where you left off" is
    // exactly where one would get printed.
    const state: GameState = {
      ...initGame(itay, 7, { blind: true }),
      phase: 'in_session',
      vitals: { alliance: 37, distress: 71, insight: 63, defenses: 41 },
    };
    // None of them may be a number the screen is allowed to show: the age
    // is on the card, and picking 29 for a man who is 29 would fail this
    // test for the wrong reason.
    for (const v of Object.values(state.vitals)) expect(v).not.toBe(itay.age);
    put(state);
    render(<App />);

    const text = document.body.textContent ?? '';
    for (const n of Object.values(state.vitals)) {
      expect(text, `printed the hidden number ${n}`).not.toMatch(
        new RegExp(`(^|[^0-9])${n}([^0-9]|$)`),
      );
    }
  });
});

describe('a save this build cannot use', () => {
  it('is ignored when it names a case that no longer exists', () => {
    put({ ...initGame(itay, 7, { blind: true }), caseId: 'someone-who-left-the-roster' });
    render(<App />);

    // Not a crash, and not a resume offer for somebody who is not there.
    expect(screen.getByRole('heading', { name: OPENING.title })).toBeTruthy();
  });

  it('is ignored when it will not parse', () => {
    localStorage.setItem(SAVE_KEY, '{"schemaVersion":4,"caseId":');
    render(<App />);
    expect(screen.getByRole('heading', { name: OPENING.title })).toBeTruthy();
  });

  it('is ignored when it is not a save at all', () => {
    localStorage.setItem(SAVE_KEY, '"hello"');
    render(<App />);
    expect(screen.getByRole('heading', { name: OPENING.title })).toBeTruthy();
  });
});
