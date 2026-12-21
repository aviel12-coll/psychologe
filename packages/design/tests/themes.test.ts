import { describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME,
  DISPLAY_LEADING,
  TEXT_LEADING,
  THEMES,
  THEME_NAMES,
  buildScale,
  isThemeName,
  resolveTheme,
} from '../src/themes';
import { figureColours } from '../src/themes';
import type { Palette, Role, Scheme, ThemeName } from '../src/themes';
import { CHARACTER_IDS } from '../src/figure';
import type { FigureTone } from '../src/figure';

/**
 * What a theme is allowed to be.
 *
 * The registry exists so that the look is a choice, and the moment a look
 * is a choice somebody can choose a bad one. These are the floors: not
 * taste, not a style guide, just the things that stop a palette from
 * shipping unreadable text or a type scale from breaking Hebrew.
 *
 * Two of them are here because they already went wrong once. `Review.tsx`
 * carried a hard-coded `#FFFFFF` on a selected pill, which against a light
 * accent is about 1.8:1; that is the `onAccent` case below, and it is now
 * impossible to have in a palette without this file failing. And the
 * wellness palette's own `fgTertiary` was about 3.1:1 on white while it was
 * carrying sentences; that is the `muted` case.
 *
 * The ratios are WCAG 2.1 relative luminance, computed here rather than
 * taken from a dependency, because this is about thirty lines and a
 * dependency that can drift is a worse answer for a guarantee that is
 * supposed to hold.
 */

function channels(hex: string): [number, number, number] {
  const raw = hex.replace('#', '');
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw;
  const at = (i: number) => parseInt(full.slice(i, i + 2), 16) / 255;
  return [at(0), at(2), at(4)];
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((c) =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4),
  ) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1 (identical) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Every surface a token can be painted onto. */
const GROUNDS = ['bg', 'surface', 'sunken'] as const;

/** Every theme, in both schemes. */
const CASES: { name: ThemeName; scheme: Scheme }[] = THEME_NAMES.flatMap((name) =>
  (['light', 'dark'] as Scheme[]).map((scheme) => ({ name, scheme })),
);

describe('contrast ratios hold the same lines check reveals', () => {
  it('covers every theme in both schemes', () => {
    expect(CASES).toHaveLength(THEME_NAMES.length * 2);
    expect(CASES.length).toBeGreaterThanOrEqual(4);
  });

  for (const { name, scheme } of CASES) {
    describe(`${name} / ${scheme}`, () => {
      const t = resolveTheme(name, scheme);

      // Body text and anything read closely. AAA, because this app is read
      // for twenty minutes at a time and some of it is read while upset.
      for (const ground of GROUNDS) {
        it(`fg is at least 7:1 on ${ground}`, () => {
          expect(contrast(t.fg, t[ground])).toBeGreaterThanOrEqual(7);
        });
      }

      // Tokens that carry whole sentences: the player's own turn, the
      // observed signals, the referral line, the clinical clause.
      for (const ink of ['fgQuiet', 'muted'] as const) {
        for (const ground of GROUNDS) {
          it(`${ink} is at least 4.5:1 on ${ground}`, () => {
            expect(contrast(t[ink], t[ground])).toBeGreaterThanOrEqual(4.5);
          });
        }
      }

      // Real help. It is a word somebody taps while upset, so it is held to
      // the same floor as any other sentence.
      for (const ground of ['bg', 'surface'] as const) {
        it(`danger is at least 4.5:1 on ${ground}`, () => {
          expect(contrast(t.danger, t[ground])).toBeGreaterThanOrEqual(4.5);
        });
      }

      // The accent is drawn as a 2px rule and a 1px focus border, never as
      // body text, so the non-text floor is the right one for it.
      for (const ground of ['bg', 'surface'] as const) {
        it(`accent is at least 3:1 on ${ground}`, () => {
          expect(contrast(t.accent, t[ground])).toBeGreaterThanOrEqual(3);
        });
      }

      // The case that was a hard-coded white.
      it('onAccent is at least 4.5:1 on accent', () => {
        expect(contrast(t.onAccent, t.accent)).toBeGreaterThanOrEqual(4.5);
      });

      // A primary button is an ink fill with the page colour as its label.
      it('the ink button label is at least 4.5:1 on its fill', () => {
        expect(contrast(t.bg, t.fg)).toBeGreaterThanOrEqual(4.5);
      });

      /*
       * `faint` is the one ink allowed below 4.5, and that is deliberate:
       * it is a placeholder that disappears when anything is typed, and a
       * disabled button's label. It still has to be *perceivable*, so the
       * non-text floor applies. If a future token wants to sit here, it
       * needs its own line and its own argument.
       */
      for (const ground of GROUNDS) {
        it(`faint is at least 3:1 on ${ground}`, () => {
          expect(contrast(t.faint, t[ground])).toBeGreaterThanOrEqual(3);
        });
      }

      /*
       * The three grounds have to be three. The signals band is "set into
       * the page rather than boxed on top of it", and a palette where
       * sunken equals surface silently turns that into a panel with no
       * border, which reads as nothing at all.
       */
      it('bg, surface and sunken are three different colours', () => {
        expect(new Set([t.bg, t.surface, t.sunken]).size).toBe(3);
        expect(contrast(t.surface, t.bg)).toBeGreaterThanOrEqual(1.03);
        expect(contrast(t.sunken, t.bg)).toBeGreaterThanOrEqual(1.03);
        expect(contrast(t.sunken, t.surface)).toBeGreaterThanOrEqual(1.03);
      });

      // A hairline is the only separator this design has, so it has to be
      // visible against what it separates.
      it('hairlines are visible against what they separate', () => {
        expect(contrast(t.line, t.surface)).toBeGreaterThanOrEqual(1.15);
        expect(contrast(t.lineStrong, t.sunken)).toBeGreaterThanOrEqual(1.35);
      });

      it('the pressed wash is translucent, not a solid colour', () => {
        expect(t.pressed).toMatch(/^rgba\(/);
      });
    });
  }
});

/**
 * Every palette has to define every colour.
 *
 * Without this a new theme that forgets `onAccent` ships `undefined` into a
 * style, which React Native renders as "inherit whatever was there", so the
 * screen looks almost right and the bug is found by a user.
 */
describe('palettes are complete', () => {
  const keys = Object.keys(THEMES[DEFAULT_THEME].light).sort() as (keyof Palette)[];

  it('the reference palette has the colours this app names', () => {
    expect(keys).toContain('accent');
    expect(keys).toContain('onAccent');
    expect(keys).toContain('danger');
    expect(keys).toContain('sunken');
  });

  for (const name of THEME_NAMES) {
    for (const scheme of ['light', 'dark'] as Scheme[]) {
      it(`${name} / ${scheme} defines every colour, and only colours`, () => {
        const palette = THEMES[name][scheme];
        expect(Object.keys(palette).sort()).toEqual(keys);
        for (const key of keys) {
          expect(palette[key], `${name}/${scheme}.${key}`).toMatch(/^(#[0-9a-f]{6}|rgba\()/);
        }
      });
    }
  }
});

/**
 * The Hebrew typography rules, which are not taste and are therefore not in
 * the registry.
 *
 * A theme declares a size and a weight per role. It has no field for
 * letter spacing, for a transform or for an italic, so it cannot ask for
 * them; these tests are what makes that structural claim checkable, and
 * what fails if somebody later widens `TypeSizes` to be "more flexible".
 */
const FORBIDDEN = ['letterSpacing', 'textTransform', 'fontStyle'] as const;

describe('a theme cannot break Hebrew', () => {
  for (const name of THEME_NAMES) {
    const def = THEMES[name];
    const roles = Object.keys(def.sizes) as Role[];

    it(`${name} declares only a size and a weight per role`, () => {
      for (const role of roles) {
        expect(Object.keys(def.sizes[role]).sort(), `${name}.${role}`).toEqual(['size', 'weight']);
      }
    });

    it(`${name} cannot carry tracking, a transform or an italic`, () => {
      const scale = buildScale(def.sizes);
      for (const role of roles) {
        const style = scale[role] as unknown as Record<string, unknown>;
        expect(Object.keys(style).sort()).toEqual(['fontSize', 'fontWeight', 'lineHeight']);
        for (const banned of FORBIDDEN) {
          expect(style[banned], `${name}.${role}.${banned}`).toBeUndefined();
        }
      }
    });

    it(`${name} is set at a leading Hebrew can be read at`, () => {
      const scale = buildScale(def.sizes);
      for (const role of roles) {
        const { fontSize, lineHeight } = scale[role];
        // Rounding to whole points can cost a little, so the floor is just
        // under the two leadings rather than exactly on them.
        expect(lineHeight / fontSize, `${name}.${role}`).toBeGreaterThanOrEqual(
          DISPLAY_LEADING - 0.03,
        );
      }
    });

    it(`${name} gives running text the fuller leading`, () => {
      const scale = buildScale(def.sizes);
      for (const role of ['read', 'quote', 'body', 'callout', 'footnote', 'micro'] as Role[]) {
        const { fontSize, lineHeight } = scale[role];
        expect(lineHeight / fontSize, `${name}.${role}`).toBeGreaterThanOrEqual(
          TEXT_LEADING - 0.05,
        );
      }
    });
  }
});

/**
 * The refactor that introduced the registry must not have moved a single
 * line of type.
 *
 * These are the values `theme.ts` shipped before the scale was computed
 * from a rule. They are written out rather than derived, because a table
 * that is derived from the same function it is checking proves nothing.
 */
describe('the default theme renders exactly what it did before the registry', () => {
  const EXPECTED: Record<Role, [number, string, number]> = {
    hero: [32, '700', 45],
    title1: [28, '600', 39],
    title2: [24, '600', 34],
    title3: [20, '600', 28],
    read: [20, '400', 32],
    quote: [17, '400', 27],
    headline: [17, '600', 24],
    body: [16, '400', 26],
    bodyMedium: [16, '500', 26],
    callout: [15, '400', 24],
    subheadline: [14, '400', 22],
    footnote: [13, '400', 21],
    caption: [12, '400', 19],
    label: [11, '600', 18],
    micro: [11, '400', 18],
  };

  const scale = buildScale(THEMES.room.sizes);

  for (const role of Object.keys(EXPECTED) as Role[]) {
    it(`${role} is unchanged`, () => {
      const [fontSize, fontWeight, lineHeight] = EXPECTED[role];
      expect(scale[role]).toEqual({ fontSize, fontWeight, lineHeight });
    });
  }
});

describe('the registry', () => {
  it('lists every theme it ships, in a stated order', () => {
    expect([...THEME_NAMES].sort()).toEqual(Object.keys(THEMES).sort());
  });

  it('has a default it actually ships', () => {
    expect(THEME_NAMES).toContain(DEFAULT_THEME);
  });

  it('resolves to a stable object, so style arrays do not churn', () => {
    expect(resolveTheme('room', 'light')).toBe(resolveTheme('room', 'light'));
    expect(resolveTheme('room', 'light')).not.toBe(resolveTheme('room', 'dark'));
  });

  it('reports which theme and scheme it resolved', () => {
    const t = resolveTheme('wellness', 'dark');
    expect(t.name).toBe('wellness');
    expect(t.scheme).toBe('dark');
  });

  /*
   * A stored preference outlives the build that wrote it, and a corrupted
   * or retired name must land on the default rather than on a screen of
   * undefined colours. `__proto__` and `toString` are in here because
   * `value in THEMES` would say yes to both.
   */
  it('accepts only names it ships', () => {
    for (const good of THEME_NAMES) expect(isThemeName(good)).toBe(true);
    for (const bad of ['', 'Room', 'ROOM', 'warm', '__proto__', 'toString', 'constructor']) {
      expect(isThemeName(bad), bad).toBe(false);
    }
    for (const bad of [null, undefined, 42, {}, [], true]) {
      expect(isThemeName(bad)).toBe(false);
    }
  });

  it('gives every theme a label and a note for the picker', () => {
    for (const name of THEME_NAMES) {
      expect(THEMES[name].label.length).toBeGreaterThan(0);
      expect(THEMES[name].note.length).toBeGreaterThan(0);
      // Shown to a Hebrew reader; a theme labelled with its key is a bug.
      expect(THEMES[name].label).not.toBe(name);
    }
  });
});

/**
 * The drawn patient's palette.
 *
 * It sits outside `Palette` on purpose, so none of the floors above reach
 * it, and it needs its own: a figure is not text and the WCAG numbers that
 * govern a sentence are the wrong instrument for a pair of trousers. What
 * it does need is that the drawing still reads as a person. These are the
 * four ways it could stop.
 *
 * The one deliberately absent is the outline against the page. In dark mode
 * the ink is darker than the background it sits on and the silhouette is
 * carried by the fills instead, which is what a lit object on a dark ground
 * actually looks like. Asserting an outline that the design does not use
 * would be asserting a different design.
 */
describe('the figure palette', () => {
  for (const { name, scheme } of CASES) {
    describe(`${name} / ${scheme}`, () => {
      const figure = THEMES[name].figure[scheme];
      const palette = THEMES[name][scheme];

      it('dresses every patient there is a drawing of', () => {
        expect(Object.keys(figure.wears).sort()).toEqual([...CHARACTER_IDS].sort());
      });

      it('dresses no two patients alike', () => {
        // Three people in the same shirt is three people the player cannot
        // tell apart from across a case list, which is the whole job here.
        const tops = CHARACTER_IDS.map((who) => figure.wears[who].top);
        expect(new Set(tops).size).toBe(CHARACTER_IDS.length);
      });

      for (const who of CHARACTER_IDS) {
        const c = figureColours(figure, who);

        it(`${who}: the line is legible on skin`, () => {
          // The eyes, the brows and the mouth are ink on skin, and they are
          // a couple of pixels across on a case card. This is the one place
          // in the figure where a text-grade ratio is the right one.
          expect(contrast(c.ink, c.skin)).toBeGreaterThanOrEqual(4.5);
        });

        it(`${who}: the face is not the same tone as the clothes`, () => {
          expect(contrast(c.skin, c.top)).toBeGreaterThanOrEqual(2);
        });

        it(`${who}: the hair reads against the face`, () => {
          // Lowest for the one patient who is grey at 58, which is the
          // point of him; it still has to be hair and not a highlight.
          expect(contrast(c.skin, c.hair)).toBeGreaterThanOrEqual(1.8);
        });

        for (const ground of GROUNDS) {
          it(`${who}: is visible on ${ground}`, () => {
            // Some part of the figure has to separate from the surface it
            // is drawn on. Not every part: a patient in trousers the colour
            // of the page is still a patient, so long as the rest of them
            // is not.
            const best = Math.max(
              contrast(c.skin, palette[ground]),
              contrast(c.top, palette[ground]),
              contrast(c.legs, palette[ground]),
            );
            expect(best).toBeGreaterThanOrEqual(3);
          });
        }
      }

      it('gives every role in the drawing a colour', () => {
        const roles: FigureTone[] = ['ink', 'skin', 'hair', 'top', 'legs', 'chair'];
        for (const who of CHARACTER_IDS) {
          const c = figureColours(figure, who);
          for (const role of roles) expect(c[role], `${who}/${role}`).toMatch(/^#[0-9a-f]{6}$/i);
        }
      });
    });
  }
});
