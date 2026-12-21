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
  dispositionLabel,
  IDEATION_LABEL,
  MECHANIC_NOTE,
  PHQ9_ITEMS,
  ROLES,
  BACK_TO_ROLES,
  THERAPIST_ROLE,
  TIER_LABEL,
  apiRephrase,
  availableChoices,
  roleCountLine,
  caseDebrief,
  casesForRole,
  createClassifier,
  getRole,
  initGame,
  isAssessment,
  lastExchange,
  loadCase,
  openingLine,
  postureFor,
  readCaseSignals,
  reducer,
  roleForCase,
  roleReady,
  techniqueLabelFor,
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
  RoleDefinition,
  RoleId,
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
  const [roleId, setRoleId] = useState<RoleId | null>(null);
  const [caseId, setCaseId] = useState<string | null>(null);

  if (caseId) {
    // Leaving a run clears only the case. The role stays chosen, so the way
    // out of a scene is the list of people in that same room, which is where
    // somebody who wants to try another student is going anyway.
    return <Session key={caseId} caseId={caseId} onExit={() => setCaseId(null)} />;
  }
  if (roleId) {
    return <Picker role={getRole(roleId)} onPick={setCaseId} onBack={() => setRoleId(null)} />;
  }
  return <RolePicker onPick={setRoleId} />;
}

/**
 * Who the player is practising to be, before who they are practising with.
 *
 * The first screen, and so it inherits the two things the case list used to
 * carry for being first: the fiction disclaimer and the crisis note. The
 * crisis note in particular has to be on the page before anybody opens a
 * case, whichever role they are about to pick.
 *
 * Every role in the registry is shown, including the ones with nothing to
 * play yet. Those are disabled rather than hidden: a list that grows a new
 * button one day reads as a surprise, a button that was always there and
 * stops saying "בהכנה" reads as the product keeping a promise. Whether a role
 * is ready is the engine's answer, not this component's.
 */
function RolePicker({ onPick }: { onPick: (id: RoleId) => void }) {
  return (
    <main>
      <header>
        <h1>באיזה תפקיד להתאמן</h1>
        <p className="muted">
          כל תפקיד הוא חדר אחר ואנשים אחרים. מה שנבדק בכולם דומה: קשב, תזמון, ומה עושים עם
          מה ששומעים.
        </p>
        <p className="fiction">בדיה. לא כלי הדרכה קליני.</p>
      </header>
      <section className="choices">
        {ROLES.map((role) => {
          const ready = roleReady(CASES, role.id);
          return (
            <Button
              key={role.id}
              variant="case"
              disabled={!ready}
              onClick={() => onPick(role.id)}
              // One sentence for a screen reader, including the reason a
              // disabled card cannot be pressed, which otherwise is only
              // said by its colour and a small word at its foot.
              aria-label={ready ? `${role.label}. ${role.blurb}` : `${role.label}, בהכנה. ${role.blurb}`}
            >
              <span className="role-head">
                <strong>{role.label}</strong>
                {!ready && <span className="role-soon">בהכנה</span>}
              </span>
              <span className="role-blurb">{role.blurb}</span>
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
function Picker({
  role,
  onPick,
  onBack,
}: {
  role: RoleDefinition;
  onPick: (id: string) => void;
  onBack: () => void;
}) {
  const cases = casesForRole(CASES, role.id);
  return (
    <main>
      <header>
        <h1>{role.pickerTitle}</h1>
        <p className="muted">{roleCountLine(role, cases.length)}</p>
        {/* Said again here, not only on the role screen: this is the screen
            with people on it, and it stays above the first card rather than
            beside the title where it read as a tagline. */}
        <p className="fiction">בדיה. לא כלי הדרכה קליני.</p>
        <Button variant="ghost" size="sm" onClick={onBack}>
          {BACK_TO_ROLES}
        </Button>
      </header>
      <section className="choices">
        {cases.map((c) => {
          const opening = openingLine(c);
          const drawn = characterFor(c.id);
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
                {/*
                  The patient, in the posture they are in when you walk in.
                  The posture comes from the case's own opening vitals and
                  not from what would make a better picture; all three
                  authored cases happen to start in the same band today,
                  which is a fact about the content and not about this
                  component.

                  Without a drawing of this particular person, the lettered
                  mark. A stand-in face would be the app inventing what a
                  patient it has never been told about looks like.
                */}
                {drawn ? (
                  <Figure character={drawn} posture={postureFor(c.initialVitals)} size={76} />
                ) : (
                  <Presence name={c.name} />
                )}
                <span className="case-who">
                  <strong>
                    {c.name}, {c.age}
                  </strong>
                  <span className="muted">{c.referral}</span>
                </span>
              </span>

              {opening && <span className="case-quote">{`״${opening}״`}</span>}

              <span className="case-clinical">
                {appointmentLine(c, role)}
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
 * How many meetings a case is, in its role's word for a meeting.
 *
 * The therapist's wording is kept verbatim, because that is what the three
 * existing cases have always said. Other roles get a digit and the role's
 * plural noun: a digit sidesteps the number agreeing in gender with the
 * noun, which is where a generated Hebrew count goes wrong.
 */
function appointmentLine(c: PatientCase, role: RoleDefinition): string {
  if (role.id === THERAPIST_ROLE) {
    return c.mode === 'assessment' ? 'פגישת הערכה' : `קשת של ${c.sessions.length} פגישות`;
  }
  const n = c.sessions.length;
  if (n === 1) return role.sessionNoun;
  return `${n} ${role.sessionNounPlural}`;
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

function Session({ caseId, onExit }: { caseId: string; onExit: () => void }) {
  const patientCase = useMemo(() => loadCase(caseId), [caseId]);
  const drawn = characterFor(caseId);
  const [state, dispatch] = useReducer(
    (s: GameState, a: Action) => reducer(s, a, patientCase),
    patientCase,
    (c) => initGame(c, Math.floor(Math.random() * 1e9)),
  );

  const choices = availableChoices(state, patientCase);
  const role = roleForCase(patientCase);
  const plan = patientCase.sessions[state.sessionIndex];
  const assessment = isAssessment(patientCase);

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
      role: role.id,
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
        <p className="muted">{patientCase.presenting}</p>
        <Button variant="ghost" size="sm" onClick={onExit}>
          {role.backToList}
        </Button>
      </header>

      {(state.phase === 'briefing' || state.phase === 'session_summary') && (
        <section className="card">
          {state.sessionNotes.length > 0 && (
            <>
              <h2>{`אחרי ה${role.sessionNoun}`}</h2>
              <ul>
                {state.sessionNotes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </>
          )}
          <h2>תדרוך</h2>
          <p style={{ whiteSpace: 'pre-line' }}>{plan?.briefing}</p>
          <Button onClick={() => dispatch({ type: 'START_SESSION' })}>
            {assessment ? 'להתחיל' : `התחל ${role.sessionNoun} ${state.sessionIndex + 1}`}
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
            <h2>{role.observeTitle}</h2>
            <div className="seen">
              {drawn && <Figure character={drawn} posture={postureFor(state.vitals)} size={108} />}
              <div className="seen-lines">
                <ul>
                  {readCaseSignals(state, patientCase).map((s, i) => (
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
                  <span className="tag">{techniqueLabelFor(entry.technique, patientCase)}</span>
                )}
                {entry.text}
              </p>
            ))}
          </section>

          <Composer
            choices={choices}
            voice={patientCase.voice ?? 'm'}
            lastPatientLine={lastPatientLine(state)}
            role={role.id}
            onSay={(text, classification) => dispatch({ type: 'SAY', text, classification })}
            onEnd={assessment ? undefined : () => dispatch({ type: 'END_SESSION' })}
          />
        </>
      )}

      {state.phase === 'formulation' && <Formulation dispatch={dispatch} />}
      {state.phase === 'disposition' && <Disposition dispatch={dispatch} voice={patientCase.voice ?? 'm'} />}
      {state.phase === 'debrief' && <Debrief state={state} voice={patientCase.voice ?? 'm'} />}

      {state.phase === 'case_closed' && (
        <>
          <section className="card">
            <h2>{state.outcome === 'dropout' ? role.dropoutTitle : role.completedTitle}</h2>
            <ul>
              {state.sessionNotes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </section>
          <CaseFeedback state={state} patientCase={patientCase} />
        </>
      )}
    </main>
  );
}

/**
 * The end of a run, for a case that wrote its own feedback.
 *
 * Every line is the engine's: `caseDebrief` decides what was strong, what to
 * try differently and what was going on underneath, and this only lays it
 * out. It returns null for the therapy cases, which already end on their own
 * screens, so for them this renders nothing and their ending is unchanged.
 *
 * The move tally is counts of what the player did, and says so beside it:
 * a number on an ending screen reads as a score unless something stops it.
 */
function CaseFeedback({ state, patientCase }: { state: GameState; patientCase: PatientCase }) {
  const debrief = caseDebrief(state, patientCase);
  if (!debrief) return null;

  const lists: [string, string[]][] = [
    ['מה עבד', debrief.strengths],
    ['מה אפשר לנסות אחרת', debrief.growth],
    ['מה היה שם', debrief.insights],
  ];

  return (
    <section className="card feedback" aria-label="משוב">
      <p className="feedback-headline">{debrief.headline}</p>
      {lists.map(
        ([title, items]) =>
          items.length > 0 && (
            <div key={title}>
              <h2>{title}</h2>
              <ul>
                {items.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          ),
      )}
      {debrief.tally.length > 0 && (
        <div>
          <h2>מה עשית</h2>
          <ul className="tally">
            {debrief.tally.map((t) => (
              <li key={t.id}>
                <span>{t.label}</span>
                <span className="muted">{t.count}</span>
              </li>
            ))}
          </ul>
          <p className="muted">{MECHANIC_NOTE}</p>
        </div>
      )}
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
  role,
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
  /** The case's role, sent with the line so the model knows who is talking. */
  role: string;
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
      const classification = await classifier.classify({ text: said, choices, lastPatientLine, role });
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

function Disposition({ dispatch, voice }: { dispatch: (a: Action) => void; voice: Voice }) {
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
            {dispositionLabel(d, voice)}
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

function Debrief({ state, voice }: { state: GameState; voice: Voice }) {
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
                <td>{g.disposition.missing.map((d) => dispositionLabel(d, voice)).join(' · ')}</td>
              </tr>
            )}
            {g.disposition.excessive.length > 0 && (
              <tr>
                <td>מיותר</td>
                <td>{g.disposition.excessive.map((d) => dispositionLabel(d, voice)).join(' · ')}</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </>
  );
}
