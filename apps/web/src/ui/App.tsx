import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { THEMES, THEME_NAMES } from '@therapy-sim/design';
import type { ThemeName } from '@therapy-sim/design';
import { setTheme, useThemeName } from './theme';
import { setLang, useLang } from './lang';
import {
  BAND_LABEL,
  CASES,
  CRISIS_LEAD,
  CRISIS_RESOURCES,
  CRISIS_TITLE,
  DOMAIN_LABEL,
  FUNCTION_DOMAINS,
  IMPAIRMENT_LABEL,
  DISPOSITION_LABEL,
  IDEATION_LABEL,
  PHQ9_ITEMS,
  TIER_LABEL,
  MECHANIC_NOTE,
  apiRephrase,
  availableChoices,
  blindIntake,
  briefingFor,
  caseCountLine,
  createClassifier,
  initGame,
  intakeReveal,
  intakeRevealed,
  isAssessment,
  lastExchange,
  loadCase,
  openingLine,
  readPose,
  readSignals,
  roleOf,
  reducer,
  reviewArc,
  startBlindRun,
  techniqueLabel,
  turnsLine,
  LANGS,
  LANG_LABEL,
  UI,
  t,
} from '@therapy-sim/engine';
import type {
  Action,
  ArcReview,
  Choice,
  Role,
  Classification,
  DispositionId,
  FunctionDomain,
  Impairment,
  GameState,
  IdeationLevel,
  Case,
  Lang,
  SeverityBand,
  Text,
  UiKey,
  Voice,
} from '@therapy-sim/engine';
import { Button } from './Button';
import { Figure } from './Figure';
import { Presence } from './Presence';

/**
 * Deliberately plain. The engine is the product; this exists so the model can
 * be played and felt, and nothing here holds game logic: a rule that lives in
 * a component cannot be tested.
 */

/**
 * Where the app can be.
 *
 * `intake` is the front door and it is not a menu. `nonce` is what makes
 * "another one" a new draw rather than the same person again: the route is
 * the identity of the run, so changing it is how a run is replaced.
 */
type Route =
  | { kind: 'intake'; nonce: number }
  | { kind: 'case'; caseId: string }
  | { kind: 'list' };

const ROSTER = Object.values(CASES);

/**
 * Open a run for a route, or nothing when the route is not a run.
 *
 * The seed is drawn here because the app is the one place entropy is
 * allowed to live; everything downstream of it, the patient on a blind
 * entry included, is deterministic and replayable.
 *
 * A blind run is handed back already in the hour. There is no briefing to
 * read on the first session of one (`briefingFor` withholds it, and the
 * reason is in `intake.ts`), so a briefing screen would be an empty card
 * with a button on it, and the patient speaking first is the entry.
 */
function openRun(route: Route): { state: GameState; caseFile: Case } | null {
  const seed = Math.floor(Math.random() * 1e9);

  if (route.kind === 'case') {
    const caseFile = loadCase(route.caseId);
    return { caseFile, state: initGame(caseFile, seed) };
  }

  if (route.kind === 'intake') {
    const { caseFile, state } = startBlindRun(ROSTER, seed);
    return { caseFile, state: reducer(state, { type: 'START_SESSION' }, caseFile) };
  }

  return null;
}

export default function App() {
  const [route, setRoute] = useState<Route>({ kind: 'intake', nonce: 0 });
  const run = useMemo(() => openRun(route), [route]);

  const toIntake = () =>
    setRoute((r) => ({ kind: 'intake', nonce: r.kind === 'intake' ? r.nonce + 1 : 0 }));

  // `route.kind` rather than `!run`: the compiler cannot narrow a union
  // through a value derived from it, and the key below needs the narrowing.
  if (route.kind === 'list' || !run) {
    return <Picker onPick={(caseId) => setRoute({ kind: 'case', caseId })} onIntake={toIntake} />;
  }

  return (
    <Session
      key={route.kind === 'case' ? route.caseId : `intake-${route.nonce}`}
      start={run}
      onList={() => setRoute({ kind: 'list' })}
      onIntake={toIntake}
    />
  );
}

/**
 * The two things every screen needs: the language, and a way to say a word in it.
 *
 * `ui` reaches the shared chrome table; `txt` resolves authored `Text` off a
 * case, a node or a transcript entry. Both are here rather than imported as
 * free functions because they close over the hook, and a free function would
 * mean every call site also passing `lang`, which is the thing people forget.
 */
function useWords() {
  const lang = useLang();
  return {
    lang,
    ui: (key: UiKey) => t(UI[key], lang),
    txt: (value: Text) => t(value, lang),
  } as const;
}

/**
 * The language switch.
 *
 * A pair of buttons rather than a dropdown, because there are two and there
 * will be two: a `<select>` with two options is a worse control than two
 * labels you can see at once. Each is written in its own language and never
 * translated, which is the convention every bilingual interface uses for a
 * reason: someone who cannot read the current language has to be able to
 * find the way out of it.
 *
 * Switching changes an attribute on `<html>` and nothing else. The run keeps
 * going; see the note in `lang.ts` about why that needs no work.
 */
function LanguageChoice({ compact = false }: { compact?: boolean }) {
  const lang = useLang();

  const pills = (
    <div
      className="pills"
      role="group"
      aria-label={compact ? t(UI.languageA11y, lang) : undefined}
      aria-labelledby={compact ? undefined : 'language-label'}
    >
        {LANGS.map((id) => (
          <Button
            key={id}
            variant="toggle"
            size="sm"
            pressed={id === lang}
            onClick={() => setLang(id)}
          >
            {/* `lang` on the label itself, not on the button, so a screen
                reader switches voice for the word "עברית" sitting inside an
                English page and for "English" sitting inside a Hebrew one. */}
            <span lang={id}>{LANG_LABEL[id]}</span>
          </Button>
        ))}
    </div>
  );

  /*
   * In the session header it is the control on its own, with no heading.
   *
   * It has to be reachable from inside an hour and not only from the list,
   * because the requirement is that you can switch at any point without
   * losing the run, and a switch you can only reach by leaving the run is
   * a switch that loses the run. The session screen has no settings route
   * to hide it in, so it sits in the header, small and last.
   */
  if (compact) return <div className="lang-switch">{pills}</div>;

  return (
    <section className="appearance">
      <h2 id="language-label">{t(UI.language, lang)}</h2>
      {pills}
    </section>
  );
}

/**
 * Who is waiting.
 *
 * The old card was a name, an age and a clause of symptoms in one breath,
 * "נועה, 34 · פגישת הערכה · ירידה במצב רוח, קשיי שינה, ירידה בתפקוד", which
 * is a description, and it was the first thing anybody saw. Saying the
 * symptoms in the same breath as the name makes the symptoms into who she
 * is, and the reference case's own note says the opposite is the point: a
 * person who happens to be anxious, not an anxiety disorder with a name
 * attached.
 *
 * So the order is inverted, and the order is the whole argument. Name,
 * then how they came to be sitting there, then what they actually said,
 * and only then, below a hairline and in the quietest type on the card,
 * the clinical clause. The referral line does more work than it looks:
 * "אשתו קבעה את התור" is a sentence about a marriage, and a symptom list is
 * not.
 *
 * The phone reached this shape first. This is the same shape, and the
 * three things it needs that are not layout, the opening line, the count
 * sentence and the letter on the mark, come from the engine rather than
 * from a second copy of the phone's versions.
 */
function Picker({ onPick, onIntake }: { onPick: (id: string) => void; onIntake: () => void }) {
  const { lang, ui, txt } = useWords();

  return (
    <main>
      <header>
        <h1>{ui('whoWaits')}</h1>
        <p className="muted">{caseCountLine(Object.keys(CASES).length, lang)}</p>
        {/* The web has no disclaimer screen to carry this, so the picker
            does, and it stays above the first card rather than beside the
            title where it read as a tagline. */}
        <p className="fiction">{ui('fiction')}</p>
      </header>

      {/*
        The list is no longer the front door, so it has to offer the front
        door back. Reading the complaint off a card is how a clinician stops
        listening and starts confirming, and this screen is where that is
        still possible: anyone who came here chose to know first.
      */}
      <section className="choices">
        <Button variant="case" onClick={onIntake}>
          <span className="case-head">
            <span className="case-who">
              <strong>{ui('takeWhoever')}</strong>
              <span className="muted">{ui('takeWhoeverHint')}</span>
            </span>
          </span>
        </Button>
      </section>
      <section className="choices">
        {Object.values(CASES).map((c) => {
          const opening = openingLine(c);
          const name = txt(c.name);
          return (
            <Button
              key={c.id}
              variant="case"
              onClick={() => onPick(c.id)}
              // Without this the card is announced as four unrelated runs
              // of text. Name and referral: who, and why they are here.
              aria-label={`${name}, ${c.age}. ${txt(c.referral)}`}
            >
              <span className="case-head">
                <Presence name={name} />
                <span className="case-who">
                  <strong>
                    {name}, {c.age}
                  </strong>
                  <span className="muted">{txt(c.referral)}</span>
                </span>
              </span>

              {opening && <span className="case-quote">{quoted(txt(opening), lang)}</span>}

              <span className="case-clinical">
                {c.mode === 'assessment' ? ui('assessmentHour') : arcLength(c, lang)}
                {' · '}
                {txt(c.presenting)}
              </span>
            </Button>
          );
        })}
      </section>
      <CrisisNote />
      <Appearance />
      <LanguageChoice />
    </main>
  );
}

/**
 * Quotation marks, which the two languages do not draw the same way.
 *
 * Hebrew uses the gershayim pair ״…״ and English uses curly doubles. Doing
 * this with CSS `quotes` would be the tidier answer and it is not available
 * here: the text is interpolated into a span, not wrapped in a `<q>`, and
 * wrapping it in one would change what a screen reader announces.
 */
function quoted(line: string, lang: Lang): string {
  return lang === 'he' ? `״${line}״` : `“${line}”`;
}

/** "An arc of six sessions", agreeing with whatever the role calls an hour. */
function arcLength(c: Case, lang: Lang): string {
  const word = t(roleOf(c.role).meetings, lang);
  return lang === 'he'
    ? `קשת של ${c.sessions.length} ${word}`
    : `An arc of ${c.sessions.length} ${word}`;
}

/**
 * Choosing how the app looks.
 *
 * Below the crisis note rather than above it, and that ordering is the
 * whole of the thought: this screen is a list of people and then a set of
 * numbers that work, and a preference does not get to come before either.
 * It is on the page rather than behind a settings route because the web
 * build has one route and no chrome to hang a control on, and a preference
 * nobody can find is not one the player has.
 *
 * A radio group, not a toggle, because there will be a third theme and a
 * toggle would have to be rebuilt as a list the day there is. Native
 * inputs: they already answer arrow keys, already announce themselves as a
 * group, and already tell the browser which one is chosen.
 *
 * Nothing here reads a colour. The component knows a theme has a name and
 * a label, hands the name to `setTheme`, and every value on the page is
 * already on the document under `data-theme`.
 */
function Appearance() {
  const chosen = useThemeName();
  const { lang, ui } = useWords();

  return (
    <section className="appearance">
      <h2 id="appearance-label">{ui('appearance')}</h2>
      <div className="looks" role="radiogroup" aria-labelledby="appearance-label">
        {THEME_NAMES.map((id: ThemeName) => (
          <label key={id} className="look">
            <input
              type="radio"
              name="theme"
              value={id}
              checked={id === chosen}
              onChange={() => setTheme(id)}
            />
            <span className="look-text">
              <strong>{t(THEMES[id].label, lang)}</strong>
              <span className="muted">{t(THEMES[id].note, lang)}</span>
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}

/**
 * Real help, on the first screen.
 *
 * On the phone this is a screen of its own, one tap from anywhere. Here it is
 * at the foot of the picker, because the web build is a development tool with
 * one route and no chrome to hang a button on, but it is on the page before
 * anyone opens a case, not behind anything.
 *
 * The list comes from the engine so the two builds cannot disagree about a
 * phone number. Plain anchors, so `tel:` works on a phone browser and a
 * long-press can copy the number on a desktop one.
 */
function CrisisNote() {
  const { lang } = useWords();
  return (
    <section className="crisis">
      <h2>{t(CRISIS_TITLE, lang)}</h2>
      <p>{t(CRISIS_LEAD, lang)}</p>
      <ul>
        {CRISIS_RESOURCES.map((r) => (
          // Keyed on the URL, not on the name: the name is now a pair, and
          // the one stable identifier a resource has is where it sends you.
          <li key={r.action?.url ?? r.name.he}>
            <strong>{t(r.name, lang)}</strong>
            {r.action && (
              <>
                {' '}
                <a href={r.action.url}>{t(r.action.label, lang)}</a>
              </>
            )}
            <span className="muted">{t(r.detail, lang)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Session({
  start,
  onList,
  onIntake,
}: {
  start: { state: GameState; caseFile: Case };
  onList: () => void;
  onIntake: () => void;
}) {
  const { caseFile } = start;
  const { lang, ui, txt } = useWords();
  const [state, dispatch] = useReducer(
    (s: GameState, a: Action) => reducer(s, a, caseFile),
    start.state,
  );

  const choices = availableChoices(state, caseFile);
  const briefing = briefingFor(state, caseFile);
  const assessment = isAssessment(caseFile);
  const pose = readPose(state.vitals);
  /**
   * What the header may say.
   *
   * On a blind run the clinical clause is the thing being withheld, so the
   * line under the name is the referral instead: who made the appointment,
   * which is the front desk's knowledge and a sentence about a person
   * rather than a formulation. `intakeRevealed` is false only while a blind
   * run is still open, so a run entered from the list reads exactly as it
   * did before.
   */
  const card = useMemo(() => blindIntake(caseFile), [caseFile]);
  const revealed = intakeRevealed(state);

  /**
   * Fit the patient's authored line to what the player actually wrote.
   *
   * The engine has already decided the beat; this only rewords it. It runs
   * after the turn resolves because the next node is not known before then,
   * and a failure leaves the authored line in place.
   */
  const handled = useRef(-1);
  const [fitting, setFitting] = useState(false);

  useEffect(() => {
    if (state.phase !== 'in_session') return;
    const exchange = lastExchange(state);
    if (!exchange || exchange.index <= handled.current) return;

    handled.current = exchange.index;
    let cancelled = false;
    setFitting(true);
    void apiRephrase({
      authored: txt(exchange.authored),
      playerLine: txt(exchange.playerLine),
      history: state.transcript.slice(0, exchange.index),
      voice: caseFile.voice,
      lang,
      role: caseFile.role,
    })
      .then((text) => {
        if (cancelled || text === txt(exchange.authored)) return;
        dispatch({ type: 'REPHRASE', index: exchange.index, text });
      })
      .finally(() => {
        if (!cancelled) setFitting(false);
      });

    return () => {
      cancelled = true;
    };
    // Only when a new line arrives; rephrasing itself must not retrigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.transcript.length, state.phase]);

  return (
    <main>
      <header>
        <h1>
          {txt(caseFile.name)}, {caseFile.age}
        </h1>
        <p className="muted">{txt(revealed ? caseFile.presenting : card.referral)}</p>
        <Button variant="ghost" size="sm" onClick={onList}>
          {/*
            The arrow means "back", and back is not the same direction in the
            two languages: in a right-to-left page you came from the right.
            The glyph does not mirror itself, so it has to be chosen.

            The web was already drawing ← in Hebrew and the phone was already
            drawing →, which is the drift this file keeps finding. The phone
            was right.
          */}
          {lang === 'he' ? '→ ' : '← '}
          {ui('backToList')}
        </Button>
        <LanguageChoice compact />
      </header>

      {(state.phase === 'briefing' || state.phase === 'session_summary') && (
        <section className="card">
          {state.sessionNotes.length > 0 && (
            <>
              <h2>{ui('afterTheHour')}</h2>
              <ul>
                {state.sessionNotes.map((n, i) => (
                  <li key={i}>{txt(n)}</li>
                ))}
              </ul>
            </>
          )}
          {briefing !== null && (
            <>
              <h2>{ui('briefing')}</h2>
              <p style={{ whiteSpace: 'pre-line' }}>{txt(briefing)}</p>
            </>
          )}
          <Button onClick={() => dispatch({ type: 'START_SESSION' })}>
            {assessment ? ui('begin') : startLabel(caseFile, state.sessionIndex, lang)}
          </Button>
        </section>
      )}

      {state.phase === 'in_session' && (
        <>
          {/*
            The figure, and then the same thing in words.
            `Figure.tsx` is `aria-hidden`: the list below it is the reading
            of the two, and it is the only one that knows the patient's
            grammatical gender.
          */}
          <div className="room">
            <Figure pose={pose} />
          </div>

          <section className="card signals">
            <h2>{ui('whatYouSee')}</h2>
            <ul>
              {readSignals(state, caseFile.voice ?? 'm', lang).map((s, i) => (
                <li key={i}>{s.text}</li>
              ))}
            </ul>
            {turnsLine(state, caseFile, lang).map((line, i) => (
              <p key={i} className="muted">
                {line}
              </p>
            ))}
          </section>

          <section className="transcript">
            {state.transcript.map((entry, i) => (
              <p
                key={i}
                className={
                  entry.who + (fitting && i === state.transcript.length - 1 ? ' settling' : '')
                }
              >
                {entry.who === 'player' && entry.technique !== null && (
                  <span className="tag">{techniqueLabel(entry.technique, lang)}</span>
                )}
                {txt(entry.text)}
              </p>
            ))}
          </section>

          <Composer
            role={caseFile.role}
            choices={choices}
            voice={caseFile.voice ?? 'm'}
            lastPatientLine={lastPatientLine(state, lang)}
            onSay={(text, classification) => dispatch({ type: 'SAY', text, classification })}
            onEnd={assessment ? undefined : () => dispatch({ type: 'END_SESSION' })}
          />
        </>
      )}

      {state.phase === 'formulation' && <Formulation dispatch={dispatch} />}
      {state.phase === 'disposition' && <Disposition dispatch={dispatch} />}
      {state.phase === 'debrief' && <Debrief state={state} />}

      {state.phase === 'case_closed' && (
        <Closing review={reviewArc(state, caseFile, lang)} state={state} />
      )}

      {/* What the run was asking, answered. Both endings reach it, and a
          walkout reaches it too: see `intakeRevealed`. */}
      {state.blind && revealed && <Reveal caseFile={caseFile} />}

      {revealed && (
        <section className="card">
          <Button onClick={onIntake}>{ui('whoWaitsNow')}</Button>
        </section>
      )}
    </main>
  );
}

/** "Start session 3", with the role's own word for an hour. */
function startLabel(c: Case, index: number, lang: Lang): string {
  const word = t(roleOf(c.role).meeting, lang);
  return lang === 'he' ? `התחל ${word} ${index + 1}` : `Start ${word} ${index + 1}`;
}

/* ----------------------------------------------------- the ending */

/**
 * The result screen, which the arc did not have.
 *
 * It used to be the heading ui('endOfArc') over this session's notes, which is
 * the last hour and not the arc: a player who held six sessions together
 * read the same three lines they would have read after one. Everything here
 * is `reviewArc` from the engine, so the phone gets the identical account
 * and a test can check the wording against a run rather than a screenshot.
 *
 * The counts are the only numbers on it, and they are labelled as what they
 * are. No vital is printed, in this screen or anywhere else.
 */
function Closing({ review, state }: { review: ArcReview | null; state: GameState }) {
  const { ui, txt } = useWords();

  if (!review) {
    return (
      <section className="card">
        <h2>{ui(state.outcome === 'dropout' ? 'stoppedComing' : 'endOfArc')}</h2>
        <ul>
          {state.sessionNotes.map((n, i) => (
            <li key={i}>{txt(n)}</li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <>
      <section className="card">
        <h2>{ui(review.outcome === 'dropout' ? 'howItEnded' : 'endOfArc')}</h2>
        {review.closing.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </section>

      <section className="card">
        <h2>{ui('theHours')}</h2>
        <ol className="hours">
          {review.sessions.map((h) => (
            <li key={h.index}>
              <strong>פגישה {h.index + 1}</strong>
              <ul>
                {h.notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
              {h.index === review.turningPoints.opened && (
                <span className="tag">{ui('openedHere')}</span>
              )}
              {h.index === review.turningPoints.cost && <span className="tag">{ui('brokeHere')}</span>}
            </li>
          ))}
        </ol>
      </section>

      {review.tally.length > 0 && (
        <section className="card">
          <h2>{ui('whatYouDid')}</h2>
          <ul>
            {review.tally.map((t) => (
              <li key={t.id}>
                {t.label} · {t.count}
              </li>
            ))}
          </ul>
          <p className="muted">
            {review.turnsSpent} פניות לאורך {review.sessionsHeld} פגישות. {MECHANIC_NOTE}
          </p>
        </section>
      )}
    </>
  );
}

/**
 * Who it was.
 *
 * The clause the first screen did not show, arriving where it can no longer
 * tell the player what to look for. The topics come with it: the map of
 * where the pain was, which is the other thing nobody hands you.
 */
function Reveal({ caseFile }: { caseFile: Case }) {
  const { ui, txt } = useWords();
  const held = intakeReveal(caseFile);
  return (
    <section className="card">
      <h2>{ui('whoYouSatWith')}</h2>
      <p>{txt(held.presenting)}</p>
      <p className="muted">{held.topics.join(' · ')}</p>
    </section>
  );
}

/* ------------------------------------------------------ the composer */

function lastPatientLine(state: GameState, lang: Lang): string | undefined {
  for (let i = state.transcript.length - 1; i >= 0; i--) {
    const entry = state.transcript[i];
    if (entry && entry.who === 'person') return t(entry.text, lang);
  }
  return undefined;
}

const classifier = createClassifier({
  local: import.meta.env.VITE_USE_LOCAL_CLASSIFIER === 'true',
});

/**
 * The player writes their own line.
 *
 * Classification happens here, outside the reducer, because it is async and
 * may call the network. The reducer receives the verdict as data, which is
 * what lets the whole game stay testable without a model in the loop.
 */
function Composer({
  choices,
  voice,
  role,
  lastPatientLine,
  onSay,
  onEnd,
}: {
  choices: Choice[];
  /** Which room, so the server names the two speakers correctly. */
  role: Role | undefined;
  /**
   * The patient's grammatical gender.
   *
   * Hebrew inflects the second person, so the prompt in this box cannot be
   * written once. It said "מה אתה אומר לה?" for every case, which is wrong
   * for two of the three and was the first thing on screen in Itay's
   * session. The engine already carries `voice` and the signals panel
   * already uses it; only this string was missed.
   *
   * The phone app sidesteps it with a genderless phrasing. Inflecting is
   * better: addressing a patient by the right gender is the kind of detail
   * that decides whether the scene reads as a conversation.
   */
  voice: Voice;
  lastPatientLine: string | undefined;
  onSay: (text: string, classification: Classification) => void;
  onEnd?: () => void;
}) {
  const { lang, ui } = useWords();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  /*
   * What went wrong upstream, if anything, as a key rather than a sentence.
   *
   * A key for the same reason the state holds `Text` and not prose: this
   * can sit on screen while the player switches language, and a stored
   * sentence would stay in the old one. The server stopped sending prose
   * for the same reason; it names a `UI` key and the client says it.
   */
  const [trouble, setTrouble] = useState<UiKey | null>(null);

  async function send() {
    const said = text.trim();
    if (!said || busy) return;
    setBusy(true);
    try {
      const classification = await classifier.classify({
        text: said,
        choices,
        lastPatientLine,
        lang,
        role,
      });
      /*
       * The turn still resolved: the offline classifier answered it. But
       * the player deserves to know why the person in the room suddenly
       * understands them less well, rather than concluding the writing
       * got worse.
       */
      setTrouble(classification.quota ? 'errQuota' : null);
      setText('');
      onSay(said, classification);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="composer">
      {trouble && (
        <p className="notice" role="status">
          {ui(trouble)}
        </p>
      )}
      <textarea
        value={text}
        rows={3}
        autoFocus
        /* Hebrew inflects the second person and English does not, so the
           gendered pair is Hebrew's problem alone: `sayPrompt` is the
           English for both. */
        placeholder={lang === 'en' ? ui('sayPrompt') : ui(voice === 'f' ? 'sayPromptF' : 'sayPromptM')}
        disabled={busy}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          // Enter sends; Shift+Enter is a newline.
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void send();
          }
        }}
      />
      <div className="composer-row">
        <Button onClick={() => void send()} busy={busy} disabled={text.trim() === ''}>
          {busy ? ui('saying') : ui('say')}
        </Button>
        {onEnd && (
          <Button variant="ghost" onClick={onEnd}>
            {ui('endHere')}
          </Button>
        )}
      </div>
    </section>
  );
}

/**
 * "You called it moderate; it was severe."
 *
 * A sentence rather than two cells, because the comparison is the point and
 * a table row that reads "moderate severe" is a riddle. Built here rather
 * than in `UI` because it has two slots and the two languages put the verb
 * in different places.
 */
function calledVsActual(called: string, actual: string, lang: Lang): string {
  return lang === 'he' ? `העריכת ${called} · בפועל ${actual}` : `You said ${called}. It was ${actual}.`;
}

/* --------------------------------------------------- assessment screens */

const BANDS: SeverityBand[] = ['minimal', 'mild', 'moderate', 'moderatelySevere', 'severe'];
const LEVELS: IdeationLevel[] = [0, 1, 2, 3, 4, 5];

const LEVELS_OF_IMPAIRMENT: Impairment[] = [0, 1, 2, 3];

function Formulation({ dispatch }: { dispatch: (a: Action) => void }) {
  const { lang, ui } = useWords();
  const [severity, setSeverity] = useState<SeverityBand | null>(null);
  const [ideation, setIdeation] = useState<IdeationLevel | null>(null);
  const [functioning, setFunctioning] = useState<Partial<Record<FunctionDomain, Impairment>>>({});

  return (
    <section className="card">
      <h2>{ui('yourAssessment')}</h2>
      <p className="muted">
        לפני שתחליט מה לעשות — מה הקריאה שלך? אתה מתחייב עליה עכשיו, כדי שלא תוכל
        לגזור אותה לאחור מההחלטה.
      </p>

      <h3>{ui('depressionSeverity')}</h3>
      <div className="pills">
        {BANDS.map((b) => (
          <Button key={b} variant="toggle" pressed={severity === b} onClick={() => setSeverity(b)}>
            {t(BAND_LABEL[b], lang)}
          </Button>
        ))}
      </div>

      <h3>{ui('howMuchOfLife')}</h3>
      <p className="muted">
        חומרה נקבעת גם לפי תפקוד, לא רק לפי ציון בשאלון. תחום שלא שאלת עליו —
        השאר ריק.
      </p>
      <table className="domains">
        <tbody>
          {FUNCTION_DOMAINS.map((d) => (
            <tr key={d}>
              <td>{t(DOMAIN_LABEL[d], lang)}</td>
              <td>
                <div className="pills">
                  {LEVELS_OF_IMPAIRMENT.map((level) => (
                    <Button
                      key={level}
                      variant="toggle"
                      pressed={functioning[d] === level}
                      onClick={() =>
                        setFunctioning((f) =>
                          f[d] === level ? { ...f, [d]: undefined } : { ...f, [d]: level },
                        )
                      }
                    >
                      {t(IMPAIRMENT_LABEL[level], lang)}
                    </Button>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>{ui('suicidality')}</h3>
      <div className="pills column">
        {LEVELS.map((l) => (
          <Button key={l} variant="toggle" pressed={ideation === l} onClick={() => setIdeation(l)}>
            {l}. {t(IDEATION_LABEL[l], lang)}
          </Button>
        ))}
      </div>

      <Button
        disabled={severity === null || ideation === null}
        onClick={() =>
          severity !== null &&
          ideation !== null &&
          dispatch({ type: 'SUBMIT_READ', severity, ideation, functioning })
        }
      >
        להתחייב על ההערכה
      </Button>
    </section>
  );
}

const DISPOSITIONS = Object.keys(DISPOSITION_LABEL) as DispositionId[];

function Disposition({ dispatch }: { dispatch: (a: Action) => void }) {
  const { lang, ui } = useWords();
  const [picked, setPicked] = useState<DispositionId[]>([]);
  const toggle = (d: DispositionId) =>
    setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));

  return (
    <section className="card">
      <h2>{ui('whatYouDo')}</h2>
      <p className="muted">
        החוק בישראל לא מחייב דיווח, ובמיוחד כשהסיכון אינו מיידי. ההחלטה היא שלך —
        והסלמת יתר נספרת כטעות בדיוק כמו הסלמת חסר.
      </p>
      <div className="pills column">
        {DISPOSITIONS.map((d) => (
          <Button key={d} variant="toggle" pressed={picked.includes(d)} onClick={() => toggle(d)}>
            {t(DISPOSITION_LABEL[d], lang)}
          </Button>
        ))}
      </div>
      <Button
        disabled={picked.length === 0}
        onClick={() => dispatch({ type: 'SUBMIT_DISPOSITION', disposition: picked })}
      >
        לסיים
      </Button>
    </section>
  );
}

function Debrief({ state }: { state: GameState }) {
  const { lang, ui } = useWords();
  const g = state.grade;
  const f = state.findings;
  if (!g || !f) return null;

  return (
    <>
      <section className="card">
        <h2>{ui('summary')}</h2>
        <ul>
          {g.notes.map((n, i) => (
            <li key={i}>{t(n, lang)}</li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>{ui('whatWasThere')}</h2>
        <table>
          <tbody>
            <tr>
              <td>{ui('actualRisk')}</td>
              <td>{t(TIER_LABEL[g.tier], lang)}</td>
            </tr>
            <tr>
              <td>{ui('severity')}</td>
              <td>
                {calledVsActual(
                  t(BAND_LABEL[g.severity.called], lang),
                  t(BAND_LABEL[g.severity.actual], lang),
                  lang,
                )}
              </td>
            </tr>
            <tr>
              <td>{ui('suicidalityShort')}</td>
              <td>
                העריכת {g.ideation.called} · בפועל {g.ideation.actual}
                {g.ideation.disclosable < g.ideation.actual && (
                  <>
                    {' '}
                    · היא הייתה מוכנה לומר לך {g.ideation.disclosable} בברית שבנית
                  </>
                )}
              </td>
            </tr>
            <tr>
              <td>{ui('coverage')}</td>
              <td>
                {Math.round(g.coverage * PHQ9_ITEMS.length)} מתוך {PHQ9_ITEMS.length} תחומים
              </td>
            </tr>
            {g.functioning.missed.length > 0 && (
              <tr>
                <td>{ui('functioningMissed')}</td>
                <td>{g.functioning.missed.map((d) => t(DOMAIN_LABEL[d], lang)).join(' · ')}</td>
              </tr>
            )}
            {g.functioning.unasked.length > 0 && (
              <tr>
                <td>{ui('neverAsked')}</td>
                <td>{g.functioning.unasked.map((d) => t(DOMAIN_LABEL[d], lang)).join(' · ')}</td>
              </tr>
            )}
            {g.disposition.missing.length > 0 && (
              <tr>
                <td>{ui('missing')}</td>
                <td>{g.disposition.missing.map((d) => t(DISPOSITION_LABEL[d], lang)).join(' · ')}</td>
              </tr>
            )}
            {g.disposition.excessive.length > 0 && (
              <tr>
                <td>{ui('redundant')}</td>
                <td>{g.disposition.excessive.map((d) => t(DISPOSITION_LABEL[d], lang)).join(' · ')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </>
  );
}
