/** Lowercase letters, optionally one hyphenated part: "orbit", "well-being". */
export const WORD_PATTERN = /^[a-z]+(-[a-z]+)?$/;

/**
 * Lowercase and trim, keep only words matching WORD_PATTERN, and dedupe.
 * Order is preserved (first occurrence wins).
 */
export function filterWords(raw: readonly unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const word = item.trim().toLowerCase();
    if (!WORD_PATTERN.test(word)) continue;
    if (seen.has(word)) continue;
    seen.add(word);
    out.push(word);
  }
  return out;
}

/** Fisher–Yates shuffle into a new array. `random` is injectable for tests. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Add up to `k` words from `pool` that aren't already in `base`, then shuffle
 * the combined list so the extras can land anywhere (seed or spare slot).
 */
export function mixIn(
  base: readonly string[],
  pool: readonly string[],
  k: number,
  random: () => number = Math.random,
): string[] {
  const have = new Set(base);
  const extras: string[] = [];
  for (const word of shuffle(pool, random)) {
    if (extras.length >= k) break;
    if (have.has(word)) continue;
    have.add(word);
    extras.push(word);
  }
  return shuffle([...base, ...extras], random);
}

/**
 * Return exactly `count` words: the first `count` of `words`, topped up with
 * shuffled `fallback` words that aren't already present. If even the fallback
 * runs out, returns as many as are available.
 */
export function topUp(
  words: readonly string[],
  fallback: readonly string[],
  count: number,
  random: () => number = Math.random,
): string[] {
  const out = words.slice(0, count);
  if (out.length >= count) return out;
  const have = new Set(out);
  for (const word of shuffle(fallback, random)) {
    if (out.length >= count) break;
    if (have.has(word)) continue;
    have.add(word);
    out.push(word);
  }
  return out;
}
