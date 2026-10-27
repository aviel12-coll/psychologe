import type { Condition, GameState, StatRef, Vitals } from './types';

export function readStat(ref: StatRef, state: GameState): number {
  switch (ref.of) {
    case 'vital':
      return state.vitals[ref.key];
    case 'topicTrust':
      return state.topicTrust[ref.topic] ?? 50;
    case 'sessionIndex':
      return state.sessionIndex;
    case 'turnsRemaining':
      return state.turnsRemaining;
    // -1, not 0: "never asked" and "asked, answered not at all" are
    // different things, and content needs to tell them apart.
    case 'finding':
      return state.findings?.phq9[ref.item] ?? -1;
    case 'ideationFinding':
      return state.findings?.ideation ?? 0;
  }
}

export function evaluate(cond: Condition | undefined, state: GameState): boolean {
  if (!cond) return true;
  switch (cond.op) {
    case 'always':
      return true;
    case 'never':
      return false;
    case 'gte':
      return readStat(cond.stat, state) >= cond.value;
    case 'lte':
      return readStat(cond.stat, state) <= cond.value;
    case 'flag':
      return state.flags.includes(cond.flag);
    case 'and':
      return cond.of.every((c) => evaluate(c, state));
    case 'or':
      return cond.of.some((c) => evaluate(c, state));
    case 'not':
      return !evaluate(cond.of, state);
  }
}

/* Builders. Content files read far better with these than with raw objects. */

export const vital = (key: keyof Vitals): StatRef => ({ of: 'vital', key });
export const topic = (name: string): StatRef => ({ of: 'topicTrust', topic: name });
export const session: StatRef = { of: 'sessionIndex' };

export const atLeast = (stat: StatRef, value: number): Condition => ({ op: 'gte', stat, value });
export const atMost = (stat: StatRef, value: number): Condition => ({ op: 'lte', stat, value });
export const hasFlag = (flag: string): Condition => ({ op: 'flag', flag });
export const noFlag = (flag: string): Condition => ({ op: 'not', of: { op: 'flag', flag } });
export const all = (...of: Condition[]): Condition => ({ op: 'and', of });
export const any = (...of: Condition[]): Condition => ({ op: 'or', of });
