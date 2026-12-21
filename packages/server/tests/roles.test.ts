import { describe, expect, it } from 'vitest';
import { roleWords } from '../roles';
import { systemFor as classifySystem } from '../classify';
import { systemFor as respondSystem } from '../respond';

describe('role words in the prompts', () => {
  it('an absent or unknown role reads as the therapist, as every request did before roles', () => {
    expect(roleWords(undefined)).toEqual(roleWords('therapist'));
    expect(roleWords('astronaut')).toEqual(roleWords('therapist'));
  });

  it('the therapist prompts still speak of a therapist and a patient', () => {
    const w = roleWords('therapist');
    expect(classifySystem(w)).toContain("You classify a therapist's line");
    expect(respondSystem(w)).toContain('שורת דיאלוג של המטופל');
  });

  it('a teacher case never tells the model it is voicing a patient', () => {
    const w = roleWords('teacher');
    const both = classifySystem(w) + respondSystem(w);
    expect(both).toContain('teacher');
    expect(both).toContain('התלמיד');
    expect(both).not.toMatch(/therapist|patient|מטופל|מטפל/);
  });
});
