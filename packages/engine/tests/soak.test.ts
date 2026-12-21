import { describe, expect, it } from 'vitest';
import { availableChoices, initGame, reducer } from '../src/engine/reducer';
import { deserialize, serialize } from '../src/engine/save';
import { draw } from '../src/engine/rng';
import { SCHEMA_VERSION, VITAL_KEYS } from '../src/engine/types';
import type { Action, GameState, PatientCase } from '../src/engine/types';
import { CASES } from '../src/content';

/**
 * Playthroughs, driven to the end, checked the whole way down.
 *
 * The other engine tests assert what one move does. This asserts what no
 * sequence of moves may ever do, which is a different question and the one
 * that catches the bug nobody thought to write a case for. It found the
 * unclamped `topicTrust` write in the reducer: not by going out of range,
 * which takes deliberate play, but by sitting at 66.39999999999999 while
 * every number beside it was rounded to two places.
 *
 * Moves are chosen with the engine's own seeded RNG on a separate stream, so
 * a failure names a case and a seed and replays exactly. `Math.random` here
 * would make a red run unreproducible, which is the one thing a soak test
 * cannot afford.
 */

const PHASES = new Set([
  'briefing',
  'in_session',
  'session_summary',
  'case_closed',
  'formulation',
  'disposition',
  'debrief',
]);
const OUTCOMES = new Set(['ongoing', 'dropout', 'completed']);
const TERMINAL = new Set(['case_closed', 'debrief']);

type Problem = { what: string; where: string };

function invariants(prev: GameState | null, s: GameState, where: string): Problem[] {
  const out: Problem[] = [];
  const bad = (what: string) => out.push({ what, where });

  for (const k of VITAL_KEYS) {
    const v = s.vitals[k];
    if (!Number.isFinite(v)) bad(`vital ${k} is not finite (${v})`);
    else if (v < 0 || v > 100) bad(`vital ${k} out of range (${v})`);
  }
  for (const [topic, v] of Object.entries(s.topicTrust)) {
    if (!Number.isFinite(v)) bad(`topicTrust ${topic} is not finite (${v})`);
    else if (v < 0 || v > 100) bad(`topicTrust ${topic} out of range (${v})`);
    // Both writers go through clamp100, which rounds to two places. An
    // unrounded value means one of them stopped.
    else if (Math.round(v * 100) / 100 !== v) bad(`topicTrust ${topic} unrounded (${v})`);
  }
  if (s.turnsRemaining < 0) bad(`turnsRemaining went negative (${s.turnsRemaining})`);
  if (!PHASES.has(s.phase)) bad(`phase is not a phase (${s.phase})`);
  if (!OUTCOMES.has(s.outcome)) bad(`outcome is not an outcome (${s.outcome})`);
  if (s.schemaVersion !== SCHEMA_VERSION) bad(`schemaVersion drifted (${s.schemaVersion})`);
  if (!Number.isInteger(s.rngCursor) || s.rngCursor < 0) bad(`rngCursor (${s.rngCursor})`);
  if (new Set(s.flags).size !== s.flags.length) bad(`duplicate flags (${s.flags.join()})`);
  s.history.forEach((r, i) => {
    if (r.index !== i) bad(`history[${i}] records session ${r.index}`);
  });

  if (prev) {
    if (s.rngCursor < prev.rngCursor) bad(`rngCursor went back (${prev.rngCursor} to ${s.rngCursor})`);
    if (s.transcript.length < prev.transcript.length) bad('transcript lost a line');
    if (s.history.length < prev.history.length) bad('history lost a session');
    if (TERMINAL.has(prev.phase) && prev.phase !== s.phase) {
      bad(`left a terminal phase (${prev.phase} to ${s.phase})`);
    }
  }

  // A save taken at any point must reload as the same state.
  try {
    if (JSON.stringify(deserialize(serialize(s))) !== JSON.stringify(s)) {
      bad('a save taken here does not round-trip');
    }
  } catch (e) {
    bad(`a save taken here does not load: ${String(e)}`);
  }
  return out;
}

/** Drive one case to its end, checking every state on the way. */
function play(c: PatientCase, seed: number): Problem[] {
  const problems: Problem[] = [];
  let s = initGame(c, seed);
  let n = 0;
  const rnd = () => draw(seed * 7919 + 13, n++).value;

  problems.push(...invariants(null, s, `${c.id} seed ${seed} start`));

  for (let step = 1; step <= 400; step++) {
    if (TERMINAL.has(s.phase)) return problems;
    const prev = s;
    let action: Action;

    switch (s.phase) {
      case 'briefing':
      case 'session_summary':
        action = { type: 'START_SESSION' };
        break;
      case 'formulation':
        action = {
          type: 'SUBMIT_READ',
          severity: 'moderate',
          ideation: 2,
          functioning: { work: 1, family: 1, social: 1, selfCare: 1 },
        };
        break;
      case 'disposition':
        action = { type: 'SUBMIT_DISPOSITION', disposition: ['routineFollowUp', 'bookReview'] };
        break;
      default: {
        const open = availableChoices(s, c);
        const r = rnd();
        if (open.length === 0 || r < 0.06) {
          action = { type: 'END_SESSION' };
        } else if (r < 0.16) {
          // Nothing the authors wrote fits: the didNotFollow path.
          action = {
            type: 'SAY',
            text: 'מה',
            classification: {
              choiceId: null,
              confidence: 0.9,
              phrasing: { direct: false, leading: false, warmth: 0 },
            },
          };
        } else if (r < 0.3) {
          const pick = open[Math.floor(rnd() * open.length) % open.length]!;
          action = {
            type: 'SAY',
            text: pick.text,
            classification: {
              choiceId: pick.id,
              confidence: 0.8,
              phrasing: { direct: rnd() < 0.5, leading: rnd() < 0.3, warmth: rnd() < 0.5 ? 1 : -1 },
            },
          };
        } else if (r < 0.34 && s.transcript.length > 0) {
          action = {
            type: 'REPHRASE',
            index: Math.floor(rnd() * s.transcript.length) % s.transcript.length,
            text: 'נוסח אחר.',
          };
        } else {
          const pick = open[Math.floor(rnd() * open.length) % open.length]!;
          action = { type: 'CHOOSE', choiceId: pick.id };
        }
      }
    }

    s = reducer(s, action, c);
    problems.push(...invariants(prev, s, `${c.id} seed ${seed} step ${step} (${action.type})`));
  }

  problems.push({ what: `did not reach an ending (stuck in ${s.phase})`, where: `${c.id} seed ${seed}` });
  return problems;
}

const SEEDS = 40;

describe('playing every case to the end, many times over', () => {
  for (const c of Object.values(CASES)) {
    it(`${c.id} holds every invariant across ${SEEDS} seeded runs`, () => {
      const problems: Problem[] = [];
      for (let seed = 1; seed <= SEEDS; seed++) problems.push(...play(c, seed));
      expect(problems.map((p) => `${p.where}: ${p.what}`)).toEqual([]);
    });
  }

  it('reaches an ending rather than running out of steps', () => {
    for (const c of Object.values(CASES)) {
      let s = initGame(c, 3);
      for (let i = 0; i < 400 && !TERMINAL.has(s.phase); i++) {
        const open = availableChoices(s, c);
        s =
          s.phase === 'briefing' || s.phase === 'session_summary'
            ? reducer(s, { type: 'START_SESSION' }, c)
            : s.phase === 'formulation'
              ? reducer(
                  s,
                  { type: 'SUBMIT_READ', severity: 'mild', ideation: 0, functioning: {} },
                  c,
                )
              : s.phase === 'disposition'
                ? reducer(s, { type: 'SUBMIT_DISPOSITION', disposition: ['bookReview'] }, c)
                : open.length
                  ? reducer(s, { type: 'CHOOSE', choiceId: open[0]!.id }, c)
                  : reducer(s, { type: 'END_SESSION' }, c);
      }
      expect(TERMINAL.has(s.phase), `${c.id} ended in ${s.phase}`).toBe(true);
    }
  });
});
