import { FIGURE_CROP, FIGURE_VIEWBOX, chairShapes, figureShapes } from '@therapy-sim/design';
import type { CharacterId, FigureShape, FigureTone } from '@therapy-sim/design';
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

/**
 * What both drawings share: a box, and paths with a class per tone.
 *
 * `size` omitted means the box is the caller's to decide in CSS, which is
 * what the opening frame needs: there the chair and the person are two SVGs
 * stacked in one box, and a width attribute on each would be a second
 * opinion about a size the stylesheet already holds. Everywhere else a
 * number is passed and the element carries it, so a figure on a card is the
 * size the card asked for even before the stylesheet loads.
 *
 * The height is derived from the box rather than taken as a second
 * argument. `FIGURE_VIEWBOX` is square and `FIGURE_CROP` is not, and a
 * caller passing one number should not have to know which of those it is
 * about to get.
 */
function Drawing({
  shapes,
  who,
  size,
  crop,
}: {
  shapes: FigureShape[];
  /** Whose clothes, or none for furniture, which is the theme's. */
  who: CharacterId | null;
  size?: number;
  crop: boolean;
}) {
  const box = crop
    ? FIGURE_CROP
    : { x: 0, y: 0, width: FIGURE_VIEWBOX.width, height: FIGURE_VIEWBOX.height };

  return (
    <svg
      className={['figure', who ? `fig-who-${who}` : null].filter(Boolean).join(' ')}
      width={size}
      height={size === undefined ? undefined : Math.round((size * box.height) / box.width)}
      viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
      aria-hidden="true"
      focusable="false"
    >
      {shapes.map((shape, i) => (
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

export function Figure({
  character,
  posture,
  size,
  /**
   * Cropped to the drawing rather than letterboxed in its square.
   *
   * A card wants the square: the figure is a thumbnail there and the margin
   * is what makes it read as one. The opening frame wants the crop, because
   * there the figure is the subject and the square's air is a quarter of the
   * largest element on the screen left blank.
   */
  crop = false,
}: {
  character: CharacterId;
  posture: Posture;
  size?: number;
  crop?: boolean;
}) {
  return (
    <Drawing shapes={figureShapes(character, posture)} who={character} size={size} crop={crop} />
  );
}

/**
 * The chair with nobody in it.
 *
 * The opening frame is a room before it is a person, and this is the room.
 * It takes the same box and the same crop as `Figure`, which is the whole
 * reason it exists as a component rather than as a second drawing: the
 * empty chair and the chair with somebody in it have to be registered to
 * each other to the pixel, and the cheapest way to guarantee that is for
 * both to be the same shapes in the same viewBox in the same box.
 *
 * No `fig-who-` class, because nothing in it is anybody's: the chair's tone
 * is the theme's, and it is the one part of the drawing that does not
 * change with who is sitting there.
 */
export function Chair({ size, crop = false }: { size?: number; crop?: boolean }) {
  return <Drawing shapes={chairShapes()} who={null} size={size} crop={crop} />;
}
