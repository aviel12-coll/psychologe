import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Button } from '../src/ui/Button';

/*
 * Read off disk, from the run's root.
 *
 * Neither of the two tidier routes works here. `import.meta.url` is an http
 * URL under the jsdom environment, so there is no file path to resolve
 * against, and `?raw` comes back empty because vitest stubs stylesheet
 * imports out by default. Both failures are silent — an empty string passes a
 * "contains no physical properties" assertion perfectly — so the length check
 * below is load-bearing, not defensive noise.
 */
const STYLESHEET = resolve(process.cwd(), 'apps/web/src/ui/styles.css');
const CSS = readFileSync(STYLESHEET, 'utf8');

/**
 * The bug class this file exists for.
 *
 * This app is Hebrew and `dir="rtl"`, and it has already shipped padding on
 * the wrong edge once and an arrow pointing the wrong way once. Both were
 * written by somebody thinking in `left` and `right` while the page runs in
 * the other direction. Neither was caught by a test, because nothing in the
 * suite had an opinion about which edge anything sat on.
 *
 * The honest way to test this would be to render in `dir="rtl"` and read the
 * computed inline-start edge back off the element. jsdom cannot do it: it
 * stores `padding-inline-start` verbatim and never resolves it onto
 * `padding-left` or `padding-right`, so the computed physical sides come back
 * `0` whatever the direction is, and a rule written with `padding-left` would
 * look identical to one written correctly. Verified, not assumed — a probe in
 * jsdom 29 returns `padding-inline-start: "12px"` with `padding-left: "0"`.
 *
 * So the assertion moves up a level, to the contract that makes the computed
 * value right in a real browser: the stylesheet states no physical side, and
 * the component contributes no physical side of its own. That is weaker than
 * measuring the pixel, and it is the strongest thing available here. The day
 * this repo gains a real-browser test runner, the first test to write is the
 * measured one.
 */

/**
 * Properties that hard-code an edge. Each has a logical counterpart that does
 * the same job and follows the writing direction:
 *
 *   padding-left   → padding-inline-start
 *   margin-right   → margin-inline-end
 *   border-left    → border-inline-start
 *   left / right   → inset-inline-start / inset-inline-end
 *   text-align: left → text-align: start
 *
 * `float` is here because it has no logical form at all; in an RTL layout it
 * is nearly always the wrong tool.
 */
const PHYSICAL = [
  /(?:padding|margin|border|inset|scroll-padding|scroll-margin)-(?:left|right)\b/,
  /(?:^|[;{\s])(?:left|right)\s*:/,
  /text-align\s*:\s*(?:left|right)\b/,
  /float\s*:/,
  /\bdirection\s*:\s*ltr\b/,
];

/** Comments carry prose about left and right on purpose; rules must not. */
function declarations(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

describe('right-to-left', () => {
  afterEach(cleanup);

  it('actually read the stylesheet', () => {
    // Guards every other assertion in this file.
    expect(CSS.length).toBeGreaterThan(1000);
  });

  it('states no physical edge anywhere in the stylesheet', () => {
    const rules = declarations(CSS);
    const offenders = PHYSICAL.filter((pattern) => pattern.test(rules)).map(String);

    expect(offenders).toEqual([]);
  });

  it('writes the button edges logically', () => {
    const rules = declarations(CSS);

    // Not just "no physical properties" — the button rules really do set an
    // edge, so the absence above is a choice and not an empty ruleset. If
    // these ever stop appearing, the test above has nothing left to guard.
    expect(rules).toMatch(/\.btn-ghost\s*\{[^}]*padding-inline\s*:/);
    expect(rules).toMatch(/\.btn-sm\s*\{[^}]*padding-inline\s*:/);
    // `text-align: start`, not `left`: the label of a case card has to sit
    // against the right edge in Hebrew and the left edge in English.
    expect(rules).toMatch(/\.btn\s*\{[^}]*text-align\s*:\s*start\b/);
  });

  it('adds no physical edge of its own when rendered in an rtl document', () => {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'he';

    render(<Button variant="ghost">← לרשימת המקרים</Button>);
    const button = screen.getByRole('button');

    // The direction really is inherited, so a Button in this app is always
    // laid out in the direction the stylesheet has to cope with.
    expect(getComputedStyle(button).direction).toBe('rtl');

    // Everything about the edges comes from the stylesheet. An inline style
    // here would both override it and be invisible to the test above, which
    // is exactly how the arrow ended up pointing the wrong way.
    expect(button.getAttribute('style')).toBeNull();
  });
});
