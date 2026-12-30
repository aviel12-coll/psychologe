import { useEffect, useMemo, useReducer, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaProvider,
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { characterFor } from '@therapy-sim/design';
import {
  CASES,
  OPENING,
  caseCountLine,
  initGame,
  loadCase,
  postureFor,
  reducer,
  setApiBase,
  setDeviceId,
} from '@therapy-sim/engine';
import type { Action, GameState, PatientCase } from '@therapy-sim/engine';
import { HelpRow } from './src/components/HelpButton';
import { Card } from './src/components/Card';
import { Figure } from './src/components/Figure';
import { Presence } from './src/components/Presence';
import { DOOR_CASES, drawStranger, enterTheRoom, openOn } from './src/opening/run';
import type { Run } from './src/opening/run';
import { Crisis } from './src/screens/Crisis';
import { Disclaimer } from './src/screens/Disclaimer';
import { Opening } from './src/screens/Opening';
import { Resume } from './src/screens/Resume';
import { Review } from './src/screens/Review';
import { Session } from './src/screens/Session';
import { clear, deviceId, load, loadThemeName, save } from './src/storage';
import {
  HIT,
  rtl,
  rtlCenter,
  hydrateTheme,
  setTheme,
  spacing,
  useTheme,
  useThemeName,
  THEMES,
  THEME_NAMES,
} from './src/theme';
import type { ThemeName } from './src/theme';

/**
 * Where the phone finds a server.
 *
 * It has none of its own, and the API key must never ship inside the bundle:
 * anyone with a copy of the app could read it out. So the key stays on a
 * server and the app is told where that is.
 *
 * In development the obvious answer is wrong: `localhost` on a phone is the
 * phone. What is needed is the development machine's address on the network,
 * which Expo already knows because the phone just connected to it.
 */
function resolveApiBase(): string {
  const configured = Constants.expoConfig?.extra?.apiBase;
  if (typeof configured === 'string' && configured && !configured.includes('localhost')) {
    return configured;
  }
  const port = Constants.expoConfig?.extra?.devApiPort ?? 5173;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:${port}` : '';
}

setApiBase(resolveApiBase());

/**
 * Where the player is.
 *
 * `opening` is the door, and it carries the run rather than being replaced by
 * a screen of its own. That is the whole of the door's implementation and it
 * is not an arrangement of convenience: the frame with an empty chair and the
 * frame with somebody in it are one component with one prop different, so
 * React never unmounts the chair between them. The header of `Opening.tsx`
 * says why that matters more than it looks. Mirrors the `Screen` union in
 * `apps/web/src/ui/App.tsx`, which is the same decision reached first.
 */
type Screen = 'loading' | 'disclaimer' | 'resume' | 'opening' | 'picker' | 'playing';

/**
 * `initialWindowMetrics` is what keeps the first frame from being drawn with
 * zero insets and then jumping once the provider has measured the window.
 */
export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <Root />
    </SafeAreaProvider>
  );
}

function Root() {
  const [screen, setScreen] = useState<Screen>('loading');
  const [crisis, setCrisis] = useState(false);
  const [caseId, setCaseId] = useState<string | null>(null);
  /** A save found at launch, if its case still exists in this build. */
  const [saved, setSaved] = useState<GameState | null>(null);
  /** The state a running game was resumed from; null for a fresh game. */
  const [resuming, setResuming] = useState<GameState | null>(null);
  /** Who the door has been opened on, if it has. */
  const [run, setRun] = useState<Run | null>(null);
  /**
   * Whether the entrance has already played in this launch.
   *
   * The sequence is about nine tenths of a second, which is pleasant once and
   * an obstacle on the fortieth cold start; it is skippable for that reason,
   * and it also does not replay when the player comes back out of a run,
   * which is the other way the same frame gets seen over and over. A fresh
   * launch is a fresh first impression and gets it again.
   */
  const [entranceSeen, setEntranceSeen] = useState(false);
  const t = useTheme();

  /** A seed per run. The app is where entropy is allowed to live. */
  const newSeed = () => Math.floor(Math.random() * 1e9);

  /**
   * Draw a stranger and open the door on them.
   *
   * Refused once a door is open, and that guard is the design rather than
   * defensive noise. The draw is the one irreversible event in the opening: a
   * second one would turn a stranger arriving into a reroll, which is the slot
   * machine the whole design argues against. The frame already gives the
   * player no way to ask for it, since the two ways in are gone the moment
   * somebody is in the chair, but the rule belongs where it can be read
   * rather than inferred from a conditional in a render.
   */
  const draw = () => {
    if (run) return;
    setEntranceSeen(true);
    setRun(drawStranger(newSeed()));
  };

  /** The way out of the frame and into the hour. */
  const walkIn = () => {
    if (!run) return;
    setResuming(enterTheRoom(run));
    setCaseId(run.patientCase.id);
    setScreen('playing');
  };

  // Read the save once, before deciding what the first screen is. A save for
  // a case this build no longer ships is not resumable, and `loadCase` throws
  // on an unknown id rather than returning null, so it is checked here.
  useEffect(() => {
    let cancelled = false;

    /**
     * Whatever happens here, the app must open.
     *
     * This was a bare `.then()`. Storage that rejects, or that never settles
     * because its native module is missing, left the first screen showing a
     * spinner for ever: a launch that hangs tells the user nothing and tells
     * us nothing either. A save is worth having; it is not worth the app.
     */
    const withTimeout = <T,>(work: Promise<T>, fallback: T): Promise<T> =>
      Promise.race([
        work.catch(() => fallback),
        new Promise<T>((resolve) => setTimeout(() => resolve(fallback), 3000)),
      ]);

    void Promise.all([
      withTimeout(load(), null),
      withTimeout(deviceId(), ''),
      withTimeout(loadThemeName(), null),
    ]).then(([state, id, theme]) => {
      if (cancelled) return;
      // Before any screen that could send a request: without a persisted id
      // the server counts a fresh allowance every launch, which is the same
      // as having no quota.
      if (id) setDeviceId(id);
      // Before the first screen is drawn, so the app never flashes the
      // default look on its way to the one that was chosen. The read is
      // already inside the same timeout as the others: a look is not worth
      // a launch either.
      hydrateTheme(theme);
      setSaved(state && CASES[state.caseId] ? state : null);
      setScreen('disclaimer');
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Help comes before whatever else is on screen, always.
  if (crisis) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <StatusBar style="auto" />
        <Crisis onClose={() => setCrisis(false)} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style="auto" />

      {screen === 'loading' && (
        <View style={s.loading}>
          <ActivityIndicator color={t.muted} />
        </View>
      )}

      {screen === 'disclaimer' && (
        <Disclaimer
          onAccept={() => setScreen(saved ? 'resume' : 'opening')}
          onCrisis={() => setCrisis(true)}
        />
      )}

      {screen === 'resume' && saved && (
        <Resume
          state={saved}
          onContinue={() => {
            setResuming(saved);
            setCaseId(saved.caseId);
            setScreen('playing');
          }}
          onFresh={() => {
            void clear();
            setSaved(null);
            setScreen('opening');
          }}
          onCrisis={() => setCrisis(true)}
        />
      )}

      {screen === 'opening' && (
        <Opening
          run={run}
          entrance={!entranceSeen}
          onBlind={draw}
          onChoose={() => {
            setEntranceSeen(true);
            setScreen('picker');
          }}
          onEnter={walkIn}
          onCrisis={() => setCrisis(true)}
        />
      )}

      {screen === 'picker' && (
        <Picker
          /*
            Somebody chosen from the roster, which is the same door with the
            names showing. Choosing how much you want to know should not also
            be choosing a different screen, so this goes back to the frame and
            opens the same door with the same animation on the person they
            picked. Every case the phone lists plays blind; see `DOOR_CASES`.
          */
          onPick={(id) => {
            setRun(openOn(id, newSeed()));
            setScreen('opening');
          }}
          onBack={() => setScreen('opening')}
          onCrisis={() => setCrisis(true)}
        />
      )}

      {screen === 'playing' && caseId && (
        <Play
          key={resuming ? `${caseId}:resumed` : caseId}
          caseId={caseId}
          initial={resuming}
          onCrisis={() => setCrisis(true)}
          onExit={() => {
            // The save is deliberately left alone: walking back out of a
            // scene is not a decision to throw the session away. The door
            // closes behind the run, so the frame is a room with an empty
            // chair again rather than one still holding the person who was
            // just left; the entrance does not replay.
            setResuming(null);
            setRun(null);
            setScreen('opening');
          }}
        />
      )}
    </View>
  );
}


/**
 * Who is waiting.
 *
 * The old card was a name, an age and a clause of symptoms in one breath -
 * "נועה, 34 · פגישת הערכה · ירידה במצב רוח, קשיי שינה, ירידה בתפקוד" - which
 * is a description, and it was the first thing anybody saw. Saying the
 * symptoms in the same breath as the name makes the symptoms into who she
 * is, and the reference case's own note says the opposite is the point: a
 * person who happens to be anxious, not an anxiety disorder with a name
 * attached.
 *
 * So the order is inverted, and the order is the whole argument. Name, then
 * how they came to be sitting there, then what they actually said, and only
 * then - below a hairline, in the quietest type on the card - the clinical
 * clause. The referral line does more work here than it looks: "אשתו קבעה
 * את התור" is a sentence about a marriage, and a symptom list is not.
 *
 * The heading changed with it. A list headed "מקרים" is a filing cabinet
 * whatever the cards under it say, because the heading is what tells you
 * which kind of thing you are looking at.
 */
/**
 * The phone lists the therapist's cases only.
 *
 * Other roles (a teacher's student, and the coach and facilitator still in
 * preparation) are on the web build, which has the role screen. The phone
 * does not get one yet because nobody can run it from here to check it, and
 * an untested first screen on the build headed for the App Store is worse
 * than a missing one. Filtering keeps a student from appearing in a list
 * headed "מי מחכה" in the meantime.
 *
 * It is the same list the door draws from, and it is one constant now rather
 * than two, because the roster and the door have to agree about who can walk
 * in: `DOOR_CASES` in `src/opening/run.ts` carries the filter and the argument
 * for it.
 */
const THERAPY_CASES = DOOR_CASES;

function Picker({
  onPick,
  onBack,
  onCrisis,
}: {
  onPick: (id: string) => void;
  onBack: () => void;
  onCrisis: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={[
        s.page,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xxxl },
      ]}
    >
      <HelpRow onPress={onCrisis} />
      {/* Back to the frame the roster is the other way into. It names the
          door rather than the opening, because the door is what the player
          was looking at. Same string as the web's, from the engine. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={OPENING.backToDoor}
        onPress={onBack}
        hitSlop={spacing.sm}
        style={({ pressed }) => [s.back, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Text style={[t.type.callout, rtl, { color: t.fgQuiet }]}>{OPENING.backToDoor}</Text>
      </Pressable>
      <View style={s.pickerHead}>
        <Text style={[t.type.title1, rtl, { color: t.fg }]}>מי מחכה</Text>
        <Text style={[t.type.footnote, rtl, { color: t.muted }]}>
          {caseCountLine(THERAPY_CASES.length)}
        </Text>
      </View>
      {THERAPY_CASES.map((c) => {
        const drawn = characterFor(c.id);
        return (
          <Pressable
            key={c.id}
            accessibilityRole="button"
            accessibilityLabel={`${c.name}, ${c.age}`}
            onPress={() => onPick(c.id)}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          >
            <Card padding="lg" gap={0}>
              {/*
                A card is a person: the drawing, a name, an age. The
                referral, the opening line and the clinical clause all came
                off, because each of them answered the hour's question
                before the player had said a word. You go in and find out by
                talking. Same change as the web, and the two screens have to
                agree.

                Without a drawing of this particular person, the lettered
                mark. A stand-in face would be the app inventing what a
                patient it has never been told about looks like.
              */}
              <View style={s.caseHead}>
                {drawn ? (
                  <Figure character={drawn} posture={postureFor(c.initialVitals)} size={92} />
                ) : (
                  <Presence name={c.name} />
                )}
                <Text style={[t.type.headline, rtl, { color: t.fg }]}>
                  {c.name}, {c.age}
                </Text>
              </View>
            </Card>
          </Pressable>
        );
      })}
      <Appearance />
    </ScrollView>
  );
}

/**
 * Choosing how the app looks.
 *
 * It sits at the foot of the case list rather than behind a settings icon,
 * because this app has no settings: one preference does not earn a screen,
 * and a gear in the corner of a list of people is the wrong thing to put
 * next to them. It is below the cards, so it is found rather than offered.
 *
 * The selected row is marked with a rule in the accent, which is the same
 * mark the player's own turn carries in the transcript. That is not a
 * coincidence being reused: a chosen theme is the player's trace on the
 * app, which is exactly what the accent is reserved for.
 *
 * No screen anywhere branches on *which* theme is chosen; this is the only
 * component in the app that knows a theme has a name, and all it does with
 * one is print its label and hand it back.
 */
function Appearance() {
  const t = useTheme();
  const chosen = useThemeName();

  return (
    <View style={s.appearance}>
      <Text style={[t.type.label, rtl, { color: t.muted }]}>מראה</Text>
      {THEME_NAMES.map((id: ThemeName) => {
        const on = id === chosen;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${THEMES[id].label}. ${THEMES[id].note}`}
            onPress={() => setTheme(id)}
            style={({ pressed }) => [
              s.look,
              {
                backgroundColor: pressed ? t.pressed : t.surface,
                borderColor: t.line,
                borderRadius: t.radius.md,
              },
            ]}
          >
            {/* Always drawn, transparent when unselected, so choosing does
                not shift the row it is on. Reversed row, so it is on the
                right: see the note in theme.ts. */}
            <View
              style={[s.lookRule, { backgroundColor: on ? t.accent : 'transparent' }]}
            />
            <View style={s.lookText}>
              <Text style={[t.type.bodyMedium, rtl, { color: t.fg }]}>{THEMES[id].label}</Text>
              <Text style={[t.type.micro, rtl, { color: t.muted }]}>{THEMES[id].note}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}


function Play({
  caseId,
  initial,
  onCrisis,
  onExit,
}: {
  caseId: string;
  initial: GameState | null;
  onCrisis: () => void;
  onExit: () => void;
}) {
  const patientCase = useMemo(() => loadCase(caseId), [caseId]);
  const [state, dispatch] = useReducer(
    (st: GameState, a: Action) => reducer(st, a, patientCase),
    null,
    // A resumed save replaces the fresh game outright. The engine already
    // carries the seed and the rng cursor, so play continues identically.
    // Blind: the picker no longer names the complaint, so the run must not
    // put it back in the briefing two screens later. `blind` lives in state
    // so a save reloaded tomorrow is still blind.
    () => initial ?? initGame(patientCase, Math.floor(Math.random() * 1e9), { blind: true }),
  );

  // Leaving the app mid-session is normal on a phone, so every turn persists.
  useEffect(() => {
    void save(state);
  }, [state]);

  const reviewing =
    state.phase === 'formulation' || state.phase === 'disposition' || state.phase === 'debrief';

  if (reviewing) {
    return (
      <Review state={state} dispatch={dispatch} onCrisis={onCrisis} patientCase={patientCase} />
    );
  }

  return (
    <Session
      patientCase={patientCase}
      state={state}
      dispatch={dispatch}
      onCrisis={onCrisis}
      onExit={onExit}
    />
  );
}

const s = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  page: {
    padding: spacing.lg,
    gap: spacing.base,
  },
  pickerHead: {
    marginBottom: spacing.xs,
  },
  back: {
    alignSelf: 'flex-end',
    minHeight: HIT,
    justifyContent: 'center',
  },

  /* The plate and the name sit on one line; the quote runs the full measure
     of the card below them, which is what gives it the room to be read. */
  /* Figure above name, centred: with the name alone beside it the figure
     read as a bullet point in front of a line of text. */
  caseHead: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  appearance: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  look: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    minHeight: HIT,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
  },
  lookRule: {
    width: 3,
    alignSelf: 'stretch',
  },
  lookText: {
    flex: 1,
    minWidth: 0,
  },
});
