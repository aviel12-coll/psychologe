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
import {
  apiRephrase,
  availableChoices,
  createClassifier,
  isAssessment,
  lastExchange,
  MECHANIC_NOTE,
  topicLine,
  meetingOrdinal,
  readPose,
  readSignals,
  briefingFor,
  intakeReveal,
  reviewArc,
  roleOf,
  turnsLine,
  techniqueLabel,
} from '@therapy-sim/engine';
import type { Action, GameState, Case, Lang, Localized, Signal } from '@therapy-sim/engine';
import { HelpButton } from '../components/HelpButton';
import { LanguageChoice } from '../components/LanguageChoice';
import { sentenceCase, useWords } from '../lang';
import { HIT, useTheme, spacing } from '../theme';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Figure } from '../components/Figure';
import { Presence } from '../components/Presence';
import { Turn } from '../components/Turn';
import { Input } from '../components/Input';

const classifier = createClassifier();

/*
 * Three lines of wording this screen builds itself, because each one
 * interpolates a number and so cannot be a row in `UI`. The web build has
 * its own copies of the first two; all three would rather live beside
 * `caseCountLine` and `meetingOrdinal` in the engine, which is where the
 * other counted sentences already are.
 *
 * Each takes the role's noun already resolved rather than the case and the
 * language, for two reasons: a teacher's case counts lessons and a
 * supervisor's counts meetings, so the word cannot be baked in; and `t` in
 * every component in this file is the theme, so a module that also imported
 * the engine's `t` would be one careless edit away from resolving a style
 * object as a sentence.
 */

/** "Start session 3", on the button that opens an hour. */
function startLabel(word: string, index: number, lang: Lang): string {
  return lang === 'he' ? `התחל ${word} ${index + 1}` : `Start ${word} ${index + 1}`;
}

/** "Session 2 of 6", under the name in the header. */
function placeInArc(word: string, index: number, total: number, lang: Lang): string {
  const named = sentenceCase(word);
  return lang === 'he'
    ? `${named} ${index + 1} מתוך ${total}`
    : `${named} ${index + 1} of ${total}`;
}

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
  caseFile,
  state,
  dispatch,
  onCrisis,
  onExit,
}: {
  caseFile: Case;
  state: GameState;
  dispatch: (a: Action) => void;
  onCrisis: () => void;
  onExit: () => void;
}) {
  const t = useTheme();
  const { lang, ui, txt, dir } = useWords();
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardOpen();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const plan = caseFile.sessions[state.sessionIndex];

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
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <Header caseFile={caseFile} state={state} onCrisis={onCrisis} onExit={onExit} />
        <ScrollView contentContainerStyle={[s.page, { paddingBottom: insets.bottom + spacing.xxxl }]}>
          <Closing caseFile={caseFile} state={state} />
          <Button label={ui('backToList')} onPress={onExit} variant="primary" fullWidth />
        </ScrollView>
      </View>
    );
  }

  const briefing = briefingFor(state, caseFile);

  if (state.phase === 'briefing' || state.phase === 'session_summary') {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <Header caseFile={caseFile} state={state} onCrisis={onCrisis} onExit={onExit} />
        <ScrollView contentContainerStyle={[s.page, { paddingBottom: insets.bottom + spacing.xxxl }]}>
          {state.sessionNotes.length > 0 && (
            <Card padding="lg">
              <Text style={[t.type.label, dir, { color: t.muted }]}>{ui('afterTheHour')}</Text>
              {state.sessionNotes.map((n, i) => (
                <Text key={i} style={[t.type.body, dir, { color: t.fg }]}>
                  • {txt(n)}
                </Text>
              ))}
            </Card>
          )}
          {/* Withheld on the first hour of a blind run: the briefing
              states the complaint in prose, which is the card arriving a
              screen later. See `intake.ts`. */}
          {briefing !== null && (
            <Card padding="lg">
              <Text style={[t.type.label, dir, { color: t.muted }]}>{ui('briefing')}</Text>
              <Text style={[t.type.body, dir, { color: t.fg }]}>{txt(briefing)}</Text>
            </Card>
          )}
          <Button
            label={
              isAssessment(caseFile)
                ? ui('begin')
                : startLabel(txt(roleOf(caseFile.role).meeting), state.sessionIndex, lang)
            }
            onPress={() => dispatch({ type: 'START_SESSION' })}
            variant="primary"
            fullWidth
          />
        </ScrollView>
      </View>
    );
  }

  // `?? 'm'` for the same reason the engine's own review does it: the
  // observation lines inflect, and a case that does not state a voice has
  // always been read as masculine rather than as a third thing.
  const signals = orderByChannel(readSignals(state, caseFile.voice ?? 'm', lang));
  const counter = turnsLine(state, caseFile, lang);

  return (
    // The view starts at the top of the window, so the keyboard's overlap is
    // the whole of what has to be given up and the offset is zero.
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: t.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      <Header caseFile={caseFile} state={state} onCrisis={onCrisis} onExit={onExit} />

      {/* The figure, and then the same thing in words. It is hidden from
          VoiceOver: the lines below it are the better reading, and they are
          the only ones that know the patient's grammatical gender. */}
      <View style={[s.room, { backgroundColor: t.sunken }]}>
        <Figure pose={readPose(state.vitals)} width={160} />
      </View>

      {signals.length > 0 && (
        <View
          style={[s.signals, { backgroundColor: t.sunken }]}
          // Read as one observation rather than as a list of readings.
          accessibilityRole="text"
          accessibilityLabel={signals.map((sig) => sig.text).join(' ')}
        >
          {signals.map((sig, i) => (
            <Text key={i} style={[t.type.footnote, dir, { color: t.muted }]}>
              {sig.text}
            </Text>
          ))}
          {/* What running out costs. Said on the first hour only; the engine
              decides that, not this screen. */}
          {counter[1] && (
            <Text style={[t.type.micro, dir, { color: t.muted }]}>{counter[1]}</Text>
          )}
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
              entry.who === 'player' && entry.technique !== null
                ? techniqueLabel(entry.technique, lang)
                : undefined
            }
            settling={i === settling}
          >
            {txt(entry.text)}
          </Turn>
        ))}
      </ScrollView>

      <Composer
        caseFile={caseFile}
        state={state}
        dispatch={dispatch}
        canEnd={!isAssessment(caseFile)}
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
 *
 * The language switch is here too, between the way out and the way to help,
 * and it is the one control on this screen that is not about the person in
 * the room. It is here rather than only at the foot of the case list
 * because a player must be able to change language *during* an hour: a
 * switch you can only reach by leaving the session is a switch that costs
 * you the session, which is the one thing this feature was asked not to do.
 * Compact, so two words sit between two controls without becoming a third
 * thing to read.
 */
function Header({
  caseFile,
  state,
  onCrisis,
  onExit,
}: {
  caseFile: Case;
  state: GameState;
  onCrisis: () => void;
  onExit: () => void;
}) {
  const t = useTheme();
  const { lang, ui, txt, dir, row, startEdge } = useWords();
  const insets = useSafeAreaInsets();

  const where = isAssessment(caseFile)
    ? ui('assessmentHour')
    : placeInArc(
        txt(roleOf(caseFile.role).meeting),
        state.sessionIndex,
        caseFile.sessions.length,
        lang,
      );
  /* The engine's sentence, not a local one. This file carried its own
     three-line version that printed a digit from three upwards ("נותרו 6
     פניות"), which is the same convention-instead-of-derivation the design
     registry was built to end. `turnsLine` also says what running out
     costs; that second sentence is too long for the header and is under
     the figure instead. */
  const counter = turnsLine(state, caseFile, lang);
  const turns = state.phase === 'in_session' ? counter[0]?.replace(/\.$/, '') : null;

  return (
    <View
      style={[
        s.header,
        { borderColor: t.line, backgroundColor: t.surface, paddingTop: insets.top + spacing.sm },
      ]}
    >
      <View style={[s.headerControls, row]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={ui('exitToList')}
          onPress={onExit}
          hitSlop={spacing.sm}
          style={({ pressed }) => [
            s.headerTap,
            startEdge,
            { borderRadius: t.radius.sm, backgroundColor: pressed ? t.pressed : 'transparent' },
          ]}
        >
          {/* The arrow is written into the string, so which way it points is
              `UI.exitShort`'s decision and not this screen's. */}
          <Text style={[t.type.callout, dir, { color: t.fgQuiet }]}>{ui('exitShort')}</Text>
        </Pressable>
        <LanguageChoice compact />
        <HelpButton onPress={onCrisis} />
      </View>

      <View style={[s.headerPerson, row]}>
        <Presence name={txt(caseFile.name)} size="sm" />
        <View style={s.headerPersonText}>
          <Text style={[t.type.headline, dir, { color: t.fg }]}>
            {txt(caseFile.name)}, {caseFile.age}
          </Text>
          <Text style={[t.type.micro, dir, { color: t.muted }]}>
            {turns ? `${where} · ${turns}` : where}
          </Text>
        </View>
      </View>
    </View>
  );
}

/**
 * The arc's ending, and who it was.
 *
 * The phone half of `Closing` and `Reveal` in `apps/web/src/ui/App.tsx`.
 * Everything on it comes from `reviewArc`, so the two apps cannot tell the
 * player different things about the same run, and the account is tested
 * against a run rather than against a screenshot.
 *
 * It used to be this session's notes under a heading, which is the last
 * hour and not the arc: six sessions held together read the same three
 * lines as one.
 */
function Closing({ caseFile, state }: { caseFile: Case; state: GameState }) {
  const t = useTheme();
  const { lang, ui, txt, dir } = useWords();
  const review = reviewArc(state, caseFile, lang);
  const held = state.blind ? intakeReveal(caseFile) : null;

  return (
    <>
      <Text style={[t.type.title2, s.closedTitle, dir, { color: t.fg }]}>
        {ui(state.outcome === 'dropout' ? 'howItEnded' : 'endOfArc')}
      </Text>

      {review ? (
        <>
          <Card padding="lg">
            {review.closing.map((line, i) => (
              <Text key={i} style={[t.type.body, dir, { color: t.fg }]}>
                {line}
              </Text>
            ))}
          </Card>

          <Card padding="lg">
            <Text style={[t.type.label, dir, { color: t.muted }]}>{ui('theHours')}</Text>
            {review.sessions.map((h) => (
              <View key={h.index} style={s.hour}>
                {/* "The third session", from the engine: the ordinal agrees
                    with the role's own noun, which is the kind of thing a
                    screen interpolating a digit gets wrong in one language
                    and never notices in the other. */}
                <Text style={[t.type.callout, dir, { color: t.fg }]}>
                  {sentenceCase(meetingOrdinal(roleOf(caseFile.role), h.index, lang))}
                  {h.index === review.turningPoints.opened ? ` · ${ui('openedHere')}` : ''}
                  {h.index === review.turningPoints.cost ? ` · ${ui('brokeHere')}` : ''}
                </Text>
                {h.notes.map((n, i) => (
                  <Text key={i} style={[t.type.footnote, dir, { color: t.muted }]}>
                    {n}
                  </Text>
                ))}
              </View>
            ))}
          </Card>

          {review.tally.length > 0 && (
            <Card padding="lg">
              <Text style={[t.type.label, dir, { color: t.muted }]}>{ui('whatYouDid')}</Text>
              {review.tally.map((move) => (
                <Text key={move.id} style={[t.type.body, dir, { color: t.fg }]}>
                  {move.label} · {move.count}
                </Text>
              ))}
              <Text style={[t.type.micro, dir, { color: t.muted }]}>{txt(MECHANIC_NOTE)}</Text>
            </Card>
          )}
        </>
      ) : (
        state.sessionNotes.length > 0 && (
          <Card padding="lg">
            {state.sessionNotes.map((n, i) => (
              <Text key={i} style={[t.type.body, dir, { color: t.fg }]}>
                • {txt(n)}
              </Text>
            ))}
          </Card>
        )
      )}

      {/* What the run was asking, answered where it can no longer tell the
          player what to look for. */}
      {held && (
        <Card padding="lg">
          <Text style={[t.type.label, dir, { color: t.muted }]}>{ui('whoYouSatWith')}</Text>
          <Text style={[t.type.body, dir, { color: t.fg }]}>{txt(held.presenting)}</Text>
          {/* The ids are English keys the coverage logic matches on, so
              they printed as English on a Hebrew screen. `topicLine` says
              them out loud; the ids stay ids. */}
          <Text style={[t.type.footnote, dir, { color: t.muted }]}>
            {topicLine(held.topics, lang)}
          </Text>
        </Card>
      )}
    </>
  );
}

function Composer({
  caseFile,
  state,
  dispatch,
  canEnd,
  bottomInset,
  onSettling,
}: {
  caseFile: Case;
  state: GameState;
  dispatch: (a: Action) => void;
  canEnd: boolean;
  bottomInset: number;
  onSettling: (index: number | null) => void;
}) {
  const t = useTheme();
  const { lang, ui, txt, row } = useWords();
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
    // Resolved before it is sent, which is also how the rewrite comes back
    // in the right language: the server is handed the authored line as the
    // player is reading it, and answers in kind. There is no `lang` on this
    // call to forget to pass.
    const authored = txt(exchange.authored);
    void apiRephrase({
      authored,
      playerLine: txt(exchange.playerLine),
      history: state.transcript.slice(0, exchange.index),
      voice: caseFile.voice,
      // The server refuses a rewrite with no language, and rightly: a
      // rewrite that came back in the other language would be worse than no
      // rewrite at all, which is what a failure here falls back to.
      lang,
      // Which room it is, so the server names the two speakers the way this
      // role names them.
      role: caseFile.role,
    })
      .then((fitted) => {
        if (cancelled) return;
        if (fitted !== authored) {
          dispatch({ type: 'REPHRASE', index: exchange.index, text: fitted, lang });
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
      const last = lastExchange(state);
      const classification = await classifier.classify({
        text: said,
        choices: availableChoices(state, caseFile),
        lastPatientLine: last ? txt(last.authored) : undefined,
        // The offline classifier scores what was typed against the authored
        // buttons, so it has to be told which vocabulary to expect. A hint
        // and not a gate: `local.ts` reads both languages' safety words
        // whatever this says.
        lang,
        // The role decides which techniques the moves can be, so the remote
        // classifier is told it rather than being left to infer it from the
        // text it was sent.
        role: caseFile.role,
      });
      setText('');
      dispatch({ type: 'SAY', text: said, classification });
    } finally {
      setBusy(false);
    }
  }

  /*
   * The prompt in the box, which Hebrew inflects and English does not.
   *
   * This file used to sidestep the problem with a genderless phrasing ("מה
   * אתה אומר?"), and the web app inflects. Inflecting is the better of the
   * two: addressing a patient by the right gender is the kind of detail
   * that decides whether the scene reads as a conversation, the engine
   * already carries `voice`, and the signals panel above already uses it.
   * So the phone takes the web's version, which is the point of one table.
   */
  const prompt =
    lang === 'en' ? ui('sayPrompt') : ui(caseFile.voice === 'f' ? 'sayPromptF' : 'sayPromptM');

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
        accessibilityLabel={prompt}
        placeholder={prompt}
      />
      <View style={[s.composerRow, row]}>
        <View style={{ flex: 1 }}>
          <Button
            label={busy ? '' : ui('say')}
            onPress={() => void send()}
            variant="primary"
            disabled={busy || text.trim() === ''}
            loading={busy}
            fullWidth
          />
        </View>
        {canEnd && (
          <Button
            label={ui('finish')}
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
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  /* Neither of these carries a `flexDirection`: both come from
     `useWords().row`. The way out is at the edge the reader's line starts
     at and help is at the other one, in both languages. */
  headerControls: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerPerson: {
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
    /* The edge comes from `startEdge`, so the label sits at the right of its
       44pt box in Hebrew and at the left of it in English. */
  },
  /*
   * Set into the page rather than boxed on top of it: it is not a readout,
   * it is the room, and the room sits behind the conversation. A bordered
   * panel with a heading turns an observation into an instrument, so it has
   * neither - the lines are what somebody in the room would notice, and they
   * are set as noticing.
   */
  hour: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  room: {
    alignItems: 'center',
    paddingTop: spacing.md,
  },
  signals: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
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
    /* `flexDirection` from `useWords().row`: the primary action leads and
       the quiet one follows, from whichever edge the reader starts at. */
    gap: spacing.sm,
    alignItems: 'center',
  },
});
