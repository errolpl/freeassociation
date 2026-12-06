import { describe, expect, it } from "vitest";
import type { Chain, Session } from "@/lib/db/types";
import {
  avgSetMs,
  chainSetTimes,
  fastestSet,
  isAllTimeBest,
  sessionSets,
  sessionTotalMs,
} from "./stats";

/** A chain whose rounds took the given ms (undefined = unfinished round). */
function chain(index: number, seedWord: string, times: (number | undefined)[]): Chain {
  return {
    index: index as Chain["index"],
    seedWord,
    wordSource: "fallback",
    rerolls: [],
    rounds: times.map((durationMs, r) => ({
      index: r as 0 | 1 | 2,
      prompt: r === 0 ? seedWord : `p${r}`,
      associations: durationMs === undefined ? ["a"] : ["a", "b", "c"],
      offsetsMs: [],
      startedAt: 0,
      ...(durationMs === undefined ? {} : { durationMs }),
    })),
  };
}

function session(id: string, chains: Chain[], status: Session["status"] = "completed"): Session {
  return { id, number: 1, status, startedAt: 0, chains, spareWords: [] };
}

const S1 = session("s1", [
  chain(0, "napkin", [6200, 8000, 7100]),
  chain(1, "orbit", [9400, 7700, 6800]),
]);
const S2 = session("s2", [chain(0, "jealous", [11200, 5900, 4100])]);

describe("sessionSets / chainSetTimes", () => {
  it("lists finished sets in play order with their location", () => {
    expect(sessionSets(S2)).toEqual([
      { ms: 11200, chainIndex: 0, roundIndex: 0, seedWord: "jealous" },
      { ms: 5900, chainIndex: 0, roundIndex: 1, seedWord: "jealous" },
      { ms: 4100, chainIndex: 0, roundIndex: 2, seedWord: "jealous" },
    ]);
  });

  it("skips unfinished rounds", () => {
    expect(chainSetTimes(chain(0, "x", [1000, undefined]))).toEqual([1000]);
  });
});

describe("sessionTotalMs", () => {
  it("sums every set time", () => {
    expect(sessionTotalMs(S1)).toBe(6200 + 8000 + 7100 + 9400 + 7700 + 6800);
    expect(sessionTotalMs(session("e", []))).toBe(0);
  });
});

describe("avgSetMs", () => {
  it("is the mean over all sets in scope", () => {
    expect(avgSetMs([S2])).toBeCloseTo((11200 + 5900 + 4100) / 3);
    expect(avgSetMs([S1, S2])).toBeCloseTo(
      (6200 + 8000 + 7100 + 9400 + 7700 + 6800 + 11200 + 5900 + 4100) / 9,
    );
  });

  it("is null with no sets", () => {
    expect(avgSetMs([])).toBeNull();
    expect(avgSetMs([session("e", [])])).toBeNull();
  });
});

describe("fastestSet", () => {
  it("finds the fastest set and where it was", () => {
    expect(fastestSet([S1, S2])).toEqual({ ms: 4100, chainIndex: 0, roundIndex: 2, seedWord: "jealous" });
  });

  it("keeps the earliest on ties", () => {
    const s = session("t", [chain(0, "a", [5000, 5000])]);
    expect(fastestSet([s])?.roundIndex).toBe(0);
  });

  it("is null with no sets", () => {
    expect(fastestSet([])).toBeNull();
  });
});

describe("isAllTimeBest", () => {
  it("is true when this session's fastest beats every other completed session", () => {
    expect(isAllTimeBest(S2, [S1, S2])).toBe(true);
    expect(isAllTimeBest(S1, [S1, S2])).toBe(false);
  });

  it("ignores non-completed sessions when comparing", () => {
    const abandonedFast = session("ab", [chain(0, "z", [1000])], "abandoned");
    expect(isAllTimeBest(S2, [S1, S2, abandonedFast])).toBe(true);
  });

  it("is false for a first-ever session (nothing to beat)", () => {
    expect(isAllTimeBest(S1, [S1])).toBe(false);
  });

  it("is false on a tie", () => {
    const tie = session("tie", [chain(0, "q", [4100])]);
    expect(isAllTimeBest(tie, [S2, tie])).toBe(false);
  });
});
