import Svg, { Path } from 'react-native-svg';
import { FIGURE_VIEWBOX, chairShapes, figureColours, figureShapes } from '@therapy-sim/design';
import type { CharacterId, FigurePalette, FigureShape, FigureTone } from '@therapy-sim/design';
import type { Posture } from '@therapy-sim/engine';
import { SEAT_VIEWBOX } from '../opening/choreography';
import { useTheme } from '../theme';

/**
 * The patient, drawn, in the posture the signals say they are in.
 *
 * The geometry, the three faces and the whole argument for them are in
 * `packages/design/src/figure.ts`. This file turns shapes into SVG and does
 * nothing else; its web twin is `apps/web/src/ui/Figure.tsx`.
 *
 * WHY THERE IS A DRAWING LIBRARY HERE NOW
 *
 * Two earlier versions of the figure were built out of straight segments
 * with round caps, because such a segment is also a rounded rectangle and
 * so the phone could draw the whole person with plain `View`s and no
 * dependency at all. It worked, and what it drew was a stick figure: a
 * jointed armature reads as an armature however carefully its thicknesses
 * are chosen. Curves are not a flourish on this drawing, they are what
 * makes it a person, and curves on this platform mean `react-native-svg`.
 *
 * It is a real cost and worth stating plainly: a native module, pinned to
 * the version in Expo's own table for this SDK, where before there were
 * none. What it buys is one drawing instead of two, since the phone and
 * the browser now consume exactly the same path strings, and the thing it
 * replaces is not a cheaper drawing but a worse one.
 *
 * The colours come from `figureColours`, in the registry, which is the same
 * function the web's generated stylesheet is built from. Neither renderer
 * picks a colour, and three of the six roles belong to the patient rather
 * than to the theme: their hair, their top, their legs.
 */

/**
 * What both drawings share: a box, and a path per shape.
 *
 * `who` is null for furniture, which is the theme's rather than anybody's:
 * the chair is the one part of this drawing that does not change with who is
 * sitting in it. `figureColours` is given a character or not, and the `chair`
 * tone resolves the same either way.
 *
 * `size` is the width, and the height is derived from the box rather than
 * taken as a second argument, because the square a card uses and the crop the
 * opening frame uses are different shapes and a caller passing one number
 * should not have to know which of them it is about to get.
 */
function Drawing({
  shapes,
  who,
  size,
  crop,
}: {
  shapes: FigureShape[];
  who: CharacterId | null;
  size: number;
  crop: boolean;
}) {
  const t = useTheme();
  const colour = tonesFor(t.figure, who);
  const box = crop
    ? SEAT_VIEWBOX
    : { x: 0, y: 0, width: FIGURE_VIEWBOX.width, height: FIGURE_VIEWBOX.height };

  return (
    <Svg
      width={size}
      height={Math.round((size * box.height) / box.width)}
      viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
      // Decorative: the posture is printed in words in the signals band
      // beside it, from the same signal. See the note in the web's Figure.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {shapes.map((shape, i) => (
        <Path
          key={i}
          d={shape.d}
          fill={shape.fill ? colour[shape.fill] : 'none'}
          stroke={shape.stroke ? colour[shape.stroke] : 'none'}
          strokeWidth={shape.width ?? 0}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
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
   * there the figure is the subject and the square's air would be a quarter
   * of the largest element on the screen left blank. The crop is
   * `FIGURE_CROP` from the registry plus the headroom this platform needs,
   * and the argument for the headroom is on `SEAT_HEADROOM`.
   */
  crop = false,
}: {
  character: CharacterId;
  posture: Posture;
  size: number;
  crop?: boolean;
}) {
  return (
    <Drawing shapes={figureShapes(character, posture)} who={character} size={size} crop={crop} />
  );
}

/**
 * Which colour each tone is, for a drawing that may have nobody in it.
 *
 * `figureColours` wants a patient, because three of the six tones are that
 * patient's: their hair, their top, their legs. The empty chair has no
 * patient, and the one tone it draws with is `chair`, which belongs to the
 * theme. The web says the same thing by leaving the `fig-who-` class off the
 * chair's `<svg>`, so the stylesheet never resolves the patient's three at
 * all.
 *
 * The three fall back to the line rather than to nothing, which is not an
 * arbitrary choice: hair *was* the line, before the registry gave patients
 * clothes, and `figure.ts` says so in its own comment. In practice none of
 * them is ever read, because `chairShapes()` is four shapes and all four are
 * the chair's tone, which `packages/design/tests/figure.test.ts` holds it to.
 */
function tonesFor(figure: FigurePalette, who: CharacterId | null): Record<FigureTone, string> {
  if (who) return figureColours(figure, who);
  return {
    ink: figure.ink,
    skin: figure.skin,
    chair: figure.chair,
    hair: figure.ink,
    top: figure.ink,
    legs: figure.ink,
  };
}

/**
 * The chair with nobody in it.
 *
 * The opening frame is a room before it is a person, and this is the room. It
 * takes the same shapes, the same viewBox and the same box as `Figure`, which
 * is the whole reason it is a component here rather than a second drawing:
 * the empty chair and the chair with somebody in it have to be registered to
 * each other to the pixel, and the cheapest way to guarantee that is for both
 * to be the same shapes in the same viewBox at the same size. Its twin is
 * `Chair` in `apps/web/src/ui/Figure.tsx` and the shapes come from
 * `chairShapes()` in the registry, so the two builds draw one chair.
 */
export function Chair({ size, crop = false }: { size: number; crop?: boolean }) {
  return <Drawing shapes={chairShapes()} who={null} size={size} crop={crop} />;
}
