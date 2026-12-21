import { View } from 'react-native';
import { FIGURE_VIEWBOX, figureShapes } from '@therapy-sim/design';
import type { FigureRole, FigureShape } from '@therapy-sim/design';
import type { Posture } from '@therapy-sim/engine';
import { useTheme } from '../theme';

/**
 * The patient, drawn, without a drawing library.
 *
 * The geometry and the reasoning, including why this figure has no face,
 * are in `packages/design/src/figure.ts`. This file turns the same shapes
 * the web renders as `<svg>` into plain `View`s.
 *
 * It can do that because of how the figure is modelled. Every limb is a
 * straight segment stroked with a round cap, and such a segment is exactly
 * a rectangle: as long as the segment, as thick as the stroke, rotated
 * about its midpoint, with a corner radius of half its thickness. A circle
 * is a square with a radius of half its side. Those two primitives are the
 * whole figure, and React Native has both.
 *
 * The alternative was `react-native-svg`, a native dependency added for one
 * drawing, or a second hand-drawn version of the same person for the phone.
 * This repository has been bitten twice by the second kind of answer.
 *
 * Positions are in viewBox units and scaled here, so the phone and the web
 * are working from one set of coordinates and a change to a posture moves
 * both.
 */
export function Figure({ posture, size }: { posture: Posture; size: number }) {
  const t = useTheme();
  const k = size / FIGURE_VIEWBOX.width;

  const colour: Record<FigureRole, string> = {
    figure: t.fgQuiet,
    // One step lighter, so the near arm does not vanish into the chest.
    near: t.muted,
    chair: t.lineStrong,
  };

  return (
    <View
      // Decorative: the posture is printed in words in the signals band
      // below it, from the same signal. See the note in the web's Figure.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    >
      {figureShapes(posture).flatMap((shape, i) => parts(shape, i, k, colour[shape.role]))}
    </View>
  );
}

/** One shape, as the absolutely positioned boxes that draw it. */
function parts(shape: FigureShape, index: number, k: number, color: string) {
  if (shape.kind === 'circle') {
    const d = shape.r * 2 * k;
    return [
      <View
        key={`c${index}`}
        style={{
          position: 'absolute',
          left: (shape.cx - shape.r) * k,
          top: (shape.cy - shape.r) * k,
          width: d,
          height: d,
          borderRadius: d / 2,
          backgroundColor: color,
        }}
      />,
    ];
  }

  const width = shape.width * k;
  const out = [];
  for (let i = 1; i < shape.points.length; i++) {
    const a = shape.points[i - 1];
    const b = shape.points[i];
    if (!a || !b) continue;

    const dx = (b[0] - a[0]) * k;
    const dy = (b[1] - a[1]) * k;
    const length = Math.hypot(dx, dy);

    // The box is laid out horizontally at the segment's midpoint and then
    // rotated, because a rotation in React Native is about the centre of
    // the view. `length + width` is not padding: it is the two round caps,
    // one half-width past each end, exactly as a stroke would draw them.
    const midX = (a[0] * k + b[0] * k) / 2;
    const midY = (a[1] * k + b[1] * k) / 2;
    const boxLength = length + width;

    out.push(
      <View
        key={`l${index}-${i}`}
        style={{
          position: 'absolute',
          left: midX - boxLength / 2,
          top: midY - width / 2,
          width: boxLength,
          height: width,
          borderRadius: width / 2,
          backgroundColor: color,
          transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
        }}
      />,
    );
  }
  return out;
}
