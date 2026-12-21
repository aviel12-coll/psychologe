import Svg, { Path } from 'react-native-svg';
import { FIGURE_VIEWBOX, figureShapes } from '@therapy-sim/design';
import type { CharacterId, FigureTone } from '@therapy-sim/design';
import type { Posture } from '@therapy-sim/engine';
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
 * The tones are the mapping the stylesheet does on the web, and the two
 * have to say the same thing. They are a monochrome ramp: `skin` is the
 * paper the figure is drawn on, `garment` one step into the page and
 * `trouser` two, an order that survives the scheme inverting.
 */
export function Figure({
  character,
  posture,
  size,
}: {
  character: CharacterId;
  posture: Posture;
  size: number;
}) {
  const t = useTheme();

  const colour: Record<FigureTone, string> = {
    // The line, and every hair and beard, which are the same mass filled.
    ink: t.fgQuiet,
    // Paper: the face, the hands, the forearms.
    skin: t.surface,
    garment: t.bg,
    trouser: t.sunken,
    // Furniture. It never competes with the person sitting on it.
    chair: t.lineStrong,
  };

  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${FIGURE_VIEWBOX.width} ${FIGURE_VIEWBOX.height}`}
      // Decorative: the posture is printed in words in the signals band
      // beside it, from the same signal. See the note in the web's Figure.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {figureShapes(character, posture).map((shape, i) => (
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
