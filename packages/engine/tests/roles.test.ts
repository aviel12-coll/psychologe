import { describe, expect, it } from 'vitest';
import { spentLine } from '../src/engine/review.strings';
import {
  CASES,
  itay,
  yoav,
  ROLES,
  ROLE_NAMES,
  SHARED_TECHNIQUES,
  TECHNIQUES,
  meetingOrdinal,
  isLocalized,
  roleOf,
  t,
  validateCase,
} from '../src/index';
import type { Role, TechniqueId } from '../src/index';

describe('the four roles', () => {
  it('has a profile for every role name, and no orphans', () => {
    expect(Object.keys(ROLES).sort()).toEqual([...ROLE_NAMES].sort());
    for (const id of ROLE_NAMES) expect(ROLES[id].id).toBe(id);
  });

  it('defaults an unmarked case to the therapist, which is what the old ones are', () => {
    expect(roleOf(undefined).id).toBe('therapist');
    expect(roleOf('teacher').id).toBe('teacher');
  });

  it('gives every role the four moves that are not a profession', () => {
    for (const id of ROLE_NAMES) {
      for (const shared of SHARED_TECHNIQUES) {
        expect(ROLES[id].techniques).toContain(shared);
      }
    }
  });

  it('names only moves the registry actually has', () => {
    for (const id of ROLE_NAMES) {
      for (const t of ROLES[id].techniques) expect(TECHNIQUES[t]).toBeDefined();
    }
  });

  /**
   * The one that earns its keep.
   *
   * Every move has to belong to somebody. A technique in the registry that
   * no role can play is dead weight the UI will never show, and the way it
   * happens is a typo in one list rather than a decision.
   */
  it('leaves no move unreachable: every technique belongs to some role', () => {
    const owned = new Set<TechniqueId>(ROLE_NAMES.flatMap((id) => ROLES[id].techniques));
    for (const t of Object.keys(TECHNIQUES) as TechniqueId[]) {
      expect(owned.has(t), `${t} belongs to no role`).toBe(true);
    }
  });

  it('agrees the ordinal with the word it is attached to', () => {
    // פגישה is feminine, שיעור is masculine, and Hebrew will not let that slide.
    expect(meetingOrdinal(ROLES.therapist, 2, 'he')).toBe('הפגישה השלישית');
    expect(meetingOrdinal(ROLES.teacher, 2, 'he')).toBe('השיעור השלישי');
    expect(meetingOrdinal(ROLES.coach, 0, 'he')).toBe('המפגש הראשון');
  });

  it('drops the agreement in English, which does not have it', () => {
    expect(meetingOrdinal(ROLES.therapist, 2, 'en')).toBe('the third session');
    expect(meetingOrdinal(ROLES.teacher, 2, 'en')).toBe('the third lesson');
  });

  it('falls back to a numbered form past the written-out ordinals', () => {
    expect(meetingOrdinal(ROLES.therapist, 9, 'he')).toBe('פגישה מספר 10');
    expect(meetingOrdinal(ROLES.therapist, 9, 'en')).toBe('session 10');
  });

  it('says something different about an ending in each room, in both languages', () => {
    for (const lang of ['he', 'en'] as const) {
      const endings = ROLE_NAMES.map((id) => t(ROLES[id].ended, lang));
      expect(new Set(endings).size).toBe(ROLE_NAMES.length);
    }
  });

  it('writes both voices of the stake, and they are not the same sentence', () => {
    for (const id of ROLE_NAMES) {
      const { m, f } = ROLES[id].stake;
      for (const lang of ['he', 'en'] as const) {
        expect(t(m, lang).length).toBeGreaterThan(0);
        expect(t(f, lang)).not.toBe(t(m, lang));
      }
    }
  });

  /**
   * The gate for this file: a role profile is nine strings and every one of
   * them is on a screen. A half-translated role is the kind of thing that
   * ships, because the Hebrew side still reads perfectly.
   */
  it('translates every word of every role', () => {
    for (const id of ROLE_NAMES) {
      const r = ROLES[id];
      for (const field of [r.you, r.them, r.meeting, r.meetings, r.blurb, r.ended]) {
        expect(isLocalized(field), `${id}: ${JSON.stringify(field)}`).toBe(true);
      }
      expect(isLocalized(r.stake.m), `${id} stake.m`).toBe(true);
      expect(isLocalized(r.stake.f), `${id} stake.f`).toBe(true);
    }
  });
});

describe('a case may only play its own job', () => {
  it('refuses a lesson that offers an interpretation', () => {
    const open = yoav.nodes.l1_open!;
    const lesson = {
      ...yoav,
      nodes: {
        ...yoav.nodes,
        l1_open: {
          ...open,
          choices: [{ ...open.choices[0]!, technique: 'interpretation' as const }],
        },
      },
    };
    expect(() => validateCase(lesson)).toThrow(/a teacher does not have/);
  });

  it('refuses a therapy hour that offers a teacher move', () => {
    const open = itay.nodes.s1_open!;
    const hour = {
      ...itay,
      nodes: {
        ...itay.nodes,
        s1_open: {
          ...open,
          choices: [{ ...open.choices[0]!, technique: 'scaffold' as const }],
        },
      },
    };
    expect(() => validateCase(hour)).toThrow(/a therapist does not have/);
  });

  it('passes every shipped case against its own role', () => {
    for (const c of Object.values(CASES)) {
      const allowed = new Set(roleOf(c.role).techniques);
      for (const node of Object.values(c.nodes)) {
        for (const ch of node.choices) {
          expect(allowed.has(ch.technique), `${c.id}/${node.id}/${ch.id}: ${ch.technique}`).toBe(
            true,
          );
        }
      }
    }
  });
});

describe('the teacher case', () => {

  it('is a teacher case, and is the only one that is not therapy', () => {
    expect(yoav.role).toBe('teacher');
    const roles = Object.values(CASES).map((c) => c.role ?? 'therapist');
    expect(roles.filter((r) => r === 'teacher')).toHaveLength(1);
  });

  it('keeps the tempting shortcut on the screen, and marks it', () => {
    // The whole case is an argument about one route. If nothing sets
    // `told_the_rule`, the route stopped existing and the review has
    // nothing to say about it.
    const flags = Object.values(yoav.nodes)
      .flatMap((n) => n.choices)
      .flatMap((ch) => ch.effects ?? [])
      .flatMap((e) => (e.kind === 'flag' ? (e.add ?? []) : []));
    expect(flags).toContain('told_the_rule');
  });

  it('never asks the player to be a therapist', () => {
    const played = new Set(
      Object.values(yoav.nodes).flatMap((n) => n.choices.map((ch) => ch.technique)),
    );
    for (const t of ['interpretation', 'confrontation', 'psychoeducation'] as TechniqueId[]) {
      expect(played.has(t)).toBe(false);
    }
  });

  it('runs its stake sentence off the role, not off therapy', () => {
    expect(t(roleOf(yoav.role).stake.m, 'he')).not.toContain('יחזור');
    expect(t(roleOf('therapist' as Role).stake.m, 'he')).toContain('יחזור');
    expect(t(roleOf(yoav.role).stake.m, 'en')).toContain('stop trying');
  });
});

describe('counting the hours', () => {
  /**
   * Hebrew will not take a digit in front of a singular noun, and the one
   * that follows has to agree in gender with it. Three roles, two genders,
   * and the number word changes with the noun, which is the kind of thing
   * that reads as a typo rather than as a bug and so never gets reported.
   */
  it('spells the one, and agrees it with the role own noun', () => {
    expect(spentLine(6, 1, ROLES.therapist).he).toBe('6 פניות לאורך פגישה אחת.');
    expect(spentLine(6, 1, ROLES.teacher).he).toBe('6 פניות לאורך שיעור אחד.');
    expect(spentLine(6, 1, ROLES.coach).he).toBe('6 פניות לאורך מפגש אחד.');
  });

  it('uses the plural past one, in each room own word', () => {
    expect(spentLine(12, 4, ROLES.therapist).he).toBe('12 פניות לאורך 4 פגישות.');
    expect(spentLine(12, 4, ROLES.teacher).he).toBe('12 פניות לאורך 4 שיעורים.');
  });

  it('spells the single turn too, on both sides of the sentence', () => {
    expect(spentLine(1, 1, ROLES.therapist).he).toBe('פנייה אחת לאורך פגישה אחת.');
    expect(spentLine(1, 1, ROLES.therapist).en).toBe('One turn across 1 session.');
  });

  it('writes English without the agreement it does not have', () => {
    expect(spentLine(12, 4, ROLES.teacher).en).toBe('12 turns across 4 lessons.');
    expect(spentLine(12, 1, ROLES.teacher).en).toBe('12 turns across 1 lesson.');
  });
});
