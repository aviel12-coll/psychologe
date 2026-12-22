import { describe, expect, it } from 'vitest';
import {
  CASES,
  itay,
  yoav,
  ROLES,
  ROLE_NAMES,
  SHARED_TECHNIQUES,
  TECHNIQUES,
  meetingOrdinal,
  roleOf,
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
    expect(meetingOrdinal(ROLES.therapist, 2)).toBe('הפגישה השלישית');
    expect(meetingOrdinal(ROLES.teacher, 2)).toBe('השיעור השלישי');
    expect(meetingOrdinal(ROLES.coach, 0)).toBe('המפגש הראשון');
  });

  it('falls back to a numbered form past the written-out ordinals', () => {
    expect(meetingOrdinal(ROLES.therapist, 9)).toBe('פגישה מספר 10');
  });

  it('says something different about an ending in each room', () => {
    const endings = ROLE_NAMES.map((id) => ROLES[id].ended);
    expect(new Set(endings).size).toBe(ROLE_NAMES.length);
  });

  it('writes both voices of the stake, and they are not the same sentence', () => {
    for (const id of ROLE_NAMES) {
      const { m, f } = ROLES[id].stake;
      expect(m.length).toBeGreaterThan(0);
      expect(f).not.toBe(m);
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
    expect(roleOf(yoav.role).stake.m).not.toContain('יחזור');
    expect(roleOf('therapist' as Role).stake.m).toContain('יחזור');
  });
});
