import { emptyFindings } from './assessment/types';
import { CONFIDENCE_FLOOR, phrasingAdjustment } from './input/types';
import { grade } from './assessment/scoring';
import { evaluate } from './conditions';
import { applyDelta, applyEffects, fireDueEffects } from './effects';
import { pickWeighted } from './rng';
import type { Localized, Text } from '../i18n/lang';
import { roleOf } from './roles';
import { summarize } from './signals';
import { resolveTechnique } from './techniques';
import { SCHEMA_VERSION } from './types';
import type {
  Action,
  Choice,
  DialogueNode,
  GameState,
  Next,
  Case,
  VitalsDelta,
} from './types';

export const isAssessment = (c: Case): boolean => c.mode === 'assessment' && !!c.truth;

/** Below this, the patient stops coming. */
export const DROPOUT_ALLIANCE = 10;

/**
 * What a week apart does on its own.
 *
 * Without this, defenses are a one-way ratchet: content pushes them up far
 * harder than any technique pulls them down, and by session three every
 * patient is a wall regardless of play. Arousal settles between sessions and
 * guardedness eases a little, while the alliance quietly erodes, so ending
 * a session well is not optional.
 */
export const BETWEEN_SESSIONS = { defenses: -8, distress: -10, alliance: -2 };

/**
 * `options.blind` marks a run the player entered without being told who
 * they were meeting, and `options.rngCursor` is for the entry point that
 * drew the patient: that draw is the run's first, so the game must start
 * after it rather than at zero, or the pick would be replayed as the first
 * weighted branch of the session. See `intake.ts`.
 */
export function initGame(
  caseFile: Case,
  seed = 1,
  options: { blind?: boolean; rngCursor?: number } = {},
): GameState {
  return {
    schemaVersion: SCHEMA_VERSION,
    seed,
    rngCursor: options.rngCursor ?? 0,
    caseId: caseFile.id,
    blind: options.blind ?? false,
    phase: 'briefing',
    sessionIndex: 0,
    nodeId: null,
    turnsRemaining: 0,
    vitals: { ...caseFile.initialVitals },
    sessionStartVitals: { ...caseFile.initialVitals },
    topicTrust: Object.fromEntries(caseFile.topics.map((t) => [t, 50])),
    flags: [],
    recentTechniques: [],
    transcript: [],
    pending: [],
    history: [],
    outcome: 'ongoing',
    sessionNotes: [],
    ...(isAssessment(caseFile) ? { findings: emptyFindings() } : {}),
  };
}

/* ------------------------------------------------------- selectors */

export function currentNode(state: GameState, c: Case): DialogueNode | null {
  if (!state.nodeId) return null;
  return c.nodes[state.nodeId] ?? null;
}

/**
 * Widen a `Text` to a pair, so one half can be replaced.
 *
 * A bare string is Hebrew from before the second language, and widening it
 * puts the same Hebrew on both sides: that is what the save test asserts
 * and the honest answer, since there is no English to recover.
 */
function asPair(text: Text): Localized {
  return typeof text === 'string' ? { he: text, en: text } : text;
}

/** The line between one hour and the next, in both languages. */
function sessionDivider(c: Case, sessionIndex: number): Localized {
  if (isAssessment(c)) return { he: '— אינטייק —', en: '— Intake —' };
  const word = roleOf(c.role).meeting;
  const n = sessionIndex + 1;
  return { he: `— ${word.he} ${n} —`, en: `— ${word.en} ${n} —` };
}

/**
 * Resolve the node's text against state: this is how one node serves many runs.
 *
 * Returns authored `Text`, not a sentence. The language is chosen at the
 * screen, never here: the reducer must stay language-free or a save written
 * in one language would reopen in it.
 */
export function nodeText(node: DialogueNode, state: GameState): Text {
  const variant = node.variants?.find((v) => evaluate(v.when, state));
  return variant ? variant.text : node.text;
}

/**
 * Only the choices whose `requires` passes. The same scene offers different
 * moves depending on what you have built with this patient, which is how a
 * small node count yields a large number of distinct playthroughs.
 */
export function availableChoices(state: GameState, c: Case): Choice[] {
  const node = currentNode(state, c);
  if (!node || state.phase !== 'in_session') return [];
  const offered = [...node.choices, ...(c.alwaysAvailable ?? [])];
  return offered.filter((ch) => evaluate(ch.requires, state));
}

/* --------------------------------------------------------- helpers */

function enterNode(state: GameState, c: Case, nodeId: string): GameState {
  const node = c.nodes[nodeId];
  if (!node) throw new Error(`unknown node: ${nodeId}`);
  return {
    ...state,
    nodeId,
    transcript: [...state.transcript, { who: node.speaker, text: nodeText(node, state) }],
  };
}

function resolveNext(
  state: GameState,
  next: Next,
): { state: GameState; target: string | null } {
  switch (next.kind) {
    case 'endSession':
      return { state, target: null };
    case 'node':
      return { state, target: next.id };
    case 'branch':
      return {
        state,
        target: state.vitals[next.key] >= next.threshold ? next.atLeast : next.below,
      };
    case 'weighted': {
      const { index, cursor } = pickWeighted(
        next.options.map((o) => o.weight),
        state.seed,
        state.rngCursor,
      );
      return {
        state: { ...state, rngCursor: cursor },
        target: next.options[index]?.id ?? next.options[0]?.id ?? null,
      };
    }
  }
}

/**
 * One turn, whether it came from a button or from the player's own words.
 * `spoken` is what goes in the transcript; `extra` is the phrasing cost or
 * bonus, which only free text can earn.
 */
function performChoice(
  state: GameState,
  c: Case,
  choice: Choice,
  /**
   * What goes in the transcript: the authored button when they pressed one,
   * a plain string of their own words when they typed. Authored text stays
   * authored, so that switching language repaints the record too.
   */
  spoken: Text,
  extra?: VitalsDelta,
): GameState {
  let next: GameState = {
    ...state,
    transcript: [
      ...state.transcript,
      { who: 'player' as const, text: spoken, technique: choice.technique },
    ],
  };

  // Technique first (state-dependent), then phrasing, then the content's own
  // effects, so a probe reads the alliance the wording just moved.
  const delta = resolveTechnique(choice.technique, next);
  next = { ...next, vitals: applyDelta(next.vitals, delta) };
  if (extra) next = { ...next, vitals: applyDelta(next.vitals, extra) };

  if (choice.topic && delta.alliance) {
    const current = next.topicTrust[choice.topic] ?? 50;
    next = {
      ...next,
      topicTrust: { ...next.topicTrust, [choice.topic]: current + delta.alliance },
    };
  }

  next = applyEffects(next, choice.effects, c.truth);
  next = {
    ...next,
    recentTechniques: [...next.recentTechniques, choice.technique],
    turnsRemaining: next.turnsRemaining - 1,
  };

  const resolved = resolveNext(next, choice.next);
  next = resolved.state;

  if (resolved.target === null) return closeSession(next, c);
  if (next.turnsRemaining <= 0) {
    return closeSession(
      { ...next, sessionNotes: [...next.sessionNotes, 'השעה נגמרה באמצע משהו.'] },
      c,
    );
  }
  return enterNode(next, c, resolved.target);
}

/**
 * Nothing the case authors fits what was said.
 *
 * The turn is still spent and she is a little more guarded, because in the
 * room an unclear question costs you something, but the scene does not move,
 * so the player can try again.
 */
function didNotFollow(state: GameState, c: Case, spoken: string): GameState {
  const puzzled =
    c.voice === 'f'
      ? '(מצמצמת את העיניים) אני לא בטוחה שהבנתי מה אתה שואל.'
      : '(מצמצם את העיניים) אני לא בטוח שהבנתי מה אתה שואל.';

  const next: GameState = {
    ...state,
    transcript: [
      ...state.transcript,
      // No technique: nothing matched, so there is nothing to name.
      { who: 'player' as const, text: spoken, technique: null },
      { who: 'person' as const, text: puzzled },
    ],
    vitals: applyDelta(state.vitals, { defenses: 2 }),
    turnsRemaining: state.turnsRemaining - 1,
  };

  if (next.turnsRemaining <= 0) return closeSession(next, c);
  return next;
}

function closeSession(state: GameState, c: Case): GameState {
  const plan = c.sessions[state.sessionIndex];
  const turnBudget = plan?.turnBudget ?? 0;

  const record = {
    index: state.sessionIndex,
    vitalsBefore: state.sessionStartVitals,
    vitalsAfter: state.vitals,
    techniquesUsed: state.recentTechniques,
    turnsUsed: turnBudget - state.turnsRemaining,
  };

  // An assessment does not end in a summary: it ends with you committing
  // to a read, before you are allowed to choose what to do about it.
  if (isAssessment(c)) {
    return {
      ...state,
      nodeId: null,
      phase: 'formulation',
      allianceAtAssessment: state.vitals.alliance,
      history: [...state.history, record],
    };
  }

  const notes = [...state.sessionNotes, ...summarize(state.sessionStartVitals, state.vitals, c.voice ?? 'm')];
  const nextIndex = state.sessionIndex + 1;

  const droppedOut = state.vitals.alliance <= DROPOUT_ALLIANCE;
  const finished = nextIndex >= c.sessions.length;

  return {
    ...state,
    nodeId: null,
    phase: droppedOut || finished ? 'case_closed' : 'session_summary',
    outcome: droppedOut ? 'dropout' : finished ? 'completed' : 'ongoing',
    sessionIndex: nextIndex,
    history: [...state.history, record],
    sessionNotes: droppedOut
      ? [
          ...notes,
          // A pair, not a sentence, like every other note. It was a bare
          // Hebrew string and only a dropout reached it, which is how it
          // would have survived a translation pass unnoticed.
          {
            he: 'הוא לא קבע פגישה נוספת. התיק נשאר פתוח.',
            en: 'He did not book another appointment. The file stays open.',
          },
        ]
      : notes,
  };
}

/* --------------------------------------------------------- reducer */

/**
 * The entire game. Pure: (state, action) -> state, no IO, no Date.now,
 * no Math.random. Everything else in the app is a view over this.
 */
export function reducer(state: GameState, action: Action, c: Case): GameState {
  switch (action.type) {
    case 'START_SESSION': {
      if (state.phase !== 'briefing' && state.phase !== 'session_summary') return state;
      const plan = c.sessions[state.sessionIndex];
      if (!plan) return { ...state, phase: 'case_closed', outcome: 'completed' };

      let next: GameState = {
        ...state,
        phase: 'in_session',
        turnsRemaining: plan.turnBudget,
        recentTechniques: [],
        sessionNotes: [],
        sessionStartVitals: { ...state.vitals },
        transcript: [
          ...state.transcript,
          {
            who: 'narration' as const,
            /*
             * Written as a pair rather than a sentence, like everything
             * else the reducer puts in the transcript. It was a rendered
             * string and `i18n.test.ts` caught it on its first run: a
             * player who switched language mid-arc would have kept a row
             * of Hebrew dividers through an English transcript.
             *
             * It names the hour with the role's own word, so a teacher's
             * second lesson says lesson and not session.
             */
            text: sessionDivider(c, state.sessionIndex),
          },
        ],
      };
      // A week passed. Then last week's consequences land, before the first
      // word is spoken.
      if (state.sessionIndex > 0) {
        next = { ...next, vitals: applyDelta(next.vitals, BETWEEN_SESSIONS) };
      }
      next = fireDueEffects(next);
      next = { ...next, sessionStartVitals: { ...next.vitals } };
      return enterNode(next, c, plan.entryNode);
    }

    case 'CHOOSE': {
      if (state.phase !== 'in_session') return state;
      const choice = availableChoices(state, c).find((ch) => ch.id === action.choiceId);
      if (!choice) return state;
      return performChoice(state, c, choice, choice.text);
    }

    /**
     * The player typed it themselves. The classification is computed outside
     * the reducer (it is async and impure) and arrives as part of the
     * action, which is what keeps this function pure and the tests honest.
     */
    case 'SAY': {
      if (state.phase !== 'in_session') return state;
      const { classification: cl } = action;
      const choice =
        cl.choiceId === null
          ? undefined
          : availableChoices(state, c).find((ch) => ch.id === cl.choiceId);

      if (!choice || cl.confidence < CONFIDENCE_FLOOR) {
        return didNotFollow(state, c, action.text);
      }
      return performChoice(state, c, choice, action.text, phrasingAdjustment(cl.phrasing));
    }

    case 'END_SESSION':
      if (state.phase !== 'in_session') return state;
      return closeSession(state, c);

    /**
     * Wording only. Guarded to a patient line, because nothing else in the
     * transcript is the engine's to restate, and a rewrite that landed on a
     * therapist line would be putting words in the player's mouth.
     */
    case 'REPHRASE': {
      const entry = state.transcript[action.index];
      if (!entry || entry.who !== 'person' || !action.text.trim()) return state;
      const transcript = [...state.transcript];
      /*
       * Only the half that was rewritten changes.
       *
       * The server fitted the authored line to what the player actually
       * said, in one language. The other language still has its authored
       * line, which is a correct answer, just a stiffer one, and that is
       * precisely the fallback the rephraser already uses when the call
       * fails. Overwriting the pair with the fitted sentence would have
       * been the third place in this file to put a finished sentence into
       * state, and would have followed the player into their save.
       */
      transcript[action.index] = {
        who: 'person',
        text: { ...asPair(entry.text), [action.lang]: action.text },
      };
      return { ...state, transcript };
    }

    case 'SUBMIT_READ':
      if (state.phase !== 'formulation') return state;
      return {
        ...state,
        phase: 'disposition',
        read: {
          severity: action.severity,
          ideation: action.ideation,
          functioning: action.functioning,
        },
      };

    case 'SUBMIT_DISPOSITION': {
      if (state.phase !== 'disposition' || !state.read || !state.findings || !c.truth) {
        return state;
      }
      return {
        ...state,
        phase: 'debrief',
        outcome: 'completed',
        grade: grade(
          c.truth,
          state.findings,
          { ...state.read, disposition: action.disposition },
          state.allianceAtAssessment ?? state.vitals.alliance,
          c.voice ?? 'm',
        ),
      };
    }
  }
}
