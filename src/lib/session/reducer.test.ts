import { describe, expect, it } from "vitest";
import type { Session } from "@/lib/db/types";
import {
  type PracticeAction,
  type PracticeState,
  initialPracticeState,
  normalizeAssociation,
  practiceReducer,
} from "./reducer";
import {
  canReroll,
  currentChain,
  currentRound,
  isAwaitingNext,
  isChainComplete,
  isRerollWindow,
  isSessionComplete,
} from "./selectors";

const WORDS = ["napkin", "orbit", "jealous", "whisper", "harvest", "kite", "lemon", "moss"];
const T0 = 1_000_000;

function run(state: PracticeState, ...actions: PracticeAction[]): PracticeState {
  return actions.reduce(practiceReducer, state);
}

function start(words = WORDS, now = T0): PracticeState {
  return practiceReducer(initialPracticeState, {
    type: "START",
    words,
    source: "wordnik",
    id: "s-1",
    number: 7,
    now,
  });
}

function s(state: PracticeState): Session {
  if (!state.session) throw new Error("no session");
  return state.session;
}

const submit = (text: string, now: number): PracticeAction => ({ type: "SUBMIT", text, now });

/** Submit 3 associations a, b, c at +1s, +2s, +3s from `from`. */
function round3(state: PracticeState, [a, b, c]: string[], from: number): PracticeState {
  return run(state, submit(a, from + 1000), submit(b, from + 2000), submit(c, from + 3000));
}

/** Complete the current chain (3 rounds, each 3s long) starting at `from`. */
function completeChain(state: PracticeState, from: number, tag = "x"): PracticeState {
  let st = state;
  for (let r = 0; r < 3; r++) st = round3(st, [`${tag}a${r}`, `${tag}b${r}`, `${tag}c${r}`], from + r * 3000);
  return st;
}

describe("normalizeAssociation", () => {
  it("trims and caps at 40 chars", () => {
    expect(normalizeAssociation("  wax  ")).toBe("wax");
    expect(normalizeAssociation("a".repeat(50))).toHaveLength(40);
    expect(normalizeAssociation("   ")).toBe("");
  });
});

describe("START", () => {
  it("creates a session with chain 0, round 0, prompt = seed", () => {
    const session = s(start());
    expect(session).toMatchObject({
      id: "s-1",
      number: 7,
      status: "in_progress",
      startedAt: T0,
      spareWords: WORDS.slice(1),
    });
    expect(session.chains).toEqual([
      {
        index: 0,
        seedWord: "napkin",
        wordSource: "wordnik",
        rerolls: [],
        rounds: [{ index: 0, prompt: "napkin", associations: [], offsetsMs: [], startedAt: T0 }],
      },
    ]);
  });

  it("ignores an empty word list", () => {
    expect(start([])).toBe(initialPracticeState);
  });

  it("other actions are no-ops before START", () => {
    expect(run(initialPracticeState, submit("x", T0), { type: "BACK" })).toBe(initialPracticeState);
  });
});

describe("SUBMIT", () => {
  it("appends trimmed text and the offset from round start", () => {
    const st = run(start(), submit("  dinner ", T0 + 2100), submit("candlelight", T0 + 4700));
    expect(currentRound(s(st))).toMatchObject({
      associations: ["dinner", "candlelight"],
      offsetsMs: [2100, 4700],
    });
    expect(currentRound(s(st))?.durationMs).toBeUndefined();
  });

  it("rejects empty / whitespace-only text", () => {
    const st = start();
    expect(practiceReducer(st, submit("   ", T0 + 1))).toBe(st);
  });

  it("caps text at 40 chars", () => {
    const st = practiceReducer(start(), submit("x".repeat(60), T0 + 1));
    expect(currentRound(s(st))?.associations[0]).toHaveLength(40);
  });

  it("never records a negative offset", () => {
    const st = practiceReducer(start(), submit("early", T0 - 500));
    expect(currentRound(s(st))?.offsetsMs).toEqual([0]);
  });

  it("3rd association sets durationMs and starts the next round with it as prompt", () => {
    const st = round3(start(), ["dinner", "candlelight", "wax"], T0);
    const chain = currentChain(s(st))!;
    expect(chain.rounds).toHaveLength(2);
    expect(chain.rounds[0]).toMatchObject({ durationMs: 3000, associations: ["dinner", "candlelight", "wax"] });
    expect(chain.rounds[1]).toEqual({
      index: 1,
      prompt: "wax",
      associations: [],
      offsetsMs: [],
      startedAt: T0 + 3000,
    });
  });

  it("completes the chain after round 3 and stops accepting input", () => {
    const st = completeChain(start(), T0);
    const chain = currentChain(s(st))!;
    expect(chain.rounds.map((r) => r.prompt)).toEqual(["napkin", "xc0", "xc1"]);
    expect(chain.rounds.map((r) => r.durationMs)).toEqual([3000, 3000, 3000]);
    expect(isChainComplete(chain)).toBe(true);
    expect(isAwaitingNext(s(st))).toBe(true);
    expect(practiceReducer(st, submit("extra", T0 + 99_000))).toBe(st);
  });
});

describe("BACK", () => {
  it("removes the last association and its offset", () => {
    const st = run(start(), submit("a", T0 + 1000), submit("b", T0 + 2000), { type: "BACK" });
    expect(currentRound(s(st))).toMatchObject({ associations: ["a"], offsetsMs: [1000] });
  });

  it("is a no-op with no associations in the current round", () => {
    const st = round3(start(), ["a", "b", "c"], T0); // now on a fresh round 2
    expect(practiceReducer(st, { type: "BACK" })).toBe(st);
  });

  it("is a no-op once the chain is complete", () => {
    const st = completeChain(start(), T0);
    expect(practiceReducer(st, { type: "BACK" })).toBe(st);
  });
});

describe("REROLL", () => {
  it("swaps the seed for the next spare, records the skipped word, resets startedAt", () => {
    const st = practiceReducer(start(), { type: "REROLL", now: T0 + 5000 });
    const session = s(st);
    const chain = currentChain(session)!;
    expect(chain.seedWord).toBe("orbit");
    expect(chain.rerolls).toEqual(["napkin"]);
    expect(chain.rounds).toEqual([
      { index: 0, prompt: "orbit", associations: [], offsetsMs: [], startedAt: T0 + 5000 },
    ]);
    expect(session.spareWords).toEqual(WORDS.slice(2));
  });

  it("can re-roll more than once", () => {
    const st = run(start(), { type: "REROLL", now: T0 + 1 }, { type: "REROLL", now: T0 + 2 });
    expect(currentChain(s(st))).toMatchObject({ seedWord: "jealous", rerolls: ["napkin", "orbit"] });
  });

  it("is not allowed after the first association", () => {
    const st = practiceReducer(start(), submit("dinner", T0 + 1000));
    expect(isRerollWindow(s(st))).toBe(false);
    expect(practiceReducer(st, { type: "REROLL", now: T0 + 2000 })).toBe(st);
  });

  it("is not allowed in rounds 2 or 3", () => {
    const st = round3(start(), ["a", "b", "c"], T0);
    expect(currentRound(s(st))?.associations).toEqual([]);
    expect(practiceReducer(st, { type: "REROLL", now: T0 + 9000 })).toBe(st);
  });

  it("is a no-op with no spares left", () => {
    const st = start(["only"]);
    expect(isRerollWindow(s(st))).toBe(true);
    expect(canReroll(s(st))).toBe(false);
    expect(practiceReducer(st, { type: "REROLL", now: T0 + 1 })).toBe(st);
  });

  it("uses the source of the spares for the new seed", () => {
    const st = run(
      start(["only"]),
      { type: "ADD_SPARES", words: ["fresh"], source: "fallback" },
      { type: "REROLL", now: T0 + 1 },
    );
    expect(currentChain(s(st))).toMatchObject({ seedWord: "fresh", wordSource: "fallback" });
  });
});

describe("ADD_SPARES", () => {
  it("appends new words, skipping any already used or queued", () => {
    const st = run(start(["napkin", "orbit"]), { type: "REROLL", now: T0 + 1 }, {
      type: "ADD_SPARES",
      words: ["napkin", "orbit", "tide", "tide", "lock"],
      source: "fallback",
    });
    expect(s(st).spareWords).toEqual(["tide", "lock"]);
    expect(st.spareSource).toBe("fallback");
  });

  it("is a no-op when nothing new arrives", () => {
    const st = start();
    expect(practiceReducer(st, { type: "ADD_SPARES", words: ["napkin"], source: "fallback" })).toBe(st);
  });
});

describe("NEXT_CHAIN", () => {
  it("starts the next chain from the next spare", () => {
    const done = completeChain(start(), T0);
    const st = practiceReducer(done, { type: "NEXT_CHAIN", now: T0 + 20_000 });
    const session = s(st);
    expect(session.chains).toHaveLength(2);
    expect(session.chains[1]).toEqual({
      index: 1,
      seedWord: "orbit",
      wordSource: "wordnik",
      rerolls: [],
      rounds: [{ index: 0, prompt: "orbit", associations: [], offsetsMs: [], startedAt: T0 + 20_000 }],
    });
    expect(session.spareWords).toEqual(WORDS.slice(2));
    expect(isRerollWindow(session)).toBe(true);
  });

  it("is a no-op while the current chain is unfinished", () => {
    const st = start();
    expect(practiceReducer(st, { type: "NEXT_CHAIN", now: T0 })).toBe(st);
  });

  it("is a no-op with no spares (UI fetches more, then retries)", () => {
    const st = completeChain(start(["only"]), T0);
    expect(practiceReducer(st, { type: "NEXT_CHAIN", now: T0 })).toBe(st);
  });
});

/** Play a full 5-chain session; returns state before FINISH. */
function playSession(): PracticeState {
  let st = start();
  for (let c = 0; c < 5; c++) {
    const from = T0 + c * 100_000;
    if (c > 0) st = practiceReducer(st, { type: "NEXT_CHAIN", now: from });
    st = completeChain(st, from, `c${c}`);
  }
  return st;
}

describe("full session", () => {
  it("plays 5 chains x 3 rounds x 3 associations = 45 associations", () => {
    const st = playSession();
    const session = s(st);
    expect(session.chains.map((c) => c.seedWord)).toEqual(WORDS.slice(0, 5));
    const all = session.chains.flatMap((c) => c.rounds.flatMap((r) => r.associations));
    expect(all).toHaveLength(45);
    expect(isSessionComplete(session)).toBe(true);
    expect(session.status).toBe("in_progress");
  });

  it("NEXT_CHAIN after chain 5 is a no-op", () => {
    const st = playSession();
    expect(practiceReducer(st, { type: "NEXT_CHAIN", now: T0 + 999_999 })).toBe(st);
  });

  it("FINISH marks the session completed", () => {
    const st = practiceReducer(playSession(), { type: "FINISH", now: T0 + 600_000 });
    expect(s(st)).toMatchObject({ status: "completed", completedAt: T0 + 600_000 });
  });

  it("FINISH is a no-op before all 5 chains are done", () => {
    const st = completeChain(start(), T0);
    expect(practiceReducer(st, { type: "FINISH", now: T0 })).toBe(st);
  });
});

describe("ABANDON", () => {
  it("marks the session abandoned and freezes it", () => {
    const st = practiceReducer(practiceReducer(start(), submit("a", T0 + 1)), { type: "ABANDON" });
    expect(s(st).status).toBe("abandoned");
    expect(practiceReducer(st, submit("b", T0 + 2))).toBe(st);
    expect(practiceReducer(st, { type: "BACK" })).toBe(st);
  });
});

describe("purity", () => {
  it("never mutates the previous state", () => {
    const before = start();
    const snapshot = structuredClone(before);
    run(before, submit("a", T0 + 1), submit("b", T0 + 2), { type: "BACK" }, { type: "REROLL", now: T0 + 3 });
    completeChain(before, T0);
    expect(before).toEqual(snapshot);
  });
});

describe("RESUME", () => {
  it("restores a saved session exactly and continues from it", () => {
    const saved = s(run(start(), submit("dinner", T0 + 1000), submit("candlelight", T0 + 2000)));
    const st = practiceReducer(initialPracticeState, { type: "RESUME", session: saved });
    expect(st.session).toBe(saved);
    expect(st.spareSource).toBe("wordnik");
    const next = practiceReducer(st, submit("wax", T0 + 3000));
    expect(currentChain(s(next))?.rounds[1]?.prompt).toBe("wax");
  });

  it("takes the spare source from the last chain", () => {
    const saved = s(start());
    saved.chains[0].wordSource = "fallback";
    expect(practiceReducer(initialPracticeState, { type: "RESUME", session: saved }).spareSource).toBe(
      "fallback",
    );
  });
});
