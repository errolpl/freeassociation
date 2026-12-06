import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppDB } from "./index";
import {
  abandonInProgressSessions,
  getInProgressSession,
  getSession,
  listCompletedSessions,
  nextSessionNumber,
  recentSeedWords,
  saveSession,
} from "./sessions";
import type { Session, SessionStatus } from "./types";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 5, 12);

function session(
  id: string,
  { number = 1, status = "completed", startedAt = NOW, seeds = ["napkin"] }: {
    number?: number;
    status?: SessionStatus;
    startedAt?: number;
    seeds?: string[];
  } = {},
): Session {
  return {
    id,
    number,
    status,
    startedAt,
    chains: seeds.map((seedWord, i) => ({
      index: i as 0,
      seedWord,
      wordSource: "fallback",
      rerolls: [],
      rounds: [{ index: 0, prompt: seedWord, associations: [], offsetsMs: [], startedAt }],
    })),
    spareWords: [],
  };
}

let db: AppDB;
let n = 0;

beforeEach(async () => {
  db = new AppDB(`test-${++n}`);
  await db.open();
});

afterEach(async () => {
  await db.delete();
});

describe("saveSession / getSession", () => {
  it("round-trips a session and overwrites on save (autosave)", async () => {
    const s = session("a", { status: "in_progress" });
    await saveSession(db, s);
    expect(await getSession(db, "a")).toEqual(s);

    const updated = { ...s, status: "completed" as const, completedAt: NOW + 1 };
    await saveSession(db, updated);
    expect(await getSession(db, "a")).toEqual(updated);
    expect(await db.sessions.count()).toBe(1);
  });
});

describe("getInProgressSession", () => {
  it("returns undefined when nothing is in progress", async () => {
    await saveSession(db, session("done"));
    expect(await getInProgressSession(db)).toBeUndefined();
  });

  it("returns the newest in-progress session", async () => {
    await saveSession(db, session("old", { status: "in_progress", startedAt: NOW - DAY }));
    await saveSession(db, session("new", { status: "in_progress", startedAt: NOW }));
    await saveSession(db, session("x", { status: "abandoned", startedAt: NOW + 1 }));
    expect((await getInProgressSession(db))?.id).toBe("new");
  });
});

describe("abandonInProgressSessions", () => {
  it("marks every in-progress session abandoned and leaves others alone", async () => {
    await saveSession(db, session("a", { status: "in_progress" }));
    await saveSession(db, session("b", { status: "in_progress" }));
    await saveSession(db, session("c", { status: "completed" }));
    expect(await abandonInProgressSessions(db)).toBe(2);
    expect((await getSession(db, "a"))?.status).toBe("abandoned");
    expect((await getSession(db, "c"))?.status).toBe("completed");
    expect(await getInProgressSession(db)).toBeUndefined();
  });
});

describe("nextSessionNumber", () => {
  it("starts at 1", async () => {
    expect(await nextSessionNumber(db)).toBe(1);
  });

  it("is the highest number + 1, regardless of status or order", async () => {
    await saveSession(db, session("a", { number: 3 }));
    await saveSession(db, session("b", { number: 7, status: "abandoned" }));
    await saveSession(db, session("c", { number: 5 }));
    expect(await nextSessionNumber(db)).toBe(8);
  });
});

describe("recentSeedWords", () => {
  it("collects seeds from sessions in the last 30 days, any status", async () => {
    await saveSession(db, session("a", { seeds: ["napkin", "orbit"], startedAt: NOW - 2 * DAY }));
    await saveSession(db, session("b", { seeds: ["tide"], status: "abandoned", startedAt: NOW - 29 * DAY }));
    await saveSession(db, session("c", { seeds: ["kite"], status: "in_progress", startedAt: NOW }));
    await saveSession(db, session("old", { seeds: ["moss"], startedAt: NOW - 31 * DAY }));
    expect(await recentSeedWords(db, NOW)).toEqual(new Set(["napkin", "orbit", "tide", "kite"]));
  });

  it("does not count re-rolled (skipped) words as used", async () => {
    const s = session("a", { seeds: ["orbit"] });
    s.chains[0].rerolls = ["napkin"];
    await saveSession(db, s);
    expect(await recentSeedWords(db, NOW)).toEqual(new Set(["orbit"]));
  });
});

describe("listCompletedSessions", () => {
  it("returns only completed sessions, newest first", async () => {
    await saveSession(db, session("old", { startedAt: NOW - 2 * DAY }));
    await saveSession(db, session("new", { startedAt: NOW }));
    await saveSession(db, session("mid", { startedAt: NOW - DAY }));
    await saveSession(db, session("ab", { status: "abandoned", startedAt: NOW + 1 }));
    await saveSession(db, session("ip", { status: "in_progress", startedAt: NOW + 2 }));
    expect((await listCompletedSessions(db)).map((s) => s.id)).toEqual(["new", "mid", "old"]);
  });
});
