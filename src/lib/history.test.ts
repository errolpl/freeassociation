import { describe, expect, it } from "vitest";
import type { Session } from "@/lib/db/types";
import { findMatch, searchSessions, sessionWords } from "./history";

function session(id: string, seed: string, rounds: [string, string[]][]): Session {
  return {
    id,
    number: 1,
    status: "completed",
    startedAt: 0,
    spareWords: ["unused"],
    chains: [
      {
        index: 0,
        seedWord: seed,
        wordSource: "fallback",
        rerolls: ["skipped"],
        rounds: rounds.map(([prompt, associations], i) => ({
          index: i as 0,
          prompt,
          associations,
          offsetsMs: [],
          startedAt: 0,
        })),
      },
    ],
  };
}

const A = session("a", "napkin", [
  ["napkin", ["dinner", "Candlelight", "wax"]],
  ["wax", ["surfboard", "crayon drawings", "museum"]],
]);
const B = session("b", "orbit", [["orbit", ["satellite", "gravity", "moon"]]]);

describe("sessionWords", () => {
  it("includes seeds, prompts and associations but not spares or re-rolls", () => {
    const words = sessionWords(A);
    expect(words).toContain("napkin");
    expect(words).toContain("crayon drawings");
    expect(words).not.toContain("unused");
    expect(words).not.toContain("skipped");
  });
});

describe("findMatch", () => {
  it("matches case-insensitively and by substring", () => {
    expect(findMatch(A, "CANDLE")).toBe("Candlelight");
    expect(findMatch(A, "  drawing ")).toBe("crayon drawings");
  });

  it("returns null for no match or an empty query", () => {
    expect(findMatch(A, "moon")).toBeNull();
    expect(findMatch(A, "   ")).toBeNull();
  });
});

describe("searchSessions", () => {
  it("returns every session (in order) for an empty query", () => {
    expect(searchSessions([A, B], "").map((e) => e.session.id)).toEqual(["a", "b"]);
  });

  it("filters to matching sessions and reports the matched word", () => {
    expect(searchSessions([A, B], "moon")).toEqual([{ session: B, match: "moon" }]);
    expect(searchSessions([A, B], "a").map((e) => e.session.id)).toEqual(["a", "b"]);
    expect(searchSessions([A, B], "zzz")).toEqual([]);
  });
});
