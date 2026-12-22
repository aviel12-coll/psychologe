import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The two figures are the same drawing, and nothing else can tell.
 *
 * `apps/web/src/ui/Figure.tsx` and `apps/mobile/src/components/Figure.tsx`
 * carry the same path data twice, because one renders inline SVG and the
 * other renders `react-native-svg`, and a shared package whose only content
 * is a drawing neither app can render was the worse trade. The file that
 * duplicates it says so in its header.
 *
 * That leaves exactly the failure this repository has already had once: the
 * stylesheet and the phone's theme carried the same token names by
 * convention, under a comment promising they would be changed together, and
 * they sat a redesign apart for two months because nothing could tell. Both
 * were internally consistent, both compiled, both rendered.
 *
 * So the agreement is asserted rather than promised. Geometry only: the
 * paths, the circles and the ellipses. How each app spells a transform is
 * its own business, since one has a stylesheet and the other does not.
 */

const WEB = resolve(process.cwd(), 'apps/web/src/ui/Figure.tsx');
const PHONE = resolve(process.cwd(), 'apps/mobile/src/components/Figure.tsx');

const web = readFileSync(WEB, 'utf8');
const phone = readFileSync(PHONE, 'utf8');

/**
 * Comments talk about the rules on purpose; the markup must follow them.
 *
 * The same move, and the same reason, as `declarations()` in the design
 * package's stylesheet test. Without it the header's own sentence, "no
 * nose, no pupils, no cheeks", fails the assertion that states it.
 */
const markup = (source: string): string => source.replace(/\/\*[\s\S]*?\*\//g, '');

/** Every `d="M 1 2 ..."`, normalised to one space between tokens. */
function paths(source: string): string[] {
  return [...source.matchAll(/\bd=(?:"([^"]+)"|\{[^}]*?'([^']+)'[^}]*?\})/g)]
    .flatMap((m) => [m[1], m[2]])
    .filter((d): d is string => typeof d === 'string')
    .map((d) => d.trim().replace(/\s+/g, ' '))
    .sort();
}

/** Every circle and ellipse, as the numbers that place it. */
function shapes(source: string): string[] {
  return [...source.matchAll(/<(Circle|circle|Ellipse|ellipse)\b([^/>]*)/g)]
    .map(([, tag, attrs]) => {
      const nums = [...(attrs ?? '').matchAll(/\b(cx|cy|r|rx|ry)=(?:"|\{)(\d+)/g)]
        .map((m) => `${m[1]}:${m[2]}`)
        .sort()
        .join(' ');
      return `${(tag ?? '').toLowerCase()} ${nums}`;
    })
    .sort();
}

describe('the web figure and the phone figure', () => {
  it('actually read both files', () => {
    // Every assertion below passes against an empty string, and would have
    // no way to say so. The same guard, and the same reason, as in
    // `rtl.test.tsx`.
    expect(web.length).toBeGreaterThan(1000);
    expect(phone.length).toBeGreaterThan(1000);
  });

  it('draw the same paths', () => {
    expect(paths(phone)).toEqual(paths(web));
  });

  it('place the head, the hands and the mouth identically', () => {
    expect(shapes(phone)).toEqual(shapes(web));
  });

  it('draw something, rather than agreeing on nothing', () => {
    expect(paths(web).length).toBeGreaterThan(12);
    expect(shapes(web).length).toBeGreaterThan(3);
  });

  it('both refuse a face beyond the three strokes', () => {
    // A nose, a pupil or a cheek is the line this drawing does not cross,
    // and it would arrive as a new element rather than as a changed path.
    for (const [name, source] of [
      ['web', markup(web)],
      ['phone', markup(phone)],
    ] as const) {
      expect(source, name).not.toMatch(/\bnose\b|\bpupil\b|\bcheek\b|\bblush\b/i);
    }
  });

  it('both take their colour from the palette and name none of their own', () => {
    for (const [name, source] of [
      ['web', markup(web)],
      ['phone', markup(phone)],
    ] as const) {
      expect(source, name).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(source, name).not.toMatch(/\brgba?\s*\(/);
      expect(source, name).not.toMatch(/\bhsla?\s*\(/);
    }
  });
});
