import type { Chain, Round, Session } from "@/lib/db/types";
import { ASSOCIATIONS_PER_ROUND, CHAINS_PER_SESSION, ROUNDS_PER_CHAIN } from "./constants";

export function currentChain(session: Session): Chain | undefined {
  return session.chains.at(-1);
}

export function currentRound(session: Session): Round | undefined {
  return currentChain(session)?.rounds.at(-1);
}

export function isRoundComplete(round: Round): boolean {
  return round.associations.length >= ASSOCIATIONS_PER_ROUND;
}

export function isChainComplete(chain: Chain): boolean {
  const last = chain.rounds.at(-1);
  return chain.rounds.length >= ROUNDS_PER_CHAIN && !!last && isRoundComplete(last);
}

/** All 5 chains done (the session may still be "in_progress" until FINISH). */
export function isSessionComplete(session: Session): boolean {
  const chain = currentChain(session);
  return session.chains.length >= CHAINS_PER_SESSION && !!chain && isChainComplete(chain);
}

/** Current chain is done and waiting for NEXT_CHAIN / FINISH. */
export function isAwaitingNext(session: Session): boolean {
  const chain = currentChain(session);
  return session.status === "in_progress" && !!chain && isChainComplete(chain);
}

/** Re-roll is allowed only in round 1 (index 0) before any association. */
export function isRerollWindow(session: Session): boolean {
  const chain = currentChain(session);
  return (
    session.status === "in_progress" &&
    !!chain &&
    chain.rounds.length === 1 &&
    chain.rounds[0].associations.length === 0
  );
}

export function canReroll(session: Session): boolean {
  return isRerollWindow(session) && session.spareWords.length > 0;
}

/** Every word already shown or queued in this session (lowercase). */
export function usedWords(session: Session): Set<string> {
  const used = new Set<string>(session.spareWords);
  for (const chain of session.chains) {
    used.add(chain.seedWord);
    for (const w of chain.rerolls) used.add(w);
  }
  return used;
}
