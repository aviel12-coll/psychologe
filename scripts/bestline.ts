/**
 * Ceiling check.
 *
 * `balance.ts` tells you how a guessing player does. This tells you what a
 * perfect player could do: it walks every legal line through the case and
 * reports the best reachable ending. The two numbers together are what you
 * balance against — a case where random play wins is trivial, and a case
 * where perfect play still cannot reach the win condition is broken.
 *
 * Run: npm run bestline
 */
import { loadCase } from '../src/content';
import { availableChoices, initGame, reducer } from '../src/engine/reducer';
import type { GameState } from '../src/engine/types';

const patientCase = loadCase(process.argv[2] ?? 'itay');
const LIMIT = 500_000;

type Best = { score: number; state: GameState; path: string[] };

let best: Best | null = null;
let terminals = 0;

const score = (s: GameState) => s.vitals.insight + s.vitals.alliance;

function walk(state: GameState, path: string[]): void {
  if (terminals > LIMIT) return;

  if (state.phase === 'case_closed') {
    terminals++;
    if (!best || score(state) > best.score) best = { score: score(state), state, path };
    return;
  }
  if (state.phase === 'briefing' || state.phase === 'session_summary') {
    walk(reducer(state, { type: 'START_SESSION' }, patientCase), path);
    return;
  }
  const options = availableChoices(state, patientCase);
  if (options.length === 0) {
    walk(reducer(state, { type: 'END_SESSION' }, patientCase), path);
    return;
  }
  for (const option of options) {
    walk(reducer(state, { type: 'CHOOSE', choiceId: option.id }, patientCase), [...path, option.id]);
  }
}

walk(initGame(patientCase, 1), []);

console.log(`\nceiling for "${patientCase.id}" — ${terminals} terminal states\n`);
if (!best) {
  console.log('  no terminal state reached');
} else {
  const b: Best = best;
  console.log(`  best alliance + insight : ${b.score}`);
  console.log(`  final vitals            : ${JSON.stringify(b.state.vitals)}`);
  console.log(`  outcome                 : ${b.state.outcome}`);
  console.log(`  line                    : ${b.path.join(' > ')}`);
}
console.log('');
