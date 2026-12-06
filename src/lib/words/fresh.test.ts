import { describe, expect, it, vi } from "vitest";
import { gatherFreshWords } from "./fresh";
import type { WordsResponse } from "./types";

/** A fetcher that returns the given batches in order (last one repeats). */
function batches(...list: WordsResponse[]) {
  let i = 0;
  return vi.fn(async () => list[Math.min(i++, list.length - 1)]);
}

const wn = (...words: string[]): WordsResponse => ({ words, source: "wordnik" });
const fb = (...words: string[]): WordsResponse => ({ words, source: "fallback" });

describe("gatherFreshWords", () => {
  it("returns one batch when it already has enough fresh words", async () => {
    const fetchBatch = batches(wn("a", "b", "c", "d"));
    const res = await gatherFreshWords(fetchBatch, new Set(), { target: 3, minimum: 2 });
    expect(res).toEqual({ words: ["a", "b", "c"], source: "wordnik", relaxed: false });
    expect(fetchBatch).toHaveBeenCalledTimes(1);
  });

  it("skips excluded words and fetches more until the target is met", async () => {
    const fetchBatch = batches(wn("napkin", "a", "orbit"), wn("b", "a", "c"));
    const res = await gatherFreshWords(fetchBatch, new Set(["napkin", "orbit"]), {
      target: 3,
      minimum: 2,
    });
    expect(res.words).toEqual(["a", "b", "c"]);
    expect(res.relaxed).toBe(false);
    expect(fetchBatch).toHaveBeenCalledTimes(2);
  });

  it("stops after maxAttempts and returns what it has if above minimum", async () => {
    const fetchBatch = batches(wn("x", "a"), wn("x", "b"), wn("x"));
    const res = await gatherFreshWords(fetchBatch, new Set(["x"]), {
      target: 10,
      minimum: 2,
      maxAttempts: 3,
    });
    expect(res.words).toEqual(["a", "b"]);
    expect(res.relaxed).toBe(false);
    expect(fetchBatch).toHaveBeenCalledTimes(3);
  });

  it("relaxes with recently used words rather than block a session", async () => {
    const fetchBatch = batches(wn("x", "y", "a"));
    const res = await gatherFreshWords(fetchBatch, new Set(["x", "y"]), {
      target: 5,
      minimum: 3,
      maxAttempts: 2,
    });
    expect(res.words).toEqual(["a", "x", "y"]);
    expect(res.relaxed).toBe(true);
  });

  it("reports fallback if any batch was fallback", async () => {
    const fetchBatch = batches(wn("a"), fb("b"));
    const res = await gatherFreshWords(fetchBatch, new Set(), { target: 2, minimum: 1 });
    expect(res.source).toBe("fallback");
  });

  it("propagates fetch errors", async () => {
    const fetchBatch = vi.fn(async (): Promise<WordsResponse> => {
      throw new Error("offline");
    });
    await expect(gatherFreshWords(fetchBatch, new Set(), { target: 1, minimum: 1 })).rejects.toThrow(
      "offline",
    );
  });
});
