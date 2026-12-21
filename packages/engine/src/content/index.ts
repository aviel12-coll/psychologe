import type { PatientCase } from '../engine/types';
import { itay } from './patients/itay';
import { noa } from './patients/noa';
import { ran } from './patients/ran';
import { shira } from './patients/shira';
import { yigal } from './patients/yigal';
import { validateCase } from './schema';

export const CASES: Record<string, PatientCase> = { itay, noa, ran, shira, yigal };

export function loadCase(id: string): PatientCase {
  const found = CASES[id];
  if (!found) throw new Error(`unknown case: ${id}`);
  return validateCase(found).case;
}

export { itay, noa, ran, shira, yigal, validateCase };
export * from './crisis';
export * from './picker';
