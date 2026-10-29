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
import { Body, Button, Card, Meta, Micro, Read, Title } from '../components/ui';
import { HIT, border, radius, rtl, space, type, useTheme } from '../theme';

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
        <ScrollView
          contentContainerStyle={[s.page, { paddingBottom: insets.bottom + space.huge }]}
        >
          <Title>{state.outcome === 'dropout' ? 'הטיפול נפסק' : 'סוף הקשת'}</Title>
          <Notes notes={state.sessionNotes} />
          <Button label="לרשימת המקרים" onPress={onExit} style={{ marginTop: space.lg }} />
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
        <ScrollView
          contentContainerStyle={[s.page, { paddingBottom: insets.bottom + space.huge }]}
        >
          <Notes notes={state.sessionNotes} label="אחרי הפגישה" />
          <Card style={{ marginTop: space.md }}>
            <Meta>תדרוך</Meta>
            <Body>{plan?.briefing}</Body>
          </Card>
          <Button
            label={isAssessment(patientCase) ? 'להתחיל' : `פגישה ${state.sessionIndex + 1}`}
            onPress={() => dispatch({ type: 'START_SESSION' })}
            style={{ marginTop: space.xl }}
          />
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
      <Header
        name={patientCase.name}
        turnsRemaining={state.turnsRemaining}
        onCrisis={onCrisis}
        onExit={onExit}
      />

      <Observation state={state} voice={patientCase.voice} />

      <ScrollView
        ref={scroller}
        style={s.transcript}
        contentContainerStyle={s.transcriptInner}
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

function Notes({ notes, label }: { notes: string[]; label?: string }) {
  if (notes.length === 0) return null;
  return (
    <Card style={{ marginTop: space.md }}>
      {label && <Meta>{label}</Meta>}
      {notes.map((n, i) => (
        <Body key={i}>{n}</Body>
      ))}
    </Card>
  );
}

function Header({
  name,
  turnsRemaining,
  onCrisis,
  onExit,
}: {
  name: string;
  turnsRemaining?: number;
  onCrisis: () => void;
  onExit: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    // row-reverse: first child sits on the right, where "back" belongs in an
    // RTL layout. The arrow points right for the same reason.
    <View style={[s.header, { borderColor: t.line, paddingTop: insets.top + space.sm }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="יציאה לרשימת המקרים"
        onPress={onExit}
        hitSlop={8}
        style={s.headerTap}
      >
        <Meta>→ יציאה</Meta>
      </Pressable>
      <View style={s.headerTitle}>
        <Text style={[type.heading, { color: t.fg, textAlign: 'center' }]} numberOfLines={1}>
          {name}
        </Text>
        {/* The counter is a rule of the game, not something in the room, so
            it belongs up here with the other status and not in the
            observation below. */}
        {turnsRemaining !== undefined && (
          <Micro center>נותרו {turnsRemaining} פניות</Micro>
        )}
      </View>
      {/* Reachable from inside the session, not only from a menu. */}
      <HelpButton onPress={onCrisis} />
    </View>
  );
}

/**
 * What you see when you look at them.
 *
 * Set into the page rather than boxed on top of it, with no heading and no
 * border, because it is not a readout — it is the room, and the room is
 * behind the conversation. A bordered panel labelled "signals" would turn an
 * observation into an instrument, which is the one thing the game must not
 * hand the player.
 */
function Observation({ state, voice }: { state: GameState; voice: PatientCase['voice'] }) {
  const t = useTheme();
  const signals = readSignals(state, voice);
  if (signals.length === 0) return null;
  return (
    <View style={[s.observation, { backgroundColor: t.sunken, borderColor: t.line }]}>
      {signals.map((sig, i) => (
        <Text key={i} style={[type.callout, { color: t.muted }]}>
          {sig.text}
        </Text>
      ))}
    </View>
  );
}

function Line({ entry }: { entry: GameState['transcript'][number] }) {
  const t = useTheme();

  if (entry.who === 'narration') {
    // No italic: iOS has no italic Hebrew and synthesises a slant that reads
    // as a fault. Smaller, quieter and held off both margins instead.
    return (
      <View style={s.narration}>
        <Text style={[type.callout, { color: t.muted }]}>{entry.text}</Text>
      </View>
    );
  }

  if (entry.who === 'therapist') {
    return (
      // A rule down the start edge — the right, in Hebrew — marks the whole
      // block as the player's own turn, which is what makes the alternation
      // readable at a glance without turning the transcript into chat
      // bubbles. It is the one place in the session the accent appears.
      <View style={[s.therapistRow, { borderRightColor: t.accent }]}>
        <Text style={[type.body, rtl, { color: t.fgQuiet }]}>{entry.text}</Text>
        {/* Metadata about the turn, so it sits after it and stays small. */}
        <Micro style={{ marginTop: space.xs }}>{techniqueLabel(entry.technique)}</Micro>
      </View>
    );
  }

  return (
    <View style={s.patientRow}>
      <Read>{entry.text}</Read>
    </View>
  );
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
  const [focused, setFocused] = useState(false);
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

  const empty = text.trim() === '';

  return (
    <View
      style={[
        s.composer,
        { borderColor: t.line, backgroundColor: t.bg, paddingBottom: space.md + bottomInset },
      ]}
    >
      <TextInput
        value={text}
        onChangeText={setText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={!busy}
        multiline
        accessibilityLabel="מה אתה אומר?"
        placeholder="מה אתה אומר?"
        placeholderTextColor={t.faint}
        style={[
          s.input,
          type.body,
          rtl,
          {
            color: t.fg,
            // Focus is the one moment the field is the player's, so it is
            // marked the same way their lines are.
            borderColor: focused ? t.accent : t.line,
            backgroundColor: t.surface,
          },
        ]}
      />
      <View style={s.composerRow}>
        <Button
          label="לומר"
          onPress={() => void send()}
          disabled={busy || empty}
          style={{ flex: 1 }}
        >
          {busy ? <ActivityIndicator color={t.bg} /> : undefined}
        </Button>
        {canEnd && (
          <Button
            label="לסיים"
            variant="outline"
            tone="muted"
            onPress={() => dispatch({ type: 'END_SESSION' })}
          />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { paddingHorizontal: space.gutter, paddingTop: space.md },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.gutter,
    paddingBottom: space.sm,
    borderBottomWidth: border.hair,
    gap: space.sm,
  },
  headerTap: { minHeight: HIT, minWidth: HIT, justifyContent: 'center', alignItems: 'flex-end' },
  headerTitle: { flexShrink: 1, flexGrow: 1, gap: 1 },
  observation: {
    paddingHorizontal: space.gutter,
    paddingVertical: space.md,
    borderBottomWidth: border.hair,
    gap: space.xs,
  },
  transcript: { flex: 1 },
  transcriptInner: { paddingHorizontal: space.gutter, paddingVertical: space.lg },
  patientRow: { marginBottom: space.xl },
  therapistRow: {
    marginBottom: space.xl,
    borderRightWidth: border.mark,
    paddingRight: space.md,
  },
  narration: { marginBottom: space.xl, paddingHorizontal: space.md },
  composer: {
    borderTopWidth: border.hair,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    gap: space.sm,
  },
  input: {
    borderWidth: border.thin,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    minHeight: 68,
    maxHeight: 150,
  },
  composerRow: { flexDirection: 'row-reverse', gap: space.sm },
});
