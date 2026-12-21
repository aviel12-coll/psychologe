import type { PatientCase } from '../engine/types';
import { avi } from './patients/avi';
import { bracha } from './patients/bracha';
import { dana } from './patients/dana';
import { itay } from './patients/itay';
import { noa } from './patients/noa';
import { ran } from './patients/ran';
import { shira } from './patients/shira';
import { yigal } from './patients/yigal';
import { alon } from './students/alon';
import { validateCase } from './schema';

export const CASES: Record<string, PatientCase> = {
  avi,
  bracha,
  dana,
  itay,
  noa,
  ran,
  shira,
  yigal,
  alon,
};

export function loadCase(id: string): PatientCase {
  const found = CASES[id];
  if (!found) throw new Error(`unknown case: ${id}`);
  return validateCase(found).case;
}

export { avi, bracha, dana, itay, noa, ran, shira, yigal, alon, validateCase };
export * from './crisis';
export * from './picker';
export * from './roles';
