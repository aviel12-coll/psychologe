import { describe, expect, it } from 'vitest';
import { initGame, isAssessment, reducer } from '../src/engine/reducer';
import { deserialize, serialize } from '../src/engine/save';
import { draw } from '../src/engine/rng';
import type { Action, GameState, PatientCase } from '../src/engine/types';
import { CASES } from '../src/content';
import { TERMINAL_PHASES, deepFreeze, nextAction } from './helpers';

/**
 * What a transition is allowed to be.
 *
 * `soak.test.ts` asks whether any state a run passes through is a legal
 * state. This asks the three questions one step at a time, which are the
 * ones the word "reducer" is a promise about:
 *
 *  1. Does it edit the state it was handed, or return a new one?
 *  2. Given the same state and the same action, does it do the same thing?
 *  3. Is the step it took one of the steps the phase machine has?
 *
 * None of the three is checked anywhere else, and each of them fails
 * quietly. A reducer that mutates looks right until two screens hold the
 * same object. A reducer with hidden state looks right until a save is
 * reloaded. An edge nobody meant to add looks right until a player finds
 * it.
 *
 * ## Why freezing is the test and not a debug aid
 *
 * `apps/web` keeps past states so the player can look back at a session,
 * and `save.ts` serializes whatever it is given. Both assume the reducer
 * copies. If it ever writes through to `state.flags` or `state.vitals`
 * instead, every held reference changes under the UI at once and the save
 * on disk stops matching the run that produced it. The symptom would be
 * "the transcript of session two changed while I was reading session four",
 * which nobody would think to write a test for.
 *
 * Modules are strict, so a write to a frozen object throws. Freezing the
 * state before every call turns that whole class of bug into a `TypeError`
 * pointing at the line responsible. The patient case is frozen too: it is
 * authored data shared by every run in the process, and a reducer that
 * wrote to it would leak one player's game into the next.
 */

const SEEDS = 12;
const CASE_LIST = Object.values(CASES);

/* --------------------------------------------- the phase machine */

/**
 * Every step the machine may take, as `phase -ACTION-> phase`.
 *
 * Written out rather than derived, which is the point: the list was read
 * off eight cases and sixty seeds each, and then frozen, so adding an edge
 * is a decision somebody makes here rather than something that happens.
 *
 * Two shapes live in it, and they do not overlap. An arc goes
 * `briefing -> in_session -> session_summary -> in_session` for six hours
 * and ends at `case_closed`. An assessment goes `briefing -> in_session`
 * once and then `formulation -> disposition -> debrief`, which is the
 * write-up: `session_summary` never happens and neither does `case_closed`.
 * `in_session -> in_session` is the ordinary turn, and it is the only edge
 * an action can take without changing the phase.
 */
const EDGES: ReadonlySet<string> = new Set([
  'briefing -START_SESSION-> in_session',
  'session_summary -START_SESSION-> in_session',

  'in_session -CHOOSE-> in_session',
  'in_session -SAY-> in_session',
  'in_session -REPHRASE-> in_session',

  // The hour ending, however it ended: the player closed it, the node
  // closed it, or the patient left.
  'in_session -CHOOSE-> session_summary',
  'in_session -SAY-> session_summary',
  'in_session -END_SESSION-> session_summary',
  'in_session -CHOOSE-> case_closed',
  'in_session -SAY-> case_closed',
  'in_session -END_SESSION-> case_closed',
  'in_session -CHOOSE-> formulation',
  'in_session -SAY-> formulation',
  'in_session -END_SESSION-> formulation',

  'formulation -SUBMIT_READ-> disposition',
  'disposition -SUBMIT_DISPOSITION-> debrief',
]);

/** The phases each mode is allowed to visit at all. */
const ARC_PHASES = new Set(['briefing', 'in_session', 'session_summary', 'case_closed']);
const ASSESSMENT_PHASES = new Set([
  'briefing',
  'in_session',
  'formulation',
  'disposition',
  'debrief',
]);

/* ------------------------------------------------------ driving */

type Step = { before: GameState; action: Action; after: GameState };

/**
 * Play one case to its ending and keep every step.
 *
 * The state is frozen before each call and the case once, so the reducer
 * has nothing writable to reach. A mutation throws here rather than being
 * reported, which is deliberate: the stack trace is worth more than a
 * message saying a field changed.
 */
function run(c: PatientCase, seed: number): Step[] {
  const steps: Step[] = [];
  let s = deepFreeze(initGame(c, seed));
  let n = 0;
  const rnd = () => draw(seed * 7919 + 13, n++).value;

  for (let i = 0; i < 400 && !TERMINAL_PHASES.has(s.phase); i++) {
    const action = deepFreeze(nextAction(s, c, rnd));
    const after = deepFreeze(reducer(s, action, c));
    steps.push({ before: s, action, after });
    s = after;
  }
  return steps;
}

// Frozen once, for the whole file: a case is authored data and no run owns
// it. Any test below that mutated one would be using the others' patient.
for (const c of CASE_LIST) deepFreeze(c);

type Run = { c: PatientCase; seed: number; steps: Step[] };
let cached: Run[] | null = null;

/**
 * Every run, played once and shared.
 *
 * Deliberately lazy. Playing them at module scope would be tidier, but a
 * reducer that mutates throws while the module is still loading, and vitest
 * reports that as a file that could not be collected: no test name, no
 * assertion, nothing saying what broke. Built on first use instead, the
 * same `TypeError` lands inside the test below with its name attached.
 */
function runs(): Run[] {
  if (!cached) {
    cached = CASE_LIST.flatMap((c) =>
      Array.from({ length: SEEDS }, (_, i) => ({ c, seed: i + 1, steps: run(c, i + 1) })),
    );
  }
  return cached;
}

/* ------------------------------------------------------- the tests */

describe('the reducer', () => {
  it('played every case to an ending without writing to anything it was given', () => {
    // The freezing happens in `run`, above, which has already executed by
    // the time this assertion runs: a mutation would have thrown during
    // collection. This checks the runs were real, so that a `run` which
    // returned nothing could not pass the file by doing nothing.
    expect(runs()).toHaveLength(CASE_LIST.length * SEEDS);
    for (const { c, seed, steps } of runs()) {
      expect(steps.length, `${c.id} seed ${seed} took no steps`).toBeGreaterThan(3);
      const last = steps[steps.length - 1]!.after;
      expect(TERMINAL_PHASES.has(last.phase), `${c.id} seed ${seed} ended in ${last.phase}`).toBe(
        true,
      );
    }
  });

  it('gives the same answer twice for the same state and action', () => {
    // No hidden state, no clock, no unseeded draw. `boundary.test.ts`
    // asserts the source names none of those; this asserts the behaviour,
    // which is the thing actually being claimed.
    const bad: string[] = [];
    for (const { c, seed, steps } of runs()) {
      for (const [i, step] of steps.entries()) {
        const again = reducer(step.before, step.action, c);
        if (JSON.stringify(again) !== JSON.stringify(step.after)) {
          bad.push(`${c.id} seed ${seed} step ${i} (${step.action.type})`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('takes only the steps the phase machine has', () => {
    const seen = new Set<string>();
    const bad: string[] = [];
    for (const { c, seed, steps } of runs()) {
      for (const [i, step] of steps.entries()) {
        const edge = `${step.before.phase} -${step.action.type}-> ${step.after.phase}`;
        seen.add(edge);
        if (!EDGES.has(edge)) bad.push(`${c.id} seed ${seed} step ${i}: ${edge}`);
      }
    }
    expect(bad).toEqual([]);
    // And the list has no edge left in it that nothing can reach, which is
    // how an allowlist rots into a comment.
    expect([...EDGES].filter((e) => !seen.has(e))).toEqual([]);
  });

  it('keeps the two modes in their own phases', () => {
    for (const { c, seed, steps } of runs()) {
      const allowed = isAssessment(c) ? ASSESSMENT_PHASES : ARC_PHASES;
      const visited = new Set([steps[0]!.before.phase, ...steps.map((s) => s.after.phase)]);
      for (const phase of visited) {
        expect(allowed.has(phase), `${c.id} seed ${seed} visited ${phase}`).toBe(true);
      }
    }
  });

  it('never moves the clock backwards', () => {
    // Session index and the RNG cursor only ever go up, and a session
    // already recorded is never rewritten. The soak test checks the cursor
    // and the history length; this checks the records themselves, which is
    // what `reviewArc` reads six sessions later.
    for (const { c, seed, steps } of runs()) {
      for (const [i, step] of steps.entries()) {
        const where = `${c.id} seed ${seed} step ${i} (${step.action.type})`;
        expect(step.after.rngCursor, where).toBeGreaterThanOrEqual(step.before.rngCursor);
        expect(step.after.sessionIndex, where).toBeGreaterThanOrEqual(step.before.sessionIndex);
        for (const [j, before] of step.before.history.entries()) {
          expect(JSON.stringify(step.after.history[j]), `${where}: history[${j}] rewritten`).toBe(
            JSON.stringify(before),
          );
        }
      }
    }
  });
});

describe('a save taken mid-run', () => {
  it('carries the whole of the run, so the rest of it comes out identical', () => {
    // The claim `rng.ts` and `save.ts` make together: a save is
    // `{ seed, rngCursor }` plus the state, and nothing about a run lives
    // anywhere else. Reloading halfway and replaying the same moves has to
    // land on the same ending, byte for byte, or something in the engine is
    // remembering more than it saves.
    const bad: string[] = [];
    let checked = 0;
    for (const { c, seed, steps } of runs()) {
      const half = Math.floor(steps.length / 2);
      let s = deserialize(serialize(steps[half]!.before));
      for (const step of steps.slice(half)) s = reducer(s, step.action, c);
      const expected = steps[steps.length - 1]!.after;
      checked += 1;
      if (JSON.stringify(s) !== JSON.stringify(expected)) bad.push(`${c.id} seed ${seed}`);
    }
    expect(bad).toEqual([]);
    // Every run, not just the ones that happened to be long enough. A
    // `continue` here would have let a short case opt itself out.
    expect(checked).toBe(runs().length);
  });

  it('is taken from a run with moves on both sides of the save', () => {
    // The shortest legal run is an assessment the player walks straight
    // out of: start, end, the read, the disposition. Four steps still puts
    // two of them after the save, which is what this test needs; fewer
    // would make the reload a no-op and the test above vacuous.
    for (const { c, seed, steps } of runs()) {
      expect(steps.length, `${c.id} seed ${seed}`).toBeGreaterThanOrEqual(4);
      expect(Math.floor(steps.length / 2), `${c.id} seed ${seed}`).toBeGreaterThanOrEqual(2);
    }
  });
});
