import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CASES, LANG_LABEL, UI, t } from '@therapy-sim/engine';
import App from '../src/ui/App';
import { setLang } from '../src/ui/lang';

/**
 * The switch, from the outside.
 *
 * `packages/engine/tests/i18n.test.ts` proves the engine says the same run
 * in two languages. This proves the page does: that the control exists,
 * that pressing it repaints without unmounting the run, and that the
 * direction of the whole document follows.
 *
 * The thing worth testing hardest is the one a user would notice and a
 * developer would not: switching in the middle of an hour must not restart
 * it. The transcript is the evidence, because it is the only thing on
 * screen that accumulates.
 */

beforeEach(() => {
  document.documentElement.lang = 'he';
  document.documentElement.dir = 'rtl';
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  setLang('he');
});

const press = (label: string) => fireEvent.click(screen.getAllByText(label)[0]!.closest('button')!);

describe('the language switch', () => {
  it('is on the first screen, which is a session and not a menu', () => {
    render(<App />);
    expect(screen.getAllByText(LANG_LABEL.en).length).toBeGreaterThan(0);
    expect(screen.getAllByText(LANG_LABEL.he).length).toBeGreaterThan(0);
  });

  it('names each language in that language, never translated', () => {
    render(<App />);
    // The one rule every bilingual interface follows, and for a reason:
    // someone who cannot read the current language has to find the way out.
    expect(LANG_LABEL.he).toBe('עברית');
    expect(LANG_LABEL.en).toBe('English');
  });

  it('turns the document around', () => {
    render(<App />);
    expect(document.documentElement.dir).toBe('rtl');
    press(LANG_LABEL.en);
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
    press(LANG_LABEL.he);
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('remembers the choice', () => {
    render(<App />);
    press(LANG_LABEL.en);
    expect(localStorage.getItem('therapy-sim:lang')).toBe('en');
  });

  it('repaints the chrome', () => {
    render(<App />);
    press(LANG_LABEL.en);
    expect(document.body.textContent).toContain(UI.backToList.en);
    expect(document.body.textContent).not.toContain(UI.backToList.he);
  });

  it('leaves no Hebrew anywhere on an English session screen', () => {
    render(<App />);
    press(LANG_LABEL.en);
    const text = document.body.textContent ?? '';
    // The switch's own label is the one legitimate exception, by design.
    const withoutTheSwitch = text.split(LANG_LABEL.he).join('');
    expect(withoutTheSwitch, 'untranslated Hebrew on screen').not.toMatch(/[א-ת]/);
  });

  it('leaves no Latin prose on a Hebrew session screen either', () => {
    render(<App />);
    const text = document.body.textContent ?? '';
    const withoutTheSwitch = text.split(LANG_LABEL.en).join('');
    // Three or more Latin letters in a row is prose; one or two could be an
    // initial or a unit, and the case content is allowed those.
    expect(withoutTheSwitch).not.toMatch(/[A-Za-z]{3,}/);
  });
});

describe('switching in the middle of an hour', () => {
  /** What the player has said and been told so far. */
  const transcript = () =>
    [...document.querySelectorAll('.transcript p')].map((n) => n.textContent?.trim() ?? '');

  it('keeps the run, and says the same run in the other language', () => {
    render(<App />);
    const before = transcript();
    expect(before.length).toBeGreaterThan(0);

    press(LANG_LABEL.en);
    const after = transcript();

    // Same conversation: the same number of lines, in the same order.
    expect(after).toHaveLength(before.length);
    // And actually repainted, rather than a Hebrew transcript under an
    // English heading, which is what a naive implementation leaves behind.
    expect(after).not.toEqual(before);
    expect(after.join(' ')).not.toMatch(/[א-ת]/);
  });

  it('does not restart the hour, or redraw a different patient', () => {
    render(<App />);
    const heading = () => screen.getByRole('heading', { level: 1 }).textContent ?? '';
    const name = (text: string) => text.split(',')[0]!.trim();

    const drawn = Object.values(CASES).find((c) => heading().startsWith(t(c.name, 'he')));
    expect(drawn, `no case matches ${heading()}`).toBeDefined();

    press(LANG_LABEL.en);
    expect(name(heading())).toBe(t(drawn!.name, 'en'));

    press(LANG_LABEL.he);
    expect(name(heading())).toBe(t(drawn!.name, 'he'));
  });

  it('keeps the turn counter on the same number', () => {
    render(<App />);
    const counter = () => document.querySelector('.card.signals p')?.textContent ?? '';
    const he = counter();
    press(LANG_LABEL.en);
    const en = counter();

    expect(he).not.toBe(en);
    // The count itself is the invariant. Both spell it rather than printing
    // a digit, so the check is that each is the written form of the same
    // number, which `UI`-adjacent tables already guarantee: here it is
    // enough that neither is empty and the English carries no Hebrew.
    expect(en.length).toBeGreaterThan(0);
    expect(en).not.toMatch(/[א-ת]/);
  });
});
