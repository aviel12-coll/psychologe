import { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { characterFor } from '@therapy-sim/design';
import {
  OPENING,
  appointmentLine,
  blindIntake,
  isAssessment,
  postureFor,
  startSessionLabel,
} from '@therapy-sim/engine';
import { Button } from '../components/Button';
import { Chair, Figure } from '../components/Figure';
import { HelpButton } from '../components/HelpButton';
import { Presence } from '../components/Presence';
import { useMotionPreference, useStage } from '../motion';
import {
  DOOR_OPEN,
  FLOOR,
  SHADE_EMPTY,
  ceiling,
  doorCue,
  entranceCue,
  seatBox,
} from '../opening/choreography';
import type { Run } from '../opening/run';
import { HIT, rtlCenter, spacing, useTheme } from '../theme';

/**
 * The first screen: a room with an empty chair in it.
 *
 * The web's twin is `apps/web/src/ui/Opening.tsx` and the argument for every
 * beat and every number is `docs/opening.md`. The short version is that the
 * brief asked for an opening that feels like a game and for one that feels
 * like Calm, and those read as opposites only if you assume a game's
 * anticipation is made of noise. It is made of withholding, and this game
 * already owns the strongest withholding device available to it: the blind
 * intake means a stranger can be behind the door and the player told nothing.
 * So calm governs amplitude - nothing travels more than six dp, nothing is
 * loud, nothing loops - and the game governs structure: one subject, five
 * beats in a decided order, one irreversible event.
 *
 * ## THE CHAIR DOES NOT MOVE, AND HERE IS HOW
 *
 * The one rule this screen must not break. It has two halves and they fail
 * for different reasons, and the handover from the web session says the
 * second one is the one that bites.
 *
 * *No remount.* The door is a change of props on this component and never a
 * navigation. `<Chair>` is rendered with the same props in the same place in
 * the same element on both sides of it, so React never unmounts it: the chair
 * the player is looking at after the door is the same node, and no amount of
 * re-layout can move a node nothing re-created. `App.tsx` holds the run
 * beside the screen for exactly this reason and renders `<Opening>` from one
 * place. The remount into `Session` still happens, one deliberate press later,
 * when the whole screen changes and nobody is watching the chair.
 *
 * *No reflow, and this is the part that is different under Yoga.* The web's
 * failure was a centred column: the caption below the chair grows from a
 * title and a subtitle to a name, a referral and an appointment, and in a
 * centred column that pushed the chair 22px up. Yoga has no `align-content`
 * for a column and no `svh`, so the web's fix does not transliterate. What it
 * does have is a column laid out from the top, and the rule here is therefore
 * structural rather than arithmetic:
 *
 *   **Everything above the chair is a constant or a function of the window,
 *   and all the slack lives below it.**
 *
 * So the chair's distance from the top of the window is
 * `chairTop(window, insets.top)` and that function takes no argument
 * describing anything underneath it. The one flex spacer that takes up the
 * leftover sits *below* everything the door changes - a `flex: 1` spacer
 * above the seat would break the rule exactly as the centred column did,
 * because a flex spacer's height is whatever is left after everything else
 * has been measured, which is to say a function of the content below.
 *
 * Its other job is the disclaimer. The caption growing from a title and a
 * subtitle to a name, a referral and an appointment pushes the two ways in
 * down into the slack, and the two ways becoming one way out pulls them back
 * up; neither reaches the chair, which is above all of it, and neither
 * reaches the disclaimer, which is below all of it. The web gets the same
 * thing by stacking both states in one grid cell and reserving a band for
 * them; this gets it by pinning each end to an edge of the window and putting
 * every change between them, which is what Yoga can express.
 *
 * `apps/mobile/tests/opening-frame.test.ts` refuses a spacer above the seat,
 * and `apps/mobile/tests/opening.test.ts` holds `chairTop` to its signature.
 *
 * ## NOTHING LOOPS
 *
 * No idle animation, no breathing gradient, no drift, no `Animated.loop` and
 * no `iterations` anywhere in this file or in `motion.ts`. That single rule
 * is where the whole calm-versus-glossy question was resolved. An ambient
 * loop is the product in a meditation app; here it would be a thing the
 * player watches instead of looking through, five minutes before somebody in
 * distress says something hard. A reviewer can check it by watching a still
 * screen stay still.
 */

/** Which sequence is running, if any. */
type Play = 'entrance' | 'door' | 'still';

export function Opening({
  run,
  entrance,
  onBlind,
  onChoose,
  onEnter,
  onCrisis,
  onSeatLayout,
}: {
  /** Null until the door has been opened on somebody. */
  run: Run | null;
  /**
   * Whether to play the entrance.
   *
   * False once the player has been here already in this launch. The sequence
   * is pleasant once and an obstacle on the fortieth cold start, and the way
   * back out of a run lands here. Skippability covers the first time; this
   * covers every time after it.
   */
  entrance: boolean;
  /** Draw a stranger and open the door on them. */
  onBlind: () => void;
  /** Go to the roster, which is the same door with the names showing. */
  onChoose: () => void;
  /** Leave the frame and begin the hour. */
  onEnter: () => void;
  onCrisis: () => void;
  /**
   * Where the seat box ended up, if anybody is measuring.
   *
   * The web session proved the chair does not move by screenshotting both
   * states in a browser and diffing them. There is no equivalent here, so
   * this is the seam that replaces it: a harness can watch the seat's own
   * layout across the door and read the number rather than trust the
   * argument. Undefined in the app, which pays nothing for it.
   */
  onSeatLayout?: (event: LayoutChangeEvent) => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const { reduce, known } = useMotionPreference();

  const [play, setPlay] = useState<Play>(entrance ? 'entrance' : 'still');

  // The door is a prop arriving rather than an event, so the frame cannot get
  // into a state where somebody is in the chair and the light is still shut.
  useEffect(() => {
    if (run) setPlay('door');
  }, [run]);

  /*
   * `known` gates both sequences, and it is not belt and braces.
   *
   * Reduce Motion can only be read asynchronously, so the first render does
   * not have the answer; a sequence started before it arrives is a sequence
   * that ignores the switch, because it is most of the way through by the
   * time the answer lands. Waiting costs a frame or two of an empty room,
   * which is where the entrance begins anyway, and costs a frame already
   * composed (`still`) nothing at all. See `useMotionPreference`.
   */
  const theEntrance = useStage(entranceCue(reduce), {
    still: !entrance,
    run: known && play === 'entrance',
    onSettled: () => setPlay('still'),
  });
  const theDoor = useStage(doorCue(reduce), {
    still: false,
    run: known && play === 'door',
    onSettled: () => setPlay('still'),
  });

  /*
   * Skippable from the first frame.
   *
   * There is no document to listen to on a phone, so this is the responder
   * system instead: a capture handler that runs on the first touch anywhere
   * in the frame and then declines to become the responder, so the press
   * still reaches whatever button it landed on. A player who taps one of the
   * two ways in gets the skip and the press, in that order, which is the
   * order a player who pressed a button expects.
   *
   * The web also takes Enter and Space. There is no keyboard here, and a
   * phone's external keyboard is not something this app supports anywhere
   * else, so the touch is the whole of it.
   */
  const skip = () => {
    if (play === 'still') return false;
    theEntrance.finish();
    theDoor.finish();
    setPlay('still');
    return false;
  };

  const seat = seatBox(window);
  const air = ceiling(window);
  const intake = run ? blindIntake(run.patientCase) : null;
  const drawn = intake ? characterFor(intake.caseId) : null;

  /** A beat's opacity, and its travel along one axis, from one driver. */
  const fade = (at: Animated.Value) => ({ opacity: at });
  /*
   * Leaving.
   *
   * Every driver in this screen runs 0 to 1, including the one that takes the
   * title away, so the only thing that reverses is the range it is read
   * through. One direction of travel for every beat is what keeps `finish()`
   * a single `setValue(1)` across the whole frame: a driver that ran the other
   * way would need to know which way it was going before it could be cut
   * short, and a skip that had to branch is a skip that will eventually land
   * somewhere the frame cannot be.
   */
  const vanish = (at: Animated.Value) => ({
    opacity: at.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
  });
  const rise = (at: Animated.Value, travel: number) => ({
    opacity: at,
    transform: [
      { translateY: at.interpolate({ inputRange: [0, 1], outputRange: [travel, 0] }) },
    ],
  });

  return (
    <Animated.View
      style={[s.room, { backgroundColor: t.bg }, fade(theEntrance.at.frame)]}
      onStartShouldSetResponderCapture={skip}
    >
      {/*
        The door, which is light rather than a drawn door.

        There is no door in the art, and adding one would mean a second asset
        in a different idiom from `figure.ts` plus a swinging rectangle, which
        is a three-dimensional effect with no perspective to hold it up. Light
        costs one gradient, and it is the only depth technique that works in
        both colour schemes: `room`, the default theme, has `elevation:
        'hairline'`, so a design built on shadow would have no depth at all in
        the theme most players see.

        `right` and a gradient that runs right to left are physical, and they
        are the two deliberate physical directions here, the same two the web
        marks in its stylesheet. The start edge in this app is always the
        right: the layout engine is never flipped (see the note in theme.ts)
        and there is no left-to-right build of this product. If one is ever
        made, this and the `translateX` on the arriving figure are the two
        places to change.

        It widens by scaling about its own start edge rather than by animating
        its width, which keeps the whole door on the native driver: scaling a
        linear gradient along its own axis is identical to drawing it at the
        new width, so this is the same motion the web gets from `inline-size`
        and not an approximation of it. The compensating translate is what
        moves the origin from the centre to the edge, since React Native has
        no `transformOrigin` worth relying on across both platforms.
      */}
      <Animated.View
        style={[
          s.light,
          {
            width: window.width * DOOR_OPEN,
            transform: [
              {
                translateX: theDoor.at.light.interpolate({
                  inputRange: [0, 1],
                  outputRange: [(window.width * DOOR_OPEN) / 2, 0],
                }),
              },
              { scaleX: theDoor.at.light },
            ],
          },
        ]}
        pointerEvents="none"
      >
        <Svg width={window.width * DOOR_OPEN} height={window.height}>
          <Defs>
            <LinearGradient id="opening-glow" x1="1" y1="0" x2="0" y2="0">
              <Stop offset="0" stopColor={t.glow} />
              <Stop offset="1" stopColor={t.glow} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#opening-glow)" />
        </Svg>
      </Animated.View>

      {/*
        The floor: a band of the sunken surface with its top edge dissolved
        into transparency, so the room has a ground plane and no horizon line
        is drawn on it. In the light schemes `--sunken` is barely
        distinguishable from the page, which the registry only promises to
        1.03:1, and that is right here: a floor you can see is a floor you are
        looking at.
      */}
      <Animated.View
        style={[s.floor, { height: window.height * FLOOR }, fade(theEntrance.at.floor)]}
        pointerEvents="none"
      >
        <Svg width={window.width} height={window.height * FLOOR}>
          <Defs>
            <LinearGradient id="opening-floor" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={t.sunken} stopOpacity={0} />
              <Stop offset="1" stopColor={t.sunken} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#opening-floor)" />
        </Svg>
      </Animated.View>

      {/*
        Help, on every screen in this app and never behind a menu, and here it
        is positioned rather than laid out. That is worth 44dp of a phone's
        height, and it keeps one more thing out of the sum that decides where
        the chair is.
      */}
      <View style={[s.help, { top: insets.top, left: spacing.lg }]}>
        <HelpButton onPress={onCrisis} />
      </View>

      <ScrollView
        /*
          The frame is the screen and at every ordinary text size it does not
          scroll. The ScrollView is here for the size somebody turns their
          text up to: the disclaimer is the one thing on this frame that is
          not allowed to go off the bottom, and a column that cannot scroll
          would take it there. `flexGrow` is what keeps the two spacers below
          working when it does fit, which is almost always.
        */
        style={s.scroll}
        contentContainerStyle={[
          s.column,
          { paddingTop: insets.top + air, paddingBottom: insets.bottom + spacing.lg },
        ]}
      >
        {/*
          The seat. One box, two drawings, one viewBox: the chair and whoever
          arrives in it are registered to each other by construction rather
          than by two sets of coordinates agreeing. The box has the crop's
          aspect ratio and a width that is a function of the window, so adding
          the person changes no layout at all.
        */}
        <View
          style={{ width: seat.width, height: seat.height }}
          onLayout={onSeatLayout}
        >
          <Animated.View style={[StyleSheet.absoluteFill, rise(theEntrance.at.seat, 6)]}>
            {/*
              The contact shade: the only thing in the composition saying the
              chair has weight and is standing on the floor rather than
              floating on the page. It belongs to the chair, so it is in the
              frame from the first beat and widens a little as somebody lands
              in it, rather than fading in with them. A shade that blinked out
              and back would be the one wrong note at exactly the moment the
              eye is on the chair.
            */}
            <Animated.View
              style={[
                s.shade,
                {
                  left: seat.width * 0.18,
                  width: seat.width * 0.64,
                  bottom: seat.height * 0.11,
                  height: Math.max(8, Math.round(seat.height * 0.035)),
                  transform: [
                    {
                      scaleX: theDoor.at.shade.interpolate({
                        inputRange: [0, 1],
                        outputRange: [SHADE_EMPTY, 1],
                      }),
                    },
                  ],
                },
              ]}
              pointerEvents="none"
            >
              <Svg
                width={seat.width * 0.64}
                height={Math.max(8, Math.round(seat.height * 0.035))}
              >
                <Defs>
                  <RadialGradient id="opening-shade" cx="50%" cy="50%" rx="50%" ry="50%">
                    <Stop offset="0" stopColor={t.shade} />
                    <Stop offset="0.72" stopColor={t.shade} stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Ellipse cx="50%" cy="50%" rx="50%" ry="50%" fill="url(#opening-shade)" />
              </Svg>
            </Animated.View>

            <Chair size={seat.width} crop />

            {run && (
              /*
                Arriving into the chair. `translateX` is physical in every
                writing direction and this is the second of the two deliberate
                physical values here: the start edge is the right, so entering
                from it is a positive X. It also matches the art, which draws
                every pose facing left and calls that "forward on a
                right-to-left page" in its own comment, so a person entering
                from the start edge is arriving the way the drawing is already
                pointed.

                The door opens onto somebody already seated, because the
                figure kit draws seated people only. There is no standing pose
                and no walk cycle, and inventing one is new art rather than a
                transform. This is the one thing in the design that would most
                improve if somebody ever authored a standing pose.
              */
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  s.person,
                  {
                    opacity: theDoor.at.person,
                    transform: [
                      {
                        translateX: theDoor.at.person.interpolate({
                          inputRange: [0, 1],
                          outputRange: [12, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                {drawn ? (
                  <Figure
                    character={drawn}
                    posture={postureFor(run.patientCase.initialVitals)}
                    size={seat.width}
                    crop
                  />
                ) : (
                  /*
                    Somebody the kit has never drawn. Every case on the roster
                    today has a face, so this is for the thirteenth, and it is
                    the lettered plate the roster already falls back to rather
                    than a stand-in face: the app does not get to invent what
                    a patient it was never told about looks like. An empty
                    chair would be worse than either, because the door would
                    have opened on nobody.
                  */
                  <Presence name={run.patientCase.name} />
                )}
              </Animated.View>
            )}
          </Animated.View>
        </View>

        {/*
          The caption. Both states are in the tree at once and the one that is
          not showing is out of flow, which is what lets them crossfade; the
          two spacers either side are what keep the swap from moving anything
          that matters.
        */}
        <View style={s.caption}>
          <Animated.View
            style={[
              s.said,
              run && s.gone,
              run ? vanish(theDoor.at.leaving) : fade(theEntrance.at.words),
            ]}
            pointerEvents={run ? 'none' : 'auto'}
            accessibilityElementsHidden={!!run}
            importantForAccessibility={run ? 'no-hide-descendants' : 'auto'}
          >
            <Text style={[t.type.hero, s.title, rtlCenter, { color: t.fg }]}>
              {OPENING.title}
            </Text>
            <Text style={[t.type.callout, rtlCenter, { color: t.muted }]}>{OPENING.subtitle}</Text>
          </Animated.View>

          {/*
            And after the door: who it is, why they are in the building, and
            how long the appointment is. The referral is the front desk's
            knowledge and not a formulation, which is `blindIntake`'s whole
            contract. Their own first line is deliberately absent: it should
            land in the transcript when they say it, not be read off a frame
            in advance.
          */}
          {intake && run && (
            <Animated.View style={[s.said, fade(theDoor.at.arriving)]}>
              <Text style={[t.type.callout, rtlCenter, { color: t.muted }]}>
                {intake.name}, {intake.age}
              </Text>
              <Text style={[t.type.body, rtlCenter, { color: t.fg }]}>{intake.referral}</Text>
              <Text style={[t.type.footnote, rtlCenter, { color: t.muted }]}>
                {appointmentLine(run.patientCase, run.role)}
              </Text>
            </Animated.View>
          )}
        </View>

        {/*
          Two ways through one door, and deliberately unequal. Blind is the
          game and choosing is the study aid: a student revising a particular
          presentation wants the roster and should have it one press away and
          never have to defend the choice, and somebody meeting this product
          for the first time should meet a stranger, because that is what the
          engine was extended to provide and nothing offered it.

          Once the door is open there is one thing to do and no way back, and
          that is the design rather than an omission. The draw is the one
          irreversible event in the opening; a control that closed the door
          and drew again would turn a stranger arriving into a reroll, which
          is the slot machine the whole design argues against. The way out of
          a person you did not want is the way out of any run: start it and
          leave it, which the session header already offers.
        */}
        <View style={s.ways}>
          {run ? (
            <Animated.View style={[s.way, fade(theDoor.at.arriving)]}>
              <Button
                label={startSessionLabel(run.role, 0, isAssessment(run.patientCase))}
                onPress={onEnter}
                variant="primary"
                size="lg"
                fullWidth
              />
            </Animated.View>
          ) : (
            <>
              <Animated.View style={[s.way, rise(theEntrance.at.blind, 4)]}>
                <Button label={OPENING.blind} onPress={onBlind} variant="primary" size="lg" fullWidth />
              </Animated.View>
              <Animated.View style={[s.way, rise(theEntrance.at.choose, 4)]}>
                <Button label={OPENING.choose} onPress={onChoose} variant="ghost" fullWidth />
              </Animated.View>
            </>
          )}
        </View>

        {/*
          All the slack, in one place, and that place is below everything the
          door changes. The caption growing pushes the two ways down into it
          and the two ways becoming one pulls them back up; neither reaches the
          chair, which is above all of it, and neither reaches the disclaimer,
          which is below all of it. The empty floor is what is left, and empty
          floor under a chair is the one place in this composition where
          emptiness is the subject.
        */}
        <View style={s.slack} />

        {/*
          The disclaimer, last in the entrance on purpose: it is a statement
          about the thing you have just been shown, and one that painted first
          would read as a warning label on the software. A line of type in the
          normal flow, not a footer, not a modal and not behind an info icon,
          because a modal is dismissible and is therefore dismissed, usually
          unread. It stays through the door, because it is true of both frames.

          The phone has said this at length already, on the launch screen
          nobody gets past. Saying it again here in one line is the same
          decision the web makes about its roster: the screen with a person on
          it is a screen that should say it.

          Where the web also carries a way to the other three roles, this
          carries nothing. The phone has no role screen - `App.tsx` says why,
          and it is that nobody can run the phone build from this machine to
          check one - so a control leading to a screen that does not exist
          would be worse than the promise it was keeping.
        */}
        <Animated.View style={fade(theEntrance.at.foot)}>
          <Text style={[t.type.micro, rtlCenter, { color: t.muted }]}>{OPENING.fiction}</Text>
        </Animated.View>
      </ScrollView>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  room: {
    flex: 1,
    overflow: 'hidden',
  },
  /* Physical, knowingly: the start edge in this app is always the right. */
  light: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
  },
  floor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  help: {
    position: 'absolute',
    zIndex: 1,
  },
  scroll: {
    flex: 1,
  },
  column: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  /*
   * The leftover, in one place, below everything the door changes.
   *
   * This is the whole of the chair rule in one style: a spacer above the seat
   * would make the chair's offset a function of everything underneath it,
   * which is the failure the web session measured at 22px. One of them, below
   * everything the door changes, so that the two things that must not move -
   * the chair above it and the disclaimer below it - are each pinned to an
   * edge of the window and the leftover sits between them.
   */
  slack: {
    flex: 1,
    minHeight: spacing.xl,
  },
  caption: {
    position: 'relative',
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  said: {
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: spacing.sm,
  },
  /* Out of flow, so the two states share one box and can cross over it. */
  gone: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  person: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  /*
   * Under the chair's legs. The web states the same ellipse as a share of its
   * seat box; the percentages here are the web's, re-expressed against a box
   * that is taller by the headroom this platform needs, so the shade lands in
   * the same place relative to the chair rather than the same place relative
   * to the box. An absolutely positioned view cannot be centred with
   * `alignSelf`, so both edges are given.
   */
  shade: {
    position: 'absolute',
  },
  title: {
    /* The one hero line in the app. `hero` is already in the registry for
       both themes and nothing in either build was using it, so this is a
       weight being spent rather than a token being added. The web spends the
       same one on the same sentence. */
    marginBottom: spacing.xs,
  },
  ways: {
    alignSelf: 'stretch',
    maxWidth: 360,
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  way: {
    alignSelf: 'stretch',
    minHeight: HIT,
  },
});
