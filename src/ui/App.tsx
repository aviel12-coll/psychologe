import { useMemo, useReducer } from 'react';
import { loadCase } from '@/content';
import { availableChoices, initGame, reducer } from '@/engine/reducer';
import { readSignals } from '@/engine/signals';
import { techniqueLabel } from '@/engine/techniques';
import type { Action, GameState } from '@/engine/types';

/**
 * Deliberately plain. The engine is the product at this stage; this view
 * exists so the model can be played and felt, and nothing here should ever
 * hold game logic — if a rule lives in a component, it cannot be tested.
 */
export default function App() {
  const patientCase = useMemo(() => loadCase('itay'), []);
  const [state, dispatch] = useReducer(
    (s: GameState, a: Action) => reducer(s, a, patientCase),
    patientCase,
    (c) => initGame(c, Math.floor(Math.random() * 1e9)),
  );

  const choices = availableChoices(state, patientCase);
  const signals = readSignals(state);
  const plan = patientCase.sessions[state.sessionIndex];

  return (
    <main>
      <header>
        <h1>
          {patientCase.name}, {patientCase.age}
        </h1>
        <p className="muted">{patientCase.presenting}</p>
      </header>

      {state.phase === 'briefing' || state.phase === 'session_summary' ? (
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
          <h2>תדרוך</h2>
          <p>{plan?.briefing}</p>
          <button onClick={() => dispatch({ type: 'START_SESSION' })}>
            התחל פגישה {state.sessionIndex + 1}
          </button>
        </section>
      ) : null}

      {state.phase === 'in_session' && (
        <>
          <section className="card signals">
            <h2>מה אתה רואה</h2>
            <ul>
              {signals.map((s, i) => (
                <li key={i}>{s.text}</li>
              ))}
            </ul>
            <p className="muted">נותרו {state.turnsRemaining} תורות</p>
          </section>

          <section className="transcript">
            {state.transcript.map((entry, i) => (
              <p key={i} className={entry.who}>
                {entry.who === 'therapist' && (
                  <span className="tag">{techniqueLabel(entry.technique)}</span>
                )}
                {entry.text}
              </p>
            ))}
          </section>

          <section className="choices">
            {choices.map((c) => (
              <button key={c.id} onClick={() => dispatch({ type: 'CHOOSE', choiceId: c.id })}>
                {c.text}
              </button>
            ))}
            <button className="ghost" onClick={() => dispatch({ type: 'END_SESSION' })}>
              לסיים כאן
            </button>
          </section>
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
    </main>
  );
}
