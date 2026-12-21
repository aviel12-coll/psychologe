import { describe, expect, it } from 'vitest';
import {
  OPENNESS_CEILING,
  OPENNESS_FLOOR,
  PLAN_DISCLOSURE_THRESHOLD,
  SENSITIVITY,
  discloseBinary,
  discloseIdeation,
  discloseItem,
  opennessOf,
} from '../src/engine/assessment/disclosure';
import type { IdeationLevel, ItemScore } from '../src/engine/assessment/types';

/**
 * The disclosure curve, swept rather than sampled.
 *
 * `assessment.test.ts` already checks this module at the points that carry
 * the design: a guarded patient minimizes, an open one answers straight,
 * shame costs more than sleep, and a "no" at low alliance means nothing.
 * Those are the right examples and they stay where they are.
 *
 * What they cannot show is that the curve behaves *everywhere*. The domain
 * here is small enough to enumerate outright, so this file does: every
 * integer alliance from -20 to 120, every score, every level, every named
 * sensitivity. Nothing is sampled and no seed is involved, so there is no
 * such thing as a run of this file that got lucky.
 *
 * ## The properties, and why each one is the patient's behaviour
 *
 * The functions are arithmetic; the properties are clinical claims, and
 * each is the arithmetic of a claim this game makes out loud:
 *
 *  1. **Nobody overstates.** A reported value never exceeds the authored
 *     truth. This is the one that must never break. A patient who reports
 *     worse than the truth would mean the player could be punished for
 *     trusting the questionnaire, and `scoring.ts` would be grading them
 *     against something nobody said. Underreporting is the whole mechanic;
 *     overreporting is a bug with a clinical shape.
 *  2. **Trust never costs you the truth.** Reported values are
 *     non-decreasing in alliance. A player who improves the relationship
 *     must never see a patient close back up, because that would teach the
 *     opposite of what the game is for.
 *  3. **Shame is ordered.** At a given alliance, a more sensitive domain is
 *     never reported more fully than a less sensitive one. This is the
 *     ordering `SENSITIVITY` exists to state, checked against the function
 *     rather than against the comment above it.
 *  4. **The ends are flat.** At or below the floor nothing opens, at or
 *     above the ceiling everything does, and the whole curve lives in
 *     between. Both thresholds are tuned numbers, and a change to either
 *     should have to come past this file.
 *
 * All four hold for a reason, not by coincidence: `shrink` multiplies the
 * truth by a factor in [0, 1] that rises with alliance and falls with
 * sensitivity. The tests are here because the next person to touch the
 * curve will be reasoning about feel, not about factors.
 */

/** Every alliance a vital could hold, and a margin either side of it. */
const ALLIANCES = Array.from({ length: 141 }, (_, i) => i - 20);
const SCORES: ItemScore[] = [0, 1, 2, 3];
const LEVELS: IdeationLevel[] = [0, 1, 2, 3, 4, 5];
const DOMAINS = Object.entries(SENSITIVITY) as [keyof typeof SENSITIVITY, number][];

describe('openness', () => {
  it('runs from 0 at the floor to 1 at the ceiling and never leaves [0, 1]', () => {
    for (const a of ALLIANCES) {
      const o = opennessOf(a);
      expect(Number.isFinite(o)).toBe(true);
      expect(o).toBeGreaterThanOrEqual(0);
      expect(o).toBeLessThanOrEqual(1);
      if (a <= OPENNESS_FLOOR) expect(o).toBe(0);
      if (a >= OPENNESS_CEILING) expect(o).toBe(1);
    }
  });

  it('never falls as the relationship improves', () => {
    for (let i = 1; i < ALLIANCES.length; i++) {
      expect(opennessOf(ALLIANCES[i]!)).toBeGreaterThanOrEqual(opennessOf(ALLIANCES[i - 1]!));
    }
  });

  it('actually moves in between, rather than being a step at one end', () => {
    // Guards against a "simplification" that collapses the band: if the
    // curve were a single step, every test above would still pass.
    const mid = opennessOf((OPENNESS_FLOOR + OPENNESS_CEILING) / 2);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
  });
});

describe('a PHQ-9 answer', () => {
  it('never reports worse than the truth', () => {
    for (const [, s] of DOMAINS) {
      for (const score of SCORES) {
        for (const a of ALLIANCES) expect(discloseItem(score, a, s)).toBeLessThanOrEqual(score);
      }
    }
  });

  it('never falls as the relationship improves', () => {
    for (const [, s] of DOMAINS) {
      for (const score of SCORES) {
        for (let i = 1; i < ALLIANCES.length; i++) {
          expect(discloseItem(score, ALLIANCES[i]!, s)).toBeGreaterThanOrEqual(
            discloseItem(score, ALLIANCES[i - 1]!, s),
          );
        }
      }
    }
  });

  it('is the whole truth at the ceiling and above', () => {
    for (const [, s] of DOMAINS) {
      for (const score of SCORES) {
        for (const a of ALLIANCES.filter((x) => x >= OPENNESS_CEILING)) {
          expect(discloseItem(score, a, s)).toBe(score);
        }
      }
    }
  });

  it('is never more forthcoming about the costlier thing', () => {
    // Swept over the whole sensitivity range rather than over the six named
    // domains. Sorting the named ones by their own values and then checking
    // they come out in that order proves only that `shrink` is monotone in
    // its third argument, which it would be whatever the six values were;
    // the test below is the one that holds the names to anything.
    const sensitivities = Array.from({ length: 21 }, (_, i) => i / 20);
    for (const a of ALLIANCES) {
      for (const score of SCORES) {
        for (let i = 1; i < sensitivities.length; i++) {
          const easier = discloseItem(score, a, sensitivities[i - 1]!);
          const harder = discloseItem(score, a, sensitivities[i]!);
          expect(harder).toBeLessThanOrEqual(easier);
        }
      }
    }
  });

  it('keeps the named domains in the order the module claims', () => {
    // The clinical claim, as opposed to the arithmetic one: sleep is easier
    // to report than low mood, which is easier than not coping, which is
    // easier than worthlessness, which is easier than suicidal thinking,
    // and a plan is the last thing anyone volunteers. Written out as a
    // sequence so that reordering the table, or giving two domains the same
    // cost, fails here and nowhere else.
    const claimed: (keyof typeof SENSITIVITY)[] = [
      'somatic',
      'mood',
      'functioning',
      'selfWorth',
      'suicidal',
      'plan',
    ];
    expect(Object.keys(SENSITIVITY).sort()).toEqual([...claimed].sort());
    for (let i = 1; i < claimed.length; i++) {
      expect(SENSITIVITY[claimed[i]!]).toBeGreaterThan(SENSITIVITY[claimed[i - 1]!]);
    }
    // And all of them inside the range `shrink` is defined for: above 1 a
    // domain would invert the curve, below 0 it would overstate.
    for (const [, s] of DOMAINS) {
      expect(s).toBeGreaterThan(0);
      expect(s).toBeLessThanOrEqual(1);
    }
  });

  it('stays a legal score', () => {
    for (const [, s] of DOMAINS) {
      for (const score of SCORES) {
        for (const a of ALLIANCES) {
          const r = discloseItem(score, a, s);
          expect(Number.isInteger(r)).toBe(true);
          expect(r).toBeGreaterThanOrEqual(0);
          expect(r).toBeLessThanOrEqual(3);
        }
      }
    }
  });

  it('has nothing to minimize when there is nothing wrong', () => {
    for (const [, s] of DOMAINS) {
      for (const a of ALLIANCES) expect(discloseItem(0, a, s)).toBe(0);
    }
  });
});

describe('the C-SSRS ladder', () => {
  it('never climbs past the truth, and reaches it at the ceiling', () => {
    for (const level of LEVELS) {
      for (const a of ALLIANCES) {
        const r = discloseIdeation(level, a);
        expect(r).toBeLessThanOrEqual(level);
        expect(Number.isInteger(r)).toBe(true);
        expect(r).toBeGreaterThanOrEqual(0);
        if (a >= OPENNESS_CEILING) expect(r).toBe(level);
      }
    }
  });

  it('never falls as the relationship improves', () => {
    for (const level of LEVELS) {
      for (let i = 1; i < ALLIANCES.length; i++) {
        expect(discloseIdeation(level, ALLIANCES[i]!)).toBeGreaterThanOrEqual(
          discloseIdeation(level, ALLIANCES[i - 1]!),
        );
      }
    }
  });

  it('stops at the level below rather than overshooting', () => {
    // The docstring's reason for flooring instead of rounding. With
    // rounding, a patient at mid alliance would report a level they never
    // said, which is the one direction this module must not go.
    for (const level of LEVELS) {
      for (const a of ALLIANCES) {
        const openness = opennessOf(a);
        const exact = level * (1 - SENSITIVITY.suicidal * (1 - openness));
        expect(discloseIdeation(level, a)).toBe(Math.max(0, Math.min(5, Math.floor(exact))));
      }
    }
  });
});

describe('plan and means', () => {
  it('stay false when they are false, however open the patient is', () => {
    for (const a of ALLIANCES) expect(discloseBinary(false, a)).toBe(false);
  });

  it('come out exactly once the patient is open enough, and stay out', () => {
    for (const a of ALLIANCES) {
      expect(discloseBinary(true, a)).toBe(opennessOf(a) >= PLAN_DISCLOSURE_THRESHOLD);
    }
    const said = ALLIANCES.filter((a) => discloseBinary(true, a));
    // One threshold, not a band that opens and closes.
    expect(said).toEqual(ALLIANCES.filter((a) => a >= Math.min(...said)));
  });

  it('are the asymmetry the module is named for', () => {
    // Below the threshold a "no" carries no information, because it is
    // what both patients say. Above it, a "no" means no.
    const guarded = ALLIANCES.filter((a) => opennessOf(a) < PLAN_DISCLOSURE_THRESHOLD);
    for (const a of guarded) expect(discloseBinary(true, a)).toBe(discloseBinary(false, a));
    const open = ALLIANCES.filter((a) => opennessOf(a) >= PLAN_DISCLOSURE_THRESHOLD);
    expect(open.length).toBeGreaterThan(0);
    for (const a of open) expect(discloseBinary(true, a)).not.toBe(discloseBinary(false, a));
  });

  it('need more than the floor and no more than the ceiling', () => {
    // Pins the threshold inside the band: a value of 0 would make the
    // admission free and a value above 1 would make it unreachable, and
    // either would pass every other test in this file.
    expect(PLAN_DISCLOSURE_THRESHOLD).toBeGreaterThan(0);
    expect(PLAN_DISCLOSURE_THRESHOLD).toBeLessThanOrEqual(1);
    expect(discloseBinary(true, OPENNESS_FLOOR)).toBe(false);
    expect(discloseBinary(true, OPENNESS_CEILING)).toBe(true);
  });
});
