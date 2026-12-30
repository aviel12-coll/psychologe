import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';
import type { Beat, Cue } from './opening/choreography';
import { EASE_OUT } from './opening/choreography';

/**
 * Is "Reduce Motion" on?
 *
 * Read once and then subscribed to, because it is a Settings toggle the user
 * can flip while the app is open, and an app that only checks at launch is
 * the reason people stop trusting the switch.
 *
 * There are two animations in this app and this hook governs both. The
 * patient's line settling once its wording is final (`components/Turn.tsx`)
 * arrives at its final opacity with the switch on, which is the same
 * information without the movement - not a disabled feature. The opening
 * frame (`screens/Opening.tsx`) is held to the same standard and has to work
 * harder for it, because an opening has more to lose: its still version is a
 * composed frame with the room lit and somebody in the chair, assembled out
 * of `placed` values in `opening/choreography.ts`, rather than the animated
 * version with the durations set to zero. Those are different things and only
 * one of them is a design.
 */
export function useReduceMotion(): boolean {
  return useMotionPreference().reduce;
}

/**
 * The same answer, plus whether it has arrived yet.
 *
 * `AccessibilityInfo.isReduceMotionEnabled()` is a promise, so the first
 * render of any screen necessarily does not know: there is no synchronous
 * read of this setting on either platform. For the transcript's fade that
 * costs nothing, because the fade is corrected the moment the answer lands
 * and a fade is not information. For the opening it is the whole difference
 * between honouring the switch and ignoring it - the entrance is a second
 * long and would be most of the way through by the time the answer arrived,
 * and a player who asked for less motion would get all of it.
 *
 * So the opening waits for `known` before it starts anything. The wait costs
 * a frame or two of an empty room, which is exactly where the entrance starts
 * from anyway; a frame that was already composed (`still`) does not wait at
 * all, because it has nothing to begin.
 *
 * Found by looking at the screen rather than by reasoning about it, which is
 * worth saying: the version before this read the switch and then ignored it,
 * and nothing in the types or the tests was wrong.
 */
export function useMotionPreference(): { reduce: boolean; known: boolean } {
  const [state, setState] = useState({ reduce: false, known: false });

  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (!cancelled) setState({ reduce: on, known: true });
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (on) =>
      setState({ reduce: on, known: true }),
    );
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  return state;
}

/** One sequence, as the frame holds it: a driver per name, and a way out. */
export type Stage<K extends string> = {
  /**
   * How far through its own beat each name is, from 0 to 1.
   *
   * A style reads one of these with `interpolate` rather than being handed a
   * finished value, because the same driver has to serve an opacity and a
   * translation at once and the two want different ranges out of it.
   */
  at: Record<K, Animated.Value>;
  /**
   * End the sequence now, with every name at its final value.
   *
   * This is what makes the opening skippable from the first frame, and it
   * costs nothing because every value a beat animates to is a value the frame
   * can hold with no animation at all. A motion of about a second is only
   * defensible if it can be cut short; the design document takes that from a
   * developer's own intro-sequence spec and it is the one piece of game-side
   * guidance in it that was stated outright rather than inferred.
   */
  finish: () => void;
};

/**
 * Run one of the opening's sequences.
 *
 * `Animated` and nothing else. This app carries no animation library on
 * purpose - no Reanimated, no Moti - and the opening did not earn one: every
 * beat here is an opacity or a transform, which is exactly what the native
 * driver takes, so the whole sequence runs off the JavaScript thread without
 * a dependency. A library would have bought declarative layout animation and
 * springs, and this design wants neither: nothing in it overshoots, nothing
 * bounces, and nothing animates a layout property.
 *
 * Keyframes are what the web build uses and this is the nearest honest
 * equivalent: a composition that plays once, reports its own end, and can be
 * cut to its final frame at any point.
 *
 * @param cue what moves, when, and what is simply there already
 * @param still compose the finished frame and play nothing: the player has
 *   been here before in this launch, so the sequence has already had its one
 *   chance to be pleasant
 * @param run start now. Separate from `still` because the door is always a
 *   sequence worth playing and is merely not playing *yet*: a single flag
 *   would have left the door's drivers sitting at their final values until
 *   somebody arrived, and the door would then have opened instantly.
 */
export function useStage<K extends string>(
  cue: Cue<K>,
  { still, run, onSettled }: { still: boolean; run: boolean; onSettled?: () => void },
): Stage<K> {
  const names = [...Object.keys(cue.beats), ...cue.placed] as K[];

  /*
   * Created once, at the value the first frame should be drawn at, and never
   * re-created. Setting them right at construction rather than correcting
   * them in an effect is deliberate: an effect runs after the first paint, so
   * a frame that was composed by `setValue` would flash its unanimated state
   * for one frame first, which on a screen whose whole point is a composed
   * first impression is the one glitch nobody would forgive.
   */
  const at = useRef<Record<K, Animated.Value> | null>(null);
  if (at.current === null) {
    at.current = Object.fromEntries(
      names.map((k) => [k, new Animated.Value(still ? 1 : 0)]),
    ) as Record<K, Animated.Value>;
  }
  const values = at.current;

  const finish = useRef(() => {
    for (const k of names) values[k].stopAnimation(() => values[k].setValue(1));
  }).current;

  /*
   * Whatever the cue says is simply *there* is put there - but only once the
   * sequence it belongs to is actually happening, which is the difference
   * between a reduced door and a room that was lit before anybody knocked.
   *
   * Under Reduce Motion the door's light and contact shade stop being things
   * that animate and become things that are already at their final values.
   * They are still the *door's*: placing them at mount would have the wedge of
   * light across the frame while the chair is still empty, which says somebody
   * is already in the room. The web build gets this for free, because its
   * reduced-motion rules are scoped to `[data-play='door']` and simply do not
   * apply until the door is playing.
   *
   * It is an effect and not a value chosen at construction because the cue
   * changes under us exactly once: the answer to "is Reduce Motion on?"
   * arrives a frame or two after the first render, and the drivers are never
   * re-created, so this is the only way that answer can reach them.
   */
  const placed = cue.placed.join(',');
  useEffect(() => {
    if (!still && !run) return;
    for (const k of cue.placed) values[k].setValue(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placed, still, run]);

  useEffect(() => {
    if (still || !run) return;

    const timings = (Object.entries(cue.beats) as [K, Beat][]).map(([name, beat]) =>
      Animated.timing(values[name], {
        toValue: 1,
        delay: beat.delay,
        duration: beat.duration,
        easing: Easing.bezier(...(cue.curves?.[name] ?? EASE_OUT)),
        useNativeDriver: true,
      }),
    );

    // Parallel and not sequence: the beats overlap by design, and the stagger
    // is each beat's own delay rather than the gap between two of them. A
    // sequence would have made the stagger a function of how long the beat
    // before it ran, which is how choreography turns into a queue.
    const sequence = Animated.parallel(timings);
    sequence.start(({ finished }) => {
      if (finished) onSettled?.();
    });
    return () => sequence.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still, run]);

  return { at: values, finish };
}
