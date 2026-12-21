import { afterEach, describe, expect, it, vi } from 'vitest';
import { costOf, logUsage } from '../usage';

afterEach(() => {
  vi.restoreAllMocks();
});

/** Capture one logUsage call as the object it actually emitted. */
function emitted(...args: Parameters<typeof logUsage>): Record<string, unknown> {
  const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
  logUsage(...args);
  expect(spy).toHaveBeenCalledTimes(1);
  return JSON.parse(String(spy.mock.calls[0]?.[0]));
}

describe('costOf', () => {
  it('prices a measured turn against the verified rates', () => {
    // Opus 5.5 is $4 per million in, $20 per million out.
    expect(costOf('claude-opus-5-5', { input_tokens: 1_000_000, output_tokens: 0 })).toBeCloseTo(4, 10);
    expect(costOf('claude-opus-5-5', { input_tokens: 0, output_tokens: 1_000_000 })).toBeCloseTo(20, 10);

    // The turn measured from the real prompts: about 920 in, 200 out.
    const turn = costOf('claude-opus-5-5', { input_tokens: 920, output_tokens: 200 });
    expect(turn).toBeCloseTo(920e-6 * 4 + 200e-6 * 20, 12);
    expect(turn).toBeLessThan(0.01);
  });

  it('prices Haiku forty times cheaper on input, which is the whole argument for it', () => {
    const opus = costOf('claude-opus-5-5', { input_tokens: 1_000_000, output_tokens: 0 }) ?? 0;
    const haiku = costOf('claude-haiku-5-5', { input_tokens: 1_000_000, output_tokens: 0 }) ?? 0;
    expect(opus / haiku).toBeCloseTo(40, 6);
  });

  it('charges a cache read at the cache rate, not the input rate', () => {
    // If this ever folds cache reads into input, the bill is overstated
    // twentyfold and the next person optimises the wrong thing.
    const read = costOf('claude-opus-5-5', { cache_read_input_tokens: 1_000_000 });
    const fresh = costOf('claude-opus-5-5', { input_tokens: 1_000_000 });
    expect(read).toBeCloseTo(0.2, 10);
    expect(fresh).toBeCloseTo(4, 10);
  });

  it('returns null rather than a wrong number for a model it does not know', () => {
    // A stale table should go quiet, not lie. A fabricated cost would be
    // believed precisely because it looks like a measurement.
    expect(costOf('claude-something-7', { input_tokens: 1000, output_tokens: 100 })).toBeNull();
  });

  it('treats missing and malformed counts as zero instead of NaN', () => {
    expect(costOf('claude-opus-5-5', {})).toBe(0);
    expect(costOf('claude-opus-5-5', { input_tokens: null, output_tokens: undefined })).toBe(0);
    expect(costOf('claude-opus-5-5', { input_tokens: Number.NaN })).toBe(0);
  });
});

describe('logUsage', () => {
  it('emits counts, a model and a cost', () => {
    const line = emitted('classify', 'claude-opus-5-5', { input_tokens: 920, output_tokens: 200 }, 412);
    expect(line.kind).toBe('usage');
    expect(line.call).toBe('classify');
    expect(line.in).toBe(920);
    expect(line.out).toBe(200);
    expect(line.ms).toBe(412);
    expect(line.usd).toBeGreaterThan(0);
  });

  it('logs a null cost for an unknown model rather than omitting the call', () => {
    const line = emitted('respond', 'claude-something-7', { input_tokens: 10 }, 5);
    expect(line.usd).toBeNull();
    expect(line.in).toBe(10);
  });

  it('keeps enough precision that a sub-cent call is not rounded to zero', () => {
    const line = emitted('respond', 'claude-opus-5-5', { input_tokens: 920, output_tokens: 200 }, 1);
    expect(line.usd).not.toBe(0);
  });

  it('survives a response that carries no usage at all', () => {
    expect(() => emitted('classify', 'claude-opus-5-5', null, 7)).not.toThrow();
    expect(() => emitted('classify', 'claude-opus-5-5', undefined, 7)).not.toThrow();
  });

  it('never emits anything but counts, and cannot be made to leak content', () => {
    // The prompts these calls carry are a person's half of a therapy
    // conversation. This is the assertion that keeps it out of the logs:
    // the emitted object is pinned to an exact key set, so a field added
    // later fails here before it reaches Cloudflare.
    const line = emitted('classify', 'claude-opus-5-5', { input_tokens: 1, output_tokens: 1 }, 1);
    expect(Object.keys(line).sort()).toEqual(
      ['cacheRead', 'cacheWrite', 'call', 'in', 'kind', 'model', 'ms', 'out', 'usd'].sort(),
    );
    for (const value of Object.values(line)) {
      expect(typeof value === 'number' || typeof value === 'string' || value === null).toBe(true);
    }
    // And every string it does emit is one we chose, not one that came in.
    expect([line.kind, line.call, line.model]).toEqual(['usage', 'classify', 'claude-opus-5-5']);
  });
});
