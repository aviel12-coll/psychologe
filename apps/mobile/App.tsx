import { useEffect, useMemo, useReducer, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaProvider,
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import {
  CASES,
  caseCountLine,
  initGame,
  loadCase,
  openingLine,
  reducer,
  roleOf,
  startBlindRun,
  setApiBase,
  setDeviceId,
} from '@therapy-sim/engine';
import type { Action, GameState, Case, Lang } from '@therapy-sim/engine';
import { HelpRow } from './src/components/HelpButton';
import { Card } from './src/components/Card';
import { LanguageChoice } from './src/components/LanguageChoice';
import { Presence } from './src/components/Presence';
import { Crisis } from './src/screens/Crisis';
import { Disclaimer } from './src/screens/Disclaimer';
import { Resume } from './src/screens/Resume';
import { Review } from './src/screens/Review';
import { Session } from './src/screens/Session';
import { clear, deviceId, load, loadLang, loadThemeName, save } from './src/storage';
import { hydrateLang, quoted, useWords } from './src/lang';
import {
  HIT,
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

const ROSTER = Object.values(CASES);

/**
 * Open a run without being told who is in it.
 *
 * Handed back already in the hour: there is no briefing to read on the
 * first session of a blind run (`briefingFor` withholds it, and the reason
 * is in `intake.ts`), so a briefing screen would be an empty card with a
 * button on it. The patient speaking first is the entry.
 */
function blindRun(): { state: GameState; caseFile: Case } {
  const { state, caseFile } = startBlindRun(ROSTER, Math.floor(Math.random() * 1e9));
  return { caseFile, state: reducer(state, { type: 'START_SESSION' }, caseFile) };
}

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
  /**
   * How many blind runs have been opened this launch.
   *
   * It is the key on `Play`, and it is what makes "another one" a new draw
   * rather than the same person again: without it React keeps the mounted
   * reducer, which still holds the previous patient.
   */
  const [draw, setDraw] = useState(0);

  const startBlind = () => {
    const run = blindRun();
    setResuming(run.state);
    setCaseId(run.caseFile.id);
    setDraw((n) => n + 1);
    setScreen('playing');
  };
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
      withTimeout(loadLang(), null),
    ]).then(([state, id, theme, lang]) => {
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
      // Same reasoning, and the stakes are higher: a player who chose
      // English should not read a Hebrew disclaimer for a frame, and the
      // disclaimer is the first screen of every launch.
      hydrateLang(lang);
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
          onAccept={() => (saved ? setScreen('resume') : startBlind())}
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
            startBlind();
          }}
          onCrisis={() => setCrisis(true)}
        />
      )}

      {screen === 'picker' && (
        <Picker
          onPick={(id) => {
            setResuming(null);
            setCaseId(id);
            setScreen('playing');
          }}
          onBlind={startBlind}
          onCrisis={() => setCrisis(true)}
        />
      )}

      {screen === 'playing' && caseId && (
        <Play
          key={resuming ? `${caseId}:${draw}` : caseId}
          caseId={caseId}
          initial={resuming}
          onCrisis={() => setCrisis(true)}
          onExit={() => {
            // The save is deliberately left alone: walking back to the case
            // list is not a decision to throw the session away.
            setResuming(null);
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
function Picker({
  onPick,
  onBlind,
  onCrisis,
}: {
  onPick: (id: string) => void;
  onBlind: () => void;
  onCrisis: () => void;
}) {
  const t = useTheme();
  const { lang, ui, txt, dir, row } = useWords();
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
        <Text style={[t.type.title1, dir, { color: t.fg }]}>{ui('whoWaits')}</Text>
        <Text style={[t.type.footnote, dir, { color: t.muted }]}>
          {caseCountLine(Object.keys(CASES).length, lang)}
        </Text>
      </View>
      {/*
        The list is no longer the front door, so it has to offer the front
        door back. Reading the complaint off a card is how a clinician stops
        listening and starts confirming, and this screen is where that is
        still possible: anyone who came here chose to know first.
      */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={ui('takeWhoeverA11y')}
        onPress={onBlind}
        style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      >
        <Card padding="lg" gap={0}>
          <Text style={[t.type.headline, dir, { color: t.fg }]}>{ui('takeWhoever')}</Text>
          <Text style={[t.type.caption, dir, { color: t.muted }]}>{ui('takeWhoeverHint')}</Text>
        </Card>
      </Pressable>

      {Object.values(CASES).map((c) => {
        const opening = openingLine(c);
        const name = txt(c.name);
        return (
          <Pressable
            key={c.id}
            accessibilityRole="button"
            // Without this the row is announced as four unrelated strings.
            accessibilityLabel={`${name}, ${c.age}. ${txt(c.referral)}`}
            onPress={() => onPick(c.id)}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          >
            <Card padding="lg" gap={0}>
              <View style={[s.caseHead, row]}>
                <Presence name={name} />
                <View style={s.caseHeadText}>
                  <Text style={[t.type.headline, dir, { color: t.fg }]}>
                    {name}, {c.age}
                  </Text>
                  <Text style={[t.type.caption, dir, { color: t.muted }]}>{txt(c.referral)}</Text>
                </View>
              </View>

              {opening && (
                <Text style={[t.type.quote, s.caseQuote, dir, { color: t.fg }]}>
                  {quoted(txt(opening), lang)}
                </Text>
              )}

              <View style={[s.caseRule, { backgroundColor: t.line }]} />
              <Text style={[t.type.micro, dir, { color: t.muted }]}>
                {c.mode === 'assessment'
                  ? ui('assessmentHour')
                  : arcLength(c.sessions.length, txt(roleOf(c.role).meetings), lang)}
                {' · '}
                {txt(c.presenting)}
              </Text>
            </Card>
          </Pressable>
        );
      })}
      <Appearance />
      <LanguageChoice />
    </ScrollView>
  );
}

/**
 * "An arc of six sessions", agreeing with whatever the role calls an hour.
 *
 * Interpolates a count, so it cannot be a row in `UI`; the web build has
 * the same three lines, and both would rather this were in the engine
 * beside `caseCountLine`. The plural noun comes in resolved because the
 * roles do not share one: a teacher's case is an arc of lessons.
 */
function arcLength(sessions: number, word: string, lang: Lang): string {
  return lang === 'he' ? `קשת של ${sessions} ${word}` : `An arc of ${sessions} ${word}`;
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
  const { ui, txt, dir, row } = useWords();
  const chosen = useThemeName();

  return (
    <View style={s.appearance}>
      <Text style={[t.type.label, dir, { color: t.muted }]}>{ui('appearance')}</Text>
      {THEME_NAMES.map((id: ThemeName) => {
        const on = id === chosen;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${txt(THEMES[id].label)}. ${txt(THEMES[id].note)}`}
            onPress={() => setTheme(id)}
            style={({ pressed }) => [
              s.look,
              row,
              {
                backgroundColor: pressed ? t.pressed : t.surface,
                borderColor: t.line,
                borderRadius: t.radius.md,
              },
            ]}
          >
            {/* Always drawn, transparent when unselected, so choosing does
                not shift the row it is on. The row's direction puts it at
                the edge the reader starts from: see the note in theme.ts. */}
            <View
              style={[s.lookRule, { backgroundColor: on ? t.accent : 'transparent' }]}
            />
            <View style={s.lookText}>
              <Text style={[t.type.bodyMedium, dir, { color: t.fg }]}>
                {txt(THEMES[id].label)}
              </Text>
              <Text style={[t.type.micro, dir, { color: t.muted }]}>{txt(THEMES[id].note)}</Text>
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
  const caseFile = useMemo(() => loadCase(caseId), [caseId]);
  const [state, dispatch] = useReducer(
    (st: GameState, a: Action) => reducer(st, a, caseFile),
    null,
    // A resumed save replaces the fresh game outright. The engine already
    // carries the seed and the rng cursor, so play continues identically.
    () => initial ?? initGame(caseFile, Math.floor(Math.random() * 1e9)),
  );

  // Leaving the app mid-session is normal on a phone, so every turn persists.
  useEffect(() => {
    void save(state);
  }, [state]);

  const reviewing =
    state.phase === 'formulation' || state.phase === 'disposition' || state.phase === 'debrief';

  if (reviewing) return <Review state={state} dispatch={dispatch} onCrisis={onCrisis} />;

  return (
    <Session
      caseFile={caseFile}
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
  caseHead: {
    /* `flexDirection` from `useWords().row`: the mark leads the name, from
       whichever edge the reader starts at. */
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  caseHeadText: {
    flex: 1,
    minWidth: 0,
  },
  caseQuote: {
    marginTop: spacing.md,
  },
  caseRule: {
    height: 1,
    marginTop: spacing.md + 2,
    marginBottom: spacing.sm + 2,
  },
  appearance: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  look: {
    /* `flexDirection` from `useWords().row`, so the accent rule marks the
       start edge of the row in both languages. */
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
