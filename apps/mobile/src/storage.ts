import AsyncStorage from '@react-native-async-storage/async-storage';
import { SAVE_KEY, deserialize, serialize } from '@therapy-sim/engine';
import type { GameState } from '@therapy-sim/engine';

/**
 * The phone's half of saving. Everything portable — the format, the version,
 * the migration chain — lives in the engine; this is only where the bytes go.
 *
 * On a phone this matters more than it did in a browser: leaving the app
 * mid-session is normal, not an accident, and coming back to the start of the
 * intake would be its own small betrayal.
 */

export async function save(state: GameState): Promise<void> {
  try {
    await AsyncStorage.setItem(SAVE_KEY, serialize(state));
  } catch {
    // A lost save is not worth a crash.
  }
}

export async function load(): Promise<GameState | null> {
  try {
    const raw = await AsyncStorage.getItem(SAVE_KEY);
    return raw ? deserialize(raw) : null;
  } catch {
    return null;
  }
}

export async function clear(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}
