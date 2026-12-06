import { z } from "zod";

export const WORDNIK_RANDOM_WORDS_URL =
  "https://api.wordnik.com/v4/words.json/randomWords";

export const WORDNIK_TIMEOUT_MS = 4000;

const EXCLUDE_PART_OF_SPEECH = [
  "proper-noun",
  "proper-noun-plural",
  "proper-noun-posessive", // sic: Wordnik's spelling
  "suffix",
  "family-name",
  "idiom",
  "affix",
  "abbreviation",
].join(",");

/** Wordnik randomWords response: [{ id, word }, …]. Only `word` is needed. */
export const wordnikResponseSchema = z.array(z.object({ word: z.string() }).loose());

/** Build the randomWords URL. Asks for 2× `count` to survive filtering. */
export function buildWordnikUrl(count: number, apiKey: string): string {
  const params = new URLSearchParams({
    hasDictionaryDef: "true",
    minCorpusCount: "10000",
    minDictionaryCount: "20",
    minLength: "3",
    maxLength: "12",
    limit: String(count * 2),
    excludePartOfSpeech: EXCLUDE_PART_OF_SPEECH,
    api_key: apiKey,
  });
  return `${WORDNIK_RANDOM_WORDS_URL}?${params}`;
}

/**
 * Fetch raw (unfiltered) random words from Wordnik. Throws on a missing key,
 * timeout, non-2xx status, or an unexpected response shape.
 */
export async function fetchWordnikWords(
  count: number,
  apiKey: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<string[]> {
  if (!apiKey) throw new Error("WORDNIK_API_KEY is not set");
  const res = await fetchImpl(buildWordnikUrl(count, apiKey), {
    cache: "no-store",
    signal: AbortSignal.timeout(WORDNIK_TIMEOUT_MS),
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Wordnik responded ${res.status}`);
  const data = wordnikResponseSchema.parse(await res.json());
  return data.map((entry) => entry.word);
}
