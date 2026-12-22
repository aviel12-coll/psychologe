import { describe, expect, it } from 'vitest';
import { CASES, loadCase } from '../src/content';
import { availableChoices, initGame, reducer } from '../src/engine/reducer';
import { ROLES, roleOf } from '../src/engine/roles';
import { reviewArc } from '../src/engine/review';
import { TECHNIQUES } from '../src/engine/techniques';
import { t } from '../src/i18n/lang';
import type { Action, Case, GameState, Role, TechniqueId } from '../src/engine/types';

/**
 * The two rooms that had moves before they had anybody in them.
 *
 * `roles.ts` claimed that one reducer could hold four jobs. The teacher
 * case was the first test of that and these two are the rest of it: a
 * coaching arc, which is the only room whose central move needs a second
 * hour to mean anything, and a group, which is the one that looked like it
 * needed new machinery.
 *
 * What these tests are for is the shape of each hour rather than its
 * prose. A case can be fully translated, fully valid, and still be a
 * conversation where the player has nothing to decide, and nothing else in
 * the suite would say so.
 */

const dana = loadCase('dana');
const rotem = loadCase('rotem');

/** Walk a case, always taking the choice with this technique when offered. */
function playPreferring(c: Case, prefer: TechniqueId[], seed = 5) {
  let s = reducer(initGame(c, seed), { type: 'START_SESSION' }, c);
  const played: string[] = [];
  for (let turn = 0; turn < 30; turn++) {
    const choices = availableChoices(s, c);
    if (choices.length === 0) break;
    const pick = choices.find((ch) => prefer.includes(ch.technique)) ?? choices[0]!;
    played.push(pick.id);
    const next = reducer(s, { type: 'CHOOSE', choiceId: pick.id }, c);
    if (next === s) break;
    s = next;
  }
  return { state: s, played };
}

describe('both rooms are the job they claim to be', () => {
  it('offers only moves its own role owns', () => {
    // `validateCase` enforces this and `loadCase` runs it, so reaching
    // this line already proves it. Asserting anyway, because the thing
    // being protected is the claim that a role is a real constraint and
    // not a label.
    for (const c of [dana, rotem]) {
      const allowed = roleOf(c.role).techniques;
      for (const node of Object.values(c.nodes)) {
        for (const choice of node.choices) {
          expect(allowed, `${c.id}/${choice.id}`).toContain(choice.technique);
        }
      }
    }
  });

  it('uses every move its role has, so no move ships unplayable', () => {
    for (const c of [dana, rotem]) {
      const used = new Set<TechniqueId>();
      for (const node of Object.values(c.nodes)) {
        for (const choice of node.choices) used.add(choice.technique);
      }
      const unused = roleOf(c.role).techniques.filter((id) => !used.has(id));
      // A move the only case in its room never offers is a move nobody
      // can play, which is the same as not having written it.
      expect(unused, `${c.id} never offers`).toEqual([]);
    }
  });

  it('now has a case in every room', () => {
    const rooms = new Set(Object.values(CASES).map((c) => c.role ?? 'therapist'));
    expect([...rooms].sort()).toEqual(['coach', 'facilitator', 'teacher', 'therapist']);
  });
});

describe('the coaching arc', () => {
  const step = (s: GameState, a: Action) => reducer(s, a, dana);

  it('opens where the goal question is the wrong move', () => {
    // The mechanic and the content have to agree about this or the trap
    // is just a trap. `goalFrame` backfires above 65 distress, and she
    // walks in at 70, mid-sentence, straight from work.
    expect(dana.initialVitals.distress).toBeGreaterThan(65);
    const opening = availableChoices(
      step(initGame(dana, 1), { type: 'START_SESSION' }),
      dana,
    );
    expect(opening.map((c) => c.technique)).toContain('goalFrame');
  });

  it('opens where a commitment cannot be meant yet', () => {
    // `commitment` backfires at or below 35 insight: a step agreed before
    // anything is understood is a sentence nobody believes.
    expect(dana.initialVitals.insight).toBeLessThanOrEqual(35);
  });

  it('makes the sharp move cost something until it is earned', () => {
    // `challenge` pays at 70 alliance and punishes at 45 or below. She
    // starts between the two, so the hour decides which one it is.
    expect(dana.initialVitals.alliance).toBeGreaterThan(45);
    expect(dana.initialVitals.alliance).toBeLessThan(70);
  });

  it('leaves the efficient player with a plan and nothing else', () => {
    const { state } = playPreferring(dana, ['goalFrame', 'commitment']);
    expect(state.flags).toContain('made_a_plan');
    expect(state.flags).not.toContain('took_a_step');
  });

  it('lets the patient player arrive at a step she worked out herself', () => {
    const { state } = playPreferring(dana, ['validation', 'reflection', 'openQuestion']);
    expect(state.flags).toContain('took_a_step');
  });

  it('opens the second hour on what the first one actually produced', () => {
    const opener = dana.nodes.c2_open!;
    const conditions = (opener.variants ?? []).map((v) => JSON.stringify(v.when));
    expect(conditions.join(' ')).toContain('took_a_step');
    expect(conditions.join(' ')).toContain('made_a_plan');
  });

  it('does not let her come back triumphant on either route', () => {
    // The point of the second hour is that neither branch is a win. On
    // the good one she did something smaller than she promised; on the
    // other the reason she gives is true.
    const opener = dana.nodes.c2_open!;
    const lines = [opener.text, ...(opener.variants ?? []).map((v) => v.text)];
    for (const line of lines) {
      expect(t(line, 'en').length).toBeGreaterThan(40);
    }
    expect(lines).toHaveLength(3);
  });
});

describe('the group', () => {
  it('tracks one participant, and says so in its own numbers', () => {
    // The design claim: the vitals are Rotem's, not the room's. The guard
    // is what makes that readable, and it starts above the line where
    // inviting her in front of everyone backfires.
    expect(rotem.initialVitals.defenses).toBeGreaterThan(70);
  });

  it('puts the facilitator reflex on the first screen, where it fails', () => {
    const opening = availableChoices(
      reducer(initGame(rotem, 3), { type: 'START_SESSION' }, rotem),
      rotem,
    );
    const invite = opening.find((c) => c.technique === 'invite');
    expect(invite, 'the cold invitation has to be offered to be a trap').toBeDefined();
  });

  it('offers the same invitation later, into a room that can hold it', () => {
    // The move is not wrong. The moment is. If `invite` appeared only at
    // the open, the lesson would be "never invite", which is the opposite
    // of the one this hour is for.
    const nodes = Object.values(rotem.nodes).filter((n) =>
      n.choices.some((c) => c.technique === 'invite'),
    );
    expect(nodes.length).toBeGreaterThan(1);
  });

  it('starts below the pressure where reaching for agreement backfires', () => {
    // `commonGround` punishes above 70 distress. It has to work at the
    // open, because the pleasant route is the one that has to be
    // available for the dead end to mean anything.
    expect(rotem.initialVitals.distress).toBeLessThan(70);
  });

  it('ends a smoothed-over meeting with everyone agreeing', () => {
    const { state } = playPreferring(rotem, ['commonGround']);
    expect(state.flags).toContain('smoothed_over');
    expect(state.flags).not.toContain('room_changed');
  });

  it('speaks in more than one voice without a second speaker type', () => {
    // Amir and Yonatan exist in narration and in her lines. That is the
    // whole of the group support: no new speaker, no second set of
    // vitals, no fork in the reducer.
    const narration = Object.values(rotem.nodes).filter((n) => n.speaker === 'narration');
    expect(narration.length).toBeGreaterThan(2);
    const named = narration.map((n) => t(n.text, 'he')).join(' ');
    expect(named).toContain('אמיר');
  });
});

describe('the move the group needed', () => {
  it('belongs to the facilitator and to nobody else', () => {
    const owners = (Object.keys(ROLES) as Role[]).filter((id) =>
      ROLES[id].techniques.includes('structure'),
    );
    expect(owners).toEqual(['facilitator']);
  });

  it('drops the guard harder than anything else in the file', () => {
    // It is the reason it exists: the quiet person is not being addressed,
    // which is precisely what lets them answer.
    const drop = (id: TechniqueId) => TECHNIQUES[id].base.defenses ?? 0;
    const others = (Object.keys(TECHNIQUES) as TechniqueId[]).filter((id) => id !== 'structure');
    for (const id of others) {
      expect(drop('structure'), `structure vs ${id}`).toBeLessThanOrEqual(drop(id));
    }
  });

  it('fails when it is used to stall', () => {
    const stall = TECHNIQUES.structure.modifiers?.[0];
    expect(stall?.replace).toBe(true);
    expect((stall?.delta.alliance ?? 0)).toBeLessThan(0);
  });
});

describe('the arc screens, in a room that is not therapy', () => {
  /** Play the whole case through to the end, taking the first move each time. */
  function playOut(c: Case, seed = 7): GameState {
    let s = reducer(initGame(c, seed), { type: 'START_SESSION' }, c);
    for (let i = 0; i < 60; i++) {
      if (s.phase === 'case_closed') break;
      if (s.phase === 'session_summary') {
        s = reducer(s, { type: 'START_SESSION' }, c);
        continue;
      }
      const choices = availableChoices(s, c);
      if (choices.length === 0) {
        s = reducer(s, { type: 'END_SESSION' }, c);
        continue;
      }
      const next = reducer(s, { type: 'CHOOSE', choiceId: choices[0]!.id }, c);
      s = next === s ? reducer(s, { type: 'END_SESSION' }, c) : next;
    }
    return s;
  }

  it('closes the coaching arc and writes it in the coach own words', () => {
    const end = playOut(dana);
    expect(end.phase).toBe('case_closed');

    for (const lang of ['he', 'en'] as const) {
      const review = reviewArc(end, dana, lang)!;
      expect(review).not.toBeNull();
      expect(review.role).toBe('coach');
      // Not "sessions of therapy": the closing lines come off the role,
      // and this is the first non-therapy case with more than one hour.
      expect(review.closing.length).toBeGreaterThan(0);
      expect(review.spent).toContain(t(ROLES.coach.meetings, lang));
    }
  });

  it('closes the group in one hour without pretending it was an arc', () => {
    const end = playOut(rotem);
    const review = reviewArc(end, rotem, 'en')!;
    expect(review.role).toBe('facilitator');
    expect(review.sessionsPlanned).toBe(1);
    // One hour, so the singular has to be right on both sides.
    expect(review.spent).toMatch(/1 session\b/);
  });

  it('carries a commitment across the week, as a note in both languages', () => {
    let s = reducer(initGame(dana, 2), { type: 'START_SESSION' }, dana);
    s = reducer(s, { type: 'CHOOSE', choiceId: 'c1_open_validate' }, dana);
    s = reducer(s, { type: 'CHOOSE', choiceId: 'c1_lands_open' }, dana);
    s = reducer(s, { type: 'CHOOSE', choiceId: 'c1_evening_open' }, dana);
    s = reducer(s, { type: 'CHOOSE', choiceId: 'c1_names_validate' }, dana);
    s = reducer(s, { type: 'CHOOSE', choiceId: 'c1_step_commit' }, dana);

    expect(s.flags).toContain('took_a_step');
    expect(s.pending).toHaveLength(1);

    const second = reducer(s, { type: 'START_SESSION' }, dana);
    expect(second.pending).toHaveLength(0);
    const notes = second.sessionNotes;
    expect(notes.map((n) => t(n, 'he')).join(' ')).toContain('הפסקה');
    expect(notes.map((n) => t(n, 'en')).join(' ')).toContain('paragraph');
  });
});

describe('every room can actually be won', () => {
  /**
   * The bug this exists for was in the shipped teacher case and nothing
   * caught it: the best line any player could take ended below the
   * understanding that counts as having understood, and the node where
   * the student sees it was not on that line at all. The case read well,
   * every test passed, and it was unwinnable.
   *
   * `npm run bestline` finds that by walking the whole tree, which is too
   * slow for a suite. This is the cheap version: a greedy search that
   * keeps the best few lines at each depth. It can miss an optimum, so it
   * is only ever asserted in one direction. A pass means the case is
   * winnable; a fail means it very probably is not, and is worth the
   * minute `bestline` takes to confirm.
   */
  function reachableCeiling(c: Case, keep = 60): GameState[] {
    let frontier = [reducer(initGame(c, 1), { type: 'START_SESSION' }, c)];
    const terminal: GameState[] = [];

    for (let depth = 0; depth < 40 && frontier.length; depth++) {
      const next: GameState[] = [];
      for (const s of frontier) {
        if (s.phase === 'case_closed') {
          terminal.push(s);
          continue;
        }
        if (s.phase === 'session_summary' || s.phase === 'briefing') {
          next.push(reducer(s, { type: 'START_SESSION' }, c));
          continue;
        }
        const choices = availableChoices(s, c);
        if (choices.length === 0) {
          next.push(reducer(s, { type: 'END_SESSION' }, c));
          continue;
        }
        for (const choice of choices) {
          const after = reducer(s, { type: 'CHOOSE', choiceId: choice.id }, c);
          if (after !== s) next.push(after);
        }
      }
      // Keep the most promising lines, by the two vitals every room is
      // scored on, plus a nudge for having reached a designed ending.
      frontier = next
        .sort(
          (a, b) =>
            b.vitals.insight + b.vitals.alliance + b.flags.length * 5 -
            (a.vitals.insight + a.vitals.alliance + a.flags.length * 5),
        )
        .slice(0, keep);
    }
    return [...terminal, ...frontier];
  }

  it('lets the student reach the understanding the lesson is scored on', () => {
    const best = reachableCeiling(loadCase('yoav'));
    const top = Math.max(...best.map((s) => s.vitals.insight));
    // `balance.ts` calls the lesson won at 45. It used to top out at 43,
    // which is the whole reason this test is here.
    expect(top).toBeGreaterThanOrEqual(45);
    expect(best.some((s) => !s.flags.includes('told_the_rule'))).toBe(true);
  });

  it('lets the coaching arc end on a step rather than a plan', () => {
    const best = reachableCeiling(dana);
    const won = best.filter(
      (s) =>
        (s.flags.includes('took_a_step') || s.flags.includes('showed_someone')) &&
        !s.flags.includes('made_a_plan'),
    );
    expect(won.length).toBeGreaterThan(0);
  });

  it('lets the room change', () => {
    const best = reachableCeiling(rotem);
    expect(best.some((s) => s.flags.includes('room_changed'))).toBe(true);
  });

  it('keeps every designed ending reachable, including the bad ones', () => {
    // A dead end nobody can land on is not a lesson, and the flags are
    // how the review screen knows which hour this was.
    const endings: [Case, string[]][] = [
      [loadCase('yoav'), ['told_the_rule']],
      [dana, ['made_a_plan', 'took_a_step']],
      [rotem, ['smoothed_over', 'room_changed']],
    ];
    for (const [c, flags] of endings) {
      const reached = new Set(reachableCeiling(c, 120).flatMap((s) => s.flags));
      for (const f of flags) expect([...reached], `${c.id} cannot reach ${f}`).toContain(f);
    }
  });
});
