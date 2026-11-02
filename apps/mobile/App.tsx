import { useEffect, useMemo, useReducer, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaProvider,
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { CASES, initGame, loadCase, reducer, setApiBase, setDeviceId } from '@therapy-sim/engine';
import type { Action, GameState } from '@therapy-sim/engine';
import { HelpRow } from './src/components/HelpButton';
import { Card } from './src/components/Card';
import { Crisis } from './src/screens/Crisis';
import { Disclaimer } from './src/screens/Disclaimer';
import { Resume } from './src/screens/Resume';
import { Review } from './src/screens/Review';
import { Session } from './src/screens/Session';
import { clear, deviceId, load, save } from './src/storage';
import { rtl, useTheme, spacing, typography } from './src/theme';

/**
 * Where the phone finds a server.
 *
 * It has none of its own, and the API key must never ship inside the bundle —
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
  /** The state a running game was resumed from; null for a fresh game. */
  const [resuming, setResuming] = useState<GameState | null>(null);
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
     * spinner for ever — a launch that hangs tells the user nothing and tells
     * us nothing either. A save is worth having; it is not worth the app.
     */
    const withTimeout = <T,>(work: Promise<T>, fallback: T): Promise<T> =>
      Promise.race([
        work.catch(() => fallback),
        new Promise<T>((resolve) => setTimeout(() => resolve(fallback), 3000)),
      ]);

    void Promise.all([withTimeout(load(), null), withTimeout(deviceId(), '')]).then(
      ([state, id]) => {
        if (cancelled) return;
        // Before any screen that could send a request: without a persisted id
        // the server counts a fresh allowance every launch, which is the same
        // as having no quota.
        if (id) setDeviceId(id);
        setSaved(state && CASES[state.caseId] ? state : null);
        setScreen('disclaimer');
      },
    );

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
          <ActivityIndicator color={t.fgTertiary} />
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
            setResuming(saved);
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
            setResuming(null);
            setCaseId(id);
            setScreen('playing');
          }}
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

function Picker({ onPick, onCrisis }: { onPick: (id: string) => void; onCrisis: () => void }) {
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
      <Text style={[s.title, rtl, { color: t.fg }]}>מקרים</Text>
      {Object.values(CASES).map((c) => (
        <Pressable
          key={c.id}
          accessibilityRole="button"
          onPress={() => onPick(c.id)}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
        >
          <Card padding="lg">
            <Text style={[s.caseName, rtl, { color: t.fg }]}>
              {c.name}, {c.age}
            </Text>
            <Text style={[s.caseMeta, rtl, { color: t.fgSecondary }]}>
              {c.mode === 'assessment'
                ? 'פגישת הערכה'
                : `קשת של ${c.sessions.length} פגישות`}
              {' · '}
              {c.presenting}
            </Text>
          </Card>
        </Pressable>
      ))}
    </ScrollView>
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
    () => initial ?? initGame(patientCase, Math.floor(Math.random() * 1e9)),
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
  title: {
    ...typography.title1,
    marginBottom: spacing.sm,
  },
  caseName: {
    ...typography.headline,
  },
  caseMeta: {
    ...typography.subheadline,
  },
});
