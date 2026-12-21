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
  THERAPIST_ROLE,
  caseCountLine,
  casesForRole,
  getRole,
  initGame,
  loadCase,
  postureFor,
  reducer,
  roleDrawLabel,
  setApiBase,
  setDeviceId,
  startBlindRun,
} from '@therapy-sim/engine';
import type { Action, GameState, PatientCase } from '@therapy-sim/engine';
import { HelpRow } from './src/components/HelpButton';
import { Button } from './src/components/Button';
import { Card } from './src/components/Card';
import { Figure } from './src/components/Figure';
import { Presence } from './src/components/Presence';
import { Crisis } from './src/screens/Crisis';
import { Disclaimer } from './src/screens/Disclaimer';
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

type Screen = 'loading' | 'disclaimer' | 'resume' | 'picker' | 'playing';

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
  /**
   * A run that already exists when the scene mounts, and why it does.
   *
   * Two arrive this way and the state alone cannot tell them apart: a save
   * the player chose to continue, and a run the draw opened before they
   * knew who they were meeting. Both replace the fresh game `Play` would
   * otherwise build, and both have to force a remount, so they share one
   * slot rather than being two pieces of state that must never both be set.
   */
  const [entry, setEntry] = useState<{ state: GameState; why: 'resumed' | 'drawn' } | null>(null);
  const t = useTheme();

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
          onAccept={() => setScreen(saved ? 'resume' : 'picker')}
          onCrisis={() => setCrisis(true)}
        />
      )}

      {screen === 'resume' && saved && (
        <Resume
          state={saved}
          onContinue={() => {
            setEntry({ state: saved, why: 'resumed' });
            setCaseId(saved.caseId);
            setScreen('playing');
          }}
          onFresh={() => {
            void clear();
            setSaved(null);
            setScreen('picker');
          }}
          onCrisis={() => setCrisis(true)}
        />
      )}

      {screen === 'picker' && (
        <Picker
          onPick={(id) => {
            // A chosen case builds its own fresh game, so nothing may be
            // left over from a draw the player backed out of.
            setEntry(null);
            setCaseId(id);
            setScreen('playing');
          }}
          /*
           * The draw is the engine's, through `startBlindRun`: the patient
           * is the run's first random draw, so the game has to start at the
           * cursor after it or the same number would be read twice. Blind
           * by default, which is this build's only room.
           */
          onDraw={() => {
            const { state, patientCase } = startBlindRun(
              THERAPY_CASES,
              Math.floor(Math.random() * 1e9),
            );
            setEntry({ state, why: 'drawn' });
            setCaseId(patientCase.id);
            setScreen('playing');
          }}
          onCrisis={() => setCrisis(true)}
        />
      )}

      {screen === 'playing' && caseId && (
        <Play
          key={`${caseId}:${entry?.why ?? 'fresh'}`}
          caseId={caseId}
          initial={entry?.state ?? null}
          onCrisis={() => setCrisis(true)}
          onExit={() => {
            // The save is deliberately left alone: walking back to the case
            // list is not a decision to throw the session away.
            setEntry(null);
            setScreen('picker');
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
 */
const THERAPY_CASES = casesForRole(CASES, THERAPIST_ROLE);

/** The one role this build offers, and the words it reads in. */
const THERAPIST = getRole(THERAPIST_ROLE);

function Picker({
  onPick,
  onDraw,
  onCrisis,
}: {
  onPick: (id: string) => void;
  onDraw: () => void;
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
      <View style={s.pickerHead}>
        <Text style={[t.type.title1, rtl, { color: t.fg }]}>מי מחכה</Text>
        <Text style={[t.type.footnote, rtl, { color: t.muted }]}>
          {caseCountLine(THERAPY_CASES.length)}
        </Text>
      </View>
      {/*
        Press it and meet whoever is next.

        First, and the plain action, because choosing from a list of
        strangers is a draw the player performs by hand while being told it
        was a decision. The roster stays under it: the people are the
        product, and coming back to sit with somebody again is a real
        intention rather than a worse version of this button. Same offer in
        the same order as the web, and the two screens have to agree.
      */}
      <Button label={roleDrawLabel(THERAPIST)} onPress={onDraw} fullWidth />
      <Text style={[t.type.footnote, rtl, { color: t.muted }]}>{THERAPIST.drawNote}</Text>
      <Text style={[t.type.footnote, rtl, { color: t.muted, marginTop: spacing.base }]}>
        או שב עם מישהו מסוים:
      </Text>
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
