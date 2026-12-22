import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useWords } from '../lang';
import { useTheme, spacing, duration } from '../theme';
import { useReduceMotion } from '../motion';

type TurnProps = {
  who: 'person' | 'player' | 'narration';
  children: ReactNode;
  /** The technique, on the player's own turns. */
  tag?: string;
  /**
   * The line is on screen but its wording is not final yet: the server is
   * still fitting the authored line to what was actually asked.
   */
  settling?: boolean;
};

/**
 * One turn in the transcript.
 *
 * This replaces a pair of chat bubbles, and the replacement is the point.
 * Two filled bubbles facing each other say that two equal parties are
 * messaging; what is actually happening is that one person is talking and
 * the other one is listening and occasionally saying something. So:
 *
 * - The patient's line is the page. Largest type in the app, full measure,
 *   full contrast, no box and no ornament of any kind. Nothing competes
 *   with it, because nothing in the room does.
 * - The player's turn is the margin. A rule down the start edge, the right
 *   in Hebrew and the left in English, in the accent, which is the one
 *   colour reserved for the player's own trace. Smaller, one step back in contrast. The rule is what
 *   makes the alternation readable at a glance without turning a transcript
 *   into chat.
 * - The technique sits *below* the line it describes, unboxed. Above it in a
 *   coloured pill it read as a prefix the therapist said out loud; below it
 *   in grey it reads as a note on the turn, which is what it is.
 *
 * The rule is drawn as a view inside a direction-dependent row rather than
 * as a logical border. The first version of this component used
 * `borderStartWidth` and put the player's rule down the left, the side a
 * Hebrew line finishes on; the note in theme.ts has why, and why
 * `direction: 'rtl'` does not fix it. This repository has shipped padding
 * on the wrong edge before, and in an RTL app it is invisible until
 * somebody who reads Hebrew looks at it.
 */
export function Turn({ who, children, tag, settling = false }: TurnProps) {
  const t = useTheme();
  const { dir, row } = useWords();

  if (who === 'narration') {
    // No italic. There is none in Hebrew, and the synthetic slant the system
    // substitutes reads as a rendering fault. Size, colour and the inset do
    // the separating instead.
    return (
      <View style={s.narration}>
        <Text style={[t.type.callout, dir, { color: t.muted }]}>{children}</Text>
      </View>
    );
  }

  if (who === 'player') {
    return (
      <View style={[s.player, row]}>
        {/* The rule is a view in a direction-dependent row rather than a
            logical border: see the note in theme.ts. The reversed row puts
            it on the right in Hebrew and the plain one on the left in
            English, which is the side the line starts on either way, on
            both platforms. */}
        <View style={[s.playerRule, { backgroundColor: t.accent }]} />
        <View style={s.playerBody}>
          <Text style={[t.type.callout, dir, { color: t.fgQuiet }]}>{children}</Text>
          {tag && <Text style={[t.type.micro, s.tag, dir, { color: t.muted }]}>{tag}</Text>}
        </View>
      </View>
    );
  }

  return (
    <Settling settling={settling}>
      {/* The hero: `read` is the only role set at this size, and it is the
          only place in the app that uses it. */}
      <Text style={[t.type.read, dir, { color: t.fg }]}>{children}</Text>
    </Settling>
  );
}

/** How far down a line is held while its wording may still change. */
const SETTLING_OPACITY = 0.55;

/**
 * Holds a line back while its wording is still being fitted, then brings it
 * up once it is final.
 *
 * Without this the line appears at full weight and then silently changes
 * under the reader, which is the one thing a transcript must not do. The web
 * build says the same thing with a CSS transition on `.settling`.
 *
 * The movement is 200ms of opacity and nothing else, and under Reduce Motion
 * there is no movement at all: the line is simply placed at its final value.
 * A fade is not information, so losing it costs nothing.
 */
function Settling({ settling, children }: { settling: boolean; children: ReactNode }) {
  const reduceMotion = useReduceMotion();
  const opacity = useRef(new Animated.Value(settling ? SETTLING_OPACITY : 1)).current;

  useEffect(() => {
    const to = settling ? SETTLING_OPACITY : 1;
    if (reduceMotion) {
      opacity.setValue(to);
      return;
    }
    const anim = Animated.timing(opacity, {
      toValue: to,
      duration: duration.base,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [settling, reduceMotion, opacity]);

  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}

const s = StyleSheet.create({
  /*
   * There is no style for the patient's line, and that is the design: a
   * background, a border or a radius here would be the bubble coming back.
   * It is the theme's `read` role and the colour `fg`, and nothing else.
   */
  player: {
    /* No `flexDirection` here: it comes from `useWords().row`, because
       which way this row runs is the one thing about it that changes with
       the language. */
    alignItems: 'stretch',
    gap: spacing.md,
  },
  playerRule: {
    width: 2,
  },
  playerBody: {
    flex: 1,
    minWidth: 0,
  },
  tag: {
    marginTop: spacing.xs / 2,
  },
  narration: {
    /* Symmetric, so it needs no direction of its own. */
    paddingHorizontal: spacing.md,
  },
});
