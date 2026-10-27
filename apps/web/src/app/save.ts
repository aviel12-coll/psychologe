import { SAVE_KEY, deserialize, serialize } from '@therapy-sim/engine';
import type { GameState } from '@therapy-sim/engine';

/** The browser's half of saving. Everything portable lives in the engine. */

export function save(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, serialize(state));
  } catch {
    // Private mode, blocked storage — a lost save is not worth a crash.
  }
}

export function load(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? deserialize(raw) : null;
  } catch {
    return null;
  }
}

export function clear(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}
