/**
 * Token accounting for the two model calls.
 *
 * This exists because every cost figure in docs/deploy.md is an estimate
 * derived from counting characters, and the document says so. One line of
 * real `usage` per call replaces the whole argument with a measurement.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * IT LOGS NUMBERS AND NEVER CONTENT. That is not a style preference.
 *
 * The prompts these calls carry are a person's half of a therapy
 * conversation: what the player typed, and the patient's line before it.
 * Cloudflare's logs are not the place for that, they outlive the request,
 * and nobody consented to it. Everything below is a count, a model name or
 * a duration. If you add a field here, it must stay that way.
 * ──────────────────────────────────────────────────────────────────────────
 */

/**
 * Prices in dollars per million tokens.
 *
 * Verified against the official pricing page on 21 December 2026:
 * https://platform.claude.com/docs/en/about-claude/pricing
 *
 * These will go stale. A model missing from this table is logged with its
 * token counts and no cost, which is the honest failure: a wrong number
 * here would be worse than no number, because it would be believed.
 */
const PRICES: Record<string, { input: number; output: number; cacheWrite: number; cacheRead: number }> = {
  'claude-opus-5-5': { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 },
  // Haiku's rate changes above a 100K-token prompt. These are the under-100K
  // figures, and nothing this server sends comes close: the measured prompt
  // is about 900 tokens. If that ever stops being true, this entry is wrong.
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 },
};

/** The shape we need from the SDK response, kept narrow on purpose. */
type Usage = {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};

function n(value: number | null | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/**
 * Dollars for one call, or null when the model is not in the table.
 *
 * Cached tokens are counted separately rather than folded into the input
 * total. Nothing enables caching today, but if someone does, charging a
 * cache read at the full input rate would overstate the bill by twenty
 * times and send the next person optimising the wrong thing.
 */
export function costOf(model: string, usage: Usage): number | null {
  const price = PRICES[model];
  if (!price) return null;
  return (
    (n(usage.input_tokens) * price.input +
      n(usage.output_tokens) * price.output +
      n(usage.cache_creation_input_tokens) * price.cacheWrite +
      n(usage.cache_read_input_tokens) * price.cacheRead) /
    1_000_000
  );
}

/**
 * One line per model call, as JSON so `wrangler tail` output can be piped
 * into something that adds it up rather than read by eye.
 */
export function logUsage(call: 'classify' | 'respond', model: string, usage: Usage | null | undefined, ms: number): void {
  const u = usage ?? {};
  const cost = costOf(model, u);
  console.log(
    JSON.stringify({
      kind: 'usage',
      call,
      model,
      in: n(u.input_tokens),
      out: n(u.output_tokens),
      cacheWrite: n(u.cache_creation_input_tokens),
      cacheRead: n(u.cache_read_input_tokens),
      ms: Math.round(ms),
      // Six decimals because a turn costs under a cent and two would round
      // every call to zero, which is how you conclude something is free.
      usd: cost === null ? null : Number(cost.toFixed(6)),
    }),
  );
}
