import { evaluate } from './conditions';
import { readSignals, summarize } from './signals';
import { techniqueLabel } from './techniques';
import type { Signal } from './signals';
import type { DebriefRule, GameState, PatientCase, TechniqueId } from './types';

/**
 * Role-aware wording, as selectors over a case.
 *
 * Everything here answers "what does this case call it", and every answer
 * falls back to what the engine said before roles existed, so a therapy case,
 * which carries no `presentation`, reads exactly as it always did. Nothing
 * here moves a vital: the rules of the game are the same whoever the player
 * is pretending to be, and only the words change.
 */

const DEFAULT_SESSION_MARKER = '— פגישה {n} —';
const DEFAULT_TIME_UP = 'השעה נגמרה באמצע משהו.';

export function sessionMarker(c: PatientCase, index: number): string {
  return (c.presentation?.sessionMarker ?? DEFAULT_SESSION_MARKER).replace(
    '{n}',
    String(index + 1),
  );
}

export function timeUpNote(c: PatientCase): string {
  return c.presentation?.timeUpNote ?? DEFAULT_TIME_UP;
}

export function dropoutNote(c: PatientCase): string {
  return (
    c.presentation?.dropoutNote ??
    // The patient, so it is written twice. The second sentence is about the
    // file and is the same either way.
    (c.voice === 'f' ? 'היא לא קבעה פגישה נוספת.' : 'הוא לא קבע פגישה נוספת.') +
      ' התיק נשאר פתוח.'
  );
}

export function didNotFollowLine(c: PatientCase): string {
  return (
    c.presentation?.didNotFollow ??
    (c.voice === 'f'
      ? '(מצמצמת את העיניים) אני לא בטוחה שהבנתי מה אתה שואל.'
      : '(מצמצם את העיניים) אני לא בטוח שהבנתי מה אתה שואל.')
  );
}

/** The move's name as this case's role would say it. */
export function techniqueLabelFor(id: TechniqueId, c: PatientCase): string {
  return c.presentation?.techniqueLabels?.[id] ?? techniqueLabel(id);
}

/** What the player can see, in this case's own observation bands if it has any. */
export function readCaseSignals(state: GameState, c: PatientCase): Signal[] {
  const bands = c.presentation?.signals;
  if (!bands) return readSignals(state, c.voice ?? 'm');
  return bands
    .filter((b) => evaluate(b.when, state))
    .map((b) => ({ channel: b.channel, text: b.text }));
}

/* ------------------------------------------------------- debrief */

export type CaseDebrief = {
  /** One line on how it ended. */
  headline: string;
  strengths: string[];
  growth: string[];
  insights: string[];
  /** Moves the player made, most used first, in the role's vocabulary. Counts of moves, not a score. */
  tally: { id: TechniqueId; label: string; count: number }[];
  /** The per-session gist, as the summary screens said it at the time. */
  sessions: string[][];
};

/**
 * The end of a run, for a case that has authored feedback.
 *
 * A selector, not state, for the same reason `reviewArc` is one: every input
 * is already in the save (flags, the final vitals, the session records), so
 * deriving it means it can never disagree with the history beneath it.
 *
 * Returns null for a case with no `presentation.debrief`, which is every
 * therapy case: they have `reviewArc` and the assessment debrief, and must
 * not be handed a second ending beside those. Also null before the run is
 * over, because feedback on half a conversation is a guess.
 */
export function caseDebrief(state: GameState, c: PatientCase): CaseDebrief | null {
  const authored = c.presentation?.debrief;
  if (!authored) return null;
  if (state.phase !== 'case_closed') return null;

  const pick = (kind: DebriefRule['kind']) =>
    authored.rules.filter((r) => r.kind === kind && evaluate(r.when, state)).map((r) => r.text);

  const counts = new Map<TechniqueId, number>();
  for (const record of state.history) {
    for (const t of record.techniquesUsed) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  const tally = [...counts.entries()]
    .map(([id, count]) => ({ id, label: techniqueLabelFor(id, c), count }))
    .sort((a, b) => b.count - a.count || (a.id < b.id ? -1 : 1));

  return {
    headline: state.outcome === 'dropout' ? authored.dropout : authored.completed,
    strengths: pick('strength'),
    growth: pick('growth'),
    insights: pick('insight'),
    tally,
    sessions: state.history.map((r) => summarize(r.vitalsBefore, r.vitalsAfter, c.voice ?? 'm', c.presentation?.summaryLines)),
  };
}
