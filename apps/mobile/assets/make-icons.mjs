/**
 * Draws every launcher asset in the app from one piece of geometry.
 *
 *     node assets/make-icons.mjs
 *
 * `icon.svg` is the readable source; this script is what the store actually
 * gets, because the App Store icon has requirements an SVG cannot express:
 * exactly 1024x1024, PNG, and **no alpha channel at all** — not "alpha that
 * happens to be opaque". So the icon is written as PNG colour type 2 (RGB),
 * which has no alpha channel to get wrong, while the splash images are
 * written as colour type 6 (RGBA) because those must be transparent.
 *
 * No dependencies on purpose. A build asset that needs `npm install` to
 * regenerate is a build asset nobody regenerates, and this one has to be
 * reproducible years from now when a store spec changes.
 *
 * The drawing is a signed-distance field rather than a canvas: for two
 * rounded rectangles the distance function is four lines, it antialiases
 * exactly, and it removes the only other reason to add a dependency.
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));

/* ------------------------------------------------------------ geometry */

/**
 * Two figures, facing, with a gap between them.
 *
 * Not a brain, not a head in profile, not a speech bubble, not a cross —
 * the app is two people in a room and the icon is the two of them and the
 * distance they have to cross. The forms are deliberately plain: at 29pt in
 * Settings anything with internal detail turns to mush, and two filled
 * capsules of clearly different size still read as *two*.
 *
 * The smaller one is the therapist, and it carries the accent, because
 * throughout the app the accent is the player's own trace.
 */
const BOX = 1024;
const FIGURES = [
  { cx: 348, cy: 506, w: 250, h: 638, rot: 9, role: 'patient' },
  { cx: 698, cy: 592, w: 188, h: 466, rot: -9, role: 'therapist' },
];

/** Same values as `src/theme.ts`. The icon is not allowed to drift from it. */
const INK = '#12100E';
const PAPER = '#F0EBE2';
const ACCENT_ON_DARK = '#6FBDB4';
const INK_ON_PAPER = '#15130F';
const ACCENT_ON_LIGHT = '#1C5450';

const rgb = (hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/** Signed distance to a rounded box centred at the origin, rotated by `rot`. */
function distance(px, py, f, scale) {
  const cx = BOX / 2 + (f.cx - BOX / 2) * scale;
  const cy = BOX / 2 + (f.cy - BOX / 2) * scale;
  const a = (-f.rot * Math.PI) / 180;
  const dx = px - cx;
  const dy = py - cy;
  const x = Math.abs(dx * Math.cos(a) - dy * Math.sin(a));
  const y = Math.abs(dx * Math.sin(a) + dy * Math.cos(a));
  const r = (f.w * scale) / 2; // a capsule: the radius is the half-width
  const bx = (f.w * scale) / 2 - r;
  const by = (f.h * scale) / 2 - r;
  const qx = Math.max(x - bx, 0);
  const qy = Math.max(y - by, 0);
  return Math.hypot(qx, qy) + Math.min(Math.max(x - bx, y - by), 0) - r;
}

/**
 * @param {object} o
 * @param {number} o.size        output edge, in pixels
 * @param {string|null} o.bg     background colour, or null for transparency
 * @param {string} o.patient     colour of the larger figure
 * @param {string} o.therapist   colour of the smaller figure
 * @param {number} [o.scale]     shrink the figures about the centre
 * @param {boolean} [o.alpha]    emit RGBA (needed when bg is null)
 */
function render({ size, bg, patient, therapist, scale = 1, alpha = false }) {
  const colours = { patient: rgb(patient), therapist: rgb(therapist) };
  const back = bg ? rgb(bg) : [0, 0, 0];
  const px = BOX / size; // one output pixel, in geometry units
  const channels = alpha ? 4 : 3;
  // One extra byte per row: PNG prefixes each scanline with a filter type.
  const raw = Buffer.alloc(size * (1 + size * channels));

  for (let y = 0; y < size; y++) {
    let at = y * (1 + size * channels);
    raw[at++] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const gx = (x + 0.5) * px;
      const gy = (y + 0.5) * px;
      let [r, g, b] = back;
      let a = bg ? 255 : 0;
      for (const f of FIGURES) {
        // Antialias over one *output* pixel, so the edge stays one pixel
        // wide at every size rather than 1/px of one at the small ones.
        const cover = Math.min(Math.max(0.5 - distance(gx, gy, f, scale) / px, 0), 1);
        if (cover <= 0) continue;
        const c = colours[f.role];
        const outA = a / 255 + (cover * (255 - a)) / 255;
        // Premultiplied "over", then back out — the figures overlap nothing
        // today, but a later nudge should not blow up the edge pixels.
        r = (r * (a / 255) * (1 - cover) + c[0] * cover) / outA;
        g = (g * (a / 255) * (1 - cover) + c[1] * cover) / outA;
        b = (b * (a / 255) * (1 - cover) + c[2] * cover) / outA;
        a = outA * 255;
      }
      raw[at++] = Math.round(r);
      raw[at++] = Math.round(g);
      raw[at++] = Math.round(b);
      if (alpha) raw[at++] = Math.round(a);
    }
  }
  return png(raw, size, alpha);
}

/* ---------------------------------------------------------------- PNG */

const CRC = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (const byte of buf) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(raw, size, alpha) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = alpha ? 6 : 2; // colour type: 6 = RGBA, 2 = RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* --------------------------------------------------------------- write */

const svg = (bg, patient, therapist) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BOX} ${BOX}" width="${BOX}" height="${BOX}">\n` +
  (bg ? `  <rect width="${BOX}" height="${BOX}" fill="${bg}"/>\n` : '') +
  FIGURES.map(
    (f) =>
      `  <rect x="${-f.w / 2}" y="${-f.h / 2}" width="${f.w}" height="${f.h}" rx="${f.w / 2}" ` +
      `fill="${f.role === 'patient' ? patient : therapist}" ` +
      `transform="translate(${f.cx} ${f.cy}) rotate(${f.rot})"/>`,
  ).join('\n') +
  '\n</svg>\n';

const out = (name, data) => {
  writeFileSync(join(HERE, name), data);
  console.log(`${name.padEnd(30)} ${(data.length / 1024).toFixed(1)} kB`);
};

out('icon.svg', svg(INK, PAPER, ACCENT_ON_DARK));

// App Store: exactly 1024, square, no alpha channel, no pre-rounded corners
// (iOS applies the mask itself).
out('icon.png', render({ size: 1024, bg: INK, patient: PAPER, therapist: ACCENT_ON_DARK }));

// expo-splash-screen wants a transparent PNG, and the colours have to invert
// with the system appearance or one of the two themes is unreadable.
const splash = { size: 1024, bg: null, alpha: true };
out('splash-icon.png', render({ ...splash, patient: INK_ON_PAPER, therapist: ACCENT_ON_LIGHT }));
out('splash-icon-dark.png', render({ ...splash, patient: PAPER, therapist: ACCENT_ON_DARK }));

// Android's adaptive icon crops to a circle of 66% of the canvas, so the
// foreground is shrunk to keep the figures inside it. Not referenced by
// `app.json` today; generated so the repo holds no third-party art.
out('android-icon-background.png', render({ size: 1024, bg: INK, patient: INK, therapist: INK }));
out(
  'android-icon-foreground.png',
  render({ ...splash, patient: PAPER, therapist: ACCENT_ON_DARK, scale: 0.62 }),
);
out(
  'android-icon-monochrome.png',
  render({ ...splash, patient: '#FFFFFF', therapist: '#FFFFFF', scale: 0.62 }),
);

out('favicon.png', render({ size: 64, bg: INK, patient: PAPER, therapist: ACCENT_ON_DARK }));
