import { describe, expect, it } from 'vitest';
import { readSignals, summarize } from '../src/engine/signals';
import type { Vitals } from '../src/engine/types';
import { stateWith } from './helpers';

/**
 * Neither of these functions had a test, which is how summarize spent two
 * months calling Noa הוא. The file's own header already states the rule, that
 * every observation has to be written twice because Hebrew has no neutral
 * third person, and the band table directly above summarize follows it.
 *
 * So these tests aim at the next instance rather than that one. The load
 * bearing assertions are the two sweeps: they do not compare against known
 * strings, they assert a property every line added later must also satisfy.
 *
 * Writing them taught me two things about Hebrew that a naive version of this
 * file got wrong, and both are why the lists below are shaped as they are.
 */

const flat: Vitals = { alliance: 50, distress: 50, insight: 50, defenses: 50 };

/**
 * Forms that can only describe a person, so a female patient must never
 * produce them.
 *
 * Deliberately not including הוא. Hebrew has no neuter, so an inanimate
 * masculine noun takes הוא too, and one signal reads
 * "מתארת את הדפוס, אבל כאילו הוא קורה למישהי אחרת" where הוא is the pattern,
 * not the patient. A blanket ban flags correct feminine text.
 */
const MASCULINE_OF_A_PERSON = ['יצא ', 'נסגר ', 'ראה ', 'מגונן ', 'יוצא ', 'מוצף', 'משנכנס.'];

/**
 * Every string in summarize is about the patient and nothing else, so there
 * the pronoun is unambiguous and can be checked.
 */
const SUMMARY_MASCULINE = [...MASCULINE_OF_A_PERSON, 'הוא ', 'אותו '];

/** Vitals corners that between them trigger every branch and combination. */
const CORNERS: Vitals[] = [
  { ...flat, alliance: 70 },
  { ...flat, alliance: 20 },
  { ...flat, insight: 90 },
  { ...flat, defenses: 90 },
  { ...flat, distress: 90 },
  { alliance: 95, distress: 95, insight: 95, defenses: 95 },
  { alliance: 5, distress: 5, insight: 5, defenses: 5 },
];

describe('summarize', () => {
  it('inflects for a female patient', () => {
    const after: Vitals = { ...flat, alliance: 70 };
    expect(summarize(flat, after, 'm')).toContain('הוא יצא מהחדר פחות לבד משנכנס.');
    expect(summarize(flat, after, 'f')).toContain('היא יצאה מהחדר פחות לבד משנכנסה.');
  });

  it('defaults to masculine, so an un-updated call site still reads', () => {
    const after: Vitals = { ...flat, alliance: 70 };
    expect(summarize(flat, after)).toEqual(summarize(flat, after, 'm'));
  });

  it('says something about a session where nothing moved', () => {
    expect(summarize(flat, flat, 'f')).toEqual(['פגישה שקטה.']);
  });

  it('never leaks a masculine form into a female summary', () => {
    for (const after of CORNERS) {
      for (const line of summarize(flat, after, 'f')) {
        for (const m of SUMMARY_MASCULINE) {
          expect(line, `"${line}" carries the masculine "${m.trim()}"`).not.toContain(m);
        }
      }
    }
  });

  it('produces the same number of notes in either voice', () => {
    for (const after of CORNERS) {
      expect(summarize(flat, after, 'f')).toHaveLength(summarize(flat, after, 'm').length);
    }
  });
});

describe('readSignals', () => {
  it('reads a female patient in the feminine', () => {
    const state = stateWith({ alliance: 10 });
    expect(readSignals(state, 'f')[0]?.text).not.toEqual(readSignals(state, 'm')[0]?.text);
  });

  it('never leaks a masculine form into a female reading', () => {
    for (let v = 0; v <= 100; v += 5) {
      const state = stateWith({ alliance: v, distress: v, insight: v, defenses: v });
      for (const signal of readSignals(state, 'f')) {
        for (const m of MASCULINE_OF_A_PERSON) {
          expect(signal.text, `"${signal.text}" carries "${m.trim()}"`).not.toContain(m);
        }
      }
    }
  });

  it('gives both voices the same bands in the same channels', () => {
    for (let v = 0; v <= 100; v += 5) {
      const state = stateWith({ alliance: v, distress: v, insight: v, defenses: v });
      const m = readSignals(state, 'm');
      const f = readSignals(state, 'f');
      expect(f).toHaveLength(m.length);
      for (let i = 0; i < m.length; i += 1) expect(f[i]?.channel).toEqual(m[i]?.channel);
    }
  });

  it('leaves exactly one band uninflected, and it is the one that may be', () => {
    // A band copy-pasted without inflecting its f string is the mistake this
    // file exists to catch, and it looks fine on the page. But "must differ"
    // is too strong a rule for Hebrew: a present-tense verb like עונה is the
    // same for both genders, so that line is correct as it stands. Pinning
    // the count means a new identical pair fails until someone justifies it.
    const identical = new Set<string>();
    for (let v = 0; v <= 100; v += 5) {
      const state = stateWith({ alliance: v, distress: v, insight: v, defenses: v });
      const m = readSignals(state, 'm');
      const f = readSignals(state, 'f');
      for (let i = 0; i < m.length; i += 1) {
        const masculine = m[i]?.text;
        if (masculine !== undefined && masculine === f[i]?.text) identical.add(masculine);
      }
    }
    expect([...identical]).toEqual(['עונה לשאלה אחרת מזו ששאלת.']);
  });
});
