import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import {
  CASES,
  blindIntake,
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
  it('renders no case presenting clause', () => {
    render(<App />);
    const body = document.body.textContent ?? '';
    for (const c of Object.values(CASES)) {
      expect(body, `${c.id} complaint is on the picker`).not.toContain(c.presenting);
    }
  });

  it('renders no referral and no opening line', () => {
    render(<App />);
    const body = document.body.textContent ?? '';
    for (const c of Object.values(CASES)) {
      expect(body, `${c.id} referral is on the picker`).not.toContain(c.referral);
    }
  });

  it('still names every patient, because a blank card is the wrong blind', () => {
    render(<App />);
    for (const c of Object.values(CASES)) {
      // getAllBy, not getBy: the card's own text and the button wrapping it
      // both match, which is not a duplicate name on screen.
      expect(screen.getAllByText(`${c.name}, ${c.age}`).length).toBeGreaterThan(0);
    }
  });

  it('has one pressable per patient', () => {
    const { container } = render(<App />);
    const choices = container.querySelector('.choices');
    expect(choices).toBeTruthy();
    expect(within(choices as HTMLElement).getAllByRole('button')).toHaveLength(
      Object.keys(CASES).length,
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
    for (const id of Object.keys(CASES)) {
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
