/**
 * Where the classifier endpoints live, and who is asking.
 *
 * The web app talks to its own dev server on a relative path; the phone has
 * no server of its own and needs an absolute one. Rather than read an
 * environment variable (`import.meta.env` does not exist under Metro, and
 * reaching for it is what would break the iOS build), each app sets this
 * once at startup.
 */
let apiBase = '';

export function setApiBase(url: string): void {
  apiBase = url.replace(/\/$/, '');
}

export function apiUrl(path: string): string {
  return apiBase + path;
}

/**
 * The header the device id travels in.
 *
 * Mirrored from `packages/server/protocol.ts`. The engine is a pure package
 * and must not import the server, so these two constants are kept in step by
 * hand; each file says so.
 */
export const DEVICE_HEADER = 'x-device-id';

let deviceId: string | null = null;

/** Where the id is kept on the web. The phone passes its own in. */
const STORAGE_KEY = 'therapy-sim.device-id';

function randomId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  if (c && typeof c.getRandomValues === 'function') {
    const bytes = c.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Hermes with no crypto polyfill. Collisions only cost two devices a
  // shared allowance, which is a billing rounding error, not a bug.
  return `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}`;
}

/**
 * Tell the engine which device this is.
 *
 * An app that has real storage should read its saved id and call this at
 * startup: see `getDeviceId` for why it matters that the id survives a
 * restart. Call it before the first turn; calling it later just changes who
 * the next request is billed to.
 */
export function setDeviceId(id: string): void {
  deviceId = id;
}

/**
 * This device's id, generated on first use.
 *
 * It exists only so the server can count calls per device: see the long
 * note at the top of `packages/server/quota.ts`. It is not an account, it
 * identifies nobody, and the server stores a single integer against it.
 *
 * On the web this persists in `localStorage`. Anywhere without
 * `localStorage` (React Native), it lasts as long as the process does,
 * which means the quota does not actually bind on the phone until the app
 * calls `setDeviceId` with something it saved. That is a gap in the cost
 * control, not in the game: the app must wire it up.
 */
export function getDeviceId(): string {
  if (deviceId !== null) return deviceId;

  const store = (globalThis as { localStorage?: Storage }).localStorage;
  try {
    const saved = store?.getItem(STORAGE_KEY);
    if (saved) {
      deviceId = saved;
      return saved;
    }
  } catch {
    // Private browsing, or storage disabled. Fall through to a fresh id.
  }

  deviceId = randomId();
  try {
    store?.setItem(STORAGE_KEY, deviceId);
  } catch {
    // Not fatal: an id that lasts one session still caps one session.
  }
  return deviceId;
}

/** Headers every call to the endpoint carries. */
export function apiHeaders(): Record<string, string> {
  return { 'content-type': 'application/json', [DEVICE_HEADER]: getDeviceId() };
}

/**
 * What the server said when it refused on quota grounds.
 *
 * It used to carry `message`, a Hebrew sentence the server wrote. Two
 * languages is what killed that: the server would have had to ship both
 * halves of every sentence and keep them in step with the apps' own copy.
 * So it names a key into the engine's `UI` table instead, and whoever is
 * drawing the screen resolves it in the language that screen is in. That
 * also means a refusal shown before a language switch says the right thing
 * after it, which a stored sentence could not.
 */
export type QuotaRefusal = {
  /** The sentence to show, as a key into `UI`. */
  uiKey: ErrorUiKey;
  /** Calls allowed per day, if the server said. */
  limit?: number;
  /** ISO timestamp of the next reset, if the server said. */
  resetAt?: string;
};

type QuotaListener = (refusal: QuotaRefusal) => void;
const quotaListeners = new Set<QuotaListener>();

/**
 * Subscribe to quota refusals.
 *
 * Both calls in a turn can be refused, and `apiRephrase` returns a plain
 * string with nowhere to put a reason, so the UI learns about it here rather
 * than from a return value. Returns an unsubscribe function.
 */
export function onQuotaExceeded(listener: QuotaListener): () => void {
  quotaListeners.add(listener);
  return () => quotaListeners.delete(listener);
}

/**
 * The `UI` keys a refusal is allowed to name.
 *
 * Narrow on purpose, and checked below: the key arrives over the network,
 * so an unrecognised one is treated as a generic server problem rather than
 * used to index `UI`. A server that shipped a typo would otherwise put
 * `undefined` on a player's screen.
 */
export type ErrorUiKey = 'errNetwork' | 'errServer' | 'errQuota' | 'errTooLong';

const ERROR_UI_KEYS: ErrorUiKey[] = ['errNetwork', 'errServer', 'errQuota', 'errTooLong'];

function asErrorKey(value: unknown): ErrorUiKey | null {
  return ERROR_UI_KEYS.includes(value as ErrorUiKey) ? (value as ErrorUiKey) : null;
}

/** Called by the API clients when the server answers 429. */
export async function reportQuotaRefusal(response: Response): Promise<QuotaRefusal> {
  let refusal: QuotaRefusal = { uiKey: 'errQuota' };
  try {
    const body = (await response.json()) as { uiKey?: unknown; limit?: unknown; resetAt?: unknown };
    refusal = {
      uiKey: asErrorKey(body.uiKey) ?? 'errQuota',
      limit: typeof body.limit === 'number' ? body.limit : undefined,
      resetAt: typeof body.resetAt === 'string' ? body.resetAt : undefined,
    };
  } catch {
    // A 429 with no readable body is still a 429.
  }
  for (const listener of quotaListeners) listener(refusal);
  return refusal;
}
