import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { THEMES, THEME_NAMES, characterFor } from '@therapy-sim/design';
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
  apiRephrase,
  availableChoices,
  caseCountLine,
  createClassifier,
  initGame,
  isAssessment,
  lastExchange,
  loadCase,
  blindIntake,
  briefingFor,
  intakeReveal,
  intakeRevealed,
  postureFor,
  readSignals,
  reducer,
  techniqueLabel,
} from '@therapy-sim/engine';
import type {
  Action,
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
export default function App() {
  const [caseId, setCaseId] = useState<string | null>(null);
  if (!caseId) return <Picker onPick={setCaseId} />;
  return <Session key={caseId} caseId={caseId} onExit={() => setCaseId(null)} />;
}

/**
 * Who is waiting.
 *
 * A card is a person and nothing else: the drawn figure, a name, an age.
 * It used to carry the referral, the patient's first line and then the
 * clinical clause, and every one of those was the hour's question answered
 * before the player had said a word. "ירידה במצב רוח, קשיי שינה, ירידה
 * בתפקוד" read off a card is not an assessment, it is a reading
 * comprehension exercise with a chair drawn next to it.
 *
 * So you choose a person, you go in, and you find out who they are by
 * talking to them. That is also the only version of this screen that reads
 * as a game rather than as courseware, which is the brief.
 *
 * Choosing is still the player's. The engine's `startBlindRun` draws a
 * patient for you, and that is a different product: `initGame` takes
 * `{ blind: true }` on a case the player picked, which is the half of blind
 * intake this screen wants. The complaint comes back at the end, through
 * `intakeReveal`, for every run including one that ended in dropout.
 */
function Picker({ onPick }: { onPick: (id: string) => void }) {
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
      <section className="choices">
        {Object.values(CASES).map((c) => {
          const drawn = characterFor(c.id);
          return (
            <Button
              key={c.id}
              variant="case"
              onClick={() => onPick(c.id)}
              aria-label={`${c.name}, ${c.age}`}
            >
              <span className="case-head">
                {/*
                  The patient, in the posture they are in when you walk in.
                  The posture comes from the case's own opening vitals, which
                  is the one thing on this card that is about them rather
                  than about the roster, and it is a body rather than a
                  sentence: you can see that someone is sitting forward
                  without being told what they have.

                  Without a drawing of this particular person, the lettered
                  mark. A stand-in face would be the app inventing what a
                  patient it has never been told about looks like.
                */}
                {drawn ? (
                  <Figure character={drawn} posture={postureFor(c.initialVitals)} size={104} />
                ) : (
                  <Presence name={c.name} />
                )}
                <span className="case-who">
                  <strong>
                    {c.name}, {c.age}
                  </strong>
                </span>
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

/**
 * The doorway: who is in the chair, before you say anything.
 *
 * Without this the first screen of a blind run was a card holding one
 * button, because the briefing is withheld on session zero and nothing
 * replaced it. An empty panel is the thing the contract says not to draw,
 * and it looked like a bug rather than like restraint.
 *
 * Everything here comes from `blindIntake`, which is a positive allowlist:
 * name, age, referral, and the shape of the appointment. The referral is
 * why they are in the building, not what is wrong with them. "אמו קבעה את
 * התור" is a sentence about a family, and the doc is explicit that you are
 * never handed an anonymous person.
 *
 * The patient's own opening line is available here and deliberately not
 * drawn: it is the first thing they say, and it should land in the
 * transcript when they say it rather than be read in advance off a card.
 */
function Doorway({ patientCase }: { patientCase: PatientCase }) {
  const intake = blindIntake(patientCase);
  const drawn = characterFor(intake.caseId);
  return (
    <div className="doorway">
      {drawn && <Figure character={drawn} posture={postureFor(patientCase.initialVitals)} size={150} />}
      <p className="doorway-referral">{intake.referral}</p>
      <p className="muted">
        {intake.appointment.mode === 'assessment'
          ? 'פגישת הערכה'
          : `קשת של ${intake.appointment.sessions} פגישות`}
      </p>
    </div>
  );
}

/**
 * What the card held back, once the run is over.
 *
 * The complaint and the topics are the answer to the question the hour was
 * asking, so they come back at the end rather than never: a player who
 * spent six sessions working out that Dana is not simply tired has earned
 * the sentence that says so.
 *
 * `intakeRevealed` gates it, and it is true for a dropout as well as for a
 * finished arc. Dropout is an outcome with a cause, not a loss condition,
 * and withholding the answer from someone whose patient stopped coming
 * would turn it into one.
 */
function Reveal({ state, patientCase }: { state: GameState; patientCase: PatientCase }) {
  if (!intakeRevealed(state)) return null;
  const { presenting, topics } = intakeReveal(patientCase);
  return (
    <section className="card reveal">
      <h2>מה שלא היה כתוב</h2>
      <p>{presenting}</p>
      {topics.length > 0 && <p className="muted">{topics.join(' · ')}</p>}
    </section>
  );
}

function Session({ caseId, onExit }: { caseId: string; onExit: () => void }) {
  const patientCase = useMemo(() => loadCase(caseId), [caseId]);
  const drawn = characterFor(caseId);
  const [state, dispatch] = useReducer(
    (s: GameState, a: Action) => reducer(s, a, patientCase),
    patientCase,
    // Blind, because the picker no longer says what is wrong with this
    // person and a run that forgot would put it back in the briefing two
    // screens later. `blind` lives in state rather than in the view so a
    // save reloaded tomorrow is still blind.
    (c) => initGame(c, Math.floor(Math.random() * 1e9), { blind: true }),
  );

  const choices = availableChoices(state, patientCase);
  const assessment = isAssessment(patientCase);
  const briefing = briefingFor(state, patientCase);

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
        <Button variant="ghost" size="sm" onClick={onExit}>
          ← לרשימת המקרים
        </Button>
      </header>

      {(state.phase === 'briefing' || state.phase === 'session_summary') && (
        <section
          className={
            'card' + (briefing === null && state.phase === 'briefing' ? ' card-doorway' : '')
          }
        >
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
          {/*
            The doorway on the way in, the briefing on every session after.
            They are two different moments and only one of them is ever on
            screen: `briefingFor` returns null exactly when this is the
            first time you have walked in.
          */}
          {briefing === null && state.phase === 'briefing' && (
            <Doorway patientCase={patientCase} />
          )}

          {/*
            Through `briefingFor`, never `plan.briefing`. On a blind run the
            first briefing is withheld whole, because two of the authored
            cases state the complaint in it outright, and a redacted card
            over an unredacted briefing would be theatre. Null means render
            nothing: no heading, no empty panel, no "null".
          */}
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
            The figure sits inside the band and not above it, because it is
            not an illustration of the room, it is one of the observations.
            It draws the posture line; the rest of the list is voice and
            content, which a body cannot show.
          */}
          <section className="card signals">
            <h2>מה אתה רואה</h2>
            <div className="seen">
              {drawn && <Figure character={drawn} posture={postureFor(state.vitals)} size={108} />}
              <div className="seen-lines">
                <ul>
                  {readSignals(state, patientCase.voice).map((s, i) => (
                    <li key={i}>{s.text}</li>
                  ))}
                </ul>
                <p className="muted">נותרו {state.turnsRemaining} פניות</p>
              </div>
            </div>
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
      {state.phase === 'debrief' && (
        <>
          <Debrief state={state} />
          <Reveal state={state} patientCase={patientCase} />
        </>
      )}

      {state.phase === 'case_closed' && (
        <section className="card">
          <h2>{state.outcome === 'dropout' ? 'הוא הפסיק להגיע' : 'סוף הקשת'}</h2>
          <ul>
            {state.sessionNotes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </section>
      )}

      {state.phase === 'case_closed' && <Reveal state={state} patientCase={patientCase} />}
    </main>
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
