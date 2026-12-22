import type { Case } from '../engine/types';
import { itay } from './patients/itay';
import { noa } from './patients/noa';
import { yoav } from './students/yoav';
import { dana } from './clients/dana';
import { rotem } from './groups/rotem';
import { yigal } from './patients/yigal';
import { validateCase } from './schema';

export const CASES: Record<string, Case> = { itay, noa, yigal, yoav, dana, rotem };

export function loadCase(id: string): Case {
  const found = CASES[id];
  if (!found) throw new Error(`unknown case: ${id}`);
  return validateCase(found).case;
}

export { itay, noa, yigal, yoav, dana, rotem, validateCase };
export * from './crisis';
export * from './picker';
export * from './topics';
