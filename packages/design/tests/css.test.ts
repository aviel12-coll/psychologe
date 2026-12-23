import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cssName, definedProperties, themesCss } from '../src/css';
import { DEFAULT_THEME, THEMES, THEME_NAMES } from '../src/themes';
import type { Palette, Scheme } from '../src/themes';

/**
 * The tests that exist because of a specific failure.
 *
 * `apps/web/src/ui/styles.css` and the phone's theme once carried the same
 * token names by convention, under a comment promising they would be
 * changed together. A redesign changed one of them. They sat a redesign
 * apart for two months, and what is notable is not that somebody forgot but
 * that nothing could tell: both files were internally consistent, both
 * compiled, both rendered, and the comment asserting they agreed went on
 * being read as evidence that they did.
 *
 * Convention has now been replaced with derivation: the stylesheet gets its
 * palette from `themesCss()` at build time. These tests close the two gaps
 * derivation leaves open. A stylesheet can still hand-write a colour next
 * to a `var()`, and it can still ask for a property the registry stopped
 * emitting. Both are silent at runtime, which is the whole problem, so both
 * are loud here.
 */

const STYLESHEET = resolve(process.cwd(), 'apps/web/src/ui/styles.css');
const CSS = readFileSync(STYLESHEET, 'utf8');

/** Comments talk about colour on purpose; rules must not. */
function declarations(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/**
 * Properties the stylesheet is allowed to define for itself.
 *
 * This exemption is the one place the rule above it bends, so the whole
 * argument is written here rather than two paragraphs away. The registry's
 * line is that a theme owns taste but owns nothing that is a property of the
 * medium or of the script: leading, tracking, case and slant are withheld
 * from it because they are facts about Hebrew rather than preferences, and
 * type sizes are withheld because a size chosen for a phone at arm's length
 * is the wrong size on a monitor at twice the distance. Everything in this
 * pattern is on that same side of the line.
 *
 * - Spacing is the layout grid rather than a look, and it is set in rem
 *   against a desktop viewport and the reader's own font setting.
 *
 * - Easing curves and durations are time. A theme that changed them would
 *   not be a different taste, it would be a different reduced-motion
 *   contract, and the amplitude argument that keeps sizes out applies
 *   unchanged: 8px of travel over 260ms on a phone is not the same gesture
 *   as 8px on a monitor, so the phone must be free to choose other numbers
 *   for the same choreography. `docs/opening.md` section 5.2 sets out the
 *   alternative, which was a `motion` field on `ThemeDefinition`, and why
 *   this is the better half of the trade.
 *
 * Note what the pattern still refuses: anything that resolves to a colour, a
 * weight or a radius. Those are the registry's, and a stylesheet that could
 * define `--my-bg` could rebuild the palette one property at a time.
 */
const OWN_PROPERTIES = /^--(space-[1-6]|ease-[a-z-]+|dur-[a-z-]+)$/;

describe('the web stylesheet', () => {
  it('actually read the stylesheet', () => {
    // Every assertion below passes trivially against an empty string, and
    // this file would have no way to say so. The same guard, and the same
    // reason, as in `apps/web/tests/rtl.test.tsx`.
    expect(CSS.length).toBeGreaterThan(1000);
  });

  /**
   * The one that would have caught the original drift.
   *
   * Not "the colours match the registry", which would still be two lists
   * being compared, but "there are no colours here to match". A palette
   * cannot drift out of a file it cannot be written into.
   */
  it('states no colour of its own', () => {
    const rules = declarations(CSS);
    const literals = [
      /#[0-9a-fA-F]{3,8}\b/g,
      /\brgba?\s*\(/g,
      /\bhsla?\s*\(/g,
      /\b(?:oklch|oklab|lab|lch|color-mix|color)\s*\(/g,
      // The named colours that turn up in real stylesheets. `transparent`
      // and `currentColor` are not colours in this sense: they are
      // instructions to use no paint, or whatever paint is already here.
      /:\s*(?:white|black|red|blue|green|grey|gray|silver|navy|teal|purple)\b/g,
    ];

    const found = literals.flatMap((pattern) => rules.match(pattern) ?? []);
    expect(found).toEqual([]);
  });

  /**
   * The other direction: a name the stylesheet asks for that nothing emits
   * resolves to nothing, and CSS says nothing about it. A renamed token in
   * the registry would land here rather than on a page.
   */
  it('asks only for properties the registry defines', () => {
    const defined = definedProperties();
    const used = new Set<string>();
    for (const match of declarations(CSS).matchAll(/var\(\s*(--[a-z0-9-]+)/g)) {
      if (match[1]) used.add(match[1]);
    }

    expect(used.size).toBeGreaterThan(8);

    const undefinedNames = [...used].filter(
      (name) => !defined.has(name) && !OWN_PROPERTIES.test(name),
    );
    expect(undefinedNames).toEqual([]);
  });

  /**
   * Weight is a theme's to set, so the stylesheet does not get to name one.
   *
   * The same argument as the colour test, applied to the other value a
   * theme carries. Two `font-weight: 600` declarations survived the move to
   * the registry, on a selected pill and a crisis link, on the grounds that
   * they were local emphasis rather than a type role. That reasoning is
   * what every hand-written value sounds like from the inside: both were
   * 600 because the scale's `headline` is 600, and neither would have
   * followed a theme that said otherwise.
   *
   * `bolder`, `lighter` and `bold` are refused for the same reason. They
   * are relative to a value this file is not allowed to know.
   */
  it('names no font weight of its own', () => {
    const rules = declarations(CSS);

    // Read the value out and judge it here rather than trying to express
    // "not a var()" as a lookahead. A lookahead after `\s*` lets the
    // whitespace backtrack and matches every declaration in the file,
    // including the correct ones. Found by this test failing on four rules
    // that were already right.
    const literals = [...rules.matchAll(/font-weight\s*:\s*([^;}]+)/g)]
      .map((match) => (match[1] ?? '').trim())
      .filter((value) => !value.startsWith('var('));

    expect(literals).toEqual([]);
  });

  /**
   * The web half of the type-level block.
   *
   * On the phone a theme cannot carry these because `TypeSizes` has no
   * field for them. CSS has no type system to withhold a property, so the
   * same line is drawn by assertion. The reasons are in the registry's
   * header and they are facts about the script, not preferences: there is
   * no italic Hebrew, and a browser answers the request with the same
   * synthetic slant a phone does.
   */
  it('never letter-spaces, slants or recases Hebrew', () => {
    const rules = declarations(CSS);

    expect(rules).not.toMatch(/letter-spacing\s*:/);
    expect(rules).not.toMatch(/font-style\s*:\s*(?:italic|oblique)/);
    // `text-transform: none` would be harmless, but nothing needs to say it,
    // and allowing the property invites the value that does damage.
    expect(rules).not.toMatch(/text-transform\s*:/);
    // The shorthand can smuggle a slant past the longhand checks above.
    expect(rules).not.toMatch(/\bfont\s*:[^;]*\b(?:italic|oblique)\b/);
  });
});

describe('the generated stylesheet', () => {
  const generated = themesCss();

  it('gives every theme a full palette in both schemes', () => {
    const keys = Object.keys(THEMES[DEFAULT_THEME].light) as (keyof Palette)[];

    for (const name of THEME_NAMES) {
      for (const scheme of ['light', 'dark'] as Scheme[]) {
        for (const key of keys) {
          const value = THEMES[name][scheme][key];
          expect(
            generated,
            `${name}/${scheme} is missing ${key}`,
          ).toContain(`--${cssName(key)}: ${value};`);
        }
      }
    }
  });

  /**
   * `:root` and `[data-theme='x']` have the same specificity, so which one
   * wins is decided by source order alone. That is a real dependency and it
   * is invisible in the output, so it is pinned here: every non-default
   * theme must be emitted after the default's block, or choosing a theme
   * would silently do nothing.
   */
  it('emits the default theme first, so the others can override it', () => {
    const defaultAt = generated.indexOf(`:root, [data-theme='${DEFAULT_THEME}']`);
    expect(defaultAt).toBeGreaterThan(-1);

    for (const name of THEME_NAMES) {
      if (name === DEFAULT_THEME) continue;
      expect(generated.indexOf(`[data-theme='${name}']`)).toBeGreaterThan(defaultAt);
    }
  });

  it('answers prefers-color-scheme rather than scripting it', () => {
    expect(generated).toContain('@media (prefers-color-scheme: dark)');
    // The dark palette has to be inside that query, not applied by JS. The
    // default theme's dark `bg` is the cheapest thing to prove it with.
    const query = generated.slice(generated.indexOf('@media (prefers-color-scheme: dark)'));
    expect(query).toContain(THEMES[DEFAULT_THEME].dark.bg);
  });

  it('spells camelCase palette keys as kebab-case properties', () => {
    expect(cssName('fgQuiet')).toBe('fg-quiet');
    expect(cssName('onAccent')).toBe('on-accent');
    expect(cssName('lineStrong')).toBe('line-strong');
    // A single-word key is left alone rather than being special-cased.
    expect(cssName('bg')).toBe('bg');
  });

  it('carries no colour the registry did not put there', () => {
    // The generated file is the one place colours are allowed, so this
    // checks the reverse of the stylesheet test: every hex in it belongs to
    // some palette. A hard-coded fallback added to the emitter in a hurry
    // lands here.
    const known = new Set<string>();
    const walk = (value: unknown): void => {
      if (typeof value === 'string') known.add(value);
      else if (value && typeof value === 'object') Object.values(value).forEach(walk);
    };
    for (const name of THEME_NAMES) {
      for (const scheme of ['light', 'dark'] as Scheme[]) {
        walk(THEMES[name][scheme]);
        // The drawn patient's palette, which is nested a patient deep and
        // is the reason this walks rather than reading one level.
        walk(THEMES[name].figure[scheme]);
      }
    }

    const hexes = generated.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
    expect([...new Set(hexes)].filter((h) => !known.has(h))).toEqual([]);
  });
});
