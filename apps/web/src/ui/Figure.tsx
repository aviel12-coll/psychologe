import { FIGURE_VIEWBOX, figureShapes } from '@therapy-sim/design';
import type { CharacterId, FigureTone } from '@therapy-sim/design';
import type { Posture } from '@therapy-sim/engine';

/**
 * The patient, drawn, in the posture the signals say they are in.
 *
 * The geometry, the three faces and the whole argument for them are in
 * `packages/design/src/figure.ts`. This file turns shapes into SVG and does
 * nothing else. Its twin on the phone is
 * `apps/mobile/src/components/Figure.tsx`, which does the same job with the
 * same shapes.
 *
 * No colour here, and none in the SVG attributes either: each shape gets a
 * class for its role and the stylesheet resolves it to a custom property.
 * That is not fussiness. Colour written into an attribute would be
 * invisible to the test that holds this app to stating no colour of its
 * own, and a figure that ignored the theme is exactly what that test exists
 * to prevent.
 *
 * Three of the roles belong to the patient rather than to the theme: their
 * hair, their top, their legs. Those arrive by the `fig-who-` class on the
 * `<svg>`, which points `--fig-hair` and its two neighbours at that
 * patient's own, so every rule inside is written once and knows nothing
 * about who is being drawn. The class names and the properties are both
 * generated from the registry, so a fourth patient cannot be drawn in
 * nobody's clothes.
 *
 * ACCESSIBILITY
 *
 * `aria-hidden`, deliberately, in both places it is used. In session the
 * posture it draws is printed verbatim in the signals band directly below
 * it, because both come from the same signal; giving the figure a label
 * would make a screen reader say "sitting on the edge of the chair" twice
 * in a row. On a case card the figure shows the patient's opening posture
 * and the card already announces who they are and why they came. The text
 * alternative for this image is the sentence next to it, which is better
 * than any `alt` would be, and the correct treatment for an image whose
 * information is already in adjacent text is to let it be decorative.
 */
const CLASS: Record<FigureTone, string> = {
  ink: 'fig-ink',
  skin: 'fig-skin',
  hair: 'fig-hair',
  top: 'fig-top',
  legs: 'fig-legs',
  chair: 'fig-chair',
};

export function Figure({
  character,
  posture,
  size,
}: {
  character: CharacterId;
  posture: Posture;
  size: number;
}) {
  return (
    <svg
      className={`figure fig-who-${character}`}
      width={size}
      height={size}
      viewBox={`0 0 ${FIGURE_VIEWBOX.width} ${FIGURE_VIEWBOX.height}`}
      aria-hidden="true"
      focusable="false"
    >
      {figureShapes(character, posture).map((shape, i) => (
        <path
          key={i}
          // Two classes, because fill and stroke are separate decisions:
          // a filled shape with no stroke is a feature, a stroked shape
          // with no fill is a line, and most of the figure is both.
          className={[
            shape.fill ? `${CLASS[shape.fill]}-fill` : 'fig-nofill',
            shape.stroke ? `${CLASS[shape.stroke]}-line` : 'fig-noline',
          ].join(' ')}
          d={shape.d}
          strokeWidth={shape.width}
        />
      ))}
    </svg>
  );
}
