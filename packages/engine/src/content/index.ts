import type { Case } from '../engine/types';
import { itay } from './patients/itay';
import { noa } from './patients/noa';
import { yoav } from './students/yoav';
import { yigal } from './patients/yigal';
import { validateCase } from './schema';

export const CASES: Record<string, Case> = { itay, noa, yigal, yoav };

export function loadCase(id: string): Case {
  const found = CASES[id];
  if (!found) throw new Error(`unknown case: ${id}`);
  return validateCase(found).case;
}

export { itay, noa, yigal, yoav, validateCase };
export * from './crisis';
export * from './picker';
export * from './topics';
