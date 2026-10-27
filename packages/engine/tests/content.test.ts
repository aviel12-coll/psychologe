import { describe, expect, it } from 'vitest';
import { CASES, validateCase } from '../src/content';
import { itay } from '../src/content/patients/itay';

describe('content integrity', () => {
  it('every shipped case validates', () => {
    for (const [id, c] of Object.entries(CASES)) {
      expect(() => validateCase(c), id).not.toThrow();
    }
  });

  it('no shipped case has unreachable or dead-end nodes', () => {
    for (const [id, c] of Object.entries(CASES)) {
      expect(validateCase(c).warnings, id).toEqual([]);
    }
  });

  it('catches a dangling next target', () => {
    const broken = structuredClone(itay);
    broken.nodes.s1_open!.choices[0]!.next = { kind: 'node', id: 's1_typo' };
    expect(() => validateCase(broken)).toThrow(/missing node "s1_typo"/);
  });

  it('catches a topic that was never declared', () => {
    const broken = structuredClone(itay);
    broken.nodes.s1_open!.choices[0]!.topic = 'mother';
    expect(() => validateCase(broken)).toThrow(/undeclared topic "mother"/);
  });

  it('catches duplicate choice ids inside one node', () => {
    const broken = structuredClone(itay);
    const node = broken.nodes.s1_open!;
    node.choices.push({ ...node.choices[0]! });
    expect(() => validateCase(broken)).toThrow(/duplicate choice id/);
  });
});
