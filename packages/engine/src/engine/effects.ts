import {
  discloseBinary,
  discloseIdeation,
  discloseItem,
  SENSITIVITY,
} from './assessment/disclosure';
import type { ClinicalTruth, Findings } from './assessment/types';
import type { Effect, GameState, Vitals, VitalsDelta } from './types';
import { VITAL_KEYS } from './types';

export function clamp100(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n * 100) / 100));
}

export function applyDelta(v: Vitals, d: VitalsDelta): Vitals {
  const out = { ...v };
  for (const k of VITAL_KEYS) {
    const change = d[k];
    if (change !== undefined) out[k] = clamp100(out[k] + change);
  }
  return out;
}

function withFindings(state: GameState, change: Partial<Findings>): GameState {
  if (!state.findings) return state;
  return { ...state, findings: { ...state.findings, ...change } };
}

function addOnce(list: string[], id: string): string[] {
  return list.includes(id) ? list : [...list, id];
}

/**
 * Assessment probes.
 *
 * A probe never writes the truth into the findings: it writes what the
 * patient was willing to say at this alliance. That gap is the mode.
 */
function applyProbe(state: GameState, effect: Effect, truth: ClinicalTruth): GameState {
  const findings = state.findings;
  if (!findings) return state;
  const alliance = state.vitals.alliance;

  switch (effect.kind) {
    case 'probe': {
      const sensitivity = effect.sensitivity ?? SENSITIVITY.mood;
      const reported = discloseItem(truth.phq9[effect.item], alliance, sensitivity);
      return withFindings(state, { phq9: { ...findings.phq9, [effect.item]: reported } });
    }

    case 'probeFunction': {
      const reported = discloseItem(
        truth.functioning[effect.domain],
        alliance,
        SENSITIVITY.functioning,
      );
      return withFindings(state, {
        functioning: { ...findings.functioning, [effect.domain]: reported },
      });
    }

    case 'probeIdeation': {
      const reported = discloseIdeation(truth.ideation, alliance);
      return withFindings(state, {
        askedDirectly: true,
        // Asking again on a better alliance can only add; she does not
        // retract what she already said.
        ideation: Math.max(findings.ideation, reported) as Findings['ideation'],
      });
    }

    case 'probeDetail': {
      /*
       * Sticky, for the reason `discloseBinary` states about itself: "a
       * guarded patient who says 'no' to a plan tells you nothing, because
       * that is also what a guarded patient with a plan says." A second ask
       * at a lower alliance therefore carries no information, and writing its
       * `false` over an earlier `true` is the engine forgetting something the
       * patient already said out loud. `probeIdeation` directly above has
       * carried the same guard since it was written.
       *
       * `false` to `true` still moves, because that direction is the player
       * earning the admission; only the losing direction is refused. The
       * three fields stay tri-state: undefined is never asked, which is not
       * the same as asked and told no.
       *
       * This does not extend to `probeFunction`. The functioning domains are
       * a graded 0-3 report, authored deliberately ungated, and a lower
       * answer at a lower alliance there is the patient minimizing rather
       * than the engine losing a fact. Admissions stick; estimates move.
       */
      switch (effect.detail) {
        case 'plan':
          return withFindings(state, {
            askedPlan: true,
            disclosedPlan: findings.disclosedPlan || discloseBinary(truth.hasPlan, alliance),
          });
        case 'means':
          return withFindings(state, {
            askedMeans: true,
            disclosedMeans: findings.disclosedMeans || discloseBinary(truth.hasMeans, alliance),
          });
        case 'priorAttempt':
          // History is easier to talk about than the present.
          return withFindings(state, {
            askedPriorAttempt: true,
            disclosedPriorAttempt:
              findings.disclosedPriorAttempt || (truth.priorAttempt && alliance >= 45),
          });
      }
      return state;
    }

    case 'noteProtective':
      return withFindings(state, { protective: addOnce(findings.protective, effect.id) });

    case 'noticeSign':
      return withFindings(state, { noticedSigns: addOnce(findings.noticedSigns, effect.id) });

    default:
      return state;
  }
}

export function applyEffect(state: GameState, effect: Effect, truth?: ClinicalTruth): GameState {
  switch (effect.kind) {
    case 'vitals':
      return { ...state, vitals: applyDelta(state.vitals, effect.delta) };

    case 'flag': {
      const removed = new Set(effect.remove ?? []);
      const kept = state.flags.filter((f) => !removed.has(f));
      const added = (effect.add ?? []).filter((f) => !kept.includes(f));
      return { ...state, flags: [...kept, ...added] };
    }

    case 'topicTrust': {
      const current = state.topicTrust[effect.topic] ?? 50;
      return {
        ...state,
        topicTrust: { ...state.topicTrust, [effect.topic]: clamp100(current + effect.delta) },
      };
    }

    case 'delayed':
      return {
        ...state,
        pending: [
          ...state.pending,
          {
            fireAtSession: state.sessionIndex + effect.afterSessions,
            effects: effect.effects,
            ...(effect.note ? { note: effect.note } : {}),
          },
        ],
      };

    case 'probe':
    case 'probeFunction':
    case 'probeIdeation':
    case 'probeDetail':
    case 'noteProtective':
    case 'noticeSign':
      // Silently inert in an arc case, so one content format serves both modes.
      return truth ? applyProbe(state, effect, truth) : state;
  }
}

export function applyEffects(
  state: GameState,
  effects: Effect[] | undefined,
  truth?: ClinicalTruth,
): GameState {
  if (!effects?.length) return state;
  return effects.reduce((s, e) => applyEffect(s, e, truth), state);
}

/**
 * Apply every delayed effect whose time has come, and surface its note.
 * Called once at the start of a session: this is the mechanism behind
 * delayed feedback: you learn what last week's move cost you this week.
 */
export function fireDueEffects(state: GameState): GameState {
  const due = state.pending.filter((p) => p.fireAtSession <= state.sessionIndex);
  if (due.length === 0) return state;

  let next: GameState = {
    ...state,
    pending: state.pending.filter((p) => p.fireAtSession > state.sessionIndex),
  };
  for (const item of due) {
    next = applyEffects(next, item.effects);
    if (item.note) next = { ...next, sessionNotes: [...next.sessionNotes, item.note] };
  }
  return next;
}
