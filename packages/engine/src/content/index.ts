import type { PatientCase } from '../engine/types';
import { itay } from './patients/itay';
import { noa } from './patients/noa';
import { yigal } from './patients/yigal';
import { alon } from './students/alon';
import { validateCase } from './schema';

export const CASES: Record<string, PatientCase> = { itay, noa, yigal, alon };

export function loadCase(id: string): PatientCase {
  const found = CASES[id];
  if (!found) throw new Error(`unknown case: ${id}`);
  return validateCase(found).case;
}

export { itay, noa, yigal, alon, validateCase };
export * from './crisis';
export * from './picker';
export * from './roles';
