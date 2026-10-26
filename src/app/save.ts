import { SCHEMA_VERSION } from '@/engine/types';
import type { GameState } from '@/engine/types';

/**
 * Saves break the moment the state shape changes, and the shape *will* change
 * — weekly, for a while. Versioning from day one costs one function; adding
 * it in month three costs every save anyone made.
 *
 * Rule: never edit a migration once it has shipped. Add the next one.
 */

const KEY = 'therapy-sim:save:v1';

type Migration = (state: Record<string, unknown>) => Record<string, unknown>;

/** Index i migrates a save at version i -> i + 1. */
const MIGRATIONS: Migration[] = [
  // 0 -> 1: pre-release saves had no sessionStartVitals.
  (s) => ({ ...s, sessionStartVitals: s.sessionStartVitals ?? s.vitals }),
  // 1 -> 2: assessment mode arrived. Arc saves carry none of its fields and
  // must not be given empty ones — `findings: undefined` is what marks a
  // save as an arc run.
  (s) => s,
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

export function save(state: GameState): void {
  try {
    localStorage.setItem(KEY, serialize(state));
  } catch {
    // Private mode, blocked storage — a lost save is not worth a crash.
  }
}

export function load(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? deserialize(raw) : null;
  } catch {
    return null;
  }
}

export function clear(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
