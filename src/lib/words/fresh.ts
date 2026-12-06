import type { WordSource, WordsResponse } from "./types";

export type GatherOptions = {
  /** Stop once this many fresh words are collected. */
  target: number;
  /** If fewer fresh words than this, top up with excluded ones (relaxed). */
  minimum: number;
  /** Max number of batches to fetch. */
  maxAttempts?: number;
};

export type GatherResult = WordsResponse & {
  /** True when excluded (recently used) words had to be included. */
  relaxed: boolean;
};

/**
 * Fetch batches until `target` words not in `exclude` are collected (deduped,
 * in arrival order). If after `maxAttempts` there are still fewer than
 * `minimum`, top up with excluded words so a session is never blocked.
 * `source` is "wordnik" only if every batch came from Wordnik.
 */
export async function gatherFreshWords(
  fetchBatch: () => Promise<WordsResponse>,
  exclude: ReadonlySet<string>,
  { target, minimum, maxAttempts = 4 }: GatherOptions,
): Promise<GatherResult> {
  const fresh: string[] = [];
  const stale: string[] = [];
  const seen = new Set<string>();
  let source: WordSource = "wordnik";

  for (let attempt = 0; attempt < maxAttempts && fresh.length < target; attempt++) {
    const batch = await fetchBatch();
    if (batch.source === "fallback") source = "fallback";
    for (const word of batch.words) {
      if (seen.has(word)) continue;
      seen.add(word);
      (exclude.has(word) ? stale : fresh).push(word);
    }
  }

  const words = fresh.slice(0, target);
  let relaxed = false;
  if (words.length < minimum) {
    relaxed = true;
    words.push(...stale.slice(0, minimum - words.length));
  }
  return { words, source, relaxed };
}
