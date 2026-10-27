import { initGame } from '../src/engine/reducer';
import type { GameState, PatientCase, Vitals } from '../src/engine/types';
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
