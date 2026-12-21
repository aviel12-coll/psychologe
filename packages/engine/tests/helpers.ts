import { availableChoices, initGame } from '../src/engine/reducer';
import type { Action, GameState, PatientCase, Vitals } from '../src/engine/types';
import { itay } from '../src/content/patients/itay';

export const testCase: PatientCase = itay;

/** A state with the vitals you care about and nothing else in the way. */
export function stateWith(vitals: Partial<Vitals>, overrides: Partial<GameState> = {}): GameState {
  const base = initGame(testCase, 42);
  return {
    ...base,
    phase: 'in_session',
    vitals: { ...base.vitals, ...vitals },
    ...overrides,
  };
}

/* ------------------------------------------------ driving a run */

/**
 * The two phases a run does not leave.
 *
 * `case_closed` ends an arc and `debrief` ends an assessment. Everything
 * else is somewhere a player can still act from, which is what makes these
 * two the stopping condition for any loop that plays a case out.
 */
export const TERMINAL_PHASES: ReadonlySet<string> = new Set(['case_closed', 'debrief']);

/**
 * One move, chosen the way a careless player would choose it.
 *
 * Shared by every test that plays a case through rather than asserting a
 * single transition, so they all exercise the same mix: mostly ordinary
 * choices, a tenth of them free text the classifier could not place, the
 * occasional rephrase of a line already said, and the occasional walking
 * out early.
 *
 * `rnd` must be a seeded stream, not `Math.random`. A failure in a
 * playthrough is worth nothing if it cannot be replayed, and these loops
 * run hundreds of times across eight cases: an unreproducible red run would
 * be the worst possible way to find out something is wrong.
 */
export function nextAction(s: GameState, c: PatientCase, rnd: () => number): Action {
  switch (s.phase) {
    case 'briefing':
    case 'session_summary':
      return { type: 'START_SESSION' };
    case 'formulation':
      return {
        type: 'SUBMIT_READ',
        severity: 'moderate',
        ideation: 2,
        functioning: { work: 1, family: 1, social: 1, selfCare: 1 },
      };
    case 'disposition':
      return { type: 'SUBMIT_DISPOSITION', disposition: ['routineFollowUp', 'bookReview'] };
    default: {
      const open = availableChoices(s, c);
      const r = rnd();
      if (open.length === 0 || r < 0.06) return { type: 'END_SESSION' };
      if (r < 0.16) {
        // Nothing the authors wrote fits: the didNotFollow path.
        return {
          type: 'SAY',
          text: 'מה',
          classification: {
            choiceId: null,
            confidence: 0.9,
            phrasing: { direct: false, leading: false, warmth: 0 },
          },
        };
      }
      if (r < 0.3) {
        const pick = open[Math.floor(rnd() * open.length) % open.length]!;
        return {
          type: 'SAY',
          text: pick.text,
          classification: {
            choiceId: pick.id,
            confidence: 0.8,
            phrasing: { direct: rnd() < 0.5, leading: rnd() < 0.3, warmth: rnd() < 0.5 ? 1 : -1 },
          },
        };
      }
      if (r < 0.34 && s.transcript.length > 0) {
        return {
          type: 'REPHRASE',
          index: Math.floor(rnd() * s.transcript.length) % s.transcript.length,
          text: 'נוסח אחר.',
        };
      }
      const pick = open[Math.floor(rnd() * open.length) % open.length]!;
      return { type: 'CHOOSE', choiceId: pick.id };
    }
  }
}

/**
 * Freeze an object and everything reachable from it.
 *
 * Used to hold the reducer to being a function of its arguments rather than
 * an editor of them. Modules are strict by default, so a write to a frozen
 * object throws instead of being dropped, which turns "the reducer mutated
 * the state it was given" from a bug that shows up three screens later into
 * a `TypeError` on the line that did it.
 */
export function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const v of Object.values(value)) deepFreeze(v);
  return value;
}
