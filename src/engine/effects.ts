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

export function applyEffect(state: GameState, effect: Effect): GameState {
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
  }
}

export function applyEffects(state: GameState, effects: Effect[] | undefined): GameState {
  if (!effects?.length) return state;
  return effects.reduce(applyEffect, state);
}

/**
 * Apply every delayed effect whose time has come, and surface its note.
 * Called once at the start of a session — this is the mechanism behind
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
