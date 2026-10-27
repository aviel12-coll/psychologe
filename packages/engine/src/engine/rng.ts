/**
 * Seeded RNG. Never use Math.random() in the engine: a save stores
 * { seed, rngCursor }, so any run replays exactly — which is what makes bug
 * reports reproducible and balance regressions detectable.
 */

export function mulberry32(a: number): number {
  let t = (a + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Pure draw: returns the value and the cursor the caller must store. */
export function draw(seed: number, cursor: number): { value: number; cursor: number } {
  return { value: mulberry32(seed + cursor * 0x9e3779b1), cursor: cursor + 1 };
}

/** Weighted pick. Returns the chosen index and the advanced cursor. */
export function pickWeighted(
  weights: number[],
  seed: number,
  cursor: number,
): { index: number; cursor: number } {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return { index: 0, cursor };
  const d = draw(seed, cursor);
  let acc = d.value * total;
  for (let i = 0; i < weights.length; i++) {
    acc -= weights[i] ?? 0;
    if (acc <= 0) return { index: i, cursor: d.cursor };
  }
  return { index: weights.length - 1, cursor: d.cursor };
}
