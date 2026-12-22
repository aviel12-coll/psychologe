import AsyncStorage from '@react-native-async-storage/async-storage';
import { SAVE_KEY, deserialize, serialize } from '@therapy-sim/engine';
import type { GameState } from '@therapy-sim/engine';
import { LANG_STORAGE_KEY, THEME_STORAGE_KEY } from '@therapy-sim/design';

/**
 * The phone's half of saving. Everything portable (the format, the version,
 * the migration chain) lives in the engine; this is only where the bytes go.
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

/**
 * Which look the player chose.
 *
 * A preference and not game state, so it gets its own key rather than a
 * field in the save: starting a fresh case must not reset the app's
 * appearance, and changing the appearance must not touch a session in
 * progress. Stored as the bare name; `theme.ts` decides whether a name
 * read back is still one this build ships.
 */


export async function loadThemeName(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    // The default look is a fine answer to a storage failure.
    return null;
  }
}

export async function saveThemeName(name: string): Promise<void> {
  try {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, name);
  } catch {
    // Costs the preference next launch, never the tap.
  }
}

/**
 * Which language the player chose.
 *
 * The same argument as the theme above, and the same key as the web build
 * reads out of `localStorage`. Sharing the constant buys no shared state,
 * because `AsyncStorage` and `localStorage` are different stores and
 * nothing syncs between them; it buys the guarantee that the key cannot be
 * changed in one app only. `lang.ts` decides whether what comes back is
 * still a language this build ships.
 *
 * Not in the save file, for the reason the whole i18n module exists: the
 * save holds ids and a seed, so it opens in whichever language the app is
 * set to, and clearing your progress does not reset the interface.
 */
export async function loadLang(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(LANG_STORAGE_KEY);
  } catch {
    // Hebrew is a fine answer to a storage failure.
    return null;
  }
}

export async function saveLang(lang: string): Promise<void> {
  try {
    await AsyncStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Costs the preference next launch, never the tap.
  }
}

/**
 * This device's id for the server's per-call quota.
 *
 * The engine keeps it in `localStorage` where there is one; React Native has
 * none, so without this the id is regenerated on every launch and the daily
 * cap never binds: the quota would count a fresh allowance each time the app
 * is opened, which is the same as no quota at all.
 *
 * It is a counter key, not an account: it identifies nobody, and the server
 * stores one integer against it.
 */
const DEVICE_KEY = 'therapy-sim:device-id';

export async function deviceId(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(DEVICE_KEY);
    if (saved) return saved;
    const fresh = makeId();
    await AsyncStorage.setItem(DEVICE_KEY, fresh);
    return fresh;
  } catch {
    // Storage unavailable: a per-launch id is still better than no header.
    return makeId();
  }
}

function makeId(): string {
  const random = globalThis.crypto?.randomUUID?.();
  if (random) return random;
  return `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
