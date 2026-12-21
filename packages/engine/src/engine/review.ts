import { techniqueLabelFor } from './presentation';
import { summarize } from './signals';
import type {
  GameState,
  Outcome,
  PatientCase,
  ReviewLineId,
  SessionRecord,
  TechniqueId,
  Vitals,
} from './types';
import type { Voice } from './signals';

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
export const MECHANIC_NOTE = 'ספירות של מהלכים ותורות במשחק. לא מדד קליני.';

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
 *  - `nowhere`:       pleasant, or not, and nothing shifted.
 *  - `allianceOnly`:  he trusted you and never looked at anything.
 *  - `insightAtCost`: he saw it, and the relationship paid for it.
 *  - `insightHeld`:   he saw it and was still in the room afterwards.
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

/**
 * Hebrew ordinals, written out, for the same reason `caseCountLine` in the
 * content picker spells its numbers: "פגישה 3" is a spreadsheet and
 * "הפגישה השלישית" is a sentence. Indexed 0-based to match `SessionRecord`.
 *
 * Feminine, because a therapist's meeting is a פגישה. A case whose role
 * calls it something else overrides both these and the sentences that use
 * them: see `sessionOrdinals` in types.ts for why one without the other is
 * worse than neither.
 */
const ORDINAL = ['הראשונה', 'השנייה', 'השלישית', 'הרביעית', 'החמישית', 'השישית'];

const ordinalFor = (c: PatientCase, index: number): string =>
  (c.presentation?.sessionOrdinals ?? ORDINAL)[index] ?? `מספר ${index + 1}`;

/** Which placeholders each line is given, and therefore may use. */
const PLACEHOLDERS: Record<ReviewLineId, readonly ('session' | 'held' | 'planned')[]> = {
  dropoutAfterFirst: [],
  dropoutAfter: ['session'],
  dropoutCracked: ['session'],
  dropoutWoreThrough: [],
  dropoutNotAFailure: [],
  completed: ['planned'],
  ongoing: ['held', 'planned'],
  arrivalInsightHeld: [],
  arrivalInsightAtCost: [],
  arrivalAllianceOnly: [],
  arrivalNowhere: [],
  opened: ['session'],
};

export const REVIEW_LINE_PLACEHOLDERS: Readonly<typeof PLACEHOLDERS> = PLACEHOLDERS;

/**
 * One line of the account: the case's own wording if it has any, otherwise
 * the default in the patient's gender.
 *
 * An authored line is one string rather than a pair, like `summaryLines`
 * next door: whoever writes a case knows which gender that case is, and
 * asking for both would mean asking for one of them to be dead text.
 */
function lineOf(
  c: PatientCase,
  id: ReviewLineId,
  voice: Voice,
  m: string,
  f: string,
  fill: Partial<Record<'session' | 'held' | 'planned', number>> = {},
): string {
  const authored = c.presentation?.reviewLines?.[id];
  const template = authored ?? (voice === 'f' ? f : m);
  return template.replace(/\{(session|held|planned)\}/g, (token, key: string) => {
    const value = fill[key as 'session' | 'held' | 'planned'];
    if (value === undefined) return token;
    return key === 'session' ? ordinalFor(c, value) : String(value);
  });
}

/* --------------------------------------------------- the account */

/**
 * The outcome, and why it came out that way.
 *
 * One line per ending, and the dropout line names the session the patient
 * stopped after and leaves the judgement out of it.
 */
function closingLines(
  outcome: Outcome,
  held: number,
  planned: number,
  arrival: ArcArrival,
  turningPoints: { opened: number | null; cost: number | null },
  c: PatientCase,
): string[] {
  const voice: Voice = c.voice ?? 'm';
  const line = (
    id: ReviewLineId,
    m: string,
    f: string,
    fill?: Partial<Record<'session' | 'held' | 'planned', number>>,
  ) => lineOf(c, id, voice, m, f, fill);
  const lines: string[] = [];

  switch (outcome) {
    case 'dropout':
      lines.push(
        held === 1
          ? line(
              'dropoutAfterFirst',
              'הוא לא חזר אחרי הפגישה הראשונה.',
              'היא לא חזרה אחרי הפגישה הראשונה.',
            )
          : line(
              'dropoutAfter',
              'הוא הפסיק להגיע אחרי הפגישה {session}.',
              'היא הפסיקה להגיע אחרי הפגישה {session}.',
              { session: held - 1 },
            ),
      );
      lines.push(
        turningPoints.cost !== null
          ? line(
              'dropoutCracked',
              'הקשר נסדק בפגישה {session}, ומשם הוא לא התאושש.',
              'הקשר נסדק בפגישה {session}, ומשם הוא לא התאושש.',
              { session: turningPoints.cost },
            )
          : line(
              'dropoutWoreThrough',
              'הקשר לא נשבר בבת אחת. הוא נשחק לאורך כל הדרך.',
              'הקשר לא נשבר בבת אחת. הוא נשחק לאורך כל הדרך.',
            ),
      );
      // The point of the whole feature, said plainly. A case for another
      // role overrides this one if it overrides nothing else: the comfort
      // on offer here is a therapist's, and it says so.
      lines.push(
        line(
          'dropoutNotAFailure',
          'עזיבה היא תוצאה, לא כישלון. היא אומרת משהו נכון על השעות האלה — ' +
            'וגם מטפלים מנוסים פוגשים אותה.',
          'עזיבה היא תוצאה, לא כישלון. היא אומרת משהו נכון על השעות האלה — ' +
            'וגם מטפלים מנוסים פוגשים אותה.',
        ),
      );
      break;

    case 'completed':
      lines.push(
        line(
          'completed',
          'הוא הגיע לכל {planned} הפגישות, ויצא מהאחרונה בדלת ולא בבריחה.',
          'היא הגיעה לכל {planned} הפגישות, ויצאה מהאחרונה בדלת ולא בבריחה.',
          { planned },
        ),
      );
      break;

    case 'ongoing':
      lines.push(
        line(
          'ongoing',
          'הקשת נעצרה באמצע: {held} מתוך {planned} פגישות. התיק נשאר פתוח.',
          'הקשת נעצרה באמצע: {held} מתוך {planned} פגישות. התיק נשאר פתוח.',
          { held, planned },
        ),
      );
      break;
  }

  switch (arrival) {
    case 'insightHeld':
      lines.push(
        line(
          'arrivalInsightHeld',
          'הוא ראה את הדפוס שלו, והקשר החזיק גם אחרי שראה. זה הדבר הקשה.',
          'היא ראתה את הדפוס שלה, והקשר החזיק גם אחרי שראתה. זה הדבר הקשה.',
        ),
      );
      break;
    case 'insightAtCost':
      lines.push(
        line(
          'arrivalInsightAtCost',
          'הוא הבין משהו, אבל הקשר שילם על זה. תובנה בלי ברית שתחזיק אותה ' +
            'לא נשארת הרבה זמן.',
          'היא הבינה משהו, אבל הקשר שילם על זה. תובנה בלי ברית שתחזיק אותה ' +
            'לא נשארת הרבה זמן.',
        ),
      );
      break;
    case 'allianceOnly':
      lines.push(
        line(
          'arrivalAllianceOnly',
          'בנית קשר טוב ולא עשית בו שימוש. הוא סמך עליך, ולא הסתכל על כלום.',
          'בנית קשר טוב ולא עשית בו שימוש. היא סמכה עליך, ולא הסתכלה על כלום.',
        ),
      );
      break;
    case 'nowhere':
      lines.push(
        line(
          'arrivalNowhere',
          'לאורך כל הקשת לא זז כמעט כלום. לא בקשר ולא בהבנה.',
          'לאורך כל הקשת לא זז כמעט כלום. לא בקשר ולא בהבנה.',
        ),
      );
      break;
  }

  if (turningPoints.opened !== null) {
    lines.push(
      line(
        'opened',
        'הפגישה {session} היא זו שבה הוא נפתח.',
        'הפגישה {session} היא זו שבה היא נפתחה.',
        { session: turningPoints.opened },
      ),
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
export function reviewArc(state: GameState, c: PatientCase): ArcReview | null {
  if (c.mode === 'assessment') return null;

  const voice: Voice = c.voice ?? 'm';

  const sessions: ArcSessionReview[] = state.history.map((r) => {
    const delta = deltaOf(r);
    return {
      index: r.index,
      notes: summarize(r.vitalsBefore, r.vitalsAfter, voice, c.presentation?.summaryLines),
      turnsUsed: r.turnsUsed,
      techniquesUsed: [...r.techniquesUsed],
      delta,
      inert: Math.abs(delta.alliance) < SESSION_MOVED && delta.insight < INSIGHT_MOVED,
    };
  });

  /* The turning points. Strict comparison, so the earliest session wins a
     tie: when two hours moved him equally it was the first one that did
     the work and the second that repeated it.

     The running best is kept as a value rather than looked up again through
     the index that was stored. `index` is a session number, because that is
     what the closing lines say out loud ("הפגישה השלישית"), while `sessions`
     is an array, and an earlier version of this loop compared
     `sessions[opened]`, silently treating the one as the other. Today that
     is the same slot: the reducer appends one record per session from zero,
     so position and session number agree. It is still two different things
     spelled the same way, and the day a save arrives whose history does not
     start at zero the comparison would read the wrong session, or
     dereference nothing at all. Comparing the delta directly needs no such
     invariant. */
  let opened: number | null = null;
  let openedBy = 0;
  let cost: number | null = null;
  let costBy = 0;
  for (const s of sessions) {
    if (s.delta.alliance >= SESSION_MOVED && (opened === null || s.delta.alliance > openedBy)) {
      opened = s.index;
      openedBy = s.delta.alliance;
    }
    if (s.delta.alliance <= -SESSION_MOVED && (cost === null || s.delta.alliance < costBy)) {
      cost = s.index;
      costBy = s.delta.alliance;
    }
  }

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
    .map(([id, count]) => ({ id, label: techniqueLabelFor(id, c), count }))
    // Most used first, ties by id so the order is stable rather than
    // dependent on which technique happened to be seen first.
    .sort((a, b) => b.count - a.count || (a.id < b.id ? -1 : 1));

  return {
    outcome: state.outcome,
    sessionsHeld: sessions.length,
    sessionsPlanned: c.sessions.length,
    sessions,
    turningPoints: { opened, cost },
    arrival,
    tally,
    turnsSpent: sessions.reduce((sum, s) => sum + s.turnsUsed, 0),
    closing: closingLines(state.outcome, sessions.length, c.sessions.length, arrival, {
      opened,
      cost,
    }, c),
  };
}
