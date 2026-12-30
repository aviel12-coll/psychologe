import type { CharacterId, FigureTone } from './figure';

/**
 * The design registry: every look the app can wear, and the line between
 * what a look may change and what it may not.
 *
 * This is the only place in the repository where a colour is written down.
 * The phone reads it through `apps/mobile/src/theme.ts`; the web reads it
 * through `css.ts`, which turns it into custom properties at build time, and
 * `apps/web/src/ui/styles.css` is held by test to stating no colour of its
 * own. The arrangement is deliberate and it replaces an earlier one: the two
 * apps used to carry the same token names by convention, and they sat a
 * redesign apart for two months without anything noticing.
 *
 * Nothing here imports from `react-native`, or from anything else. That is
 * what lets Metro, Vite and vitest all read it, and it is why the contrast
 * guarantees below are not a promise in a comment but `tests/themes.test.ts`
 * failing the build.
 *
 * ---------------------------------------------------------------------
 * WHAT A THEME MAY CHANGE, AND WHAT IT MAY NOT
 *
 * A theme owns taste: the palette, the sizes and weights of the type, the
 * corner radius, and whether a card is told apart from the page by a
 * hairline or by a shadow.
 *
 * A theme does not own the Hebrew typography rules, and the way that is
 * enforced is that it has no way to express them. `TypeSizes` has a size
 * and a weight per role and nothing else: there is no `letterSpacing`
 * field, no `textTransform` field and no `fontStyle` field, so no theme can
 * reintroduce them however it is written. `buildScale` supplies the line
 * height itself.
 *
 * That line is drawn there because those three are not preferences:
 *
 * - There is no italic Hebrew. The renderer answers `fontStyle: 'italic'`
 *   with a synthetic slant, and on a Hebrew line that reads as a rendering
 *   fault rather than as emphasis.
 * - Hebrew has no capitals, so the small widely-tracked label of Latin
 *   interfaces has nothing to be the tracked version *of*. Tracking only
 *   pulls the word apart, and `textTransform: 'uppercase'` is a no-op on
 *   the letters while it mangles any digits sharing the line.
 * - Hebrew sets a solid band at full x-height, with no ascenders, no
 *   descenders and no case, so a line set at the 1.3 Latin wants runs into
 *   the one below it and the paragraph goes grey.
 *
 * A theme that got those wrong would not be a different taste, it would be
 * a worse rendering of the same language. The wellness palette below
 * arrived with tracking on every heading and an italic on the narration;
 * its colours are kept and those are gone, by construction rather than by
 * anybody remembering to take them out.
 *
 * Spacing is shared for a different reason: it is the layout grid, and a
 * theme that moved it would be relaying out the app rather than restyling
 * it. See `apps/mobile/src/theme.ts`.
 *
 * On the web the same line is drawn in the same place, but it has to be
 * drawn differently: CSS has no type system to withhold a property, so
 * `packages/design/tests/css.test.ts` holds the stylesheet to declaring no
 * `letter-spacing`, no `text-transform` and no italic. A browser answers an
 * italic request on Hebrew with the same synthetic slant a phone does.
 */

/**
 * Every colour the app can name.
 *
 * Two of them carry meaning and the rest are monochrome: `accent` is the
 * player's own trace and nothing else, `danger` is real help and the gap
 * between what was read and what was there. A theme picks the hues; it
 * does not get to reassign what they mean.
 */
export type Palette = {
  /** The page. */
  bg: string;
  /** A card or a bar sitting on the page. */
  surface: string;
  /** Set *into* the page: the room behind the conversation, not a panel. */
  sunken: string;

  /** Body text and anything the player is meant to read closely. */
  fg: string;
  /** The player's own turn in the transcript: present, one step back. */
  fgQuiet: string;
  /** Observations, metadata, the clinical clause. Still a sentence. */
  muted: string;
  /** Decoration and placeholders only. Never a sentence; see the tests. */
  faint: string;

  /** A hairline. */
  line: string;
  /** A hairline that has to be seen against `sunken`, or a control's edge. */
  lineStrong: string;

  /** The player's own trace, and nothing else. */
  accent: string;
  /** What is legible *on* `accent`. Never white by assumption. */
  onAccent: string;

  /** Real help. Reserved; not a decorative slot. */
  danger: string;

  /** A pressed state, applied as a wash rather than a colour change. */
  pressed: string;

  /*
   * The two translucencies, which are light rather than ink.
   *
   * `room`, the default theme, says `elevation: 'hairline'` and so emits
   * `--card-shadow: none`, and a shadow is close to invisible on a dark page
   * anyway: the comment on `Elevation` says both things and defends them. So
   * the one depth technique left to a screen that needs depth is light, and
   * light cannot be expressed by any other key here, because every other key
   * is opaque. `pressed` was the only `rgba()` in this file until these two.
   *
   * Deliberately outside every contrast assertion in `tests/themes.test.ts`,
   * and that is not an omission. A contrast ratio is a statement about ink on
   * a ground; these are not ink, they are the amount of light falling on
   * whatever is underneath, and a floor you can measure against the page is a
   * floor you are looking at rather than standing on.
   *
   * They invert in character rather than in value between the schemes, which
   * is why they are two tokens with four values and not one opacity: in light
   * the glow is a bright wash and the shade is a faint grey; in dark the glow
   * is a low-alpha warm light that reads *because* it sits on something dark,
   * and the shade goes nearly to black.
   */
  /** The light a door lets in. */
  glow: string;
  /** The absence of light under a thing with weight. */
  shade: string;
};

/**
 * What one patient is wearing, and what colour their hair is.
 *
 * Hair rather than ink, now that the figure has colour: a patient's hair is
 * part of who they are, and Yigal being grey at 58 is the one thing in this
 * record doing clinical work rather than decorative work.
 */
export type Worn = {
  hair: string;
  top: string;
  legs: string;
};

/**
 * The colours the drawn patient is made of.
 *
 * Deliberately not part of `Palette`. The palette is the interface, and the
 * rule it has kept since it was written is that it is monochrome but for
 * `accent` and `danger`, which carry meaning. A figure drawn out of those
 * tokens is what the first coloured version of this would have been, and it
 * would have meant either dressing three patients in the player's own
 * accent or quietly adding hues to an interface palette that promises it
 * has none.
 *
 * So the figure gets its own palette, beside the interface one and bound by
 * nothing it promises. The patient is now the only coloured thing on the
 * screen, and that is the right thing for the only person on it to be.
 *
 * `skin` is one tone for all three patients. That is a default and not a
 * position: this record is where a per-patient skin tone would go, one
 * field next to `hair`, and it is left alone because choosing three
 * different ones is a decision about three particular people that belongs
 * to whoever wrote them.
 */
export type FigurePalette = {
  /** The line, and the eyes and shoes, which are the line filled. */
  ink: string;
  skin: string;
  /** Furniture. It never competes with the person sitting on it. */
  chair: string;
  /** One entry per drawn patient; the tests hold it to being exhaustive. */
  wears: Record<CharacterId, Worn>;
};

/** The weights this app uses. Deliberately not `string`. */
export type Weight = '400' | '500' | '600' | '700';

/**
 * Every role in the scale. A theme must give a size and weight for each.
 *
 * `read` is the patient's line in session and `quote` is the patient's line
 * on a case card: both are the patient talking, at the two sizes those two
 * screens can carry. They are separate roles rather than one role with a
 * size override at the call site, because a size override at a call site is
 * where a type scale starts coming apart.
 */
export type Role =
  | 'hero'
  | 'title1'
  | 'title2'
  | 'title3'
  | 'read'
  | 'quote'
  | 'headline'
  | 'body'
  | 'bodyMedium'
  | 'callout'
  | 'subheadline'
  | 'footnote'
  | 'caption'
  | 'label'
  | 'micro';

/**
 * What a theme declares. Note what is absent, and see the file header: the
 * absence is the enforcement.
 */
export type TypeSizes = Record<Role, { size: number; weight: Weight }>;

/**
 * What a component gets. Shaped to spread into a React Native `TextStyle`
 * without importing one, so this module stays free of `react-native`.
 */
export type TextRole = {
  fontSize: number;
  fontWeight: Weight;
  lineHeight: number;
};

export type TypeScale = Record<Role, TextRole>;

export type Radius = {
  sm: number;
  md: number;
  lg: number;
  /** The presence plate: a rounded square, not a circle. */
  plate: number;
};

/**
 * How a card is told apart from the page.
 *
 * `hairline` is a one pixel border and a warmer surface, which needs no
 * second tuning for dark mode. `shadow` is the convention the wellness
 * design came with; it is nearly invisible on a dark page, which is a
 * property of that choice rather than a bug in it, and it is kept so the
 * two designs are actually two designs.
 */
export type Elevation = 'hairline' | 'shadow';

export type ThemeDefinition = {
  id: ThemeName;
  /** Shown in the picker. */
  label: string;
  /** One line under the label, in the picker. */
  note: string;
  light: Palette;
  dark: Palette;
  /** The drawn patient, which has its own colours. See `FigurePalette`. */
  figure: { light: FigurePalette; dark: FigurePalette };
  sizes: TypeSizes;
  radius: Radius;
  elevation: Elevation;
};

/* ------------------------------------------------------------ the scale */

/**
 * Roles that are headings, and take the tighter leading.
 *
 * Even a heading gets 1.4 rather than the 1.3 a Latin heading would take,
 * because the band is the same band; it is only tall enough at that size
 * to separate itself without the full 1.6.
 */
const DISPLAY_ROLES: ReadonlySet<Role> = new Set<Role>([
  'hero',
  'title1',
  'title2',
  'title3',
  'headline',
]);

export const DISPLAY_LEADING = 1.4;
export const TEXT_LEADING = 1.6;

/**
 * Turns what a theme declared into what a component renders.
 *
 * The line height is computed here and cannot be passed in, which is the
 * whole point: it is the one typographic value that is a property of the
 * script rather than of the design.
 */
export function buildScale(sizes: TypeSizes): TypeScale {
  const out = {} as TypeScale;
  for (const role of Object.keys(sizes) as Role[]) {
    const { size, weight } = sizes[role];
    const leading = DISPLAY_ROLES.has(role) ? DISPLAY_LEADING : TEXT_LEADING;
    out[role] = {
      fontSize: size,
      fontWeight: weight,
      lineHeight: Math.round(size * leading),
    };
  }
  return out;
}

/* ------------------------------------------------------------- the room */

/**
 * Warm neutrals, not blue-greys: the difference between a quiet room and a
 * form at a clinic.
 *
 * These values used to be written out a second time in the web app's
 * stylesheet, under a comment promising the two would be changed together.
 * They were not, and the promise is the part that failed rather than the
 * people. The web now derives them from here; there is nothing to keep in
 * step by hand.
 */
const room: ThemeDefinition = {
  id: 'room',
  label: 'חדר שקט',
  note: 'ניטרלים חמים, קווי שיער, בלי צללים.',

  light: {
    bg: '#f7f5f2',
    surface: '#ffffff',
    sunken: '#efebe6',

    fg: '#15130f',
    fgQuiet: '#4a453e',
    muted: '#6e675d',
    faint: '#8a8278',

    line: '#e2dcd4',
    lineStrong: '#c9c1b6',

    accent: '#1c5450',
    onAccent: '#f7f5f2',

    danger: '#8a2b1e',

    pressed: 'rgba(21, 19, 15, 0.06)',

    // Warm and nearly opaque: a door opening onto a lit corridor, in a
    // room whose own neutrals are warm.
    glow: 'rgba(255, 250, 240, 0.85)',
    shade: 'rgba(21, 19, 15, 0.10)',
  },

  /*
   * Stepped against its own surfaces rather than inverted, and not pure
   * white on pure black: this is a reading app, and maximum contrast is the
   * wrong target for a screen somebody holds for twenty minutes.
   */
  dark: {
    bg: '#121110',
    surface: '#1c1a18',
    sunken: '#0c0b0a',

    fg: '#f2efe9',
    fgQuiet: '#c0b9af',
    muted: '#938c83',
    faint: '#6b655d',

    line: '#2b2825',
    lineStrong: '#403b36',

    accent: '#6fbdb4',
    onAccent: '#0c1a19',

    danger: '#e9a79b',

    pressed: 'rgba(242, 239, 233, 0.08)',

    // A tenth of the light, because at dusk the same corridor is the only
    // lit thing in the frame and anything stronger is a lamp rather than a
    // door. The shade goes almost to black for the same reason: on a dark
    // page the only way a thing can have weight is to take light away.
    glow: 'rgba(255, 240, 214, 0.10)',
    shade: 'rgba(0, 0, 0, 0.45)',
  },


  /*
   * The drawn patient, in the warm neutral room.
   *
   * Clothes that belong to three particular people: Itay's is the slate of
   * a work t-shirt, Noa's a sage a biology teacher might actually own, and
   * Yigal's the faded blue of a shirt worn on jobs for years. The hair is
   * the only field here doing more than decoration: at 58 Yigal is grey,
   * and that is the one thing about him the drawing can say before the
   * player has read a word.
   */
  figure: {
    light: {
      ink: '#38302a',
      skin: '#eccfb4',
      chair: '#c9b296',
      wears: {
        alon: { hair: '#4a3a2c', top: '#8c9a74', legs: '#4f535c' },
        avi: { hair: '#2b2521', top: '#6f6157', legs: '#4c5059' },
        bracha: { hair: '#8e867c', top: '#8c7b88', legs: '#5d5862' },
        dana: { hair: '#6d4a35', top: '#a8806c', legs: '#555b63' },
        doron: { hair: '#4e4842', top: '#9a8f7e', legs: '#5c5a52' },
        hana: { hair: '#6a4d42', top: '#86737f', legs: '#50565e' },
        itay: { hair: '#3a2c22', top: '#566f80', legs: '#656a73' },
        lior: { hair: '#3b3330', top: '#5f7a7c', legs: '#6b6558' },
        noa: { hair: '#5c3b2a', top: '#7b8a66', legs: '#4d4e55' },
        ran: { hair: '#7d746a', top: '#4f6459', legs: '#6e6350' },
        shira: { hair: '#3f3128', top: '#9c6f74', legs: '#434a56' },
        yigal: { hair: '#9c968d', top: '#78879c', legs: '#8b7a5e' },
      },
    },

    /*
     * Not inverted, deepened. The interface inverts between schemes because
     * it is paper; the patient does not, because a person is an object in a
     * room rather than a ground to print on, and a figure whose hair went
     * white at dusk would be a different person. So the hues hold and the
     * values drop, and the figure reads as lit against a dark page.
     */
    dark: {
      ink: '#1e1916',
      skin: '#d9bb9c',
      chair: '#4b4035',
      wears: {
        alon: { hair: '#3a2d22', top: '#6e7a5a', legs: '#42464e' },
        avi: { hair: '#231e1b', top: '#5a4e45', legs: '#3f434b' },
        bracha: { hair: '#7e776d', top: '#766576', legs: '#4c4852' },
        dana: { hair: '#5a3c2b', top: '#8e6a58', legs: '#464b53' },
        doron: { hair: '#3e3933', top: '#7b7264', legs: '#4c4a44' },
        hana: { hair: '#543d34', top: '#6b5c66', legs: '#43484f' },
        itay: { hair: '#2b2019', top: '#42606f', legs: '#53585f' },
        lior: { hair: '#2e2825', top: '#4b6163', legs: '#575248' },
        noa: { hair: '#4a2e20', top: '#5f6c4b', legs: '#3c3d43' },
        ran: { hair: '#6b635a', top: '#405348', legs: '#5a5142' },
        shira: { hair: '#33281f', top: '#845c61', legs: '#383e48' },
        yigal: { hair: '#8a847a', top: '#627187', legs: '#6d6048' },
      },
    },
  },

  sizes: {
    hero: { size: 32, weight: '700' },
    title1: { size: 28, weight: '600' },
    title2: { size: 24, weight: '600' },
    title3: { size: 20, weight: '600' },
    read: { size: 20, weight: '400' },
    quote: { size: 17, weight: '400' },
    headline: { size: 17, weight: '600' },
    body: { size: 16, weight: '400' },
    bodyMedium: { size: 16, weight: '500' },
    callout: { size: 15, weight: '400' },
    subheadline: { size: 14, weight: '400' },
    footnote: { size: 13, weight: '400' },
    caption: { size: 12, weight: '400' },
    label: { size: 11, weight: '600' },
    micro: { size: 11, weight: '400' },
  },

  radius: { sm: 4, md: 8, lg: 8, plate: 14 },
  elevation: 'hairline',
};

/* ---------------------------------------------------------- the wellness */

/**
 * The soft-purple design that arrived in `9bada2a`.
 *
 * It was found in regression against the language the project states, and
 * reverting it outright would have thrown away somebody's deliberate work
 * over a disagreement about taste. Taste is what a registry is for, so it
 * is a choice instead.
 *
 * Three things did not survive the move, and none of them was taste. Two
 * are gone by construction: the tracking on every heading and the italic on
 * the narration have no field to live in. The third had to be changed by
 * hand. `fgTertiary` was `#8E8EA9`, which is about 3.1:1 on white, and it
 * was carrying sentences - the observed signals, the referral line, the
 * clinical clause. It is split here the way every palette here is split:
 * `muted` is darkened until it can carry a sentence, and the original value
 * becomes `faint`, which the tests hold to decoration.
 */
const wellness: ThemeDefinition = {
  id: 'wellness',
  label: 'סגול רך',
  note: 'פלטת wellness, פינות מעוגלות, כרטיסים עם צל.',

  light: {
    bg: '#f8f7fc',
    surface: '#ffffff',
    // The original had no sunken step at all: `bgSecondary` and `bgElevated`
    // were both white. The signals band needs a surface to be set *into*,
    // so this is a new value, tinted from the same purple.
    sunken: '#ecebf6',

    fg: '#1a1a2e',
    fgQuiet: '#4a4a68',
    muted: '#5e5e7d',
    faint: '#86869f',

    line: '#e5e4ed',
    lineStrong: '#c3c1d6',

    accent: '#5847c4',
    onAccent: '#ffffff',

    danger: '#b3261e',

    pressed: 'rgba(107, 93, 211, 0.12)',

    // Neutral white rather than tinted: this palette's own grounds are
    // already cool, so a violet glow on a violet page reads as a colour
    // cast instead of as light.
    glow: 'rgba(255, 255, 255, 0.90)',
    shade: 'rgba(26, 26, 46, 0.10)',
  },

  dark: {
    bg: '#0f0f1a',
    surface: '#1a1a2e',
    sunken: '#09090f',

    fg: '#f8f7fc',
    fgQuiet: '#c1c1d7',
    muted: '#9b9bb8',
    faint: '#73738f',

    line: '#2d2d4a',
    lineStrong: '#474770',

    accent: '#a99ff0',
    onAccent: '#16122b',

    danger: '#f8a9a9',

    pressed: 'rgba(169, 159, 240, 0.16)',

    glow: 'rgba(220, 212, 255, 0.10)',
    shade: 'rgba(0, 0, 0, 0.50)',
  },

  /*
   * The original weights, which really are different from the room's: its
   * titles are heavier, and its body carries a medium variant it actually
   * used. `read` and `micro` did not exist in it - there was no hero line
   * and no quietest line - so they are added at the obvious weights.
   */

  /*
   * The same three people under a cooler light.
   *
   * Skin and hair stay where they are, because a theme is a light in a room
   * and not a change of cast. What moves is the clothing, which takes the
   * blue-violet the rest of this theme is in.
   */
  figure: {
    light: {
      ink: '#332f45',
      skin: '#f0d3bb',
      chair: '#c8c4db',
      wears: {
        alon: { hair: '#473c46', top: '#8591b0', legs: '#52506a' },
        avi: { hair: '#2f2a35', top: '#6f6678', legs: '#4f4e63' },
        bracha: { hair: '#8d8998', top: '#9079a0', legs: '#5f5c71' },
        dana: { hair: '#6b4c48', top: '#ad8392', legs: '#575670' },
        doron: { hair: '#4c4857', top: '#948ea4', legs: '#5e5b70' },
        hana: { hair: '#684c52', top: '#8a7596', legs: '#53516a' },
        itay: { hair: '#3a3242', top: '#6873b2', legs: '#6a6982' },
        lior: { hair: '#38333f', top: '#5d7f96', legs: '#6b6780' },
        noa: { hair: '#5a3b33', top: '#7d9a90', legs: '#4e4c64' },
        ran: { hair: '#7e7a8a', top: '#52697a', legs: '#6f6a7f' },
        shira: { hair: '#3c3342', top: '#a06e8c', legs: '#464660' },
        yigal: { hair: '#9c99ab', top: '#7a86ad', legs: '#867f98' },
      },
    },

    dark: {
      ink: '#1b1828',
      skin: '#dcbda2',
      chair: '#4a4768',
      wears: {
        alon: { hair: '#372f3a', top: '#69749a', legs: '#45435a' },
        avi: { hair: '#272330', top: '#5c5468', legs: '#424155' },
        bracha: { hair: '#7d7a88', top: '#7a658a', legs: '#504d61' },
        dana: { hair: '#59403e', top: '#946e7c', legs: '#49485f' },
        doron: { hair: '#3d3a48', top: '#77728a', legs: '#4e4b60' },
        hana: { hair: '#523d45', top: '#6f5d7c', legs: '#45435c' },
        itay: { hair: '#2e2838', top: '#58629c', legs: '#585770' },
        lior: { hair: '#2c2832', top: '#4a657c', legs: '#58556c' },
        noa: { hair: '#4a3029', top: '#65817a', legs: '#403e54' },
        ran: { hair: '#6b6878', top: '#435768', legs: '#5d5970' },
        shira: { hair: '#322a38', top: '#885d76', legs: '#3b3b52' },
        yigal: { hair: '#8b889a', top: '#66719a', legs: '#706a82' },
      },
    },
  },

  sizes: {
    hero: { size: 32, weight: '700' },
    title1: { size: 28, weight: '700' },
    title2: { size: 24, weight: '600' },
    title3: { size: 20, weight: '600' },
    read: { size: 20, weight: '400' },
    quote: { size: 17, weight: '400' },
    headline: { size: 17, weight: '600' },
    body: { size: 16, weight: '400' },
    bodyMedium: { size: 16, weight: '500' },
    callout: { size: 15, weight: '400' },
    subheadline: { size: 14, weight: '400' },
    footnote: { size: 13, weight: '400' },
    caption: { size: 12, weight: '400' },
    label: { size: 11, weight: '600' },
    micro: { size: 11, weight: '400' },
  },

  radius: { sm: 8, md: 12, lg: 16, plate: 18 },
  elevation: 'shadow',
};

/* -------------------------------------------------------- the registry */

export const THEMES = { room, wellness } as const;

export type ThemeName = keyof typeof THEMES;

/**
 * The order the picker shows them in. Spelled out rather than taken from
 * `Object.keys`, so adding a theme is also a decision about where it sits.
 */
export const THEME_NAMES: readonly ThemeName[] = ['room', 'wellness'];

/**
 * What the app wears when nothing has been chosen, and what it falls back
 * to when a stored name is not one we ship any more.
 */
export const DEFAULT_THEME: ThemeName = 'room';

/**
 * Where the choice is kept, on both platforms.
 *
 * One constant rather than the same string typed into `AsyncStorage` on the
 * phone and `localStorage` on the web. The two stores are different stores
 * and nothing syncs between them, so this buys no shared state; it buys the
 * guarantee that if the key ever changes, it cannot change in one app only.
 * That is the same failure this whole package exists to make impossible,
 * at a smaller scale.
 */
export const THEME_STORAGE_KEY = 'therapy-sim:theme';

export type Scheme = 'light' | 'dark';

/**
 * One patient's figure, as a colour per role.
 *
 * Here rather than in `figure.ts` because it is the one place that knows
 * both halves: the drawing names roles and the theme names colours, and
 * this is where they meet. Both renderers call it and neither chooses a
 * colour of its own, which is the same guarantee the rest of this registry
 * exists to give.
 */
export function figureColours(
  figure: FigurePalette,
  who: CharacterId,
): Record<FigureTone, string> {
  const worn = figure.wears[who];
  return {
    ink: figure.ink,
    skin: figure.skin,
    chair: figure.chair,
    hair: worn.hair,
    top: worn.top,
    legs: worn.legs,
  };
}

/**
 * What a component gets from `useTheme`.
 *
 * The palette is spread flat rather than nested so that `t.fg` keeps
 * meaning what it has always meant at ninety-odd call sites, while `t.type`
 * and `t.radius` are new and have to be reached for deliberately.
 */
export type Design = Palette & {
  readonly name: ThemeName;
  readonly scheme: Scheme;
  readonly type: TypeScale;
  readonly radius: Radius;
  readonly elevation: Elevation;
  readonly figure: FigurePalette;
};

function resolve(def: ThemeDefinition, scheme: Scheme): Design {
  return Object.freeze({
    ...def[scheme],
    name: def.id,
    scheme,
    type: buildScale(def.sizes),
    radius: def.radius,
    elevation: def.elevation,
    figure: def.figure[scheme],
  });
}

/*
 * Built once at module load rather than on every render.
 *
 * Two themes times two schemes is four objects, and the point is not the
 * arithmetic: `useTheme` returning a *stable* object is what keeps every
 * style array in the app from being a new array identity on every frame.
 */
const RESOLVED: Record<ThemeName, Record<Scheme, Design>> = {
  room: { light: resolve(room, 'light'), dark: resolve(room, 'dark') },
  wellness: { light: resolve(wellness, 'light'), dark: resolve(wellness, 'dark') },
};

export function resolveTheme(name: ThemeName, scheme: Scheme): Design {
  return RESOLVED[name][scheme];
}

/**
 * Is this a theme we still ship?
 *
 * A stored preference outlives the build that wrote it. Somebody who chose
 * a theme that has since been removed must get the default and not a screen
 * of undefined colours, so the stored string is checked rather than cast.
 */
export function isThemeName(value: unknown): value is ThemeName {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(THEMES, value);
}
