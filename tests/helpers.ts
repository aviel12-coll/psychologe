import { initGame } from '@/engine/reducer';
import type { GameState, PatientCase, Vitals } from '@/engine/types';
import { itay } from '@/content/patients/itay';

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
