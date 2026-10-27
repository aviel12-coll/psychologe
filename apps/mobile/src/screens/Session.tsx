import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import {
  apiRephrase,
  availableChoices,
  createClassifier,
  isAssessment,
  lastExchange,
  readSignals,
  techniqueLabel,
} from '@therapy-sim/engine';
import type { Action, GameState, PatientCase } from '@therapy-sim/engine';
import { rtl, useTheme } from '../theme';

const classifier = createClassifier();

export function Session({
  patientCase,
  state,
  dispatch,
  onCrisis,
  onExit,
}: {
  patientCase: PatientCase;
  state: GameState;
  dispatch: (a: Action) => void;
  onCrisis: () => void;
  onExit: () => void;
}) {
  const t = useTheme();
  // The instance type, not the component type: in React 19 `typeof ScrollView`
  // is the function, and a ref to it has no scrollToEnd.
  const scroller = useRef<ScrollViewInstance>(null);
  const plan = patientCase.sessions[state.sessionIndex];

  if (state.phase === 'briefing' || state.phase === 'session_summary') {
    return (
      <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={s.page}>
        <Header name={patientCase.name} onCrisis={onCrisis} onExit={onExit} />
        {state.sessionNotes.length > 0 && (
          <View style={[s.card, { borderColor: t.line, backgroundColor: t.card }]}>
            <Text style={[s.label, rtl, { color: t.muted }]}>אחרי הפגישה</Text>
            {state.sessionNotes.map((n, i) => (
              <Text key={i} style={[s.body, rtl, { color: t.fg }]}>
                • {n}
              </Text>
            ))}
          </View>
        )}
        <View style={[s.card, { borderColor: t.line, backgroundColor: t.card }]}>
          <Text style={[s.label, rtl, { color: t.muted }]}>תדרוך</Text>
          <Text style={[s.body, rtl, { color: t.fg }]}>{plan?.briefing}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => dispatch({ type: 'START_SESSION' })}
          style={[s.primary, { backgroundColor: t.fg }]}
        >
          <Text style={[s.primaryText, { color: t.bg }]}>
            {isAssessment(patientCase) ? 'להתחיל' : `פגישה ${state.sessionIndex + 1}`}
          </Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header name={patientCase.name} onCrisis={onCrisis} onExit={onExit} />

      <View style={[s.signals, { borderColor: t.line }]}>
        {readSignals(state, patientCase.voice).map((sig, i) => (
          <Text key={i} style={[s.signal, rtl, { color: t.muted }]}>
            {sig.text}
          </Text>
        ))}
        <Text style={[s.turns, rtl, { color: t.muted }]}>נותרו {state.turnsRemaining} פניות</Text>
      </View>

      <ScrollView
        ref={scroller}
        style={s.transcript}
        contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: true })}
      >
        {state.transcript.map((entry, i) => (
          <Line key={i} entry={entry} />
        ))}
      </ScrollView>

      <Composer
        patientCase={patientCase}
        state={state}
        dispatch={dispatch}
        canEnd={!isAssessment(patientCase)}
      />
    </KeyboardAvoidingView>
  );
}

function Header({
  name,
  onCrisis,
  onExit,
}: {
  name: string;
  onCrisis: () => void;
  onExit: () => void;
}) {
  const t = useTheme();
  return (
    <View style={[s.header, { borderColor: t.line }]}>
      <Pressable accessibilityRole="button" onPress={onExit} hitSlop={10}>
        <Text style={{ color: t.muted, fontSize: 15 }}>← יציאה</Text>
      </Pressable>
      <Text style={[s.headerName, { color: t.fg }]}>{name}</Text>
      {/* Reachable from inside the session, not only from a menu. */}
      <Pressable accessibilityRole="button" onPress={onCrisis} hitSlop={10}>
        <Text style={{ color: t.danger, fontSize: 15 }}>עזרה</Text>
      </Pressable>
    </View>
  );
}

function Line({ entry }: { entry: GameState['transcript'][number] }) {
  const t = useTheme();
  if (entry.who === 'narration') {
    return <Text style={[s.narration, rtl, { color: t.muted }]}>{entry.text}</Text>;
  }
  if (entry.who === 'therapist') {
    return (
      <View style={s.therapistRow}>
        <Text style={[s.tag, { color: t.muted, borderColor: t.line }]}>
          {techniqueLabel(entry.technique)}
        </Text>
        <Text style={[s.therapist, rtl, { color: t.muted }]}>{entry.text}</Text>
      </View>
    );
  }
  return <Text style={[s.patient, rtl, { color: t.fg }]}>{entry.text}</Text>;
}

function Composer({
  patientCase,
  state,
  dispatch,
  canEnd,
}: {
  patientCase: PatientCase;
  state: GameState;
  dispatch: (a: Action) => void;
  canEnd: boolean;
}) {
  const t = useTheme();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const handled = useRef(-1);

  /** Fit the authored line to what was actually asked. See the web app. */
  useEffect(() => {
    if (state.phase !== 'in_session') return;
    const exchange = lastExchange(state);
    if (!exchange || exchange.index <= handled.current) return;
    handled.current = exchange.index;

    let cancelled = false;
    void apiRephrase({
      authored: exchange.authored,
      playerLine: exchange.playerLine,
      history: state.transcript.slice(0, exchange.index),
      voice: patientCase.voice,
    }).then((fitted) => {
      if (cancelled || fitted === exchange.authored) return;
      dispatch({ type: 'REPHRASE', index: exchange.index, text: fitted });
    });

    return () => {
      cancelled = true;
    };
    // Only when a new line arrives; the rephrase itself must not retrigger.
  }, [state.transcript.length, state.phase]);

  async function send() {
    const said = text.trim();
    if (!said || busy) return;
    setBusy(true);
    try {
      const classification = await classifier.classify({
        text: said,
        choices: availableChoices(state, patientCase),
        lastPatientLine: lastExchange(state)?.authored,
      });
      setText('');
      dispatch({ type: 'SAY', text: said, classification });
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[s.composer, { borderColor: t.line, backgroundColor: t.bg }]}>
      <TextInput
        value={text}
        onChangeText={setText}
        editable={!busy}
        multiline
        placeholder="מה אתה אומר?"
        placeholderTextColor={t.muted}
        style={[s.input, rtl, { color: t.fg, borderColor: t.line, backgroundColor: t.card }]}
      />
      <View style={s.composerRow}>
        <Pressable
          accessibilityRole="button"
          disabled={busy || text.trim() === ''}
          onPress={() => void send()}
          style={[
            s.send,
            { backgroundColor: t.fg, opacity: busy || text.trim() === '' ? 0.4 : 1 },
          ]}
        >
          {busy ? (
            <ActivityIndicator color={t.bg} />
          ) : (
            <Text style={[s.sendText, { color: t.bg }]}>לומר</Text>
          )}
        </Pressable>
        {canEnd && (
          <Pressable
            accessibilityRole="button"
            onPress={() => dispatch({ type: 'END_SESSION' })}
            style={[s.endButton, { borderColor: t.line }]}
          >
            <Text style={{ color: t.muted, fontSize: 14 }}>לסיים</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 12 },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerName: { fontSize: 16, fontWeight: '600' },
  signals: { paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, gap: 2 },
  signal: { fontSize: 13, lineHeight: 19 },
  turns: { fontSize: 12, marginTop: 4 },
  transcript: { flex: 1 },
  narration: { fontSize: 14, fontStyle: 'italic', marginBottom: 14 },
  patient: { fontSize: 16, lineHeight: 24, marginBottom: 14, fontWeight: '500' },
  therapistRow: { marginBottom: 14, paddingLeft: 24 },
  tag: { fontSize: 11, borderWidth: 1, borderRadius: 4, paddingHorizontal: 5, alignSelf: 'flex-end' },
  therapist: { fontSize: 15, lineHeight: 22, marginTop: 3 },
  card: { borderWidth: 1, borderRadius: 10, padding: 14, gap: 6 },
  label: { fontSize: 12, fontWeight: '600', letterSpacing: 0.4 },
  body: { fontSize: 15, lineHeight: 23 },
  primary: { borderRadius: 8, paddingVertical: 15, alignItems: 'center' },
  primaryText: { fontSize: 16, fontWeight: '600' },
  composer: { borderTopWidth: 1, padding: 12, gap: 8 },
  input: { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 15, minHeight: 64, maxHeight: 140 },
  composerRow: { flexDirection: 'row-reverse', gap: 8 },
  send: { flex: 1, borderRadius: 8, paddingVertical: 13, alignItems: 'center', justifyContent: 'center' },
  sendText: { fontSize: 16, fontWeight: '600' },
  endButton: { borderWidth: 1, borderRadius: 8, paddingVertical: 13, paddingHorizontal: 18, justifyContent: 'center' },
});
