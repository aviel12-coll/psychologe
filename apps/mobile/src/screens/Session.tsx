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
import { HIT, rtl, rtlCenter, useTheme, spacing, radius, typography } from '../theme';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ChatBubble } from '../components/ChatBubble';
import { Input } from '../components/Input';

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
        <ScrollView contentContainerStyle={[s.page, { paddingBottom: insets.bottom + spacing.xxxl }]}>
          <Text style={[s.closedTitle, rtl, { color: t.fg }]}>
            {state.outcome === 'dropout' ? 'הטיפול נפסק' : 'סוף הקשת'}
          </Text>
          {state.sessionNotes.length > 0 && (
            <Card padding="lg">
              {state.sessionNotes.map((n, i) => (
                <Text key={i} style={[s.body, rtl, { color: t.fg }]}>
                  • {n}
                </Text>
              ))}
            </Card>
          )}
          <Button label="לרשימת המקרים" onPress={onExit} variant="primary" fullWidth />
        </ScrollView>
      </View>
    );
  }

  if (state.phase === 'briefing' || state.phase === 'session_summary') {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <Header name={patientCase.name} onCrisis={onCrisis} onExit={onExit} />
        <ScrollView contentContainerStyle={[s.page, { paddingBottom: insets.bottom + spacing.xxxl }]}>
          {state.sessionNotes.length > 0 && (
            <Card padding="lg">
              <Text style={[s.label, rtl, { color: t.fgTertiary }]}>אחרי הפגישה</Text>
              {state.sessionNotes.map((n, i) => (
                <Text key={i} style={[s.body, rtl, { color: t.fg }]}>
                  • {n}
                </Text>
              ))}
            </Card>
          )}
          <Card padding="lg">
            <Text style={[s.label, rtl, { color: t.fgTertiary }]}>תדרוך</Text>
            <Text style={[s.body, rtl, { color: t.fg }]}>{plan?.briefing}</Text>
          </Card>
          <Button
            label={isAssessment(patientCase) ? 'להתחיל' : `פגישה ${state.sessionIndex + 1}`}
            onPress={() => dispatch({ type: 'START_SESSION' })}
            variant="primary"
            fullWidth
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
      <Header name={patientCase.name} onCrisis={onCrisis} onExit={onExit} />

      <View style={[s.signals, { borderColor: t.border, backgroundColor: t.bgElevated }]}>
        {readSignals(state, patientCase.voice).map((sig, i) => (
          <Text key={i} style={[s.signal, rtl, { color: t.fgSecondary }]}>
            {sig.text}
          </Text>
        ))}
        <Text style={[s.turns, rtl, { color: t.fgTertiary }]}>נותרו {state.turnsRemaining} פניות</Text>
      </View>

      <ScrollView
        ref={scroller}
        style={s.transcript}
        contentContainerStyle={{ padding: spacing.base, paddingBottom: spacing.sm }}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: true })}
        onLayout={() => scroller.current?.scrollToEnd({ animated: false })}
      >
        {state.transcript.map((entry, i) => (
          <ChatBubble
            key={i}
            who={entry.who}
            tag={entry.who === 'therapist' ? techniqueLabel(entry.technique) : undefined}
          >
            {entry.text}
          </ChatBubble>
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
    <View
      style={[
        s.header,
        {
          borderColor: t.border,
          backgroundColor: t.bgElevated,
          paddingTop: insets.top + spacing.sm,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="יציאה לרשימת המקרים"
        onPress={onExit}
        hitSlop={spacing.sm}
        style={({ pressed }) => [
          s.headerTap,
          { backgroundColor: pressed ? t.ripple : 'transparent' },
        ]}
      >
        <Text style={[s.headerAction, rtl, { color: t.fgSecondary }]}>→ יציאה</Text>
      </Pressable>
      <Text style={[s.headerName, rtlCenter, { color: t.fg }]}>{name}</Text>
      <HelpButton onPress={onCrisis} />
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
        {
          borderColor: t.border,
          backgroundColor: t.bgElevated,
          paddingBottom: spacing.md + bottomInset,
        },
      ]}
    >
      <Input
        value={text}
        onChangeText={setText}
        editable={!busy}
        multiline
        accessibilityLabel="מה אתה אומר?"
        placeholder="מה אתה אומר?"
      />
      <View style={s.composerRow}>
        <View style={{ flex: 1 }}>
          <Button
            label={busy ? '' : 'לומר'}
            onPress={() => void send()}
            variant="primary"
            disabled={busy || text.trim() === ''}
            loading={busy}
            fullWidth
          />
        </View>
        {canEnd && (
          <Button
            label="לסיים"
            onPress={() => dispatch({ type: 'END_SESSION' })}
            variant="ghost"
            size="md"
          />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: {
    padding: spacing.base,
    gap: spacing.base,
  },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  headerTap: {
    minHeight: HIT,
    minWidth: HIT,
    justifyContent: 'center',
    alignItems: 'flex-end',
    borderRadius: radius.sm,
  },
  headerAction: {
    ...typography.callout,
  },
  headerName: {
    ...typography.headline,
    flexShrink: 1,
    paddingHorizontal: spacing.sm,
  },
  signals: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    gap: spacing.xs,
  },
  signal: {
    ...typography.footnote,
  },
  turns: {
    ...typography.caption,
    marginTop: spacing.xs,
  },
  transcript: {
    flex: 1,
  },
  label: {
    ...typography.label,
  },
  body: {
    ...typography.body,
  },
  closedTitle: {
    ...typography.title2,
    marginBottom: spacing.xs,
  },
  composer: {
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  composerRow: {
    flexDirection: 'row-reverse',
    gap: spacing.sm,
    alignItems: 'center',
  },
});
