import { CHARACTER_IDS } from './figure';
import type { Worn } from './themes';
import {
  THEMES,
  THEME_NAMES,
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
  buildScale,
  type Palette,
  type Role,
  type Scheme,
  type ThemeDefinition,
  type ThemeName,
} from './themes';

/**
 * The registry, spoken as CSS custom properties.
 *
 * This file exists because of a specific failure, not as architecture for
 * its own sake. `apps/web/src/ui/styles.css` and the phone's theme carried
 * the same token names by convention, and a redesign changed one and not
 * the other. The two sat a redesign apart for two months while the comment
 * at the top of the stylesheet went on claiming the reasoning lived in the
 * other file. Nobody was careless; the arrangement had no way to complain.
 *
 * So the web does not get a copy of the palettes, carefully written or
 * otherwise. It gets this function's output, generated from the same
 * `THEMES` the phone resolves, at build time and at dev-server start. There
 * is no file on disk to go stale, because a generated file checked into the
 * repository is just a copy that is harder to notice is wrong.
 *
 * The other half of the guarantee is in `tests/css.test.ts`, which holds
 * the stylesheet to stating no colour of its own. Between the two, there is
 * exactly one place in this repository where a colour is written down.
 */

/* ----------------------------------------------------------- the names */

/**
 * `fgQuiet` here is `--fg-quiet` there.
 *
 * Spelled as a function rather than a lookup table so a palette key added
 * later cannot be forgotten here: there is nothing to add it to. The test
 * suite checks the whole mapping is total anyway, since "cannot be
 * forgotten" is the kind of claim that wants an assertion behind it.
 */
export function cssName(key: string): string {
  return key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}

/**
 * Why `elevation` becomes two properties rather than one.
 *
 * On the phone, elevation is read by one component and branched on. CSS has
 * no branch, so the choice has to arrive already resolved into the values a
 * rule can use: a border width and a shadow. A theme still declares the
 * intent once, in the registry, and this is where the intent is spent.
 *
 * The shadow is black at low alpha rather than a tint of the palette. A
 * shadow is the absence of light on whatever is underneath, so it does not
 * belong to the palette, and tinting it purple to match a purple theme is
 * the kind of detail that reads as wrong without anyone being able to say
 * why.
 */
const SHADOW = "0 1px 2px rgba(0, 0, 0, 0.04), 0 4px 12px rgba(0, 0, 0, 0.06)";

function declarations(def: ThemeDefinition, scheme: Scheme): string[] {
  const palette = def[scheme];
  const out: string[] = [];

  for (const key of Object.keys(palette) as (keyof Palette)[]) {
    out.push(`--${cssName(key)}: ${palette[key]};`);
  }

  /*
   * The drawn patient's own colours.
   *
   * Flattened one patient at a time, `--fig-itay-top` and the rest, because
   * CSS has no record type and the alternative is a rule per patient per
   * theme per scheme. Which patient's set is in force is decided by the
   * class on the figure itself; see `characterBlocks()` below.
   */
  const fig = def.figure[scheme];
  out.push(`--fig-ink: ${fig.ink};`);
  out.push(`--fig-skin: ${fig.skin};`);
  out.push(`--fig-chair: ${fig.chair};`);
  for (const who of CHARACTER_IDS) {
    for (const role of WORN) {
      out.push(`--fig-${who}-${role}: ${fig.wears[who][role]};`);
    }
  }

  for (const key of Object.keys(def.radius) as (keyof typeof def.radius)[]) {
    out.push(`--radius-${cssName(key)}: ${def.radius[key]}px;`);
  }

  /*
   * Weights, but not sizes.
   *
   * A weight is the same instruction to a renderer wherever it runs, and it
   * is where the two themes shipped here actually differ in type: the
   * wellness titles are heavier. A size is not that portable. The registry's
   * sizes are px chosen for a phone held at arm's length, and 11px is a
   * label there and a mistake on a monitor at twice the distance. The web
   * keeps its own sizes in rem, scaled to the reader's own setting, and the
   * stylesheet says so where they are set.
   *
   * This is the one place the two media are allowed to differ, and it is
   * narrow on purpose: a theme can still restyle the site, it just cannot
   * decide how big a desktop reads.
   */
  const scale = buildScale(def.sizes);
  for (const role of Object.keys(scale) as Role[]) {
    out.push(`--weight-${cssName(role)}: ${scale[role].fontWeight};`);
  }

  out.push(
    `--card-border-width: ${def.elevation === "hairline" ? "1px" : "0"};`,
  );
  out.push(`--card-shadow: ${def.elevation === "shadow" ? SHADOW : "none"};`);

  return out;
}

/** The roles that differ from patient to patient. */
const WORN: readonly (keyof Worn)[] = ['hair', 'top', 'legs'];

/**
 * One rule per patient, pointing the generic roles at that patient's own.
 *
 * The stylesheet asks for `var(--fig-hair)` and never for Noa's hair, so
 * the shape rules are written once and know nothing about who is being
 * drawn. The figure carries a class for its patient, that class redirects
 * three properties, and everything inside inherits them.
 *
 * Outside the theme blocks, because this is not a colour. It is the wiring
 * between a role and whoever is wearing it, and it is the same wiring under
 * every theme and both schemes.
 */
function characterBlocks(): string[] {
  return CHARACTER_IDS.map((who) =>
    block(
      `.fig-who-${who}`,
      WORN.map((role) => `--fig-${role}: var(--fig-${who}-${role});`),
      '',
    ),
  );
}

function block(selector: string, lines: string[], indent: string): string {
  const body = lines.map((l) => `${indent}  ${l}`).join("\n");
  return `${indent}${selector} {\n${body}\n${indent}}`;
}

/**
 * Every theme, in both schemes, as one stylesheet.
 *
 * The shape is chosen so that switching a theme is one attribute on `<html>`
 * and no JavaScript in the paint path, and so that `prefers-color-scheme`
 * stays where the browser can answer it. The alternative, writing the
 * properties onto the document from JS, would put a repaint behind a script
 * that runs after first paint, and would mean the page's own colours
 * depended on React having mounted.
 *
 * The default theme is written onto `:root` as well as its own attribute
 * selector, so a document that has never been told anything still has a full
 * palette. Attribute and `:root` have the same specificity, so the file
 * relies on source order: every non-default theme is emitted after the
 * default, and the test suite pins that ordering rather than trusting it.
 */
export function themesCss(): string {
  const parts: string[] = [
    "/*",
    " * Generated from `packages/design` at build time. Not a file you can",
    " * edit: nothing on disk corresponds to it. See `src/css.ts` there, and",
    " * change a colour in `src/themes.ts`.",
    " */",
  ];

  const selectorFor = (name: ThemeName) =>
    name === DEFAULT_THEME
      ? `:root, [data-theme='${name}']`
      : `[data-theme='${name}']`;

  // Default first, then the rest in registry order. Order is what resolves
  // the specificity tie above.
  const ordered: ThemeName[] = [
    DEFAULT_THEME,
    ...THEME_NAMES.filter((n) => n !== DEFAULT_THEME),
  ];

  for (const name of ordered) {
    parts.push(
      block(selectorFor(name), declarations(THEMES[name], "light"), ""),
    );
  }

  parts.push("@media (prefers-color-scheme: dark) {");
  for (const name of ordered) {
    parts.push(
      block(selectorFor(name), declarations(THEMES[name], "dark"), "  "),
    );
  }
  parts.push("}");

  parts.push(...characterBlocks());

  return parts.join("\n") + "\n";
}

/**
 * Every custom property name the stylesheet above defines.
 *
 * Exported for the test that reads `styles.css` and checks every `var(--x)`
 * it asks for is one of these. That test is the thing that would have caught
 * the original drift: a renamed token leaves the CSS asking for a name that
 * no longer exists, and silence is exactly what used to happen next.
 */
export function definedProperties(): Set<string> {
  const names = new Set<string>();
  for (const name of THEME_NAMES) {
    for (const scheme of ["light", "dark"] as Scheme[]) {
      for (const line of declarations(THEMES[name], scheme)) {
        const match = /^(--[a-z0-9-]+):/.exec(line);
        if (match?.[1]) names.add(match[1]);
      }
    }
  }
  // Defined by `characterBlocks()` rather than by a theme, and the only
  // names the figure's own rules are allowed to ask for.
  for (const role of WORN) names.add(`--fig-${role}`);
  return names;
}

/**
 * The two lines that have to run before the page paints.
 *
 * A stored theme applied by React arrives after first paint, so a player
 * who chose the purple theme would watch the warm one flash past on every
 * load. The fix is the usual one, a tiny synchronous script in `<head>`,
 * and the usual cost is that the script hard-codes the storage key and the
 * list of valid names a second time.
 *
 * Generating it from the registry removes that cost. Adding a theme does
 * not mean remembering this file, and the key cannot drift from the one the
 * app reads, because both are `THEME_STORAGE_KEY`.
 *
 * It validates rather than trusting what it finds: `localStorage` outlives
 * the build that wrote it, and an unknown name has to fall back to the
 * default rather than set an attribute that matches no rule. Wrapped in a
 * `try` because reading `localStorage` throws outright in a browser with
 * cookies blocked, and a theme is not worth a blank page.
 */
export function bootScript(): string {
  const valid = JSON.stringify(THEME_NAMES);
  const key = JSON.stringify(THEME_STORAGE_KEY);
  return (
    `try{var t=localStorage.getItem(${key});` +
    `if(${valid}.indexOf(t)>-1)document.documentElement.dataset.theme=t;}catch(e){}`
  );
}
