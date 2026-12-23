import { useEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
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
import { characterFor } from '@therapy-sim/design';
import {
  apiRephrase,
  appointmentLine,
  availableChoices,
  caseDebrief,
  createClassifier,
  isAssessment,
  lastExchange,
  blindIntake,
  briefingFor,
  postureFor,
  readCaseSignals,
  reviewArc,
  roleForCase,
  startSessionLabel,
  techniqueLabelFor,
} from '@therapy-sim/engine';
import type { Action, GameState, PatientCase, Signal } from '@therapy-sim/engine';
import { HelpButton } from '../components/HelpButton';
import { HIT, rtl, useTheme, spacing } from '../theme';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ArcEnding } from '../components/ArcEnding';
import { Reveal } from '../components/Reveal';
import { Figure } from '../components/Figure';
import { Presence } from '../components/Presence';
import { Turn } from '../components/Turn';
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
  // Whose hour this is. Every sentence this screen prints that belongs to a
  // role rather than to a patient comes through here.
  const role = roleForCase(patientCase);

  /**
   * Which transcript line is still having its wording fitted.
   *
   * It lives here rather than in the composer because the line it describes
   * is in the transcript, and a line that changes under the reader with no
   * warning is the one thing a transcript must not do. See `Turn`.
   */
  const [settling, setSettling] = useState<number | null>(null);

  /**
   * The keyboard shrinks the transcript's viewport without changing its
   * content, so `onContentSizeChange` never fires and the newest line slides
   * out of sight. The ScrollView's own `onLayout` covers it - it fires on the
   * frame change - and this is the belt to that pair of braces, because on
   * iOS the layout settles a beat after `keyboardWillShow`.
   */
  useEffect(() => {
    if (!keyboardOpen) return;
    const id = setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 120);
    return () => clearTimeout(id);
  }, [keyboardOpen]);

  // An arc that ended - dropout or the last session played out. Without this
  // the phase falls through to the live composer on a case that is over.
  if (state.phase === 'case_closed') {
    /*
      The arc's own account, for a case with no authored feedback of its
      own; `caseDebrief` answers for exactly the cases that have one, and
      the two endings are mutually exclusive rather than stacked. Before
      this the phone showed the last hour's notes under a hardcoded heading,
      so a run that was walked out of said הטיפול נפסק and never said after
      which hour, or why.
    */
    const arcEnding = caseDebrief(state, patientCase) ? null : reviewArc(state, patientCase);
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <Header patientCase={patientCase} state={state} onCrisis={onCrisis} onExit={onExit} />
        <ScrollView contentContainerStyle={[s.page, { paddingBottom: insets.bottom + spacing.xxxl }]}>
          {/* The role's heading, in the patient's gender: a man who stops
              coming and a woman who stops coming are two sentences. */}
          <Text style={[t.type.title2, s.closedTitle, rtl, { color: t.fg }]}>
            {state.outcome === 'dropout'
              ? role.dropoutTitle[patientCase.voice ?? 'm']
              : role.completedTitle}
          </Text>
          {arcEnding ? (
            <ArcEnding review={arcEnding} sessionNoun={role.sessionNoun} />
          ) : (
            state.sessionNotes.length > 0 && (
              <Card padding="lg">
                {state.sessionNotes.map((n, i) => (
                  <Text key={i} style={[t.type.body, rtl, { color: t.fg }]}>
                    • {n}
                  </Text>
                ))}
              </Card>
            )
          )}
          <Reveal state={state} patientCase={patientCase} />
          <Button label={role.backToList} onPress={onExit} variant="primary" fullWidth />
        </ScrollView>
      </View>
    );
  }

  const briefing = briefingFor(state, patientCase);
  const intake = blindIntake(patientCase);
  const doorwayFigure = characterFor(patientCase.id);

  if (state.phase === 'briefing' || state.phase === 'session_summary') {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <Header patientCase={patientCase} state={state} onCrisis={onCrisis} onExit={onExit} />
        <ScrollView contentContainerStyle={[s.page, { paddingBottom: insets.bottom + spacing.xxxl }]}>
          {state.sessionNotes.length > 0 && (
            <Card padding="lg">
              <Text style={[t.type.label, rtl, { color: t.muted }]}>אחרי הפגישה</Text>
              {state.sessionNotes.map((n, i) => (
                <Text key={i} style={[t.type.body, rtl, { color: t.fg }]}>
                  • {n}
                </Text>
              ))}
            </Card>
          )}
          {/*
            The doorway on the way in, the briefing on every session after.
            `briefingFor` returns null exactly when this is the first time
            you have walked in on a blind run, and null means draw nothing:
            no label, no empty card, no "null".
          */}
          {briefing === null ? (
            <Card padding="lg">
              <View style={s.doorway}>
                {doorwayFigure && (
                  <Figure
                    character={doorwayFigure}
                    posture={postureFor(patientCase.initialVitals)}
                    size={132}
                  />
                )}
                <Text style={[t.type.body, rtl, { color: t.fg, textAlign: 'center' }]}>
                  {intake.referral}
                </Text>
                {/* The appointment line comes from the engine, like every
                    other sentence on this screen. It was written out here and
                    again in the web app, which is exactly the drift
                    `content/roles.ts` was created to stop: two builds that
                    agree today and disagree the first time somebody rewords
                    one of them. */}
                <Text style={[t.type.footnote, rtl, { color: t.muted, textAlign: 'center' }]}>
                  {appointmentLine(patientCase, role)}
                </Text>
              </View>
            </Card>
          ) : (
            <Card padding="lg">
              <Text style={[t.type.label, rtl, { color: t.muted }]}>תדרוך</Text>
              <Text style={[t.type.body, rtl, { color: t.fg }]}>{briefing}</Text>
            </Card>
          )}
          <Button
            label={startSessionLabel(role, state.sessionIndex, isAssessment(patientCase))}
            onPress={() => dispatch({ type: 'START_SESSION' })}
            variant="primary"
            fullWidth
          />
        </ScrollView>
      </View>
    );
  }

  const signals = orderByChannel(readCaseSignals(state, patientCase));
  const drawn = characterFor(patientCase.id);

  return (
    // The view starts at the top of the window, so the keyboard's overlap is
    // the whole of what has to be given up and the offset is zero.
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      <Header patientCase={patientCase} state={state} onCrisis={onCrisis} onExit={onExit} />

      {signals.length > 0 && (
        <View
          style={[s.signals, { backgroundColor: t.sunken }]}
          // Read as one observation rather than as a list of readings. The
          // figure adds nothing here: it draws the posture line, which is
          // already in this label, and a screen reader saying it twice is
          // worse than a screen reader not seeing a picture.
          accessibilityRole="text"
          accessibilityLabel={signals.map((sig) => sig.text).join(' ')}
        >
          {/*
            The figure sits inside the band and not above it, because it is
            not an illustration of the room, it is one of the observations.
            It draws the posture line; the rest of the list is voice and
            content, which a body cannot show.
          */}
          <View style={s.seen}>
            {drawn && <Figure character={drawn} posture={postureFor(state.vitals)} size={92} />}
            <View style={s.seenLines}>
              {signals.map((sig, i) => (
                <Text key={i} style={[t.type.footnote, rtl, { color: t.muted }]}>
                  {sig.text}
                </Text>
              ))}
            </View>
          </View>
        </View>
      )}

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
          <Turn
            key={i}
            who={entry.who}
            tag={
              entry.who === 'therapist' && entry.technique !== null
                ? techniqueLabelFor(entry.technique, patientCase)
                : undefined
            }
            settling={i === settling}
          >
            {entry.text}
          </Turn>
        ))}
      </ScrollView>

      <Composer
        patientCase={patientCase}
        state={state}
        dispatch={dispatch}
        canEnd={!isAssessment(patientCase)}
        onSettling={setSettling}
        // The home indicator only needs clearing when the keyboard is not
        // already covering it.
        bottomInset={keyboardOpen ? 0 : insets.bottom}
      />
    </KeyboardAvoidingView>
  );
}

/**
 * The observations, in a fixed order rather than in whichever order the
 * bands happened to match.
 *
 * `readSignals` filters a table whose rows are grouped by vital, so as the
 * vitals move the lines reshuffle: what you noticed about how he is sitting
 * jumps above or below what you noticed about how he answers, for no reason
 * a player could ever infer. The engine already tags every signal with the
 * channel it came through, so the channels are the order, and they are put
 * in the order a person in the room would actually get them: how he is
 * sitting, how he sounds, what he says, and last the frame around it - the
 * coat still on, the glance at the clock.
 */
const CHANNEL_ORDER: Signal['channel'][] = ['body', 'voice', 'content', 'frame'];

function orderByChannel(signals: Signal[]): Signal[] {
  return [...signals].sort(
    (a, b) => CHANNEL_ORDER.indexOf(a.channel) - CHANNEL_ORDER.indexOf(b.channel),
  );
}

/**
 * The person in the room.
 *
 * It used to be a centred name between two controls, which is a title bar.
 * The name now sits with the same presence mark the case list showed and
 * with the age under it, start-aligned like everything else that is read
 * rather than tapped: the person you chose is the person sitting there.
 *
 * The turn counter moved here, out of the observations. It is a rule of the
 * game and not something happening in the room, and while it sat inside the
 * sunken band it was being read as one more thing you could see about him.
 */
function Header({
  patientCase,
  state,
  onCrisis,
  onExit,
}: {
  patientCase: PatientCase;
  state: GameState;
  onCrisis: () => void;
  onExit: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  const where = isAssessment(patientCase)
    ? 'פגישת הערכה'
    : `פגישה ${state.sessionIndex + 1} מתוך ${patientCase.sessions.length}`;
  const turns = state.phase === 'in_session' ? turnsLine(state.turnsRemaining) : null;

  return (
    <View
      style={[
        s.header,
        { borderColor: t.line, backgroundColor: t.surface, paddingTop: insets.top + spacing.sm },
      ]}
    >
      <View style={s.headerControls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="יציאה לרשימת המקרים"
          onPress={onExit}
          hitSlop={spacing.sm}
          style={({ pressed }) => [
            s.headerTap,
            { borderRadius: t.radius.sm, backgroundColor: pressed ? t.pressed : 'transparent' },
          ]}
        >
          {/* Written with the arrow first so the RTL paragraph puts it at the
              start edge, pointing out of the screen the way back does. */}
          <Text style={[t.type.callout, rtl, { color: t.fgQuiet }]}>→ יציאה</Text>
        </Pressable>
        <HelpButton onPress={onCrisis} />
      </View>

      <View style={s.headerPerson}>
        <Presence name={patientCase.name} size="sm" />
        <View style={s.headerPersonText}>
          <Text style={[t.type.headline, rtl, { color: t.fg }]}>
            {patientCase.name}, {patientCase.age}
          </Text>
          <Text style={[t.type.micro, rtl, { color: t.muted }]}>
            {turns ? `${where} · ${turns}` : where}
          </Text>
        </View>
      </View>
    </View>
  );
}

/** Hebrew counts its nouns, so "נותרו 1 פניות" is not a sentence. */
function turnsLine(left: number): string {
  if (left === 1) return 'נותרה פנייה אחת';
  if (left === 2) return 'נותרו שתי פניות';
  return `נותרו ${left} פניות`;
}

function Composer({
  patientCase,
  state,
  dispatch,
  canEnd,
  bottomInset,
  onSettling,
}: {
  patientCase: PatientCase;
  state: GameState;
  dispatch: (a: Action) => void;
  canEnd: boolean;
  bottomInset: number;
  onSettling: (index: number | null) => void;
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
    // The line is already on screen; held back until its wording is final.
    onSettling(exchange.index);
    void apiRephrase({
      authored: exchange.authored,
      playerLine: exchange.playerLine,
      history: state.transcript.slice(0, exchange.index),
      voice: patientCase.voice,
    })
      .then((fitted) => {
        if (cancelled) return;
        if (fitted !== exchange.authored) {
          dispatch({ type: 'REPHRASE', index: exchange.index, text: fitted });
        }
      })
      .finally(() => {
        if (!cancelled) onSettling(null);
      });

    return () => {
      cancelled = true;
      // Unmounting mid-flight must not leave a line held back for ever.
      onSettling(null);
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
          borderColor: t.line,
          backgroundColor: t.surface,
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
  /* The doorway: centred on the figure, because the figure is the content.
     This screen exists to show you who is sitting there before you speak. */
  doorway: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  page: {
    padding: spacing.base,
    gap: spacing.base,
  },
  header: {
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  headerControls: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerPerson: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerPersonText: {
    flex: 1,
    minWidth: 0,
  },
  headerTap: {
    minHeight: HIT,
    minWidth: HIT,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  /*
   * Set into the page rather than boxed on top of it: it is not a readout,
   * it is the room, and the room sits behind the conversation. A bordered
   * panel with a heading turns an observation into an instrument, so it has
   * neither - the lines are what somebody in the room would notice, and they
   * are set as noticing.
   */
  signals: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  // `row-reverse` rather than `start`/`end`: this app's RTL is done by
  // reversing rows, and the two logical properties do not behave here.
  seen: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing.md,
  },
  seenLines: {
    flex: 1,
    gap: spacing.xs,
  },
  transcript: {
    flex: 1,
  },
  /*
   * The turns are far enough apart to read as turns without any rule or box
   * between them. That space is doing the work a bubble used to do.
   *
   * Grown and bottom-aligned, so a short transcript sits just above the
   * composer instead of being pinned to the top with a hole under it. On the
   * first turn of a session that hole was most of the screen, and an empty
   * room is the opposite of what this screen is for. It also means the view
   * already looks the way `scrollToEnd` is about to make it look.
   */
  transcriptInner: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    padding: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.xl,
  },
  closedTitle: {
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
