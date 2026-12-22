import type { Lang, Localized } from '../i18n/lang';
import { t, tAll } from '../i18n/lang';
import { meetingOrdinal, roleOf } from './roles';
import type { RoleProfile } from './roles';
import type { Role } from './types';
import { summarize } from './signals';
import { techniqueLabel } from './techniques';
import type { GameState, Outcome, Case, SessionRecord, TechniqueId, Vitals } from './types';
import type { Voice } from './signals';
import {
  ARRIVAL_LINES,
  REVIEW_LINES,
  cameToAll,
  crackedAt,
  notBackAfter,
  openedAt,
  spentLine,
  stayedToTheEnd,
  stoppedComingAfter,
  stoppedMidArc,
} from './review.strings';
import type { Gendered } from './review.strings';

/**
 * How an arc ends.
 *
 * Assessment cases finish in `assessment/scoring.ts`, which earns its
 * authority honestly: it compares what the player called against an
 * authored truth, and separately against what the patient was willing to
 * say at the alliance the player had built, so it can tell a miss from a
 * silence. An arc has no such truth to compare against. There is no
 * formulation to be right about. Six sessions are about timing and
 * alliance, and the thing that happened is a relationship, not an answer.
 *
 * So this is deliberately not a grade.
 *
 * ## The rule about numbers
 *
 * This game says on its first screen that it is fiction. The assessment
 * debrief gets to make claims because it is checking against something
 * written down. Nothing here is. A single figure out of ten, or a
 * percentage, would be a number invented by this file and read as a
 * clinical measure, and that is the one failure that would make the whole
 * thing dishonest rather than merely rough.
 *
 * Therefore:
 *
 *  - No score. Not aggregated, not normalized, not out of anything.
 *  - Every count this module reports is a count of moves the player made
 *    or turns they spent. Those are game mechanics and are labelled as
 *    such, in the type, in `MECHANIC_NOTE`, and in the text the player
 *    reads.
 *  - The hidden vitals are not printed. `signals.ts` exists because the
 *    player is meant to read a person rather than a dashboard, and
 *    revealing the four numbers at the end would retroactively turn the
 *    whole arc into a dashboard they were not allowed to see. The deltas
 *    are on the returned object so a UI can draw the *shape* of a
 *    relationship over six hours, which is a picture and not a score, but
 *    no sentence this file produces contains one of them.
 *
 * What is left is the thing actually worth having: an account of what
 * happened and why. Which session opened him up, which one cost you, where
 * the insight came from and what it cost, and, if he stopped coming, when
 * the relationship started falling rather than simply that it ended.
 *
 * ## Dropout
 *
 * Dropout is an outcome with a cause, not a loss condition. A patient who
 * walks out after session two has told you something true about those two
 * hours, and the review's job is to say what the hours looked like on the
 * way there. It gets the same structure as a completed arc and the same
 * amount of text. Nothing here calls it a failure.
 *
 * ## Why a selector and not state
 *
 * `grade` is written into `GameState` at SUBMIT_DISPOSITION, because it
 * depends on `allianceAtAssessment`, a value that exists only at the moment
 * the session closed. This does not: `history` keeps `vitalsBefore` and
 * `vitalsAfter` for every session, so the whole review is a pure function
 * of state that is already saved. Storing it would add a field, a
 * migration and a way for a save to carry a review that disagrees with the
 * history underneath it. Deriving it means it also works on every save
 * written before this file existed.
 */

/* --------------------------------------------------- what counts */

/** A gain in insight worth calling a gain, rather than arithmetic drift. */
export const INSIGHT_MOVED = 10;

/**
 * Above this the relationship held; at or below it the patient is barely
 * in the room. `DROPOUT_ALLIANCE` in the reducer is 10, the point at which
 * they stop coming; this is the wider band for "held together", chosen so
 * that surviving the arc at 30 does not get described as a working alliance.
 */
export const ALLIANCE_HELD = 45;

/** A session that moved the relationship, either way, rather than idling. */
const SESSION_MOVED = 8;

/**
 * Said wherever a count appears, because a count is the one kind of number
 * this module is willing to show and the player should be told what it is.
 */
export const MECHANIC_NOTE: Localized = {
  he: 'ספירות של מהלכים ותורות במשחק. לא מדד קליני.',
  en: 'Counts of moves and turns in a game. Not a clinical measure.',
};

/* ----------------------------------------------------- the shapes */

export type ArcSessionReview = {
  /** 0-based, as in `SessionRecord`. */
  index: number;
  /** What the summary said at the time, recomputed from the record. */
  notes: string[];
  turnsUsed: number;
  techniquesUsed: TechniqueId[];
  /**
   * Hidden-model movement across the hour. For drawing a shape only: see
   * the rule about numbers above. Never rendered as a figure.
   */
  delta: Vitals;
  /** Neither the relationship nor the understanding moved. */
  inert: boolean;
};

/** How many times a move was played. A count of button presses. */
export type TechniqueTally = { id: TechniqueId; label: string; count: number };

/**
 * Where the arc arrived, on the two axes the arc is actually about.
 *
 *  - `nowhere`       — pleasant, or not, and nothing shifted.
 *  - `allianceOnly`  — he trusted you and never looked at anything.
 *  - `insightAtCost` — he saw it, and the relationship paid for it.
 *  - `insightHeld`   — he saw it and was still in the room afterwards.
 *
 * Four named situations, not four rungs. `insightHeld` is the hardest to
 * reach and `nowhere` is the emptiest hour, but `allianceOnly` and
 * `insightAtCost` are not ranked against each other: which of them is the
 * better hour depends on the patient, and this file does not know.
 */
export type ArcArrival = 'nowhere' | 'allianceOnly' | 'insightAtCost' | 'insightHeld';

export type ArcReview = {
  outcome: Outcome;
  sessionsHeld: number;
  sessionsPlanned: number;
  sessions: ArcSessionReview[];
  /**
   * The session where the relationship moved most, each way. Null when
   * nothing moved far enough to be worth pointing at: an arc of six quiet
   * hours has no turning point, and inventing one would be a lie about a
   * flat line.
   */
  turningPoints: { opened: number | null; cost: number | null };
  arrival: ArcArrival;
  /** Moves played across the whole arc, most used first. Mechanics. */
  tally: TechniqueTally[];
  turnsSpent: number;
  /**
   * "Nineteen turns across four sessions."
   *
   * Built here rather than at the screen because it needs the role's own
   * plural (a teacher's arc counts lessons) and the counts are already in
   * hand. A component that had to fetch the role to say one footnote was
   * how the web build ended up with that sentence hard-coded in Hebrew.
   */
  spent: string;
  /** Which room this was, so a screen can name its hours without the case. */
  role: Role;
  /** The account the player reads. First line is the outcome and its cause. */
  closing: string[];
};

/* -------------------------------------------------------- helpers */

const deltaOf = (r: SessionRecord): Vitals => ({
  alliance: r.vitalsAfter.alliance - r.vitalsBefore.alliance,
  distress: r.vitalsAfter.distress - r.vitalsBefore.distress,
  insight: r.vitalsAfter.insight - r.vitalsBefore.insight,
  defenses: r.vitalsAfter.defenses - r.vitalsBefore.defenses,
});

/** Pick the gendered form, then the language. Every line below goes through it. */
const say = (pair: Gendered, voice: Voice, lang: Lang): string => t(pair[voice], lang);


/* --------------------------------------------------- the account */

/**
 * The outcome, and why it came out that way.
 *
 * One line per ending, and the dropout line names the session the patient
 * stopped after and leaves the judgement out of it.
 */
function closingLines(
  role: RoleProfile,
  outcome: Outcome,
  held: number,
  planned: number,
  arrival: ArcArrival,
  turningPoints: { opened: number | null; cost: number | null },
  voice: Voice,
  lang: Lang,
): string[] {
  /* Every sentence below that named a פגישה asks the role what the hour is
     called, and `meetingOrdinal` agrees the ordinal with it in Hebrew. The
     alternative, four copies of this function, is four places for the same
     wording to drift, and that doubles again with a second language. */
  const nth = (index: number) => meetingOrdinal(role, index, lang);
  const lastOne = role.meetingGender === 'f' ? 'האחרונה' : 'האחרון';
  const lines: string[] = [];

  switch (outcome) {
    case 'dropout':
      lines.push(
        held === 1
          ? say(notBackAfter(nth(0)), voice, lang)
          : say(stoppedComingAfter(nth(held - 1)), voice, lang),
      );
      lines.push(
        turningPoints.cost !== null
          ? t(crackedAt(nth(turningPoints.cost)), lang)
          : t(REVIEW_LINES.erodedSlowly, lang),
      );
      // The point of the whole feature, said plainly, and said differently
      // in each of the four rooms.
      lines.push(t(role.ended, lang));
      break;

    case 'completed':
      lines.push(
        planned === 1
          ? say(stayedToTheEnd(), voice, lang)
          : say(cameToAll(planned, role.meetings, lastOne), voice, lang),
      );
      break;

    case 'ongoing':
      lines.push(t(stoppedMidArc(held, planned), lang));
      break;
  }

  switch (arrival) {
    case 'insightHeld':
      lines.push(say(ARRIVAL_LINES.insightHeld, voice, lang));
      break;
    case 'insightAtCost':
      lines.push(say(ARRIVAL_LINES.insightAtCost, voice, lang));
      break;
    case 'allianceOnly':
      lines.push(say(ARRIVAL_LINES.allianceOnly, voice, lang));
      break;
    case 'nowhere':
      lines.push(t(REVIEW_LINES.nowhere, lang));
      break;
  }

  if (turningPoints.opened !== null) {
    lines.push(
      say(openedAt(nth(turningPoints.opened), role.meetingGender === 'f'), voice, lang),
    );
  }

  return lines;
}

/* ---------------------------------------------------- the review */

/**
 * The arc's ending, derived from the run.
 *
 * Safe to call at any point: mid-arc it describes the sessions held so
 * far and reports `outcome: 'ongoing'`. At `case_closed` it is the result
 * screen. It returns null only for an assessment case, which has a debrief
 * of its own and must not be handed a second, weaker ending next to it.
 */
export function reviewArc(state: GameState, c: Case, lang: Lang): ArcReview | null {
  if (c.mode === 'assessment') return null;

  const voice: Voice = c.voice ?? 'm';

  const sessions: ArcSessionReview[] = state.history.map((r) => {
    const delta = deltaOf(r);
    return {
      index: r.index,
      notes: tAll(summarize(r.vitalsBefore, r.vitalsAfter, voice), lang),
      turnsUsed: r.turnsUsed,
      techniquesUsed: [...r.techniquesUsed],
      delta,
      inert: Math.abs(delta.alliance) < SESSION_MOVED && delta.insight < INSIGHT_MOVED,
    };
  });

  /* The turning points. Strict comparison, so the earliest session wins a
     tie: when two hours moved him equally it was the first one that did
     the work and the second that repeated it. */
  let opened: ArcSessionReview | null = null;
  let cost: ArcSessionReview | null = null;
  for (const s of sessions) {
    if (s.delta.alliance >= SESSION_MOVED && (opened === null || s.delta.alliance > opened.delta.alliance)) {
      opened = s;
    }
    if (s.delta.alliance <= -SESSION_MOVED && (cost === null || s.delta.alliance < cost.delta.alliance)) {
      cost = s;
    }
  }
  const turningPoints = { opened: opened?.index ?? null, cost: cost?.index ?? null };

  /* Arrival, measured across the whole arc rather than per session, because
     insight accumulates and the alliance is a running balance. The opening
     vitals come from the first session's record: the case's `initialVitals`
     would be wrong for a restored save whose history starts where it does. */
  const first = state.history[0];
  const insightGain = first ? state.vitals.insight - first.vitalsBefore.insight : 0;
  const sawIt = insightGain >= INSIGHT_MOVED;
  const held = state.vitals.alliance > ALLIANCE_HELD && state.outcome !== 'dropout';

  const arrival: ArcArrival = sawIt
    ? held
      ? 'insightHeld'
      : 'insightAtCost'
    : held
      ? 'allianceOnly'
      : 'nowhere';

  /* Moves played. `recentTechniques` is this session's only and is cleared
     at every START_SESSION, so the arc's total has to come from the
     records, which keep each session's list. */
  const counts = new Map<TechniqueId, number>();
  for (const s of sessions) {
    for (const t of s.techniquesUsed) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  const tally: TechniqueTally[] = [...counts.entries()]
    .map(([id, count]) => ({ id, label: techniqueLabel(id, lang), count }))
    // Most used first, ties by id so the order is stable rather than
    // dependent on which technique happened to be seen first.
    .sort((a, b) => b.count - a.count || (a.id < b.id ? -1 : 1));

  const turnsSpent = sessions.reduce((sum, s) => sum + s.turnsUsed, 0);

  return {
    outcome: state.outcome,
    sessionsHeld: sessions.length,
    sessionsPlanned: c.sessions.length,
    sessions,
    turningPoints,
    arrival,
    tally,
    turnsSpent,
    spent: t(spentLine(turnsSpent, sessions.length, roleOf(c.role)), lang),
    role: c.role ?? 'therapist',
    closing: closingLines(
      roleOf(c.role),
      state.outcome,
      sessions.length,
      c.sessions.length,
      arrival,
      turningPoints,
      voice,
      lang,
    ),
  };
}
