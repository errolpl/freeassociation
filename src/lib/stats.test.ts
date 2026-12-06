import { describe, expect, it } from "vitest";
import type { Chain, Session } from "@/lib/db/types";
import {
  avgByRound,
  avgSetMs,
  bestStreak,
  chainSetTimes,
  currentStreak,
  fastestSet,
  isAllTimeBest,
  recentDays,
  recentSessionAverages,
  sessionSets,
  sessionTotalMs,
  summarize,
  totalAssociations,
  weekComparison,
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
      { ms: 11200, chainIndex: 0, roundIndex: 0, seedWord: "jealous", prompt: "jealous", associations: ["a", "b", "c"] },
      { ms: 5900, chainIndex: 0, roundIndex: 1, seedWord: "jealous", prompt: "p1", associations: ["a", "b", "c"] },
      { ms: 4100, chainIndex: 0, roundIndex: 2, seedWord: "jealous", prompt: "p2", associations: ["a", "b", "c"] },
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
    expect(fastestSet([S1, S2])).toMatchObject({ ms: 4100, chainIndex: 0, roundIndex: 2, seedWord: "jealous", prompt: "p2" });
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

// --- Multi-session stats ----------------------------------------------------

/** Local-time timestamp: day offset from NOW's date at the given hour. */
const NOW = new Date(2026, 11, 5, 15, 0).getTime(); // Sat Dec 5 2026, 3 PM
function at(daysAgo: number, hour = 10): number {
  const d = new Date(2026, 11, 5 - daysAgo, hour, 0);
  return d.getTime();
}

/** Completed session finished `daysAgo` days before NOW, with one chain of the given set times. */
function done(id: string, daysAgo: number, times: number[] = [9000, 9000, 9000], hour = 10): Session {
  const s = session(id, [chain(0, id, times)]);
  s.startedAt = at(daysAgo, hour) - 60_000;
  s.completedAt = at(daysAgo, hour);
  return s;
}

describe("totalAssociations", () => {
  it("counts associations in completed sessions only", () => {
    const abandoned = { ...done("x", 0), status: "abandoned" as const };
    expect(totalAssociations([S1, S2, abandoned])).toBe(6 * 3 + 3 * 3);
  });
});

describe("currentStreak", () => {
  it("counts consecutive days back from today", () => {
    expect(currentStreak([done("a", 0), done("b", 1), done("c", 2), done("d", 4)], NOW)).toBe(3);
  });

  it("counts back from yesterday when nothing yet today", () => {
    expect(currentStreak([done("b", 1), done("c", 2)], NOW)).toBe(2);
  });

  it("is 0 when the last session was two or more days ago", () => {
    expect(currentStreak([done("c", 2), done("d", 3)], NOW)).toBe(0);
    expect(currentStreak([], NOW)).toBe(0);
  });

  it("counts a day once no matter how many sessions", () => {
    expect(currentStreak([done("a", 0, undefined, 9), done("b", 0, undefined, 21), done("c", 1)], NOW)).toBe(2);
  });

  it("ignores abandoned and in-progress sessions", () => {
    const today = { ...done("a", 0), status: "abandoned" as const };
    expect(currentStreak([today, done("b", 1)], NOW)).toBe(1);
  });

  it("uses local calendar days: 11:59 PM and 12:01 AM the next day are consecutive", () => {
    const late = done("late", 1, undefined, 23);
    const early = done("early", 0, undefined, 0);
    expect(currentStreak([late, early], NOW)).toBe(2);
  });

  it("crosses month boundaries", () => {
    const sessions = Array.from({ length: 8 }, (_, i) => done(`s${i}`, i)); // Dec 5 back to Nov 28
    expect(currentStreak(sessions, NOW)).toBe(8);
  });
});

describe("bestStreak", () => {
  it("is the longest run ever, even if not current", () => {
    const sessions = [done("a", 0), done("b", 10), done("c", 11), done("d", 12), done("e", 13)];
    expect(bestStreak(sessions)).toBe(4);
    expect(currentStreak(sessions, NOW)).toBe(1);
  });

  it("is 0 with no completed sessions", () => {
    expect(bestStreak([])).toBe(0);
  });
});

describe("recentDays", () => {
  it("returns the last 7 days oldest first, ending today", () => {
    const days = recentDays([done("a", 0), done("b", 2), done("old", 9)], NOW);
    expect(days).toHaveLength(7);
    expect(days.map((d) => d.active)).toEqual([false, false, false, false, true, false, true]);
    expect(days[6].day).toBe(new Date(2026, 11, 5).getTime());
    expect(days[0].day).toBe(new Date(2026, 10, 29).getTime());
  });
});

describe("weekComparison", () => {
  it("is last 7 days avg/set minus the 7 days before (negative = faster)", () => {
    const sessions = [
      done("this1", 0, [8000, 8000, 8000]),
      done("this2", 6, [6000, 6000, 6000]), // still inside this week (today + 6 days)
      done("last1", 7, [10000, 10000, 10000]), // first day of last week
      done("last2", 13, [12000, 12000, 12000]),
      done("older", 14, [99000, 99000, 99000]), // outside both
    ];
    expect(weekComparison(sessions, NOW)).toEqual({ thisWeekMs: 7000, lastWeekMs: 11000, deltaMs: -4000 });
  });

  it("delta is null when either week has no sessions", () => {
    expect(weekComparison([done("a", 0)], NOW)).toEqual({ thisWeekMs: 9000, lastWeekMs: null, deltaMs: null });
    expect(weekComparison([], NOW).deltaMs).toBeNull();
  });
});

describe("recentSessionAverages", () => {
  it("returns the last 14 completed sessions oldest → newest with avg/set", () => {
    const sessions = Array.from({ length: 16 }, (_, i) => {
      const s = done(`s${i}`, 16 - i, [1000 * (i + 1), 1000 * (i + 1), 1000 * (i + 1)]);
      s.number = i + 1;
      return s;
    });
    const shuffled = [...sessions].reverse();
    const out = recentSessionAverages(shuffled);
    expect(out).toHaveLength(14);
    expect(out[0]).toMatchObject({ number: 3, avgMs: 3000 });
    expect(out[13]).toMatchObject({ number: 16, avgMs: 16000 });
  });

  it("skips non-completed sessions", () => {
    const ab = { ...done("ab", 0), status: "abandoned" as const };
    expect(recentSessionAverages([done("a", 1), ab]).map((s) => s.id)).toEqual(["a"]);
  });
});

describe("avgByRound", () => {
  it("averages each round across completed sessions", () => {
    expect(avgByRound([S1, S2])).toEqual([(6200 + 9400 + 11200) / 3, (8000 + 7700 + 5900) / 3, (7100 + 6800 + 4100) / 3]);
  });

  it("is null per round with no data", () => {
    expect(avgByRound([])).toEqual([null, null, null]);
  });
});

describe("summarize", () => {
  it("rolls everything up from completed sessions only", () => {
    const ab = { ...done("ab", 0, [1000, 1000, 1000]), status: "abandoned" as const };
    const sum = summarize([done("a", 0, [6000, 8000, 7000]), done("b", 1), ab], NOW);
    expect(sum).toMatchObject({
      sessions: 2,
      associations: 18,
      currentStreak: 2,
      bestStreak: 2,
      fastest: { ms: 6000 },
    });
    expect(sum.avgSetMs).toBeCloseTo((6000 + 8000 + 7000 + 27000) / 6);
    expect(sum.recent.map((r) => r.id)).toEqual(["b", "a"]);
    expect(sum.last7.filter((d) => d.active)).toHaveLength(2);
  });

  it("handles no sessions", () => {
    expect(summarize([], NOW)).toMatchObject({
      sessions: 0,
      associations: 0,
      currentStreak: 0,
      bestStreak: 0,
      avgSetMs: null,
      fastest: null,
      recent: [],
      byRound: [null, null, null],
    });
  });
});
