import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { parse } = vi.hoisted(() => ({ parse: vi.fn() }));

vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    readonly messages = { parse };
  },
}));

import worker, { DeviceQuota, type Env } from '../worker';
import { DEVICE_HEADER, MAX_BODY_BYTES } from '../protocol';
import { DAILY_CALL_LIMIT } from '../quota';

/**
 * The usage line is silenced here, not disabled.
 *
 * Every stubbed model call emits one, and with the SDK mocked they are all
 * zeros, so they would add a dozen lines of noise to a run that is checking
 * something else entirely. usage.test.ts asserts the line's contents, which
 * is where that belongs. Silencing it per file rather than globally keeps a
 * stray console.log somewhere else visible.
 */
beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
});


/**
 * The Worker entry point, run in plain node.
 *
 * It needs no Workers runtime because it touches almost none of one: `fetch`,
 * `Request` and `Response` are web standards node has had for years, and the
 * single platform-specific thing, the Durable Object, is reached through an
 * interface this file fakes. If a test here ever needs `wrangler`, something
 * in `worker.ts` has stopped being thin.
 *
 * What is actually being tested is the part a browser depends on and no other
 * transport exercises: the preflight, and whether the CORS headers survive on
 * the error replies as well as the good one. A 429 the browser cannot read is
 * indistinguishable from the network being down.
 */

const DEVICE = 'a1b2c3d4-0000-4000-8000-000000000000';
/** Stands in for the Pages origin. The real one goes in `wrangler.toml`. */
const ORIGIN = 'https://example.github.io';

/** One `DeviceQuota` per id, in a Map, exactly as the platform would. */
function fakeNamespace(): Env['DEVICE_QUOTA'] & { objects: Map<string, DeviceQuota> } {
  const objects = new Map<string, DeviceQuota>();
  return {
    objects,
    idFromName: (name: string) => name,
    get(id: unknown) {
      const key = String(id);
      let object = objects.get(key);
      if (!object) {
        object = newDeviceQuota();
        objects.set(key, object);
      }
      const stub = object;
      return { fetch: (input: Request) => stub.fetch(input) };
    },
  };
}

/** A `DeviceQuota` over a Map, with the atomicity hook the platform provides. */
function newDeviceQuota(
  opts: { blockConcurrency?: boolean } = {},
): DeviceQuota & { seen: string[] } {
  const data = new Map<string, unknown>();
  const seen: string[] = [];
  const state = {
    storage: {
      get: async <T,>(key: string) => data.get(key) as T | undefined,
      put: async <T,>(key: string, value: T) => void data.set(key, value),
    },
    ...(opts.blockConcurrency === false
      ? {}
      : {
          blockConcurrencyWhile: <T,>(fn: () => Promise<T>) => {
            seen.push('blocked');
            return fn();
          },
        }),
  };
  return Object.assign(new DeviceQuota(state), { seen });
}

function env(over: Partial<Env> = {}): Env {
  return { ANTHROPIC_API_KEY: 'sk-ant-test-not-a-real-key', DEVICE_QUOTA: fakeNamespace(), ...over };
}

function post(path = '/api/classify', init: RequestInit = {}): Request {
  return new Request(`https://therapy-sim-api.example.workers.dev${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', [DEVICE_HEADER]: DEVICE, ...(init.headers ?? {}) },
    body: JSON.stringify({
      text: 'איך את ישנה?',
      choices: [{ id: 'na_sleep_probe', text: 'איך את ישנה?', technique: 'probe' }],
      lang: 'he',
      role: 'therapist',
    }),
    ...init,
  });
}

let savedKey: string | undefined;

beforeEach(() => {
  savedKey = process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  parse.mockReset();
  parse.mockResolvedValue({
    parsed_output: {
      choiceId: 'na_sleep_probe',
      confidence: 0.8,
      direct: false,
      leading: false,
      warmth: 0.3,
      reason: 'שאלה על שינה',
    },
  });
});

afterEach(() => {
  if (savedKey === undefined) delete process.env.ANTHROPIC_API_KEY;
  else process.env.ANTHROPIC_API_KEY = savedKey;
});

describe('the environment these tests run in', () => {
  it('is plain node, with no DOM anywhere near it', () => {
    // The header above claims this; `vitest.config.ts` arranges it by leaving
    // node as the default and naming only `apps/web/tests` as the jsdom
    // exception. Asserting it here means widening that glob, or flipping the
    // default to jsdom because the web tests needed one, fails in the server
    // package instead of quietly weakening what these tests prove.
    expect((globalThis as { document?: unknown }).document).toBeUndefined();
    expect((globalThis as { window?: unknown }).window).toBeUndefined();
    // And the things the Worker genuinely does rely on are all present.
    expect(typeof fetch).toBe('function');
    expect(typeof Request).toBe('function');
    expect(typeof Response).toBe('function');
    expect(typeof ReadableStream).toBe('function');
  });
});

describe('the CORS preflight', () => {
  it('answers 204 with no body', async () => {
    const response = await worker.fetch(new Request('https://x.workers.dev/api/classify', {
      method: 'OPTIONS',
    }), env());

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
  });

  it('names the device header, or the browser strips it before we ever see it', async () => {
    // Without `x-device-id` in allow-headers the browser drops the header on
    // the real request, and the server answers `missing_device_id` to a client
    // that did send it: a bug that looks like a client bug.
    const response = await worker.fetch(new Request('https://x.workers.dev/api/classify', {
      method: 'OPTIONS',
    }), env());

    const allowed = response.headers.get('access-control-allow-headers') ?? '';
    expect(allowed).toContain(DEVICE_HEADER);
    expect(allowed).toContain('content-type');
  });

  it('allows POST and OPTIONS and nothing else', async () => {
    const response = await worker.fetch(new Request('https://x.workers.dev/api/classify', {
      method: 'OPTIONS',
    }), env());

    const methods = (response.headers.get('access-control-allow-methods') ?? '')
      .split(',')
      .map((m) => m.trim());
    expect(methods.sort()).toEqual(['OPTIONS', 'POST']);
  });

  it('lets the browser cache the preflight, so a turn is not three round trips', async () => {
    const response = await worker.fetch(new Request('https://x.workers.dev/api/classify', {
      method: 'OPTIONS',
    }), env());
    expect(Number(response.headers.get('access-control-max-age'))).toBeGreaterThan(0);
  });
});

describe('ALLOWED_ORIGIN', () => {
  it('defaults to * when the binding is unset', async () => {
    const response = await worker.fetch(post(), env());
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
  });

  it('is honoured when it is set, on the preflight and on the answer alike', async () => {
    const configured = env({ ALLOWED_ORIGIN: ORIGIN });

    const preflight = await worker.fetch(new Request('https://x.workers.dev/api/classify', {
      method: 'OPTIONS',
    }), configured);
    expect(preflight.headers.get('access-control-allow-origin')).toBe(ORIGIN);

    const answer = await worker.fetch(post(), configured);
    expect(answer.headers.get('access-control-allow-origin')).toBe(ORIGIN);
  });

  it('carries the headers on every refusal too', async () => {
    // A 404, a 413 or a 429 without these is unreadable in the browser: fetch
    // rejects before the page can look at the status. The player would see a
    // network failure where the server had a clear answer.
    const configured = env({ ALLOWED_ORIGIN: ORIGIN });
    const refusals = await Promise.all([
      worker.fetch(post('/api/nope'), configured),
      worker.fetch(post('/api/classify', { method: 'GET', body: undefined }), configured),
      worker.fetch(
        post('/api/classify', {
          headers: { 'content-length': String(MAX_BODY_BYTES + 1) },
        }),
        configured,
      ),
    ]);

    for (const response of refusals) {
      expect(response.ok).toBe(false);
      expect(response.headers.get('access-control-allow-origin')).toBe(ORIGIN);
    }
  });
});

describe('routing', () => {
  it('serves the two endpoints and 404s everything else', async () => {
    expect((await worker.fetch(post('/api/classify'), env())).status).toBe(200);

    parse.mockResolvedValue({ parsed_output: { text: 'כן' } });
    const respond = new Request('https://x.workers.dev/api/respond', {
      method: 'POST',
      headers: { [DEVICE_HEADER]: DEVICE },
      body: JSON.stringify({
        authored: 'אני עייפה',
        playerLine: 'איך את?',
        lang: 'he',
        role: 'therapist',
      }),
    });
    expect((await worker.fetch(respond, env())).status).toBe(200);

    for (const path of ['/', '/api', '/api/classifyy', '/api/respond/extra']) {
      const response = await worker.fetch(post(path), env());
      expect(response.status).toBe(404);
    }
  });
});

describe('the body size cap', () => {
  it('refuses on a declared content-length, before reading a byte', async () => {
    const response = await worker.fetch(
      post('/api/classify', { headers: { 'content-length': String(MAX_BODY_BYTES + 1) } }),
      env(),
    );
    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ error: 'body_too_large' });
  });

  it('stops reading a lying stream instead of buffering it', async () => {
    // A chunked request can omit content-length or lie about it, so the
    // header is a hint and the running total is the check. What distinguishes
    // the two is not the status (`handleApi` caps the string it is handed as
    // well, so a Worker that buffered everything would still answer 413), but
    // whether the bytes were paid for. So this asserts the reader was
    // cancelled: the point of the check is to refuse rather than buffer.
    const CHUNK = 8 * 1024;
    const OFFERED = 64;
    let pulled = 0;

    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (pulled >= OFFERED) return void controller.close();
        pulled++;
        controller.enqueue(new TextEncoder().encode('x'.repeat(CHUNK)));
      },
    });

    const response = await worker.fetch(
      new Request('https://x.workers.dev/api/classify', {
        method: 'POST',
        headers: { [DEVICE_HEADER]: DEVICE, 'content-length': '10' },
        body,
        // @ts-expect-error undici requires this for a stream body; Workers does not.
        duplex: 'half',
      }),
      env(),
    );

    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ error: 'body_too_large' });
    expect(parse).not.toHaveBeenCalled();

    // Half a megabyte was on offer; the cap is 32 KiB. A couple of chunks of
    // slack for whatever the stream reads ahead, but not sixty-four.
    expect(pulled * CHUNK).toBeLessThan(MAX_BODY_BYTES * 3);
    expect(pulled).toBeLessThan(OFFERED);
  });
});

describe('the Durable Object counter', () => {
  const ask = (object: DeviceQuota, now: Date) =>
    object
      .fetch(new Request(`https://quota.invalid/reserve?now=${now.getTime()}`, { method: 'POST' }))
      .then((r) => r.json() as Promise<{ allowed: boolean; used: number; resetAt: string }>);

  it('increments across calls and survives in its own storage', async () => {
    const object = newDeviceQuota();
    const now = new Date('2026-12-21T10:00:00.000Z');
    expect((await ask(object, now)).used).toBe(1);
    expect((await ask(object, now)).used).toBe(2);
    expect((await ask(object, now)).used).toBe(3);
  });

  it('rolls the day over', async () => {
    const object = newDeviceQuota();
    await ask(object, new Date('2026-12-21T23:59:00.000Z'));
    const spent = await ask(object, new Date('2026-12-21T23:59:30.000Z'));
    expect(spent.used).toBe(2);

    const tomorrow = await ask(object, new Date('2026-12-22T00:00:01.000Z'));
    expect(tomorrow.used).toBe(1);
    expect(tomorrow.resetAt).toBe('2026-12-23T00:00:00.000Z');
  });

  it('refuses past the limit', async () => {
    const object = newDeviceQuota();
    const now = new Date('2026-12-21T10:00:00.000Z');
    let last = await ask(object, now);
    for (let i = 1; i < DAILY_CALL_LIMIT; i++) last = await ask(object, now);
    expect(last).toMatchObject({ used: DAILY_CALL_LIMIT, allowed: true });
    expect(await ask(object, now)).toMatchObject({ used: DAILY_CALL_LIMIT + 1, allowed: false });
  });

  it('does the read and the write inside blockConcurrencyWhile', async () => {
    // This is the whole reason a Durable Object was chosen over KV. If the
    // increment stops being wrapped, two requests racing each other both read
    // the same count and the cap silently doubles.
    const object = newDeviceQuota();
    await ask(object, new Date('2026-12-21T10:00:00.000Z'));
    expect(object.seen).toEqual(['blocked']);
  });

  it('still works where the runtime does not offer that hook', async () => {
    const object = newDeviceQuota({ blockConcurrency: false });
    const now = new Date('2026-12-21T10:00:00.000Z');
    expect((await ask(object, now)).used).toBe(1);
    expect((await ask(object, now)).used).toBe(2);
    expect(object.seen).toEqual([]);
  });

  it('reaches the right object per device, through the namespace', async () => {
    const e = env();
    await worker.fetch(post(), e);
    await worker.fetch(post(), e);
    const other = new Request('https://x.workers.dev/api/classify', {
      method: 'POST',
      headers: { [DEVICE_HEADER]: 'b1b2c3d4-0000-4000-8000-000000000000' },
      body: JSON.stringify({
        text: 'איך את ישנה?',
        choices: [{ id: 'na_sleep_probe', text: 'איך את ישנה?', technique: 'probe' }],
        lang: 'he',
        role: 'therapist',
      }),
    });
    await worker.fetch(other, e);

    const namespace = e.DEVICE_QUOTA as ReturnType<typeof fakeNamespace>;
    expect([...namespace.objects.keys()].sort()).toEqual([
      'a1b2c3d4-0000-4000-8000-000000000000',
      'b1b2c3d4-0000-4000-8000-000000000000',
    ]);
  });
});

describe('the key', () => {
  it('is copied into process.env, where the SDK looks for it', async () => {
    // `classify.ts` constructs its client with no arguments on purpose, so the
    // key is a property of the environment rather than an argument any caller
    // could pass. That only works if the binding reaches `process.env`, and a
    // missing `nodejs_compat` flag would otherwise show up as a 502 on every
    // request with nothing pointing at the cause.
    expect(process.env.ANTHROPIC_API_KEY).toBeUndefined();
    await worker.fetch(post(), env());
    expect(process.env.ANTHROPIC_API_KEY).toBe('sk-ant-test-not-a-real-key');
  });

  it('never appears in a response', async () => {
    const response = await worker.fetch(post(), env());
    expect(await response.text()).not.toContain('sk-ant-test-not-a-real-key');
  });

  it('does not overwrite a key the runtime already provided', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-already-here';
    await worker.fetch(post(), env());
    expect(process.env.ANTHROPIC_API_KEY).toBe('sk-ant-already-here');
  });
});
