import type { Chain, ChainIndex, Round, RoundIndex, Session } from "@/lib/db/types";
import type { WordSource } from "@/lib/words/types";
import {
  ASSOCIATIONS_PER_ROUND,
  CHAINS_PER_SESSION,
  MAX_ASSOCIATION_LENGTH,
  ROUNDS_PER_CHAIN,
} from "./constants";
import {
  canReroll,
  currentChain,
  currentRound,
  isChainComplete,
  isSessionComplete,
  usedWords,
} from "./selectors";

/**
 * `spareSource` is where the current spare words came from, so a chain started
 * from a spare records the right `wordSource`. Not persisted on the Session.
 */
export type PracticeState = {
  session: Session | null;
  spareSource: WordSource;
};

export const initialPracticeState: PracticeState = {
  session: null,
  spareSource: "fallback",
};

/** Impure inputs (time, ids) arrive on the action so the reducer stays pure. */
export type PracticeAction =
  | { type: "START"; words: string[]; source: WordSource; id: string; number: number; now: number }
  | { type: "RESUME"; session: Session }
  | { type: "SUBMIT"; text: string; now: number }
  | { type: "BACK" }
  | { type: "REROLL"; now: number }
  | { type: "ADD_SPARES"; words: string[]; source: WordSource }
  | { type: "NEXT_CHAIN"; now: number }
  | { type: "FINISH"; now: number }
  | { type: "ABANDON" };

/** Trim and cap at MAX_ASSOCIATION_LENGTH; "" means invalid. */
export function normalizeAssociation(text: string): string {
  return text.trim().slice(0, MAX_ASSOCIATION_LENGTH).trim();
}

function newRound(index: RoundIndex, prompt: string, now: number): Round {
  return { index, prompt, associations: [], offsetsMs: [], startedAt: now };
}

function newChain(index: ChainIndex, seedWord: string, wordSource: WordSource, now: number): Chain {
  return { index, seedWord, wordSource, rerolls: [], rounds: [newRound(0, seedWord, now)] };
}

/** Replace the last chain of a session. */
function withCurrentChain(session: Session, chain: Chain): Session {
  return { ...session, chains: [...session.chains.slice(0, -1), chain] };
}

/** Replace the last round of a chain. */
function withCurrentRound(chain: Chain, round: Round): Chain {
  return { ...chain, rounds: [...chain.rounds.slice(0, -1), round] };
}

function setSession(state: PracticeState, session: Session): PracticeState {
  return { ...state, session };
}

export function practiceReducer(state: PracticeState, action: PracticeAction): PracticeState {
  if (action.type === "START") {
    const [seed, ...spares] = action.words;
    if (!seed) return state;
    return {
      spareSource: action.source,
      session: {
        id: action.id,
        number: action.number,
        status: "in_progress",
        startedAt: action.now,
        chains: [newChain(0, seed, action.source, action.now)],
        spareWords: spares,
      },
    };
  }

  if (action.type === "RESUME") {
    // Spares were fetched alongside the latest seed, so assume the same source.
    const spareSource = action.session.chains.at(-1)?.wordSource ?? state.spareSource;
    return { session: action.session, spareSource };
  }

  const session = state.session;
  if (!session || session.status !== "in_progress") return state;
  const chain = currentChain(session);
  const round = currentRound(session);
  if (!chain || !round) return state;

  switch (action.type) {
    case "SUBMIT": {
      if (isChainComplete(chain)) return state;
      const text = normalizeAssociation(action.text);
      if (!text) return state;

      const offset = Math.max(0, action.now - round.startedAt);
      const updated: Round = {
        ...round,
        associations: [...round.associations, text],
        offsetsMs: [...round.offsetsMs, offset],
      };
      const roundDone = updated.associations.length >= ASSOCIATIONS_PER_ROUND;
      if (roundDone) updated.durationMs = offset;

      let nextChain = withCurrentRound(chain, updated);
      if (roundDone && chain.rounds.length < ROUNDS_PER_CHAIN) {
        const nextIndex = (round.index + 1) as RoundIndex;
        nextChain = { ...nextChain, rounds: [...nextChain.rounds, newRound(nextIndex, text, action.now)] };
      }
      return setSession(state, withCurrentChain(session, nextChain));
    }

    case "BACK": {
      if (isChainComplete(chain) || round.associations.length === 0) return state;
      const updated: Round = {
        ...round,
        associations: round.associations.slice(0, -1),
        offsetsMs: round.offsetsMs.slice(0, -1),
      };
      delete updated.durationMs;
      return setSession(state, withCurrentChain(session, withCurrentRound(chain, updated)));
    }

    case "REROLL": {
      if (!canReroll(session)) return state;
      const [seed, ...spares] = session.spareWords;
      const rerolled: Chain = {
        ...chain,
        seedWord: seed,
        wordSource: state.spareSource,
        rerolls: [...chain.rerolls, chain.seedWord],
        rounds: [newRound(0, seed, action.now)],
      };
      return setSession(state, { ...withCurrentChain(session, rerolled), spareWords: spares });
    }

    case "ADD_SPARES": {
      const used = usedWords(session);
      const fresh: string[] = [];
      for (const w of action.words) {
        if (used.has(w)) continue;
        used.add(w);
        fresh.push(w);
      }
      if (fresh.length === 0) return state;
      return {
        spareSource: action.source,
        session: { ...session, spareWords: [...session.spareWords, ...fresh] },
      };
    }

    case "NEXT_CHAIN": {
      if (!isChainComplete(chain) || session.chains.length >= CHAINS_PER_SESSION) return state;
      const [seed, ...spares] = session.spareWords;
      if (!seed) return state;
      const index = session.chains.length as ChainIndex;
      return setSession(state, {
        ...session,
        chains: [...session.chains, newChain(index, seed, state.spareSource, action.now)],
        spareWords: spares,
      });
    }

    case "FINISH": {
      if (!isSessionComplete(session)) return state;
      return setSession(state, { ...session, status: "completed", completedAt: action.now });
    }

    case "ABANDON":
      return setSession(state, { ...session, status: "abandoned" });
  }
}
