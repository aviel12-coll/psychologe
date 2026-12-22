import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import type { Pose } from '@therapy-sim/engine';
import { useReduceMotion } from '../motion';
import { useTheme } from '../theme';

/**
 * The patient, drawn. The phone half of `apps/web/src/ui/Figure.tsx`.
 *
 * Same path data, same seven layers, same `Pose` out of the engine, and
 * the argument for all of it is in the web file rather than repeated here:
 * the posture carries the state, the face gets three strokes, the thing is
 * flat, and every colour comes from `packages/design`. `Presence` keeps the
 * case list for the same reason it does there.
 *
 * What is different is only what has to be. There is no CSS here, so the
 * transforms that are attribute selectors on the web are a lookup and an
 * inline `transform` string. The paths are duplicated rather than shared
 * through a module, and that is a real cost worth naming: the two drawings
 * can drift, and nothing would fail. The alternative, a package of path
 * strings imported by both, buys agreement on geometry and costs a package
 * whose only content is a drawing neither app can render on its own. The
 * agreement that actually matters, which pose is drawn for which vitals, is
 * in `readPose` and is shared and tested.
 *
 * `accessibilityElementsHidden`: every state this figure is in is already a
 * sentence in the panel below it, in Hebrew and in the patient's own
 * grammatical gender. That panel is the better reading of the two.
 */

const VIEW_BOX = '0 0 200 260';

/* The transforms, as the stylesheet states them on the web. The signs look
   inverted and are not: the figure faces left, towards the player, so
   leaning in is anticlockwise. See the web stylesheet. */
const BODY: Record<Pose['posture'], string> = {
  withdrawn: 'rotate(5 100 192)',
  guarded: 'translate(-4 4) rotate(-2 100 192)',
  settled: '',
  forward: 'translate(0 -2) rotate(-8 100 192)',
};

/* Taken back off the legs, because a person leaning forward in a chair
   leaves their feet where they were. */
const LEGS: Record<Pose['posture'], string> = {
  withdrawn: 'rotate(-5 100 192)',
  guarded: 'translate(4 -4) rotate(2 100 192)',
  settled: '',
  forward: 'translate(0 2) rotate(8 100 192)',
};

const HEAD: Record<Pose['gaze'], string> = {
  away: 'rotate(10 113 112)',
  flickers: 'rotate(4 113 112)',
  meets: '',
};

const HANDS: Record<Pose['hands'], string> = {
  rest: '',
  ring: 'translate(3 -3)',
  slack: 'translate(-4 4)',
};

const BROW: Record<Pose['brow'], string> = {
  flat: '',
  knit: 'translate(0 2)',
  lifted: 'translate(0 -3)',
};

export function Figure({ pose, width = 180 }: { pose: Pose; width?: number }) {
  const t = useTheme();
  const reduce = useReduceMotion();

  /*
   * The breath: the one thing that moves without the pose changing, and the
   * reason the figure reads as someone sitting there rather than a diagram.
   * `useNativeDriver` is false because this animates a transform on an SVG
   * node rather than on a `View`, which the native driver does not handle.
   * It is one interpolated value at a very low rate.
   */
  const breath = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduce) {
      breath.setValue(0);
      return;
    }
    const period = pose.breath === 'shallow' ? 850 : 2300;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration: period,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(breath, {
          toValue: 0,
          duration: period,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breath, pose.breath, reduce]);

  const ink = { stroke: t.muted, strokeWidth: 2, fill: 'none' } as const;
  const solid = { ...ink, fill: t.surface } as const;
  const face = { stroke: t.fgQuiet, strokeWidth: 2, fill: 'none' } as const;

  return (
    <View
      style={{ width, aspectRatio: 200 / 260 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height="100%" viewBox={VIEW_BOX}>
        {/* The room: a floor and a chair, from the side the therapist sits
            on. It never moves, and it is what makes a posture legible. */}
        <G stroke={t.faint} strokeWidth={2} fill="none">
          <Path d="M 28 248 L 176 248" />
          <Path d="M 148 192 L 148 108" />
          <Path d="M 150 196 L 150 246" />
          <Path d="M 78 196 L 152 196" />
          <Path d="M 80 196 L 80 246" />
        </G>

        <G transform={BODY[pose.posture]}>
          {/* Both legs, before the torso: a thigh runs back to the hip, and
              the torso's fill is what has to end it. */}
          <G transform={LEGS[pose.posture]}>
            <Path {...solid} d="M 124 176 L 96 184 L 100 196 L 128 192 Z" />
            <Path {...solid} d="M 96 186 L 100 242 L 110 242 L 106 186 Z" />
            <Path
              {...solid}
              d="M 128 172 L 82 178 Q 72 180 72 192 L 90 194 Q 90 186 96 185 L 132 190 Z"
            />
            <Path {...solid} d="M 72 192 L 74 244 L 90 244 L 90 193 Z" />
            <Path {...ink} d="M 64 246 L 94 246" />
          </G>

          <AnimatedBreath value={breath}>
            <Path
              {...solid}
              d="M 98 192 L 96 140 Q 96 116 114 112 Q 134 114 136 140 L 138 192 Z"
            />
          </AnimatedBreath>

          <Path {...ink} d="M 102 126 C 88 150, 86 170, 96 180" />
          <Path {...ink} d="M 132 128 C 136 154, 126 174, 112 180" />

          <G transform={HANDS[pose.hands]}>
            <Circle {...solid} cx={95} cy={183} r={7} />
            <Circle {...solid} cx={111} cy={183} r={7} />
          </G>

          {pose.coat && (
            <Path
              {...ink}
              stroke={t.lineStrong}
              d="M 90 192 L 88 138 Q 88 108 114 103 Q 140 108 142 138 L 144 192"
            />
          )}

          <G transform={HEAD[pose.gaze]}>
            <Path {...solid} d="M 106 94 L 106 116 L 120 116 L 120 94 Z" />
            <Ellipse {...solid} cx={108} cy={72} rx={24} ry={27} />
            <Path
              {...solid}
              d="M 86 66 Q 86 43 109 43 Q 132 43 132 71 Q 128 54 112 52 Q 94 52 86 66 Z"
            />

            <G transform={BROW[pose.brow]}>
              <Path {...face} d="M 90 67 L 99 66" />
              <Path {...face} d="M 107 66 L 116 67" />
            </G>

            <Path {...face} d="M 91 79 L 98 79" />
            <Path {...face} d="M 108 79 L 115 79" />

            {pose.mouth === 'open' ? (
              <Ellipse {...face} cx={102} cy={91} rx={6} ry={4} />
            ) : (
              <Path
                {...face}
                d={pose.mouth === 'clipped' ? 'M 97 91 L 108 91' : 'M 95 91 L 110 91'}
              />
            )}
          </G>
        </G>
      </Svg>
    </View>
  );
}

const AnimatedG = Animated.createAnimatedComponent(G);

/**
 * The chest, scaled about the seat so that it rises and the hips do not.
 *
 * Its own component because `Animated.createAnimatedComponent` has to be
 * called once at module scope, and because the scale has to be written as a
 * matrix: `react-native-svg` takes `scale` and `origin` as separate props,
 * and animating two of them in step is two interpolations that can arrive
 * on different frames.
 */
function AnimatedBreath({
  value,
  children,
}: {
  value: Animated.Value;
  children: React.ReactNode;
}) {
  const scale = value.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] });
  return (
    <AnimatedG scaleY={scale} origin="117, 192">
      {children}
    </AnimatedG>
  );
}
