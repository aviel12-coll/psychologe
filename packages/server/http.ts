import { classify } from './classify';
import { respond } from './respond';
import {
  MAX_BODY_BYTES,
  MAX_CHOICES,
  MAX_HISTORY,
  MAX_TEXT_CHARS,
  MAX_TOTAL_CHARS,
  isValidDeviceId,
  type ErrorBody,
  type ErrorCode,
} from './protocol';
import type { QuotaStore } from './quota';

/**
 * Transport-free request handling.
 *
 * `classify.ts` and `respond.ts` take a parsed body and return a value. They
 * know nothing about HTTP, and that is on purpose — it is why the same two
 * functions run under Vite, under Wrangler, and in a test. Everything that
 * *is* HTTP — method, size, headers, status codes, quota — lives here, once,
 * so the Worker and the dev middleware cannot drift apart.
 */

export type ApiRoute = 'classify' | 'respond';

export type ApiResult = {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
};

const MESSAGES: Record<ErrorCode, string> = {
  bad_method: 'שיטה לא נתמכת.',
  body_too_large: 'הבקשה ארוכה מדי.',
  bad_json: 'הבקשה אינה JSON תקין.',
  bad_request: 'הבקשה אינה בפורמט הצפוי.',
  missing_device_id: 'חסר מזהה מכשיר.',
  bad_device_id: 'מזהה המכשיר אינו תקין.',
  quota_exceeded: 'נגמרה המכסה היומית. נסו שוב מחר — או שחקו בלי חיבור לשרת.',
  upstream_error: 'השירות אינו זמין כרגע.',
};

function fail(status: number, error: ErrorCode, extra: Partial<ErrorBody> = {}): ApiResult {
  const body: ErrorBody = { error, message: MESSAGES[error], ...extra };
  return { status, body };
}

/** Rough length guard, before the model is ever asked. See `check` below. */
function tooLong(value: unknown, max = MAX_TEXT_CHARS): boolean {
  return typeof value !== 'string' || value.length === 0 || value.length > max;
}

/**
 * Cheap shape and length checks.
 *
 * The zod schemas in `classify.ts` and `respond.ts` validate the same things
 * properly; this runs first so that an absurd payload is refused before it
 * costs a quota slot, and so a bad request comes back as a 400 the client can
 * read rather than a 500 it cannot. Belt and braces, in that order.
 */
function check(route: ApiRoute, body: unknown): string | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return 'not an object';
  const o = body as Record<string, unknown>;
  let total = 0;

  if (route === 'classify') {
    if (tooLong(o.text)) return 'text';
    total += (o.text as string).length;
    if (o.lastPatientLine !== undefined) {
      if (tooLong(o.lastPatientLine)) return 'lastPatientLine';
      total += (o.lastPatientLine as string).length;
    }
    if (!Array.isArray(o.choices) || o.choices.length < 1 || o.choices.length > MAX_CHOICES) {
      return 'choices';
    }
    for (const raw of o.choices) {
      if (typeof raw !== 'object' || raw === null) return 'choice';
      const c = raw as Record<string, unknown>;
      for (const field of ['id', 'text', 'technique'] as const) {
        if (tooLong(c[field])) return `choice.${field}`;
        total += (c[field] as string).length;
      }
    }
  } else {
    if (tooLong(o.authored)) return 'authored';
    if (tooLong(o.playerLine)) return 'playerLine';
    total += (o.authored as string).length + (o.playerLine as string).length;
    if (o.history !== undefined) {
      if (!Array.isArray(o.history) || o.history.length > MAX_HISTORY) return 'history';
      for (const raw of o.history) {
        if (typeof raw !== 'object' || raw === null) return 'history entry';
        const e = raw as Record<string, unknown>;
        if (typeof e.text !== 'string' || e.text.length > MAX_TEXT_CHARS) return 'history.text';
        total += e.text.length;
      }
    }
  }

  return total > MAX_TOTAL_CHARS ? 'total length' : null;
}

/**
 * One request, start to finish.
 *
 * `rawBody` arrives as a string because the size cap belongs to whoever is
 * reading the socket — this function should never be handed megabytes in the
 * first place. It re-checks anyway.
 */
export async function handleApi(args: {
  route: ApiRoute;
  method: string;
  deviceId: string | null;
  rawBody: string;
  quota: QuotaStore;
  now?: Date;
  /** Called with anything worth seeing in the platform's log. */
  log?: (message: string) => void;
}): Promise<ApiResult> {
  const { route, method, deviceId, rawBody, quota, log } = args;
  const now = args.now ?? new Date();

  if (method !== 'POST') return fail(405, 'bad_method');
  // The real byte cap belongs to whoever read the socket; this is a second
  // line in case a caller hands us a string from somewhere else. Hebrew is
  // two bytes a character, so this is the lenient of the two checks.
  if (rawBody.length > MAX_BODY_BYTES) return fail(413, 'body_too_large');

  if (deviceId === null || deviceId === '') return fail(400, 'missing_device_id');
  if (!isValidDeviceId(deviceId)) return fail(400, 'bad_device_id');

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return fail(400, 'bad_json');
  }

  const problem = check(route, body);
  if (problem !== null) {
    log?.(`[${route}] rejected: ${problem}`);
    return fail(400, 'bad_request');
  }

  // Only now does the request get to cost anything.
  const verdict = await quota.reserve(deviceId, now);
  if (!verdict.allowed) {
    const resetAt = verdict.resetAt.toISOString();
    return {
      ...fail(429, 'quota_exceeded', { limit: verdict.limit, resetAt }),
      headers: {
        'retry-after': String(Math.max(1, Math.ceil((verdict.resetAt.getTime() - now.getTime()) / 1000))),
        'x-quota-limit': String(verdict.limit),
        'x-quota-reset': resetAt,
      },
    };
  }

  try {
    const result = route === 'classify' ? await classify(body) : await respond(body);
    return { status: 200, body: result };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // A zod failure here means `check` and the schema disagree: a bug worth
    // seeing, but still the client's bad request, not a server fault.
    const isValidation = error instanceof Error && error.name === 'ZodError';
    log?.(`[${route}] ${isValidation ? 'schema' : 'upstream'}: ${message}`);
    return isValidation ? fail(400, 'bad_request') : fail(502, 'upstream_error');
  }
}

/** Web-standard adapter, for any runtime that speaks `Request`/`Response`. */
export async function toResponse(result: ApiResult): Promise<Response> {
  return new Response(JSON.stringify(result.body), {
    status: result.status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...(result.headers ?? {}) },
  });
}
