import type { Chain, Round, Session } from "@/lib/db/types";

/** A finished set (round) with where it happened. */
export type SetRef = {
  ms: number;
  chainIndex: number;
  roundIndex: number;
  /** The chain's seed word, for display ("fastest set · jealous"). */
  seedWord: string;
};

function isTimed(round: Round): round is Round & { durationMs: number } {
  return typeof round.durationMs === "number";
}

/** Every finished set in a session, in play order. */
export function sessionSets(session: Session): SetRef[] {
  return session.chains.flatMap((chain) =>
    chain.rounds.filter(isTimed).map((round) => ({
      ms: round.durationMs,
      chainIndex: chain.index,
      roundIndex: round.index,
      seedWord: chain.seedWord,
    })),
  );
}

/** Set times of one chain, in round order (unfinished rounds skipped). */
export function chainSetTimes(chain: Chain): number[] {
  return chain.rounds.filter(isTimed).map((r) => r.durationMs);
}

/** Sum of all set times: the time spent actually associating. */
export function sessionTotalMs(session: Session): number {
  return sessionSets(session).reduce((sum, s) => sum + s.ms, 0);
}

/** Mean set time over all sets in scope, or null if there are none. */
export function avgSetMs(sessions: readonly Session[]): number | null {
  const sets = sessions.flatMap(sessionSets);
  if (sets.length === 0) return null;
  return sets.reduce((sum, s) => sum + s.ms, 0) / sets.length;
}

/** Fastest set across the given sessions, or null. Ties: earliest played. */
export function fastestSet(sessions: readonly Session[]): SetRef | null {
  let best: SetRef | null = null;
  for (const set of sessions.flatMap(sessionSets)) {
    if (!best || set.ms < best.ms) best = set;
  }
  return best;
}

/**
 * True if this session's fastest set beats every other completed session's
 * fastest set. Needs at least one other completed session to compare with,
 * so a first-ever session isn't flagged.
 */
export function isAllTimeBest(session: Session, all: readonly Session[]): boolean {
  const mine = fastestSet([session]);
  const others = all.filter((s) => s.id !== session.id && s.status === "completed");
  const theirs = fastestSet(others);
  return !!mine && !!theirs && mine.ms < theirs.ms;
}
