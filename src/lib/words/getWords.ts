import { FALLBACK_WORDS } from "./fallback";
import { filterWords, mixIn, topUp } from "./filter";
import { MODERN_WORDS } from "./modern";
import type { WordSource, WordsResponse } from "./types";
import { fetchWordnikWords } from "./wordnik";

export const DEFAULT_COUNT = 12;
export const MAX_COUNT = 50;

/** Parse the `count` query param: integer in [1, MAX_COUNT], default 12. */
export function parseCount(value: string | null): number {
  if (value === null || value.trim() === "") return DEFAULT_COUNT;
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_COUNT;
  return Math.min(MAX_COUNT, Math.max(1, Math.floor(n)));
}

/** How many slang/modern words to mix into a response of `count` (~1 in 6). */
export function modernShare(count: number): number {
  return Math.round(count / 6);
}

/**
 * Get `count` usable seed words, shuffled.
 * - ~1 in 6 come from the hand-picked slang/modern list (see modernShare).
 * - The rest come from Wordnik; on any error, timeout or a short result they
 *   are topped up from the fallback list and the source is "fallback".
 * - Wordnik is switched off while WORDNIK_API_KEY is unset: no request is
 *   made and the dictionary words come straight from the fallback list.
 * `source` describes the dictionary words only; slang is always mixed in.
 */
export async function getWords(
  count: number,
  apiKey: string | undefined,
  fetchImpl: typeof fetch = fetch,
  random: () => number = Math.random,
): Promise<WordsResponse> {
  const modernCount = modernShare(count);
  const baseCount = count - modernCount;

  let words: string[] = [];
  if (apiKey) {
    try {
      words = filterWords(await fetchWordnikWords(baseCount, apiKey, fetchImpl));
    } catch (err) {
      console.warn("[api/words] Wordnik failed, using fallback:", (err as Error).message);
    }
  }

  const source: WordSource = words.length >= baseCount ? "wordnik" : "fallback";
  const base =
    source === "wordnik" ? words.slice(0, baseCount) : topUp(words, FALLBACK_WORDS, baseCount, random);

  return { words: mixIn(base, MODERN_WORDS, modernCount, random), source };
}
