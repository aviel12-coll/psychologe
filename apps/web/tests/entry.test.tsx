import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CASES, UI, roleOf, t } from '@therapy-sim/engine';
import type { Lang, Text } from '@therapy-sim/engine';
import App from '../src/ui/App';

/**
 * The front door.
 *
 * The app used to open on a list of people with their complaints printed on
 * the cards, which handed the player the answer to the question the hour is
 * supposed to ask. It now opens on one patient, drawn, with the clause
 * withheld until the run is over. These tests hold both halves of that: that
 * the first screen is a session rather than a menu, and that nothing on it
 * leaks what the run exists to withhold.
 *
 * Which patient is drawn is random (the seed is `Math.random` at the app
 * boundary, by design), so nothing here may assume a name. Every assertion
 * is either true of all three cases or reads the drawn one off the heading.
 */

afterEach(cleanup);

/**
 * Which language the document is in right now.
 *
 * Read off `<html>` rather than tracked here, because that attribute is the
 * app's own source of truth: `lang.ts` writes it and `useLang` reads it
 * back. A test that kept its own copy would pass while the two disagreed.
 */
const lang = (): Lang => (document.documentElement.lang === 'en' ? 'en' : 'he');

/** Authored text, in the language the page is currently showing. */
const say = (x: Text): string => t(x, lang());

/** The case the app actually drew, found by the name in the heading. */
function drawn() {
  const heading = screen.getByRole('heading', { level: 1 }).textContent ?? '';
  const found = Object.values(CASES).find((c) => heading.startsWith(say(c.name)));
  expect(found, `no case matches the heading ${JSON.stringify(heading)}`).toBeDefined();
  return found!;
}

describe('the first screen', () => {
  it('is a patient, not a menu', () => {
    render(<App />);
    // The composer is the proof: a list has no text field in it.
    expect(screen.getByRole('textbox')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: say(UI.whoWaits) })).toBeNull();
  });

  it('opens inside the hour, with the patient having spoken first', () => {
    render(<App />);
    const c = drawn();
    const opener = c.nodes[c.sessions[0]!.entryNode]!;
    expect(document.body.textContent).toContain(say(opener.text));
  });

  it('never prints the clinical clause of the patient it drew', () => {
    render(<App />);
    expect(document.body.textContent).not.toContain(drawn().presenting);
  });

  it('prints no case clause at all, whichever one was drawn', () => {
    render(<App />);
    for (const c of Object.values(CASES)) {
      expect(document.body.textContent).not.toContain(c.presenting);
    }
  });

  it('withholds the first briefing, which names the complaint in prose', () => {
    render(<App />);
    const briefing = drawn().sessions[0]?.briefing;
    if (briefing) expect(document.body.textContent).not.toContain(briefing);
  });

  it('says who made the appointment instead', () => {
    render(<App />);
    expect(document.body.textContent).toContain(say(drawn().referral));
  });

  it('keeps the fiction line and real help reachable from the list', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(say(UI.backToList)) }));
    expect(document.body.textContent).toContain(say(UI.fiction));
    expect(document.body.textContent).toContain('1201');
  });
});

describe('the figure', () => {
  it('is on the screen inside the session', () => {
    const { container } = render(<App />);
    expect(container.querySelector('svg.figure')).toBeTruthy();
  });

  it('is hidden from a screen reader, because the words below it are better', () => {
    const { container } = render(<App />);
    expect(container.querySelector('svg.figure')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('carries the pose as data rather than as a style', () => {
    const { container } = render(<App />);
    const svg = container.querySelector('svg.figure')!;
    for (const key of ['posture', 'gaze', 'breath', 'hands', 'brow', 'mouth']) {
      expect(svg.getAttribute(`data-${key}`), key).toBeTruthy();
    }
  });

  it('draws no skin: every colour it uses comes from the palette', () => {
    const { container } = render(<App />);
    const svg = container.querySelector('svg.figure')!;
    // No `fill` or `stroke` attribute on any node: the stylesheet paints it,
    // and the stylesheet is held to palette properties by its own test.
    for (const node of svg.querySelectorAll('*')) {
      expect(node.getAttribute('fill')).toBeNull();
      expect(node.getAttribute('stroke')).toBeNull();
    }
  });
});

describe('the turn counter', () => {
  it('says what running out costs, on the first hour, in the right room', () => {
    render(<App />);
    const c = drawn();
    if (c.mode === 'assessment') return;
    /* Asked of the role rather than spelled out here. The therapist's
       stake is that he does not come back and the teacher's is that he
       stops trying, and a test that knew only the first sentence would
       fail the day a second role shipped, which is exactly what it did. */
    const stake = roleOf(c.role).stake;
    expect(document.body.textContent).toContain(say(c.voice === 'f' ? stake.f : stake.m));
  });

  it('spells the count rather than printing a digit beside a noun', () => {
    // Stated as the absence of the digit rather than as a list of spellings:
    // the engine's table is the place that knows the words, and a second
    // copy of it here would be the convention this repository keeps getting
    // caught by. `turnsLine` has its own test for the wording.
    render(<App />);
    expect(document.body.textContent).toContain('פניות');
    expect(document.body.textContent).not.toMatch(/\d+\s*פניות/);
  });
});

describe('the list, now that it is not the front door', () => {
  it('offers the blind entry back', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(say(UI.backToList)) }));
    expect(screen.getByRole('button', { name: /לקחת את מי שמחכה/ })).toBeTruthy();
  });

  it('still lets a player choose, and then tells them who they chose', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(say(UI.backToList)) }));

    const c = Object.values(CASES)[0]!;
    fireEvent.click(screen.getByRole('button', { name: new RegExp(say(c.name)) }));

    // A chosen run is not blind, so the clause is not withheld from it.
    expect(document.body.textContent).toContain(say(c.presenting));
  });
});
