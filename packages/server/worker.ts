import { handleApi, toResponse, type ApiRoute } from './http';
import { DEVICE_HEADER, ERROR_UI_KEY, MAX_BODY_BYTES, type ErrorBody } from './protocol';
import { DAILY_CALL_LIMIT, dayKey, dayResetAt, type QuotaStore, type QuotaVerdict } from './quota';

/**
 * Cloudflare Workers entry point.
 *
 * Why Workers and not Vercel: the quota needs a durable counter, and here it
 * is part of the platform on the free plan (a Durable Object), rather than a
 * separate key-value service to sign up for and wire in. And the free plan
 * has no non-commercial clause, which matters for something going to the App
 * Store. The Anthropic SDK lists Workers as a supported runtime: it is
 * fetch-based, so `new Anthropic()` works here unchanged.
 *
 * This file is deliberately thin. All of the behaviour is in `http.ts`,
 * which the dev middleware runs too.
 */

/** The minimum of the Workers runtime we touch, typed by hand so the repo
 *  typechecks without installing `@cloudflare/workers-types`. Install that
 *  package if you want the full set; nothing here depends on it. */
type DurableObjectStorageLike = {
  get<T>(key: string): Promise<T | undefined>;
  put<T>(key: string, value: T): Promise<void>;
};
type DurableObjectStateLike = {
  storage: DurableObjectStorageLike;
  blockConcurrencyWhile?: <T>(fn: () => Promise<T>) => Promise<T>;
};
type DurableObjectStubLike = { fetch(input: Request): Promise<Response> };
type DurableObjectNamespaceLike = {
  idFromName(name: string): unknown;
  get(id: unknown): DurableObjectStubLike;
};

export type Env = {
  /** Set with `wrangler secret put ANTHROPIC_API_KEY`. Never in wrangler.toml. */
  ANTHROPIC_API_KEY?: string;
  /** Bound in wrangler.toml. One object per device id. */
  DEVICE_QUOTA: DurableObjectNamespaceLike;
  /** Origin allowed to call this from a browser. `*` is the default. */
  ALLOWED_ORIGIN?: string;
};

/**
 * One Durable Object per device, holding one number.
 *
 * A Durable Object is single-threaded for its own id, so the read-increment-
 * write below cannot race itself, which a KV namespace could not promise,
 * and which also means the free plan's 1,000-writes-a-day KV ceiling is not
 * a cliff this sits on.
 */
export class DeviceQuota {
  constructor(private readonly state: DurableObjectStateLike) {}

  async fetch(request: Request): Promise<Response> {
    const now = new Date(Number(new URL(request.url).searchParams.get('now')) || Date.now());
    const today = dayKey(now);

    const bump = async (): Promise<number> => {
      const stored = await this.state.storage.get<{ day: string; used: number }>('counter');
      const used = (stored && stored.day === today ? stored.used : 0) + 1;
      await this.state.storage.put('counter', { day: today, used });
      return used;
    };

    // `blockConcurrencyWhile` keeps the read and the write atomic even if a
    // second request for the same device arrives mid-await.
    const used = this.state.blockConcurrencyWhile
      ? await this.state.blockConcurrencyWhile(bump)
      : await bump();

    const verdict: QuotaVerdict = {
      allowed: used <= DAILY_CALL_LIMIT,
      used,
      limit: DAILY_CALL_LIMIT,
      resetAt: dayResetAt(now),
    };
    return new Response(JSON.stringify({ ...verdict, resetAt: verdict.resetAt.toISOString() }), {
      headers: { 'content-type': 'application/json' },
    });
  }
}

class DurableObjectQuotaStore implements QuotaStore {
  constructor(private readonly ns: DurableObjectNamespaceLike) {}

  async reserve(deviceId: string, now: Date): Promise<QuotaVerdict> {
    const stub = this.ns.get(this.ns.idFromName(deviceId));
    const res = await stub.fetch(
      new Request(`https://quota.invalid/reserve?now=${now.getTime()}`, { method: 'POST' }),
    );
    const raw = (await res.json()) as Omit<QuotaVerdict, 'resetAt'> & { resetAt: string };
    return { ...raw, resetAt: new Date(raw.resetAt) };
  }
}

const ROUTES: Record<string, ApiRoute> = {
  '/api/classify': 'classify',
  '/api/respond': 'respond',
};

function cors(env: Env): Record<string, string> {
  return {
    'access-control-allow-origin': env.ALLOWED_ORIGIN ?? '*',
    'access-control-allow-headers': `content-type, ${DEVICE_HEADER}`,
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-max-age': '86400',
  };
}

/** Read at most `MAX_BODY_BYTES`, and refuse rather than buffer more. */
async function readBody(request: Request): Promise<string | null> {
  const declared = request.headers.get('content-length');
  if (declared !== null && Number(declared) > MAX_BODY_BYTES) return null;

  const body = request.body;
  if (!body) return '';

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      size += value.byteLength;
      // A chunked request can lie about, or omit, content-length. This is the
      // check that actually holds.
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  }
  const joined = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    joined.set(chunk, at);
    at += chunk.byteLength;
  }
  return new TextDecoder().decode(joined);
}

/**
 * The SDK reads `ANTHROPIC_API_KEY` from `process.env`, and `classify.ts`
 * constructs its client with no arguments on purpose: the key is a property
 * of the environment, not an argument any caller should be able to pass.
 * With `nodejs_compat` Workers already mirrors secrets into `process.env`;
 * this copies the binding across as well, so a missing `nodejs_compat` flag
 * shows up as a working deploy rather than a mystery 502 on every request.
 */
function adoptKey(env: Env): void {
  if (!env.ANTHROPIC_API_KEY) return;
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  if (proc?.env) {
    proc.env.ANTHROPIC_API_KEY ??= env.ANTHROPIC_API_KEY;
  } else {
    (globalThis as { process?: unknown }).process = {
      env: { ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY },
    };
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    adoptKey(env);
    const headers = cors(env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });

    const route = ROUTES[new URL(request.url).pathname];
    if (!route) return new Response('not found', { status: 404, headers });

    const rawBody = await readBody(request);
    if (rawBody === null) {
      // The one refusal that never reaches `handleApi`, because the body was
      // never read: built by hand, and built from the same table, so the
      // client reads a 413 from here exactly as it reads one from there.
      const body: ErrorBody = { error: 'body_too_large', uiKey: ERROR_UI_KEY.body_too_large };
      return new Response(JSON.stringify(body), {
        status: 413,
        headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
      });
    }

    const result = await handleApi({
      route,
      method: request.method,
      deviceId: request.headers.get(DEVICE_HEADER),
      rawBody,
      quota: new DurableObjectQuotaStore(env.DEVICE_QUOTA),
      log: (message) => console.warn(message),
    });

    const response = await toResponse({ ...result, headers: { ...result.headers, ...headers } });
    return response;
  },
};
