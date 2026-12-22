import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { THEMES, THEME_NAMES } from '@therapy-sim/design';
import type { ThemeName } from '@therapy-sim/design';
import { setTheme, useThemeName } from './theme';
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
  reducer,
  reviewArc,
  startBlindRun,
  techniqueLabel,
  turnsLine,
} from '@therapy-sim/engine';
import type {
  Action,
  ArcReview,
  Choice,
  Classification,
  DispositionId,
  FunctionDomain,
  Impairment,
  GameState,
  IdeationLevel,
  PatientCase,
  SeverityBand,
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
function openRun(route: Route): { state: GameState; patientCase: PatientCase } | null {
  const seed = Math.floor(Math.random() * 1e9);

  if (route.kind === 'case') {
    const patientCase = loadCase(route.caseId);
    return { patientCase, state: initGame(patientCase, seed) };
  }

  if (route.kind === 'intake') {
    const { patientCase, state } = startBlindRun(ROSTER, seed);
    return { patientCase, state: reducer(state, { type: 'START_SESSION' }, patientCase) };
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
  return (
    <main>
      <header>
        <h1>מי מחכה</h1>
        <p className="muted">{caseCountLine(Object.keys(CASES).length)}</p>
        {/* The web has no disclaimer screen to carry this, so the picker
            does, and it stays above the first card rather than beside the
            title where it read as a tagline. */}
        <p className="fiction">בדיה. לא כלי הדרכה קליני.</p>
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
              <strong>לקחת את מי שמחכה</strong>
              <span className="muted">בלי לדעת מי זה. התיק נפתח בסוף.</span>
            </span>
          </span>
        </Button>
      </section>
      <section className="choices">
        {Object.values(CASES).map((c) => {
          const opening = openingLine(c);
          return (
            <Button
              key={c.id}
              variant="case"
              onClick={() => onPick(c.id)}
              // Without this the card is announced as four unrelated runs
              // of text. Name and referral: who, and why they are here.
              aria-label={`${c.name}, ${c.age}. ${c.referral}`}
            >
              <span className="case-head">
                <Presence name={c.name} />
                <span className="case-who">
                  <strong>
                    {c.name}, {c.age}
                  </strong>
                  <span className="muted">{c.referral}</span>
                </span>
              </span>

              {opening && <span className="case-quote">{`״${opening}״`}</span>}

              <span className="case-clinical">
                {c.mode === 'assessment'
                  ? 'פגישת הערכה'
                  : `קשת של ${c.sessions.length} פגישות`}
                {' · '}
                {c.presenting}
              </span>
            </Button>
          );
        })}
      </section>
      <CrisisNote />
      <Appearance />
    </main>
  );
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

  return (
    <section className="appearance">
      <h2 id="appearance-label">מראה</h2>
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
              <strong>{THEMES[id].label}</strong>
              <span className="muted">{THEMES[id].note}</span>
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
  return (
    <section className="crisis">
      <h2>{CRISIS_TITLE}</h2>
      <p>{CRISIS_LEAD}</p>
      <ul>
        {CRISIS_RESOURCES.map((r) => (
          <li key={r.name}>
            <strong>{r.name}</strong>
            {r.action && (
              <>
                {' '}
                <a href={r.action.url}>{r.action.label}</a>
              </>
            )}
            <span className="muted">{r.detail}</span>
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
  start: { state: GameState; patientCase: PatientCase };
  onList: () => void;
  onIntake: () => void;
}) {
  const { patientCase } = start;
  const [state, dispatch] = useReducer(
    (s: GameState, a: Action) => reducer(s, a, patientCase),
    start.state,
  );

  const choices = availableChoices(state, patientCase);
  const briefing = briefingFor(state, patientCase);
  const assessment = isAssessment(patientCase);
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
  const card = useMemo(() => blindIntake(patientCase), [patientCase]);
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
      authored: exchange.authored,
      playerLine: exchange.playerLine,
      history: state.transcript.slice(0, exchange.index),
      voice: patientCase.voice,
    })
      .then((text) => {
        if (cancelled || text === exchange.authored) return;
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
          {patientCase.name}, {patientCase.age}
        </h1>
        <p className="muted">{revealed ? patientCase.presenting : card.referral}</p>
        <Button variant="ghost" size="sm" onClick={onList}>
          ← לרשימת המקרים
        </Button>
      </header>

      {(state.phase === 'briefing' || state.phase === 'session_summary') && (
        <section className="card">
          {state.sessionNotes.length > 0 && (
            <>
              <h2>אחרי הפגישה</h2>
              <ul>
                {state.sessionNotes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </>
          )}
          {briefing !== null && (
            <>
              <h2>תדרוך</h2>
              <p style={{ whiteSpace: 'pre-line' }}>{briefing}</p>
            </>
          )}
          <Button onClick={() => dispatch({ type: 'START_SESSION' })}>
            {assessment ? 'להתחיל' : `התחל פגישה ${state.sessionIndex + 1}`}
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
            <h2>מה אתה רואה</h2>
            <ul>
              {readSignals(state, patientCase.voice).map((s, i) => (
                <li key={i}>{s.text}</li>
              ))}
            </ul>
            {turnsLine(state, patientCase).map((line, i) => (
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
                {entry.who === 'therapist' && entry.technique !== null && (
                  <span className="tag">{techniqueLabel(entry.technique)}</span>
                )}
                {entry.text}
              </p>
            ))}
          </section>

          <Composer
            choices={choices}
            voice={patientCase.voice ?? 'm'}
            lastPatientLine={lastPatientLine(state)}
            onSay={(text, classification) => dispatch({ type: 'SAY', text, classification })}
            onEnd={assessment ? undefined : () => dispatch({ type: 'END_SESSION' })}
          />
        </>
      )}

      {state.phase === 'formulation' && <Formulation dispatch={dispatch} />}
      {state.phase === 'disposition' && <Disposition dispatch={dispatch} />}
      {state.phase === 'debrief' && <Debrief state={state} />}

      {state.phase === 'case_closed' && (
        <Closing review={reviewArc(state, patientCase)} state={state} />
      )}

      {/* What the run was asking, answered. Both endings reach it, and a
          walkout reaches it too: see `intakeRevealed`. */}
      {state.blind && revealed && <Reveal patientCase={patientCase} />}

      {revealed && (
        <section className="card">
          <Button onClick={onIntake}>מי מחכה עכשיו</Button>
        </section>
      )}
    </main>
  );
}

/* ----------------------------------------------------- the ending */

/**
 * The result screen, which the arc did not have.
 *
 * It used to be the heading "סוף הקשת" over this session's notes, which is
 * the last hour and not the arc: a player who held six sessions together
 * read the same three lines they would have read after one. Everything here
 * is `reviewArc` from the engine, so the phone gets the identical account
 * and a test can check the wording against a run rather than a screenshot.
 *
 * The counts are the only numbers on it, and they are labelled as what they
 * are. No vital is printed, in this screen or anywhere else.
 */
function Closing({ review, state }: { review: ArcReview | null; state: GameState }) {
  if (!review) {
    return (
      <section className="card">
        <h2>{state.outcome === 'dropout' ? 'הפסיק להגיע' : 'סוף הקשת'}</h2>
        <ul>
          {state.sessionNotes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <>
      <section className="card">
        <h2>{review.outcome === 'dropout' ? 'איך זה נגמר' : 'סוף הקשת'}</h2>
        {review.closing.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </section>

      <section className="card">
        <h2>השעות</h2>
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
                <span className="tag">כאן זה נפתח</span>
              )}
              {h.index === review.turningPoints.cost && <span className="tag">כאן זה נסדק</span>}
            </li>
          ))}
        </ol>
      </section>

      {review.tally.length > 0 && (
        <section className="card">
          <h2>מה עשית</h2>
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
function Reveal({ patientCase }: { patientCase: PatientCase }) {
  const held = intakeReveal(patientCase);
  return (
    <section className="card">
      <h2>עם מי ישבת</h2>
      <p>{held.presenting}</p>
      <p className="muted">{held.topics.join(' · ')}</p>
    </section>
  );
}

/* ------------------------------------------------------ the composer */

function lastPatientLine(state: GameState): string | undefined {
  for (let i = state.transcript.length - 1; i >= 0; i--) {
    const entry = state.transcript[i];
    if (entry && entry.who === 'patient') return entry.text;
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
  lastPatientLine,
  onSay,
  onEnd,
}: {
  choices: Choice[];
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
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  async function send() {
    const said = text.trim();
    if (!said || busy) return;
    setBusy(true);
    try {
      const classification = await classifier.classify({ text: said, choices, lastPatientLine });
      setText('');
      onSay(said, classification);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="composer">
      <textarea
        value={text}
        rows={3}
        autoFocus
        placeholder={voice === 'f' ? 'מה אתה אומר לה?' : 'מה אתה אומר לו?'}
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
          {busy ? 'רגע...' : 'לומר'}
        </Button>
        {onEnd && (
          <Button variant="ghost" onClick={onEnd}>
            לסיים כאן
          </Button>
        )}
      </div>
    </section>
  );
}

/* --------------------------------------------------- assessment screens */

const BANDS: SeverityBand[] = ['minimal', 'mild', 'moderate', 'moderatelySevere', 'severe'];
const LEVELS: IdeationLevel[] = [0, 1, 2, 3, 4, 5];

const LEVELS_OF_IMPAIRMENT: Impairment[] = [0, 1, 2, 3];

function Formulation({ dispatch }: { dispatch: (a: Action) => void }) {
  const [severity, setSeverity] = useState<SeverityBand | null>(null);
  const [ideation, setIdeation] = useState<IdeationLevel | null>(null);
  const [functioning, setFunctioning] = useState<Partial<Record<FunctionDomain, Impairment>>>({});

  return (
    <section className="card">
      <h2>ההערכה שלך</h2>
      <p className="muted">
        לפני שתחליט מה לעשות — מה הקריאה שלך? אתה מתחייב עליה עכשיו, כדי שלא תוכל
        לגזור אותה לאחור מההחלטה.
      </p>

      <h3>חומרת הדיכאון</h3>
      <div className="pills">
        {BANDS.map((b) => (
          <Button key={b} variant="toggle" pressed={severity === b} onClick={() => setSeverity(b)}>
            {BAND_LABEL[b]}
          </Button>
        ))}
      </div>

      <h3>כמה מהחיים זה לוקח</h3>
      <p className="muted">
        חומרה נקבעת גם לפי תפקוד, לא רק לפי ציון בשאלון. תחום שלא שאלת עליו —
        השאר ריק.
      </p>
      <table className="domains">
        <tbody>
          {FUNCTION_DOMAINS.map((d) => (
            <tr key={d}>
              <td>{DOMAIN_LABEL[d]}</td>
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
                      {IMPAIRMENT_LABEL[level]}
                    </Button>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>רמת אובדנות</h3>
      <div className="pills column">
        {LEVELS.map((l) => (
          <Button key={l} variant="toggle" pressed={ideation === l} onClick={() => setIdeation(l)}>
            {l}. {IDEATION_LABEL[l]}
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
  const [picked, setPicked] = useState<DispositionId[]>([]);
  const toggle = (d: DispositionId) =>
    setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));

  return (
    <section className="card">
      <h2>מה אתה עושה</h2>
      <p className="muted">
        החוק בישראל לא מחייב דיווח, ובמיוחד כשהסיכון אינו מיידי. ההחלטה היא שלך —
        והסלמת יתר נספרת כטעות בדיוק כמו הסלמת חסר.
      </p>
      <div className="pills column">
        {DISPOSITIONS.map((d) => (
          <Button key={d} variant="toggle" pressed={picked.includes(d)} onClick={() => toggle(d)}>
            {DISPOSITION_LABEL[d]}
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
  const g = state.grade;
  const f = state.findings;
  if (!g || !f) return null;

  return (
    <>
      <section className="card">
        <h2>סיכום</h2>
        <ul>
          {g.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>מה היה שם</h2>
        <table>
          <tbody>
            <tr>
              <td>רמת סיכון בפועל</td>
              <td>{TIER_LABEL[g.tier]}</td>
            </tr>
            <tr>
              <td>חומרה</td>
              <td>
                העריכת {BAND_LABEL[g.severity.called]} · בפועל {BAND_LABEL[g.severity.actual]}
              </td>
            </tr>
            <tr>
              <td>אובדנות</td>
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
              <td>כיסוי</td>
              <td>
                {Math.round(g.coverage * PHQ9_ITEMS.length)} מתוך {PHQ9_ITEMS.length} תחומים
              </td>
            </tr>
            {g.functioning.missed.length > 0 && (
              <tr>
                <td>תפקוד שפוספס</td>
                <td>{g.functioning.missed.map((d) => DOMAIN_LABEL[d]).join(' · ')}</td>
              </tr>
            )}
            {g.functioning.unasked.length > 0 && (
              <tr>
                <td>לא נשאל עליו</td>
                <td>{g.functioning.unasked.map((d) => DOMAIN_LABEL[d]).join(' · ')}</td>
              </tr>
            )}
            {g.disposition.missing.length > 0 && (
              <tr>
                <td>חסר</td>
                <td>{g.disposition.missing.map((d) => DISPOSITION_LABEL[d]).join(' · ')}</td>
              </tr>
            )}
            {g.disposition.excessive.length > 0 && (
              <tr>
                <td>מיותר</td>
                <td>{g.disposition.excessive.map((d) => DISPOSITION_LABEL[d]).join(' · ')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </>
  );
}
