/**
 * Balance harness.
 *
 * Six interacting stats and nineteen interventions leave intuition behind
 * fast. This plays the whole case thousands of times with a random policy
 * and reports the shape of the outcome space.
 *
 * What to look for:
 *  - success rate far from ~15-35% means the case is trivial or impossible
 *    for a player who is guessing, which is the floor you balance against;
 *  - a technique whose lift is strongly positive everywhere is a dominant
 *    strategy and needs a cost;
 *  - zero dropouts means failure is unreachable, and the stakes are fake.
 *
 * Run: npm run balance [caseId] [runs]
 *
 * ## Why winning is defined per case
 *
 * It used to be two thresholds, which was right while every case was
 * therapy. It is wrong now. A coaching hour that ends on high insight and
 * a plan nobody will execute is a loss, and the numbers cannot see that;
 * the flag can. So each case says what its own good ending is, and for
 * the three rooms with a designed dead end that is a flag rather than a
 * vital, because the dead end is specifically the route where the numbers
 * look fine.
 */
import { CASES, loadCase } from '../src/content';
import { availableChoices, initGame, reducer } from '../src/engine/reducer';
import { draw } from '../src/engine/rng';
import type { GameState, TechniqueId } from '../src/engine/types';

const CASE_ID = process.argv[2] && !/^\d+$/.test(process.argv[2]) ? process.argv[2] : 'itay';
const RUNS = Number(process.argv.find((a, i) => i > 1 && /^\d+$/.test(a)) ?? 5000);

if (!CASES[CASE_ID]) {
  console.error(`unknown case: ${CASE_ID}. known: ${Object.keys(CASES).join(', ')}`);
  process.exit(1);
}
const caseFile = loadCase(CASE_ID);

/**
 * Arc-scale targets for the therapy cases: what "this worked" means at the
 * end of a full 6-8 session case. The reference case is a 2-session slice
 * and cannot reach them (`npm run bestline` puts its ceiling at insight
 * 36), so a 0% success rate there is expected until the arc is extended.
 * Keep the bar where it belongs rather than lowering it to make the report
 * look healthy.
 */
const INSIGHT_TARGET = 50;
const ALLIANCE_TARGET = 50;

/** What a good ending is, in this room. */
type Goal = { describe: string; won: (s: GameState) => boolean };

const GOALS: Record<string, Goal> = {
  yoav: {
    describe: 'he worked it out, rather than being told the rule',
    won: (s) => !s.flags.includes('told_the_rule') && s.vitals.insight >= 45,
  },
  dana: {
    describe: 'she left with a step she took on, not a plan she agreed to',
    won: (s) =>
      (s.flags.includes('took_a_step') || s.flags.includes('showed_someone')) &&
      !s.flags.includes('made_a_plan'),
  },
  rotem: {
    /*
     * Not "and never smoothed over". `npm run bestline` puts the optimal
     * line through `g1_speaks_common > g1_agrees_catch`: it files her
     * sentence as an action item, then notices the voice she said "yes,
     * fine" in and pulls the meeting back open. That is the skill, and
     * the first version of this predicate scored it as a loss.
     */
    describe: 'the room changed, however late',
    won: (s) => s.flags.includes('room_changed'),
  },
};

/*
 * This harness cannot play an assessment case, and says so rather than
 * reporting a number.
 *
 * It was reporting 0% for both of them, which reads as a balance
 * catastrophe and is a measurement failure: an intake does not end on
 * `END_SESSION`. It ends on a formulation and a disposition, which are
 * two actions this walker never issues, so the run never closes, never
 * gets a grade, and is counted as a loss every time.
 *
 * Teaching it to play one is real work rather than a line of code: it
 * would have to choose a severity band, a functioning picture and a set
 * of dispositions, and the distribution it chose them from would decide
 * what the resulting percentage meant. Until somebody does that, a
 * refusal is the honest output. An intake is also the one mode with a
 * grade of its own, so `npm test` already holds it to more than this
 * would.
 */
if (caseFile.mode === 'assessment') {
  console.error(
    `\n"${CASE_ID}" is an assessment case, and this harness cannot play one.\n\n` +
      'A random walk only ever sends CHOOSE, START_SESSION and END_SESSION. An\n' +
      'intake ends on SUBMIT_READ and SUBMIT_DISPOSITION, so the run never\n' +
      'closes and every playthrough counts as a loss. The 0% it used to print\n' +
      'was that, not a balance problem.\n\n' +
      `Arc cases: ${Object.values(CASES)
        .filter((c) => c.mode !== 'assessment')
        .map((c) => c.id)
        .join(', ')}\n`,
  );
  process.exit(1);
}

const goal: Goal = GOALS[CASE_ID] ?? {
  describe: `insight >= ${INSIGHT_TARGET} and alliance >= ${ALLIANCE_TARGET}`,
  won: (s) =>
    s.outcome === 'completed' &&
    s.vitals.insight >= INSIGHT_TARGET &&
    s.vitals.alliance >= ALLIANCE_TARGET,
};

type Result = {
  outcome: GameState['outcome'];
  vitals: GameState['vitals'];
  techniques: TechniqueId[];
  /** Every technique the run was ever *offered*, used or not. */
  offered: Set<TechniqueId>;
  flags: string[];
  success: boolean;
};

function playRandomly(seed: number): Result {
  let state = initGame(caseFile, seed);
  let cursor = 0;
  const used: TechniqueId[] = [];
  const offered = new Set<TechniqueId>();
  let guard = 0;

  while (state.phase !== 'case_closed' && guard++ < 200) {
    if (state.phase === 'briefing' || state.phase === 'session_summary') {
      state = reducer(state, { type: 'START_SESSION' }, caseFile);
      continue;
    }
    const options = availableChoices(state, caseFile);
    if (options.length === 0) {
      state = reducer(state, { type: 'END_SESSION' }, caseFile);
      continue;
    }
    for (const o of options) offered.add(o.technique);
    const d = draw(seed * 7919 + 13, cursor);
    cursor = d.cursor;
    const choice = options[Math.floor(d.value * options.length)] ?? options[0]!;
    used.push(choice.technique);
    state = reducer(state, { type: 'CHOOSE', choiceId: choice.id }, caseFile);
  }

  return {
    outcome: state.outcome,
    vitals: state.vitals,
    techniques: used,
    offered,
    flags: state.flags,
    success: goal.won(state),
  };
}

const results = Array.from({ length: RUNS }, (_, i) => playRandomly(i));
const successes = results.filter((r) => r.success);
const pct = (n: number) => `${((n / results.length) * 100).toFixed(1)}%`;
const mean = (f: (r: Result) => number) => (results.reduce((a, r) => a + f(r), 0) / results.length).toFixed(1);

console.log(`\n${RUNS} random playthroughs of "${caseFile.id}" (${caseFile.role ?? 'therapist'})`);
console.log(`target: ${goal.describe}\n`);
console.log(`  success    ${pct(successes.length)}`);
console.log(`  dropout    ${pct(results.filter((r) => r.outcome === 'dropout').length)}`);
console.log(`  completed  ${pct(results.filter((r) => r.outcome === 'completed').length)}`);
console.log(
  `\n  mean final  alliance ${mean((r) => r.vitals.alliance)}  insight ${mean((r) => r.vitals.insight)}  ` +
    `defenses ${mean((r) => r.vitals.defenses)}  distress ${mean((r) => r.vitals.distress)}`,
);

const rate = (rs: Result[], t: TechniqueId) =>
  rs.reduce((a, r) => a + r.techniques.filter((x) => x === t).length, 0) / Math.max(1, rs.length);

/**
 * Compare like with like.
 *
 * A gated technique is only offered once the alliance is already high, and a
 * high alliance is most of what winning is, so a naive winners-vs-all
 * comparison reports every gated tool as dominant. Restricting both sides to
 * the runs where the tool was actually on the table removes that confound;
 * what is left is the tool's own contribution.
 */
/* Which designed endings a guessing player actually reaches. A route
   nobody lands on is a route that does not exist, however well written. */
const flags = [...new Set(results.flatMap((r) => r.flags))].sort();
if (flags.length) {
  console.log('\n  endings reached');
  for (const f of flags) {
    console.log(`  ${f.padEnd(16)} ${pct(results.filter((r) => r.flags.includes(f)).length).padStart(6)}`);
  }
}

const techniques = [...new Set(results.flatMap((r) => [...r.offered]))].sort();
console.log('\n  (compared only within runs where the technique was offered)');
console.log('\n  technique         offered    all   winners    lift');
for (const t of techniques) {
  const pool = results.filter((r) => r.offered.has(t));
  const poolWinners = pool.filter((r) => r.success);
  const a = rate(pool, t);
  const w = rate(poolWinners, t);
  const lift = a === 0 ? 0 : (w - a) / a;
  const flag = Math.abs(lift) > 0.6 ? '  <-- check' : '';
  console.log(
    `  ${t.padEnd(16)} ${pct(pool.length).padStart(6)}   ${a.toFixed(2)}   ${w.toFixed(2)}    ` +
      `${lift >= 0 ? '+' : ''}${(lift * 100).toFixed(0)}%${flag}`,
  );
}
console.log('');
