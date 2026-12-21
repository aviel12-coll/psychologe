import { FIGURE_VIEWBOX, figureShapes, limbPath } from '@therapy-sim/design';
import type { FigureRole } from '@therapy-sim/design';
import type { Posture } from '@therapy-sim/engine';

/**
 * The patient, drawn, in the posture the signals say they are in.
 *
 * The geometry is in `packages/design/src/figure.ts` along with the whole
 * argument for why this figure has no face. This file only turns shapes
 * into SVG.
 *
 * No colour here, and none in the SVG attributes either: each shape gets a
 * class and the stylesheet resolves it to a theme token. That is not
 * fussiness. Colour written into an attribute would be invisible to the
 * test that holds this app to stating no colour of its own, and a figure
 * that ignored the theme is exactly what that test exists to prevent.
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
const CLASS: Record<FigureRole, string> = {
  figure: 'fig-body',
  near: 'fig-near',
  chair: 'fig-chair',
};

export function Figure({ posture, size }: { posture: Posture; size: number }) {
  return (
    <svg
      className="figure"
      width={size}
      height={size}
      viewBox={`0 0 ${FIGURE_VIEWBOX.width} ${FIGURE_VIEWBOX.height}`}
      aria-hidden="true"
      focusable="false"
    >
      {figureShapes(posture).map((shape, i) =>
        shape.kind === 'circle' ? (
          <circle key={i} className={CLASS[shape.role]} cx={shape.cx} cy={shape.cy} r={shape.r} />
        ) : (
          <path
            key={i}
            className={CLASS[shape.role]}
            d={limbPath(shape.points)}
            strokeWidth={shape.width}
          />
        ),
      )}
    </svg>
  );
}
