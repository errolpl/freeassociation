import { describe, expect, it } from "vitest";
import { FALLBACK_WORDS } from "./fallback";
import { WORD_PATTERN, filterWords, mixIn, shuffle, topUp } from "./filter";
import { MODERN_WORDS } from "./modern";

/** Deterministic PRNG (mulberry32) so shuffle-based tests are stable. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("WORD_PATTERN", () => {
  it.each(["orbit", "well-being", "a", "x-ray"])("accepts %s", (w) => {
    expect(WORD_PATTERN.test(w)).toBe(true);
  });

  it.each([
    "Orbit", // uppercase (filterWords lowercases first)
    "two words",
    "don't",
    "café",
    "abc123",
    "one-two-three",
    "-lead",
    "trail-",
    "double--dash",
    "",
  ])("rejects %j", (w) => {
    expect(WORD_PATTERN.test(w)).toBe(false);
  });
});

describe("filterWords", () => {
  it("lowercases and trims", () => {
    expect(filterWords(["  Napkin ", "ORBIT"])).toEqual(["napkin", "orbit"]);
  });

  it("drops words that don't match the pattern", () => {
    expect(
      filterWords(["ok", "New York", "o'clock", "naïve", "r2d2", "mother-in-law", "x-ray"]),
    ).toEqual(["ok", "x-ray"]);
  });

  it("dedupes case-insensitively, keeping first-seen order", () => {
    expect(filterWords(["Echo", "tide", "echo", "TIDE", "lock"])).toEqual([
      "echo",
      "tide",
      "lock",
    ]);
  });

  it("ignores non-string entries", () => {
    expect(filterWords([null, 42, "kite", undefined, { word: "x" }])).toEqual(["kite"]);
  });
});

describe("shuffle", () => {
  it("returns a permutation without mutating the input", () => {
    const input = ["a", "b", "c", "d", "e"];
    const out = shuffle(input, seeded(1));
    expect(input).toEqual(["a", "b", "c", "d", "e"]);
    expect([...out].sort()).toEqual(input);
  });
});

describe("topUp", () => {
  const fallback = ["alpha", "beta", "gamma", "delta"];

  it("returns the first `count` words untouched when there are enough", () => {
    expect(topUp(["a", "b", "c"], fallback, 2)).toEqual(["a", "b"]);
  });

  it("keeps the original words first and fills the rest from fallback", () => {
    const out = topUp(["napkin"], fallback, 3, seeded(7));
    expect(out).toHaveLength(3);
    expect(out[0]).toBe("napkin");
    for (const w of out.slice(1)) expect(fallback).toContain(w);
  });

  it("never adds a duplicate of a word already present", () => {
    const out = topUp(["beta"], fallback, 4, seeded(3));
    expect(new Set(out).size).toBe(4);
    expect(out[0]).toBe("beta");
  });

  it("fills entirely from fallback when nothing came back", () => {
    const out = topUp([], fallback, 4, seeded(9));
    expect([...out].sort()).toEqual([...fallback].sort());
  });

  it("returns what it can when the fallback runs out", () => {
    expect(topUp(["x"], ["y"], 5)).toEqual(["x", "y"]);
  });
});

describe("mixIn", () => {
  it("adds k pool words and keeps every base word", () => {
    const out = mixIn(["a", "b", "c"], ["x", "y", "z"], 2, seeded(5));
    expect(out).toHaveLength(5);
    for (const w of ["a", "b", "c"]) expect(out).toContain(w);
    expect(out.filter((w) => ["x", "y", "z"].includes(w))).toHaveLength(2);
  });

  it("skips pool words already in base", () => {
    const out = mixIn(["x", "a"], ["x", "y"], 2, seeded(2));
    expect([...out].sort()).toEqual(["a", "x", "y"]);
  });

  it("returns the base unchanged (as a set) when k is 0", () => {
    expect([...mixIn(["a", "b"], ["x"], 0, seeded(4))].sort()).toEqual(["a", "b"]);
  });

  it("can place extras anywhere, not only at the end", () => {
    const base = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];
    const positions = new Set<number>();
    for (let s = 1; s <= 50; s++) positions.add(mixIn(base, ["x"], 1, seeded(s)).indexOf("x"));
    expect(positions.size).toBeGreaterThan(5);
  });
});

describe("MODERN_WORDS", () => {
  it("has a healthy pool (~100)", () => {
    expect(MODERN_WORDS.length).toBeGreaterThanOrEqual(80);
  });

  it("is already clean: every word passes the filter, no duplicates", () => {
    expect(filterWords(MODERN_WORDS)).toEqual(MODERN_WORDS);
  });

  it("doesn't overlap the fallback list", () => {
    const fallback = new Set(FALLBACK_WORDS);
    expect(MODERN_WORDS.filter((w) => fallback.has(w))).toEqual([]);
  });
});

describe("FALLBACK_WORDS", () => {
  it("has roughly 250 words", () => {
    expect(FALLBACK_WORDS.length).toBeGreaterThanOrEqual(230);
    expect(FALLBACK_WORDS.length).toBeLessThanOrEqual(280);
  });

  it("is already clean: every word passes the filter, no duplicates", () => {
    expect(filterWords(FALLBACK_WORDS)).toEqual(FALLBACK_WORDS);
  });

  it("respects Wordnik's length bounds (3–12)", () => {
    for (const w of FALLBACK_WORDS) {
      expect(w.length, w).toBeGreaterThanOrEqual(3);
      expect(w.length, w).toBeLessThanOrEqual(12);
    }
  });
});
