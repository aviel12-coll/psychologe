import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { HelpButton } from '../components/HelpButton';
import { HIT, rtl, rtlCenter, useTheme } from '../theme';

const classifier = createClassifier();

/**
 * Is the keyboard up?
 *
 * iOS fires the `will` events in step with the animation, which is what lets
 * the composer give up its home-indicator padding on the same frame the
 * keyboard takes the space.
 */
function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const subs = [
      Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setOpen(true)),
      Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setOpen(false)),
    ];
    return () => subs.forEach((sub) => sub.remove());
  }, []);
  return open;
}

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
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardOpen();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const plan = patientCase.sessions[state.sessionIndex];

  /**
   * The keyboard shrinks the transcript's viewport without changing its
   * content, so `onContentSizeChange` never fires and the newest line slides
   * out of sight. The ScrollView's own `onLayout` covers it — it fires on the
   * frame change — and this is the belt to that pair of braces, because on
   * iOS the layout settles a beat after `keyboardWillShow`.
   */
  useEffect(() => {
    if (!keyboardOpen) return;
    const id = setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 120);
    return () => clearTimeout(id);
  }, [keyboardOpen]);

  // An arc that ended — dropout or the last session played out. Without this
  // the phase falls through to the live composer on a case that is over.
  if (state.phase === 'case_closed') {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <Header name={patientCase.name} onCrisis={onCrisis} onExit={onExit} />
        <ScrollView contentContainerStyle={[s.page, { paddingBottom: insets.bottom + 32 }]}>
          <Text style={[s.closedTitle, rtl, { color: t.fg }]}>
            {state.outcome === 'dropout' ? 'הטיפול נפסק' : 'סוף הקשת'}
          </Text>
          {state.sessionNotes.length > 0 && (
            <View style={[s.card, { borderColor: t.line, backgroundColor: t.card }]}>
              {state.sessionNotes.map((n, i) => (
                <Text key={i} style={[s.body, rtl, { color: t.fg }]}>
                  • {n}
                </Text>
              ))}
            </View>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={onExit}
            style={[s.primary, { backgroundColor: t.fg }]}
          >
            <Text style={[s.primaryText, rtlCenter, { color: t.bg }]}>לרשימת המקרים</Text>
          </Pressable>
        </ScrollView>
      </View>
    );
  }

  if (state.phase === 'briefing' || state.phase === 'session_summary') {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        {/* Outside the ScrollView: the header owns the safe area and its
            rule has to reach both edges of the screen. */}
        <Header name={patientCase.name} onCrisis={onCrisis} onExit={onExit} />
        <ScrollView contentContainerStyle={[s.page, { paddingBottom: insets.bottom + 32 }]}>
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
            <Text style={[s.primaryText, rtlCenter, { color: t.bg }]}>
              {isAssessment(patientCase) ? 'להתחיל' : `פגישה ${state.sessionIndex + 1}`}
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    );
  }

  return (
    // The view starts at the top of the window, so the keyboard's overlap is
    // the whole of what has to be given up and the offset is zero.
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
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
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: true })}
        onLayout={() => scroller.current?.scrollToEnd({ animated: false })}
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
        // The home indicator only needs clearing when the keyboard is not
        // already covering it.
        bottomInset={keyboardOpen ? 0 : insets.bottom}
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
  const insets = useSafeAreaInsets();
  return (
    // row-reverse: first child sits on the right, where "back" belongs in an
    // RTL layout. The arrow points right for the same reason.
    <View style={[s.header, { borderColor: t.line, paddingTop: insets.top + 8 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="יציאה לרשימת המקרים"
        onPress={onExit}
        hitSlop={8}
        style={s.headerTap}
      >
        <Text style={[s.headerAction, rtl, { color: t.muted }]}>→ יציאה</Text>
      </Pressable>
      <Text style={[s.headerName, rtlCenter, { color: t.fg }]}>{name}</Text>
      {/* Reachable from inside the session, not only from a menu. */}
      <HelpButton onPress={onCrisis} />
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
        <Text style={[s.tag, rtlCenter, { color: t.muted, borderColor: t.line }]}>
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
  bottomInset,
}: {
  patientCase: PatientCase;
  state: GameState;
  dispatch: (a: Action) => void;
  canEnd: boolean;
  bottomInset: number;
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
    <View
      style={[
        s.composer,
        { borderColor: t.line, backgroundColor: t.bg, paddingBottom: 12 + bottomInset },
      ]}
    >
      <TextInput
        value={text}
        onChangeText={setText}
        editable={!busy}
        multiline
        accessibilityLabel="מה אתה אומר?"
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
            <Text style={[s.sendText, rtlCenter, { color: t.bg }]}>לומר</Text>
          )}
        </Pressable>
        {canEnd && (
          <Pressable
            accessibilityRole="button"
            onPress={() => dispatch({ type: 'END_SESSION' })}
            style={[s.endButton, { borderColor: t.line }]}
          >
            <Text style={[s.endText, rtlCenter, { color: t.muted }]}>לסיים</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  headerTap: { minHeight: HIT, minWidth: HIT, justifyContent: 'center', alignItems: 'flex-end' },
  headerAction: { fontSize: 15 },
  headerName: { fontSize: 16, fontWeight: '600', flexShrink: 1, paddingHorizontal: 8 },
  signals: { paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, gap: 2 },
  signal: { fontSize: 13, lineHeight: 19 },
  turns: { fontSize: 12, marginTop: 4 },
  transcript: { flex: 1 },
  narration: { fontSize: 14, fontStyle: 'italic', marginBottom: 14 },
  patient: { fontSize: 16, lineHeight: 24, marginBottom: 14, fontWeight: '500' },
  // The therapist's turn is inset from the start of the line, and in Hebrew
  // the line starts on the right.
  therapistRow: { marginBottom: 14, paddingRight: 24 },
  tag: { fontSize: 11, borderWidth: 1, borderRadius: 4, paddingHorizontal: 5, alignSelf: 'flex-end' },
  therapist: { fontSize: 15, lineHeight: 22, marginTop: 3 },
  card: { borderWidth: 1, borderRadius: 10, padding: 14, gap: 6 },
  label: { fontSize: 12, fontWeight: '600', letterSpacing: 0.4 },
  body: { fontSize: 15, lineHeight: 23 },
  closedTitle: { fontSize: 22, fontWeight: '600', marginBottom: 2 },
  primary: {
    borderRadius: 8,
    paddingVertical: 15,
    minHeight: HIT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontSize: 16, fontWeight: '600' },
  composer: { borderTopWidth: 1, paddingHorizontal: 12, paddingTop: 12, gap: 8 },
  input: { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 15, minHeight: 64, maxHeight: 140 },
  composerRow: { flexDirection: 'row-reverse', gap: 8 },
  send: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 13,
    minHeight: HIT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { fontSize: 16, fontWeight: '600' },
  endButton: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 13,
    paddingHorizontal: 18,
    minHeight: HIT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endText: { fontSize: 14 },
});
