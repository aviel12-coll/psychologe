import { useEffect, useMemo, useReducer, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import { CASES, initGame, loadCase, reducer, setApiBase } from '@therapy-sim/engine';
import type { Action, GameState } from '@therapy-sim/engine';
import { Crisis } from './src/screens/Crisis';
import { Disclaimer } from './src/screens/Disclaimer';
import { Review } from './src/screens/Review';
import { Session } from './src/screens/Session';
import { save } from './src/storage';
import { rtl, useTheme } from './src/theme';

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

type Screen = 'disclaimer' | 'picker' | 'playing';

export default function App() {
  const [screen, setScreen] = useState<Screen>('disclaimer');
  const [crisis, setCrisis] = useState(false);
  const [caseId, setCaseId] = useState<string | null>(null);
  const t = useTheme();

  // Help comes before whatever else is on screen, always.
  if (crisis) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: 48 }}>
        <StatusBar style="auto" />
        <Crisis onClose={() => setCrisis(false)} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style="auto" />
      {screen === 'disclaimer' && (
        <View style={{ flex: 1, paddingTop: 48 }}>
          <Disclaimer onAccept={() => setScreen('picker')} onCrisis={() => setCrisis(true)} />
        </View>
      )}
      {screen === 'picker' && (
        <Picker
          onPick={(id) => {
            setCaseId(id);
            setScreen('playing');
          }}
          onCrisis={() => setCrisis(true)}
        />
      )}
      {screen === 'playing' && caseId && (
        <Play
          key={caseId}
          caseId={caseId}
          onCrisis={() => setCrisis(true)}
          onExit={() => setScreen('picker')}
        />
      )}
    </View>
  );
}

function Picker({ onPick, onCrisis }: { onPick: (id: string) => void; onCrisis: () => void }) {
  const t = useTheme();
  return (
    <ScrollView contentContainerStyle={s.page}>
      <View style={s.pickerHead}>
        <Pressable accessibilityRole="button" onPress={onCrisis} hitSlop={8}>
          <Text style={{ color: t.danger, fontSize: 14 }}>עזרה</Text>
        </Pressable>
      </View>
      <Text style={[s.title, rtl, { color: t.fg }]}>מקרים</Text>
      {Object.values(CASES).map((c) => (
        <Pressable
          key={c.id}
          accessibilityRole="button"
          onPress={() => onPick(c.id)}
          style={[s.caseCard, { borderColor: t.line, backgroundColor: t.card }]}
        >
          <Text style={[s.caseName, rtl, { color: t.fg }]}>
            {c.name}, {c.age}
          </Text>
          <Text style={[s.caseMeta, rtl, { color: t.muted }]}>
            {c.mode === 'assessment'
              ? 'פגישת הערכה'
              : `קשת של ${c.sessions.length} פגישות`}
            {' · '}
            {c.presenting}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function Play({
  caseId,
  onCrisis,
  onExit,
}: {
  caseId: string;
  onCrisis: () => void;
  onExit: () => void;
}) {
  const patientCase = useMemo(() => loadCase(caseId), [caseId]);
  const [state, dispatch] = useReducer(
    (st: GameState, a: Action) => reducer(st, a, patientCase),
    patientCase,
    (c) => initGame(c, Math.floor(Math.random() * 1e9)),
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
  page: { padding: 20, paddingTop: 56, paddingBottom: 48, gap: 10 },
  pickerHead: { alignItems: 'flex-start' },
  title: { fontSize: 24, fontWeight: '600', marginBottom: 6 },
  caseCard: { borderWidth: 1, borderRadius: 10, padding: 16, gap: 4 },
  caseName: { fontSize: 18, fontWeight: '600' },
  caseMeta: { fontSize: 14, lineHeight: 20 },
});
