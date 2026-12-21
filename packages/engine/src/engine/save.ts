import { SCHEMA_VERSION } from './types';
import type { GameState } from './types';

/**
 * Serialization and migrations: the platform-independent half of saving.
 *
 * Where the bytes actually go is not the engine's business: the web app uses
 * localStorage, the phone uses AsyncStorage, and a test uses neither. What
 * both need is this: a save written by an older build must still load.
 *
 * Rule: never edit a migration once it has shipped. Add the next one.
 */

type Migration = (state: Record<string, unknown>) => Record<string, unknown>;

/** Index i migrates a save at version i -> i + 1. */
const MIGRATIONS: Migration[] = [
  // 0 -> 1: pre-release saves had no sessionStartVitals.
  (s) => ({ ...s, sessionStartVitals: s.sessionStartVitals ?? s.vitals }),
  // 1 -> 2: assessment mode arrived. Arc saves carry none of its fields and
  // must not be given empty ones: `findings: undefined` is what marks a
  // save as an arc run.
  (s) => s,
  // 2 -> 3: blind intake arrived. Every save written before it came from
  // the picker, where the player chose the patient by name and read the
  // complaint off the card, so `false` is the historically accurate value
  // and not merely the safe default. Written out rather than left to
  // `?? false` at the read site, because `blind` is a required field and a
  // save that reaches the reducer without it is malformed, not permissive.
  (s) => ({ ...s, blind: false }),
];

export function migrate(raw: Record<string, unknown>): GameState {
  let version = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 0;
  let state = raw;

  while (version < SCHEMA_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) throw new Error(`no migration from schema version ${version}`);
    state = step(state);
    version += 1;
  }
  if (version > SCHEMA_VERSION) {
    throw new Error(`save is from a newer version (${version} > ${SCHEMA_VERSION})`);
  }
  return { ...state, schemaVersion: SCHEMA_VERSION } as unknown as GameState;
}

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(json: string): GameState {
  return migrate(JSON.parse(json) as Record<string, unknown>);
}

/** Where a save lives, whatever the platform's storage happens to be. */
export const SAVE_KEY = 'therapy-sim:save:v1';
