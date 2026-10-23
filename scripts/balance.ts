/**
 * Balance harness.
 *
 * Six interacting stats and eight interventions leave intuition behind fast.
 * This plays the whole case thousands of times with a random policy and
 * reports the shape of the outcome space.
 *
 * What to look for:
 *  - success rate far from ~15-35% means the case is trivial or impossible
 *    for a player who is guessing, which is the floor you balance against;
 *  - a technique whose lift is strongly positive everywhere is a dominant
 *    strategy and needs a cost;
 *  - zero dropouts means failure is unreachable, and the stakes are fake.
 *
 * Run: npm run balance
 */
import { loadCase } from '../src/content';
import { availableChoices, initGame, reducer } from '../src/engine/reducer';
import { draw } from '../src/engine/rng';
import type { GameState, TechniqueId } from '../src/engine/types';

const RUNS = Number(process.argv[2] ?? 5000);
const patientCase = loadCase('itay');

/**
 * Arc-scale targets: what "this therapy worked" means at the end of a full
 * 6-8 session case. The reference case is a 2-session slice and cannot reach
 * them — `npm run bestline` puts its ceiling at insight 36 — so a 0% success
 * rate here is expected until the arc is extended. Keep the bar where it
 * belongs rather than lowering it to make the report look healthy.
 */
const INSIGHT_TARGET = 50;
const ALLIANCE_TARGET = 50;

type Result = {
  outcome: GameState['outcome'];
  vitals: GameState['vitals'];
  techniques: TechniqueId[];
  success: boolean;
};

function playRandomly(seed: number): Result {
  let state = initGame(patientCase, seed);
  let cursor = 0;
  const used: TechniqueId[] = [];
  let guard = 0;

  while (state.phase !== 'case_closed' && guard++ < 200) {
    if (state.phase === 'briefing' || state.phase === 'session_summary') {
      state = reducer(state, { type: 'START_SESSION' }, patientCase);
      continue;
    }
    const options = availableChoices(state, patientCase);
    if (options.length === 0) {
      state = reducer(state, { type: 'END_SESSION' }, patientCase);
      continue;
    }
    const d = draw(seed * 7919 + 13, cursor);
    cursor = d.cursor;
    const choice = options[Math.floor(d.value * options.length)] ?? options[0]!;
    used.push(choice.technique);
    state = reducer(state, { type: 'CHOOSE', choiceId: choice.id }, patientCase);
  }

  return {
    outcome: state.outcome,
    vitals: state.vitals,
    techniques: used,
    success:
      state.outcome === 'completed' &&
      state.vitals.insight >= INSIGHT_TARGET &&
      state.vitals.alliance >= ALLIANCE_TARGET,
  };
}

const results = Array.from({ length: RUNS }, (_, i) => playRandomly(i));
const successes = results.filter((r) => r.success);
const pct = (n: number) => `${((n / results.length) * 100).toFixed(1)}%`;
const mean = (f: (r: Result) => number) => (results.reduce((a, r) => a + f(r), 0) / results.length).toFixed(1);

console.log(`\n${RUNS} random playthroughs of "${patientCase.id}"`);
console.log(`target: insight >= ${INSIGHT_TARGET} and alliance >= ${ALLIANCE_TARGET}\n`);
console.log(`  success    ${pct(successes.length)}`);
console.log(`  dropout    ${pct(results.filter((r) => r.outcome === 'dropout').length)}`);
console.log(`  completed  ${pct(results.filter((r) => r.outcome === 'completed').length)}`);
console.log(
  `\n  mean final  alliance ${mean((r) => r.vitals.alliance)}  insight ${mean((r) => r.vitals.insight)}  ` +
    `defenses ${mean((r) => r.vitals.defenses)}  distress ${mean((r) => r.vitals.distress)}`,
);

const rate = (rs: Result[], t: TechniqueId) =>
  rs.reduce((a, r) => a + r.techniques.filter((x) => x === t).length, 0) / Math.max(1, rs.length);

const techniques = [...new Set(results.flatMap((r) => r.techniques))].sort();
console.log('\n  technique          all    winners   lift');
for (const t of techniques) {
  const a = rate(results, t);
  const w = rate(successes, t);
  const lift = a === 0 ? 0 : (w - a) / a;
  const flag = Math.abs(lift) > 0.6 ? '  <-- check' : '';
  console.log(
    `  ${t.padEnd(17)} ${a.toFixed(2)}   ${w.toFixed(2)}    ${lift >= 0 ? '+' : ''}${(lift * 100).toFixed(0)}%${flag}`,
  );
}
console.log('');
