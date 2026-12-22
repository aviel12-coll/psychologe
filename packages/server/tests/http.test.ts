import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * `handleApi` is the only part of the server that owns a decision: method,
 * size, shape, quota, status code, and, above all, the order those happen
 * in. The two files it calls are prompts, which a test cannot check, so the
 * model is stubbed and everything around it is not.
 *
 * `vi.hoisted` rather than a plain `const`: vitest lifts `vi.mock` above the
 * imports, and the factory runs when `../http` first pulls the SDK in, which
 * is before a plain `const` on this line would have been initialised.
 */
const { parse } = vi.hoisted(() => ({ parse: vi.fn() }));

/**
 * The SDK is replaced, not the two modules that use it.
 *
 * Stubbing `../classify` instead would have been less code and a much weaker
 * test: the request schema, the clamping of `confidence` and `warmth`, the
 * `'none'`-to-`null` translation and the shape of the returned object would
 * all have gone untested, and those are the parts of `classify.ts` that are
 * code rather than prose. Only the network call is fake.
 */
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    readonly messages = { parse };
  },
}));

import { handleApi, toResponse } from '../http';
import {
  MAX_BODY_BYTES,
  MAX_CHOICES,
  MAX_TEXT_CHARS,
  MAX_TOTAL_CHARS,
  isValidDeviceId,
} from '../protocol';
import { DAILY_CALL_LIMIT, MemoryQuotaStore, type QuotaStore, type QuotaVerdict } from '../quota';
// A test may import across the boundary the engine may not: `protocol.test.ts`
// says why. Here it is the error sentences, to prove the key the server sends
// is a name the client can look up rather than a string nobody resolves.
import { UI } from '../../engine/src/i18n/ui.strings';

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


const DEVICE = 'a1b2c3d4-0000-4000-8000-000000000000';

/**
 * A classify body that passes every check, so a test can break one thing.
 *
 * `lang` and `role` are in here rather than in the tests that care, because
 * every request needs both now: the server refuses a turn that does not say
 * what language the player is reading or which room they are in. The tests
 * that assert on that refusal pass `undefined` for one of them explicitly.
 */
function classifyBody(over: Record<string, unknown> = {}): string {
  return JSON.stringify({
    text: 'ספרי לי מה קורה בשינה שלך',
    choices: [{ id: 'na_sleep_probe', text: 'איך את ישנה?', technique: 'probe' }],
    lang: 'he',
    role: 'therapist',
    ...over,
  });
}

function respondBody(over: Record<string, unknown> = {}): string {
  return JSON.stringify({
    authored: 'אני לא ישנה טוב',
    playerLine: 'ספרי לי על השינה',
    lang: 'he',
    role: 'therapist',
    ...over,
  });
}

/** Everything `handleApi` needs that a test is not varying. */
function call(args: Partial<Parameters<typeof handleApi>[0]> = {}) {
  return handleApi({
    route: 'classify',
    method: 'POST',
    deviceId: DEVICE,
    rawBody: classifyBody(),
    quota: new MemoryQuotaStore(),
    ...args,
  });
}

/** A store that answers however the test says, and counts how often it was asked. */
class ScriptedQuota implements QuotaStore {
  calls = 0;
  constructor(private readonly verdict: Partial<QuotaVerdict> = {}) {}
  async reserve(_deviceId: string, now: Date): Promise<QuotaVerdict> {
    this.calls++;
    return {
      allowed: true,
      used: 1,
      limit: DAILY_CALL_LIMIT,
      resetAt: new Date(now.getTime() + 3600_000),
      ...this.verdict,
    };
  }
}

beforeEach(() => {
  parse.mockReset();
  parse.mockResolvedValue({
    parsed_output: {
      choiceId: 'na_sleep_probe',
      confidence: 0.9,
      direct: true,
      leading: false,
      warmth: 0.5,
      reason: 'שאלה ישירה על שינה',
    },
  });
});

describe('what the endpoint refuses', () => {
  it('refuses anything but POST', async () => {
    for (const method of ['GET', 'PUT', 'DELETE', 'HEAD', 'PATCH']) {
      const result = await call({ method });
      expect(result.status).toBe(405);
      expect(result.body).toMatchObject({ error: 'bad_method' });
    }
  });

  it('refuses a body over the cap', async () => {
    const result = await call({ rawBody: 'x'.repeat(MAX_BODY_BYTES + 1) });
    expect(result.status).toBe(413);
    expect(result.body).toMatchObject({ error: 'body_too_large' });
  });

  it('refuses a body that is not JSON', async () => {
    const result = await call({ rawBody: '{"text": ' });
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ error: 'bad_json' });
  });

  it('refuses JSON that is not an object', async () => {
    for (const rawBody of ['"a string"', '[1, 2, 3]', 'null', '42']) {
      const result = await call({ rawBody });
      expect(result.status).toBe(400);
      expect(result.body).toMatchObject({ error: 'bad_request' });
    }
  });

  it('refuses a request with no device id', async () => {
    for (const deviceId of [null, '']) {
      const result = await call({ deviceId });
      expect(result.status).toBe(400);
      expect(result.body).toMatchObject({ error: 'missing_device_id' });
    }
  });

  it('refuses a device id that could name anything', async () => {
    // The id names a storage key. `bad_device_id` rather than
    // `missing_device_id` so the client can tell "you sent nothing" from
    // "you sent something I will not store".
    for (const deviceId of ['short', 'x'.repeat(65), 'has spaces', '../../etc', 'emoji🙂here']) {
      expect(isValidDeviceId(deviceId)).toBe(false);
      const result = await call({ deviceId });
      expect(result.status).toBe(400);
      expect(result.body).toMatchObject({ error: 'bad_device_id' });
    }
  });

  it('accepts the id shapes the clients actually generate', () => {
    expect(isValidDeviceId(DEVICE)).toBe(true);
    expect(isValidDeviceId('0123456789abcdef0123456789abcdef')).toBe(true);
    expect(isValidDeviceId('rm2x9k1abcdefghi')).toBe(true);
  });
});

describe('the input limits', () => {
  it('refuses a free-text field past MAX_TEXT_CHARS', async () => {
    const result = await call({ rawBody: classifyBody({ text: 'א'.repeat(MAX_TEXT_CHARS + 1) }) });
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ error: 'bad_request' });
  });

  it('refuses an empty text, which would cost a call and say nothing', async () => {
    const result = await call({ rawBody: classifyBody({ text: '' }) });
    expect(result.status).toBe(400);
  });

  it('refuses a request with no choices and one with too many', async () => {
    const choice = { id: 'x', text: 'y', technique: 'z' };
    for (const choices of [[], Array.from({ length: 41 }, () => choice)]) {
      const result = await call({ rawBody: classifyBody({ choices }) });
      expect(result.status).toBe(400);
    }
  });

  it('refuses a choice that is missing a field', async () => {
    const result = await call({
      rawBody: classifyBody({ choices: [{ id: 'x', text: 'y' }] }),
    });
    expect(result.status).toBe(400);
  });

  it('refuses a total length past MAX_TOTAL_CHARS even when every field is legal', async () => {
    // The limit that only exists because the others are not enough: forty
    // choices of 620 characters each breaks no single field's cap and fits
    // inside the body cap, and is still roughly a novel's worth of prompt to
    // bill. Without this check the request would be forwarded.
    const choices = Array.from({ length: MAX_CHOICES }, (_, i) => ({
      id: `c${i}`,
      text: 'א'.repeat(620),
      technique: 'probe',
    }));
    const body = classifyBody({ choices });
    // Spelling out why 620: every other rule passes, and only the total fails.
    expect(body.length).toBeLessThan(MAX_BODY_BYTES);
    expect(choices.every((c) => c.text.length < MAX_TEXT_CHARS)).toBe(true);
    const counted = choices.reduce(
      (sum, c) => sum + c.id.length + c.text.length + c.technique.length,
      0,
    );
    expect(counted).toBeGreaterThan(MAX_TOTAL_CHARS);

    const result = await call({ rawBody: body });
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ error: 'bad_request' });
  });

  it('refuses a transcript longer than MAX_HISTORY', async () => {
    const history = Array.from({ length: 11 }, () => ({ who: 'person', text: 'כן' }));
    const result = await call({ route: 'respond', rawBody: respondBody({ history }) });
    expect(result.status).toBe(400);
  });
});

describe('the order things happen in', () => {
  it('does not spend a quota slot on a request it was going to refuse', async () => {
    // The whole point of `check` running before `reserve`. If this inverts, a
    // broken client in a retry loop burns a day's allowance on 400s and the
    // player is locked out by a bug that never reached the model.
    const quota = new ScriptedQuota();
    await call({ quota, method: 'GET' });
    await call({ quota, rawBody: 'not json' });
    await call({ quota, rawBody: classifyBody({ text: '' }) });
    await call({ quota, deviceId: 'nope' });
    expect(quota.calls).toBe(0);

    await call({ quota });
    expect(quota.calls).toBe(1);
  });

  it('does not call the model on a refused request', async () => {
    await call({ method: 'GET' });
    await call({ rawBody: 'not json' });
    expect(parse).not.toHaveBeenCalled();
  });

  it('does not call the model once the quota is spent', async () => {
    const result = await call({ quota: new ScriptedQuota({ allowed: false, used: 121 }) });
    expect(result.status).toBe(429);
    expect(parse).not.toHaveBeenCalled();
  });
});

describe('refusing on quota', () => {
  const now = new Date('2026-12-21T10:00:00.000Z');
  const resetAt = new Date('2026-12-22T00:00:00.000Z');

  it('answers 429 with everything the client needs to explain itself', async () => {
    const result = await call({
      now,
      quota: new ScriptedQuota({ allowed: false, used: 121, resetAt }),
    });

    expect(result.status).toBe(429);
    expect(result.body).toMatchObject({
      error: 'quota_exceeded',
      limit: DAILY_CALL_LIMIT,
      resetAt: resetAt.toISOString(),
    });
    // `retry-after` is seconds, which is what the header means, not an
    // ISO timestamp, which is what `resetAt` is for.
    expect(result.headers?.['retry-after']).toBe(String(14 * 3600));
    expect(result.headers?.['x-quota-limit']).toBe(String(DAILY_CALL_LIMIT));
    expect(result.headers?.['x-quota-reset']).toBe(resetAt.toISOString());
  });

  it('never asks the client to retry in zero or negative seconds', async () => {
    // A reset already in the past, from a clock skew or from a reset that
    // landed between the counter read and this line. `retry-after: 0` reads as
    // "try again immediately", which is the one instruction that is wrong.
    const result = await call({
      now,
      quota: new ScriptedQuota({ allowed: false, resetAt: new Date(now.getTime() - 5000) }),
    });
    expect(Number(result.headers?.['retry-after'])).toBeGreaterThanOrEqual(1);
  });
});

describe('a turn that works', () => {
  it('classifies and shapes the result the client expects', async () => {
    const result = await call();

    expect(result.status).toBe(200);
    expect(result.body).toEqual({
      choiceId: 'na_sleep_probe',
      confidence: 0.9,
      phrasing: { direct: true, leading: false, warmth: 0.5 },
      reason: 'שאלה ישירה על שינה',
    });
    expect(parse).toHaveBeenCalledTimes(1);
  });

  it('sends the model the moves and the sentence, and asks for low effort', async () => {
    await call({ rawBody: classifyBody({ lastPatientLine: 'אני עייפה' }) });

    const request = parse.mock.calls[0]?.[0] as {
      model: string;
      output_config: { effort: string };
      messages: { content: string }[];
    };
    expect(request.model).toBe('claude-opus-5-5');
    expect(request.output_config.effort).toBe('low');
    expect(request.messages[0]?.content).toContain('na_sleep_probe');
    expect(request.messages[0]?.content).toContain('ספרי לי מה קורה בשינה שלך');
    // The previous line is context for reading the question, so it has to
    // actually reach the model rather than be accepted and dropped.
    expect(request.messages[0]?.content).toContain('אני עייפה');
  });

  it('turns the model\'s "none" into a null the engine can test for', async () => {
    parse.mockResolvedValue({
      parsed_output: {
        choiceId: 'none',
        confidence: 0.1,
        direct: false,
        leading: false,
        warmth: 0,
        reason: 'לא דומה לשום מהלך',
      },
    });
    const result = await call();
    expect(result.body).toMatchObject({ choiceId: null });
  });

  it('clamps a confidence or warmth the model put out of range', async () => {
    parse.mockResolvedValue({
      parsed_output: {
        choiceId: 'na_sleep_probe',
        confidence: 4.2,
        direct: false,
        leading: false,
        warmth: -9,
        reason: 'x',
      },
    });
    const result = await call();
    expect(result.body).toMatchObject({
      confidence: 1,
      phrasing: { warmth: -1 },
    });
  });

  it('rephrases on the respond route', async () => {
    parse.mockResolvedValue({ parsed_output: { text: 'השינה? היא לא באה בכלל' } });
    const result = await call({ route: 'respond', rawBody: respondBody() });
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ text: 'השינה? היא לא באה בכלל' });
  });

  it('falls back to the authored line when the model returns nothing usable', async () => {
    // The authored line is always a correct answer. Returning it is the
    // failure mode this endpoint is allowed to have.
    parse.mockResolvedValue({ parsed_output: null });
    const result = await call({ route: 'respond', rawBody: respondBody() });
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ text: 'אני לא ישנה טוב' });
  });
});

describe('when something upstream breaks', () => {
  it('answers 502 and logs, rather than leaking the error to the player', async () => {
    parse.mockRejectedValue(new Error('529 overloaded'));
    const logged: string[] = [];
    const result = await call({ log: (m) => logged.push(m) });

    expect(result.status).toBe(502);
    expect(result.body).toMatchObject({ error: 'upstream_error' });
    expect(result.body).not.toMatchObject({ message: expect.stringContaining('529') });
    expect(logged.join('\n')).toContain('529 overloaded');
  });

  it('answers 502 when the classifier gets no structured output', async () => {
    parse.mockResolvedValue({ parsed_output: null });
    const result = await call();
    expect(result.status).toBe(502);
  });

  it('calls a schema failure the client\'s fault, not the server\'s', async () => {
    // `check` does not look at `history[].who`, the schema does. That gap is
    // the one place the two validators are known to disagree, which makes it
    // the test for the branch: a 400 the client can read, not a 500 it cannot,
    // and a log line because the disagreement is a bug worth seeing.
    const logged: string[] = [];
    const result = await call({
      route: 'respond',
      rawBody: respondBody({ history: [{ who: 'התעופפות', text: 'כן' }] }),
      log: (m) => logged.push(m),
    });

    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ error: 'bad_request' });
    expect(logged.join('\n')).toContain('schema');
    expect(parse).not.toHaveBeenCalled();
  });
});

describe('the web-standard adapter', () => {
  it('keeps the status, the headers and a charset Hebrew survives', async () => {
    const response = await toResponse({
      status: 429,
      body: { error: 'quota_exceeded', message: 'נגמרה המכסה היומית.' },
      headers: { 'retry-after': '60' },
    });

    expect(response.status).toBe(429);
    expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(response.headers.get('retry-after')).toBe('60');
    expect(await response.json()).toMatchObject({ message: 'נגמרה המכסה היומית.' });
  });

  it('lets a caller override the content type rather than silently ignoring it', async () => {
    const response = await toResponse({ status: 200, body: {}, headers: { 'x-quota-limit': '120' } });
    expect(response.headers.get('x-quota-limit')).toBe('120');
  });
});

/**
 * What the model is actually told.
 *
 * The two prompts are prose and a test cannot judge prose, but it can judge
 * the three things about them that are mechanical and that a refactor
 * breaks silently: which language they are written in, which language they
 * ask for back, and what they call the two people in the room. Every one of
 * those used to be a hard-coded Hebrew literal naming a therapist and a
 * patient, in a game that now has four roles and two languages.
 */
describe('the language and the room reach the model', () => {
  /** Everything the model was sent, flattened, because a prompt is both halves. */
  function sent(): { system: string; user: string; whole: string } {
    const request = parse.mock.calls[0]?.[0] as {
      system: string;
      messages: { content: string }[];
    };
    const system = request.system;
    const user = request.messages[0]?.content ?? '';
    return { system, user, whole: `${system}\n${user}` };
  }

  const HEBREW = /[\u0590-\u05FF]/;

  it('classifies in Hebrew with the therapist and the patient named in Hebrew', async () => {
    await call({ rawBody: classifyBody({ lang: 'he', lastPatientLine: 'אני עייפה' }) });
    const { system, user } = sent();

    // The frame is English on purpose (see the note in `classify.ts`), and
    // it has to name the language the player is in and the language the
    // reason comes back in, or the debrief arrives in the wrong one.
    expect(system).toContain('Hebrew');
    expect(system).not.toContain('English');
    // The hedging vocabulary is the prompt's teeth, and it is language-specific.
    expect(system).toContain('קצת');
    // The turn itself is in the player's language, speakers included.
    expect(user).toContain('מטפל');
    expect(user).toContain('מטופל');
  });

  it('classifies in English with nothing Hebrew left in the prompt', async () => {
    await call({
      rawBody: classifyBody({
        lang: 'en',
        text: 'tell me how you have been sleeping',
        // The menu is authored content, which the client resolves in the
        // player's language before it posts: an English session sends
        // English moves. A Hebrew move in an English request would be the
        // client's bug, and this test would not be the place it showed up.
        choices: [{ id: 'na_sleep_probe', text: 'How have you been sleeping?', technique: 'probe' }],
      }),
    });
    const { system, user, whole } = sent();

    expect(system).toContain('English');
    expect(system).toContain('kind of');
    expect(user).toContain('The therapist wrote');
    // The whole point: an English player's prompt has no Hebrew in it at
    // all, neither instruction nor example nor speaker label.
    expect(whole).not.toMatch(HEBREW);
  });

  it('calls the two speakers what the role calls them, not "therapist"', async () => {
    // A lesson is the case this was wrong for: the prompt said patient,
    // every time, whatever the case was.
    await call({ rawBody: classifyBody({ lang: 'en', role: 'teacher' }) });
    const { system, user } = sent();

    expect(system).toContain('teacher');
    expect(system).toContain('student');
    expect(system).not.toContain('patient');
    expect(user).toContain('The teacher wrote');
  });

  it('rewords in Hebrew, labelling the transcript from the role', async () => {
    parse.mockResolvedValue({ parsed_output: { text: 'השינה? היא לא באה בכלל' } });
    await call({
      route: 'respond',
      rawBody: respondBody({
        lang: 'he',
        role: 'therapist',
        history: [
          { who: 'player', text: 'מה שלומך?' },
          { who: 'person', text: 'בסדר' },
          { who: 'narration', text: 'שקט' },
        ],
      }),
    });
    const { system, user } = sent();

    expect(system).toMatch(HEBREW);
    expect(user).toContain('מטפל: מה שלומך?');
    expect(user).toContain('מטופל: בסדר');
    // Narration is nobody, and a dash needs no translating.
    expect(user).toContain('—: שקט');
  });

  it('rewords in English, in English, for the role that was asked for', async () => {
    parse.mockResolvedValue({ parsed_output: { text: 'Sleep? It does not come at all' } });
    await call({
      route: 'respond',
      rawBody: respondBody({
        lang: 'en',
        role: 'coach',
        authored: 'I am not sleeping well',
        playerLine: 'tell me about your sleep',
        history: [
          { who: 'player', text: 'How have you been?' },
          { who: 'person', text: 'Fine' },
        ],
      }),
    });
    const { system, user, whole } = sent();

    expect(system).not.toMatch(HEBREW);
    expect(system).toContain('client');
    expect(system).toContain('English');
    expect(user).toContain('coach: How have you been?');
    expect(user).toContain('client: Fine');
    expect(whole).not.toMatch(HEBREW);
  });

  it('tells the model the gender in words rather than inflecting a noun', async () => {
    // The old code appended a `ת` to the Hebrew for "patient", which is
    // right for `מטופל` and wrong for `תלמיד`. This is the replacement.
    parse.mockResolvedValue({ parsed_output: { text: 'כן' } });
    await call({ route: 'respond', rawBody: respondBody({ voice: 'f' }) });
    expect(sent().user).toContain('לשון נקבה');

    parse.mockClear();
    await call({ route: 'respond', rawBody: respondBody({ lang: 'en', voice: 'f' }) });
    expect(sent().user).toContain('she');
  });
});

describe('a request that does not say where it is from', () => {
  /** `undefined` deletes the key, because `JSON.stringify` drops it. */
  const without = (key: string) => classifyBody({ [key]: undefined });

  it('is refused rather than given a language', async () => {
    // The whole argument for requiring it: a defaulted `lang` is a Hebrew
    // sentence arriving in an English session, which nobody sees until a
    // player does. A 400 is seen on the client author's first run.
    for (const rawBody of [without('lang'), classifyBody({ lang: 'fr' }), classifyBody({ lang: '' })]) {
      const result = await call({ rawBody });
      expect(result.status).toBe(400);
      expect(result.body).toMatchObject({ error: 'bad_request' });
    }
    expect(parse).not.toHaveBeenCalled();
  });

  it('is refused rather than given a role', async () => {
    for (const rawBody of [without('role'), classifyBody({ role: 'therapsit' })]) {
      const result = await call({ rawBody });
      expect(result.status).toBe(400);
    }
    expect(parse).not.toHaveBeenCalled();
  });

  it('says which field it was, in the log, where a client author will see it', async () => {
    const logged: string[] = [];
    await call({ rawBody: without('lang'), log: (m) => logged.push(m) });
    await call({ rawBody: without('role'), log: (m) => logged.push(m) });
    expect(logged.join('\n')).toContain('lang');
    expect(logged.join('\n')).toContain('role');
  });

  it('refuses both endpoints the same way', async () => {
    const result = await call({
      route: 'respond',
      rawBody: JSON.stringify({ authored: 'אני עייפה', playerLine: 'איך את?' }),
    });
    expect(result.status).toBe(400);
    expect(parse).not.toHaveBeenCalled();
  });
});

describe('what a refusal says, in neither language', () => {
  it('ships a code and a key, and no sentence', async () => {
    // The server used to attach a Hebrew `message`. With two languages that
    // would have to be two sentences kept in step with the apps' own copy,
    // for prose the apps were already overriding, so it ships none.
    const result = await call({ method: 'GET' });
    expect(result.body).toMatchObject({ error: 'bad_method', uiKey: 'errServer' });
    expect(result.body).not.toHaveProperty('message');
  });

  it('points a spent quota at the sentence about a spent quota', async () => {
    const result = await call({ quota: new ScriptedQuota({ allowed: false, used: 121 }) });
    expect(result.status).toBe(429);
    expect(result.body).toMatchObject({ error: 'quota_exceeded', uiKey: 'errQuota' });
  });

  it('names a key the engine can actually resolve', async () => {
    // `ErrorUiKey` is `Extract`ed from the engine's own `UiKey`, so this is
    // a type error before it is a test failure. It is a test anyway because
    // the value travels as a string over a wire, where types do not go.
    const result = await call({ rawBody: 'x'.repeat(MAX_BODY_BYTES + 1) });
    const { uiKey } = result.body as { uiKey: keyof typeof UI };
    expect(uiKey).toBe('errTooLong');
    expect(UI[uiKey]).toMatchObject({ he: expect.any(String), en: expect.any(String) });
  });
});
