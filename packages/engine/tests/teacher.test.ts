import { describe, expect, it } from 'vitest';
import { alon, CASES, casesForRole, itay, validateCase } from '../src/content';
import { caseDebrief, readCaseSignals, techniqueLabelFor } from '../src/engine/presentation';
import { availableChoices, currentNode, initGame, nodeText, reducer } from '../src/engine/reducer';
import { mulberry32 } from '../src/engine/rng';
import type { GameState } from '../src/engine/types';

/* ------------------------------------------------------- scaffolding */

/**
 * Play a run by choice id, opening each encounter as needed.
 *
 * Throws on a choice that is not on offer, naming what was, so a content
 * change that reroutes a path fails here with a readable message instead of
 * silently testing a different run.
 */
function play(ids: string[], seed = 3): GameState {
  let s = initGame(alon, seed);
  for (const id of ids) {
    if (s.phase === 'briefing' || s.phase === 'session_summary') {
      s = reducer(s, { type: 'START_SESSION' }, alon);
    }
    const offered = availableChoices(s, alon).map((c) => c.id);
    if (!offered.includes(id)) {
      throw new Error(`"${id}" not offered at ${s.nodeId} (${s.phase}): ${offered.join(', ')}`);
    }
    s = reducer(s, { type: 'CHOOSE', choiceId: id }, alon);
  }
  return s;
}

/** Open the next encounter without choosing anything in it. */
const open = (s: GameState): GameState => reducer(s, { type: 'START_SESSION' }, alon);

const debriefOf = (s: GameState) => {
  const d = caseDebrief(s, alon);
  if (!d) throw new Error('expected a debrief');
  return d;
};

/* Encounter-by-encounter scripts, so paths can share pieces. */

const E1_FIRM = ['e1_open_call', 'e1_remark_firm', 'e1_settle_pass', 'e1_bell_firm'];
const E1_HUMOR = ['e1_open_call', 'e1_remark_humor', 'e1_settle_pass', 'e1_bell_warm'];
const E1_QUIET = ['e1_open_proximity', 'e1_prox_whisper', 'e1_bell_warm'];

/** Calm boundary in class, a curious private talk, a private signal, the counselor together. */
const FIRM = [
  ...E1_FIRM,
  'e2_open_curious', 'e2_shrug_reflect', 'e2_home_validate', 'e2_promise_honest',
  'e2_reading_signal', 'e2_deal_firm', 'e2_close_consult',
  'e3_open_checkin', 'e3_wednesday_adapt', 'e3_decide_counselor', 'e3_r_counselor_stay',
];

/** Humor and defer in class, a light opening, an adjusted task, calling his mother with him. */
const HUMOR = [
  ...E1_HUMOR,
  'e2_open_light', 'e2_shrug_wait', 'e2_home_reflect', 'e2_promise_counselor',
  'e2_reading_task', 'e2_deal_firm', 'e2_close_wait',
  'e3_open_comic', 'e3_wednesday_validate', 'e3_decide_mom', 'e3_r_mom_yes_agree',
];

/** No words in public at all: proximity, a whispered deal, then a structured plan. */
const QUIET = [
  ...E1_QUIET,
  'e2_open_curious', 'e2_shrug_reflect', 'e2_home_validate', 'e2_promise_honest',
  'e2_reading_task', 'e2_deal_warm', 'e2_close_consult',
  'e3_open_comic', 'e3_wednesday_validate', 'e3_decide_plan', 'e3_r_plan_repair',
];

/** Public confrontation, sarcasm, sending him out, threats, a referral. */
const HARSH = [
  'e1_open_phone', 'e1_remark_sarcasm', 'e1_escalate_out', 'e1_out_continue',
  'e2_open_rules', 'e2_defend_threat', 'e2_wall_end', 'e2_close_principal',
];

/** Kind at every turn, and never once says what has to change in class. */
const WARM_ONLY = [
  'e1_open_skip', 'e1_drift_note', 'e1_note_continue', 'e1_bell_warm',
  'e2_open_curious', 'e2_shrug_reflect', 'e2_home_validate', 'e2_promise_secret',
  'e2_reading_comfort', 'e2_close_wait',
  'e3_open_invite', 'e3_honest_validate', 'e3_decide_warm', 'e3_r_warm_watch',
];

/* ------------------------------------------------------------ the case */

describe('the teacher case', () => {
  it('validates with no warnings', () => {
    expect(validateCase(alon).warnings).toEqual([]);
  });

  it('belongs to the teacher role and only to it', () => {
    expect(alon.role).toBe('teacher');
    expect(casesForRole(CASES, 'teacher').map((c) => c.id)).toContain('alon');
    expect(casesForRole(CASES, 'therapist').map((c) => c.id)).not.toContain('alon');
  });

  it('names every move in a teacher\'s words', () => {
    for (const id of [
      'reflection', 'validation', 'openQuestion', 'psychoeducation',
      'interpretation', 'confrontation', 'silence', 'boundary',
    ] as const) {
      expect(alon.presentation?.techniqueLabels?.[id], id).toBeTruthy();
    }
    expect(techniqueLabelFor('psychoeducation', alon)).toBe('הסבר');
  });

  it('opens each encounter with its own marker', () => {
    const s = open(initGame(alon, 1));
    expect(s.transcript[0]?.text).toBe('— מפגש 1 —');
  });

  it('shows classroom observations, never the therapy bands', () => {
    const s = open(initGame(alon, 1));
    const lines = readCaseSignals(s, alon).map((x) => x.text);
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.join(' ')).not.toContain('הטבעת');
  });

  it('has an observation for every alliance level', () => {
    const base = open(initGame(alon, 1));
    for (const a of [0, 10, 20, 20.5, 33, 45, 45.5, 60, 70, 70.5, 85, 100]) {
      const s = { ...base, vitals: { ...base.vitals, alliance: a } };
      const bands = readCaseSignals(s, alon).filter((x) => x.channel === 'frame' || x.channel === 'body');
      expect(bands.length, `alliance ${a}`).toBeGreaterThan(0);
    }
  });
});

/* ---------------------------------------------------------- outcomes */

describe('how it ends', () => {
  it('a respectful path completes, with named strengths and what was going on', () => {
    const s = play(FIRM);
    expect(s.phase).toBe('case_closed');
    expect(s.outcome).toBe('completed');
    const d = debriefOf(s);
    expect(d.headline).toBe(alon.presentation!.debrief!.completed);
    expect(d.strengths.length).toBeGreaterThanOrEqual(3);
    expect(d.insights.length).toBeGreaterThan(0);
    expect(d.insights.join(' ')).toContain('אחותו');
    expect(d.tally[0]?.label).toBeTruthy();
  });

  it('public shaming and threats end with him closed off', () => {
    const harsh = play(HARSH);
    const kind = play(FIRM);
    expect(harsh.phase).toBe('case_closed');
    expect(harsh.outcome).toBe('dropout');
    expect(harsh.vitals.alliance).toBeLessThan(kind.vitals.alliance - 30);
    const d = debriefOf(harsh);
    expect(d.headline).toBe(alon.presentation!.debrief!.dropout);
    expect(d.strengths).toEqual([]);
    // Constructive: the sarcasm line offers the alternative rather than a verdict.
    expect(d.growth.some((g) => g.includes('אם היית ער') && g.includes('נסה'))).toBe(true);
    expect(d.growth.length).toBeGreaterThanOrEqual(3);
  });

  it('warmth with no structure completes, liked and unchanged, and says so', () => {
    const s = play(WARM_ONLY);
    expect(s.outcome).toBe('completed');
    // The relationship is genuinely good, which is the trap.
    expect(s.vitals.alliance).toBeGreaterThanOrEqual(play(FIRM).vitals.alliance);
    const d = debriefOf(s);
    expect(d.growth.some((g) => g.includes('חום בלי מבנה'))).toBe(true);
    expect(d.growth.some((g) => g.includes('סודיות'))).toBe(true);
    expect(s.flags).not.toContain('plan_agreed');
  });

  it('several different strategies all end well, each in its own way', () => {
    const runs = { firm: play(FIRM), humor: play(HUMOR), quiet: play(QUIET) };
    for (const [name, s] of Object.entries(runs)) {
      expect(s.outcome, name).toBe('completed');
      expect(s.vitals.alliance, name).toBeGreaterThan(45);
      expect(debriefOf(s).strengths.length, name).toBeGreaterThan(0);
      expect(s.flags, name).toContain('plan_agreed');
    }
    // Different first moves, different arrangements, different help recruited.
    expect(runs.firm.flags).toContain('calm_boundary');
    expect(runs.firm.flags).toContain('private_signal');
    expect(runs.firm.flags).toContain('stayed_with_him');
    expect(runs.humor.flags).toContain('humor_defer');
    expect(runs.humor.flags).toContain('adjusted_task');
    expect(runs.humor.flags).toContain('mom_informed');
    expect(runs.quiet.flags).toContain('private_first');
    expect(runs.quiet.flags).not.toContain('calm_boundary');
    expect(runs.quiet.flags).not.toContain('humor_defer');
    // And the feedback tells them apart.
    const strengths = Object.values(runs).map((s) => debriefOf(s).strengths.join('|'));
    expect(new Set(strengths).size).toBe(3);
  });

  it('promising total secrecy reads as warm and is named as a promise a teacher cannot keep', () => {
    const honest = debriefOf(play(FIRM));
    expect(honest.strengths.some((x) => x.includes('לא אעשה כלום בלי לדבר איתך'))).toBe(true);
    expect(honest.growth.some((x) => x.includes('סודיות'))).toBe(false);
  });
});

/* -------------------------------------------- consequences arrive later */

describe('earlier choices land later', () => {
  it('covering his stumble in encounter 1 changes how encounter 3 opens', () => {
    const middle = [
      'e1_bell_firm',
      'e2_open_curious', 'e2_shrug_reflect', 'e2_home_validate', 'e2_promise_honest',
      'e2_reading_signal', 'e2_deal_firm', 'e2_close_consult',
    ];
    const covered = open(play(['e1_open_call', 'e1_remark_firm', 'e1_settle_insist', 'e1_stumble_cover', ...middle]));
    const policed = open(play(['e1_open_call', 'e1_remark_firm', 'e1_settle_insist', 'e1_stumble_discipline', ...middle]));
    expect(covered.sessionIndex).toBe(2);
    expect(covered.sessionNotes.join(' ')).toContain('הוא בסדר, המורה הזה');
    expect(policed.sessionNotes.join(' ')).not.toContain('הוא בסדר, המורה הזה');
    expect(covered.vitals.alliance).toBeGreaterThan(policed.vitals.alliance);
  });

  it('sending him to the principal in encounter 1 changes encounter 3\'s scene and choices', () => {
    const toPrincipal = open(
      play([
        'e1_open_call', 'e1_remark_feelings', 'e1_exposed_push', 'e1_escalate_principal',
        'e1_out_follow', 'e1_hall_repair',
        'e2_open_curious', 'e2_shrug_reflect', 'e2_deflect_drawing', 'e2_reading_comfort',
        'e2_close_wait',
      ]),
    );
    const stayed = open(
      play([
        ...E1_FIRM,
        'e2_open_curious', 'e2_shrug_reflect', 'e2_home_validate', 'e2_promise_honest',
        'e2_reading_comfort', 'e2_close_wait',
      ]),
    );
    expect(toPrincipal.phase).toBe('in_session');
    expect(toPrincipal.nodeId).toBe('e3_open');
    const textOf = (s: GameState) => nodeText(currentNode(s, alon)!, s);
    expect(textOf(toPrincipal)).toContain('ההפניה');
    expect(textOf(stayed)).not.toContain('ההפניה');
    const ids = (s: GameState) => availableChoices(s, alon).map((c) => c.id);
    expect(ids(toPrincipal)).toContain('e3_open_quiet');
    expect(ids(stayed)).not.toContain('e3_open_quiet');
  });

  it('the same call home helps or wounds depending on what he had told you', () => {
    const unknowing = open(
      play([...E1_FIRM, 'e2_open_rules', 'e2_defend_threat', 'e2_wall_end', 'e2_close_call']),
    );
    const against = open(
      play([
        ...E1_FIRM,
        'e2_open_curious', 'e2_shrug_reflect', 'e2_home_validate', 'e2_promise_honest',
        'e2_reading_signal', 'e2_deal_firm', 'e2_close_call_known',
      ]),
    );
    expect(unknowing.flags).toContain('mom_informed');
    expect(against.flags).not.toContain('mom_informed');
    expect(against.sessionNotes.join(' ')).toContain('שמע ממנה שהתקשרת');

    const fallout = (s: GameState) => {
      const next = reducer(s, { type: 'CHOOSE', choiceId: 'e3_open_call' }, alon);
      return next.transcript.at(-1)!.text;
    };
    expect(fallout(unknowing)).toContain('מחפשת מישהו');
    expect(fallout(against)).toContain('ביקשתי ממך דבר אחד');
  });

  it('the reading pattern can only be named once the trust is there', () => {
    const at = (alliance: number) => {
      const s = play([...E1_FIRM, 'e2_open_curious', 'e2_shrug_reflect', 'e2_home_validate', 'e2_promise_honest']);
      return availableChoices({ ...s, vitals: { ...s.vitals, alliance } }, alon).map((c) => c.id);
    };
    expect(at(40)).not.toContain('e2_reading_pattern');
    expect(at(70)).toContain('e2_reading_pattern');
  });
});

/* ------------------------------------------------------------ the sweep */

describe('random play', () => {
  it('never throws, always closes, and ends both ways with varied feedback', () => {
    const outcomes = { completed: 0, dropout: 0 };
    const debriefs = new Set<string>();
    for (let seed = 1; seed <= 2000; seed++) {
      let s = initGame(alon, seed);
      let k = 0;
      for (let guard = 0; guard < 100 && s.phase !== 'case_closed'; guard++) {
        if (s.phase !== 'in_session') {
          s = reducer(s, { type: 'START_SESSION' }, alon);
          continue;
        }
        const offered = availableChoices(s, alon);
        expect(offered.length, `seed ${seed} at ${s.nodeId}`).toBeGreaterThan(0);
        const pick = offered[Math.floor(mulberry32(seed * 7919 + k++) * offered.length)]!;
        s = reducer(s, { type: 'CHOOSE', choiceId: pick.id }, alon);
      }
      expect(s.phase, `seed ${seed}`).toBe('case_closed');
      expect(s.outcome === 'completed' || s.outcome === 'dropout').toBe(true);
      outcomes[s.outcome as 'completed' | 'dropout']++;
      const d = debriefOf(s);
      debriefs.add([...d.strengths, ...d.growth].join('|'));
    }
    // Roughly two thirds complete under random play; most dropouts are
    // runs that stacked several public put-downs or threats.
    expect(outcomes.completed).toBeGreaterThan(outcomes.dropout);
    expect(outcomes.dropout).toBeGreaterThan(200);
    expect(debriefs.size).toBeGreaterThan(200);
  });
});

/* ------------------------------------------------------------ guards */

describe('when there is no debrief', () => {
  it('returns null before the run is over', () => {
    expect(caseDebrief(initGame(alon, 1), alon)).toBeNull();
    expect(caseDebrief(open(initGame(alon, 1)), alon)).toBeNull();
    const midway = play(E1_FIRM);
    expect(midway.phase).toBe('session_summary');
    expect(caseDebrief(midway, alon)).toBeNull();
  });

  it('returns null for a therapist case, even a closed one', () => {
    const closed: GameState = { ...initGame(itay, 1), phase: 'case_closed', outcome: 'completed' };
    expect(caseDebrief(closed, itay)).toBeNull();
  });
});

/* ------------------------------------- feedback that has to be true */

/**
 * Regressions from review: every one of these is a debrief line, a variant
 * or an offered move whose sentence was false on some reachable path.
 */
describe('the debrief only says what happened', () => {
  const together = 'שיתפת אותו בהחלטה';
  const honest = 'לא אעשה כלום בלי לדבר איתך';
  const strengthsOf = (s: GameState) => debriefOf(s).strengths.join(' | ');
  const growthOf = (s: GameState) => debriefOf(s).growth.join(' | ');

  // The teacher learns nothing at home, then phones alone.
  const CALLED_ALONE = [
    ...E1_FIRM, 'e2_open_rules', 'e2_defend_threat', 'e2_wall_end', 'e2_close_call',
    'e3_open_call', 'e3_fallout_own', 'e3_decide_refer', 'e3_r_handoff_stay',
  ];
  // He confides, is promised a say, and the teacher phones anyway.
  const CALLED_AGAINST = [
    ...E1_FIRM,
    'e2_open_curious', 'e2_shrug_reflect', 'e2_home_validate', 'e2_promise_honest',
    'e2_reading_signal', 'e2_deal_firm', 'e2_close_call_known',
    'e3_open_call', 'e3_fallout_own', 'e3_decide_refer', 'e3_r_handoff_stay',
  ];

  it('a call made alone is not credited as deciding together', () => {
    const s = play(CALLED_ALONE);
    expect(s.outcome).toBe('completed');
    expect(s.flags).toContain('mom_informed');
    expect(strengthsOf(s)).not.toContain(together);
    // The insight about his mother still applies.
    expect(debriefOf(s).insights.join(' ')).toContain('אמא שלו לא ידעה');
  });

  it('the call made with him is', () => {
    const s = play(HUMOR);
    expect(s.flags).toContain('mom_together');
    expect(strengthsOf(s)).toContain(together);
    expect(strengthsOf(s)).toContain('השיחה עם אמא שלו תהיה ביחד');
  });

  it('a promise is not praised once it has been broken, and the break is named', () => {
    const s = play(CALLED_AGAINST);
    expect(s.flags).toContain('honest_promise');
    expect(strengthsOf(s)).not.toContain(honest);
    expect(strengthsOf(s)).not.toContain(together);
    expect(growthOf(s)).toContain('הבטחת לו משהו');
    expect(strengthsOf(play(FIRM))).toContain(honest);
  });

  it('announcing a report and taking it back is not telling another adult', () => {
    const start = [...E1_FIRM, 'e2_open_curious', 'e2_shrug_reflect', 'e2_home_report'];
    const retracted = play([...start, 'e2_betrayed_slow']);
    const went = play([...start, 'e2_betrayed_hold']);
    expect(retracted.flags).not.toContain('told_counselor_unilateral');
    expect(retracted.flags).toContain('rushed_report');
    expect(went.flags).toContain('told_counselor_unilateral');

    const finish = (s: GameState, rest: string[]) => {
      let out = s;
      for (const id of rest) {
        if (out.phase === 'session_summary') out = open(out);
        out = reducer(out, { type: 'CHOOSE', choiceId: id }, alon);
      }
      return out;
    };
    const done = finish(retracted, [
      'e2_reading_signal', 'e2_deal_firm', 'e2_close_wait',
      'e3_open_checkin', 'e3_wednesday_validate', 'e3_decide_plan', 'e3_r_plan_repair',
    ]);
    expect(done.phase).toBe('case_closed');
    expect(growthOf(done)).not.toContain('שיתפת מבוגר אחר');
    expect(growthOf(done)).toContain('אני חייב לעדכן את היועצת');
  });

  it('a week after the task deal speaks of the comic, not of a signal nobody agreed', () => {
    const task = open(play(HUMOR.slice(0, HUMOR.indexOf('e3_open_comic'))));
    const signal = open(play(FIRM.slice(0, FIRM.indexOf('e3_open_checkin'))));
    const textOf = (s: GameState) => nodeText(currentNode(s, alon)!, s);
    const ids = (s: GameState) => availableChoices(s, alon).map((c) => c.id);

    expect(textOf(task)).toContain('הקומיקס');
    expect(textOf(task)).not.toContain('אצבע');
    expect(ids(task)).toContain('e3_open_comic');
    expect(ids(task)).not.toContain('e3_open_checkin');

    expect(textOf(signal)).toContain('אצבע');
    expect(ids(signal)).toContain('e3_open_checkin');
    expect(ids(signal)).not.toContain('e3_open_comic');
  });

  it('a sick sister is not a disclosure about home', () => {
    const s = play([
      ...E1_FIRM,
      'e2_open_curious', 'e2_shrug_explain', 'e2_deflect_drawing',
      'e2_reading_signal', 'e2_deal_firm', 'e2_close_wait',
      'e3_open_checkin', 'e3_wednesday_validate',
    ]);
    expect(s.nodeId).toBe('e3_decide');
    expect(s.flags).not.toContain('knows_home');
    expect(availableChoices(s, alon).map((c) => c.id)).not.toContain('e3_decide_mom');
  });

  it('a late repair counts as a repair', () => {
    const s = play([
      ...FIRM.slice(0, FIRM.indexOf('e3_wednesday_adapt')),
      'e3_wednesday_rigid', 'e3_hurt_repair', 'e3_decide_plan', 'e3_r_plan_repair',
    ]);
    expect(s.flags).toContain('repaired_late');
    expect(s.phase).toBe('case_closed');
    expect(strengthsOf(s)).toContain('חזרת ותיקנת');
  });

  it('following through and staying in the room are named', () => {
    const s = play(FIRM);
    expect(strengthsOf(s)).toContain('מדברים בשקט ומתקנים');
    expect(strengthsOf(s)).toContain('ולהישאר בחדר');
  });

  it('no thank-you for the signal when he is not looking at you', () => {
    const s = open(play(CALLED_AGAINST.slice(0, CALLED_AGAINST.indexOf('e3_open_call'))));
    expect(s.flags).toContain('private_signal');
    const ids = availableChoices(s, alon).map((c) => c.id);
    expect(ids).not.toContain('e3_open_checkin');
    expect(ids).toContain('e3_open_call');
  });

  it('a talk scheduled after the principal is a talk he comes to', () => {
    const s = open(
      play([
        'e1_open_call', 'e1_remark_feelings', 'e1_exposed_push', 'e1_escalate_principal',
        'e1_out_follow', 'e1_hall_repair',
      ]),
    );
    const text = nodeText(currentNode(s, alon)!, s);
    expect(text).toContain('ובכל זאת הוא בא');
    expect(text).not.toContain('עובר לידך במסדרון');
  });

  it('"what happened in class today" is only offered when something did', () => {
    const quiet = play(['e1_open_proximity', 'e1_prox_whisper']);
    const ids = availableChoices(quiet, alon).map((c) => c.id);
    expect(ids).not.toContain('e1_bell_firm');
    expect(ids).toContain('e1_bell_expect');

    const loud = play(['e1_open_call', 'e1_remark_firm', 'e1_settle_pass']);
    expect(availableChoices(loud, alon).map((c) => c.id)).toContain('e1_bell_firm');
  });

  it('his mother works mornings, not nights', () => {
    const s = play(FIRM.slice(0, FIRM.indexOf('e3_wednesday_adapt')));
    expect(s.transcript.at(-1)!.text).toContain('יצאה למשמרת בשש');
  });
});
