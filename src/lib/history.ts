import type { Session } from "@/lib/db/types";

/** Every word in a session: seeds, prompts and associations, in play order. */
export function sessionWords(session: Session): string[] {
  const words: string[] = [];
  for (const chain of session.chains) {
    words.push(chain.seedWord);
    for (const round of chain.rounds) {
      words.push(round.prompt, ...round.associations);
    }
  }
  return words;
}

export function normalizeQuery(query: string): string {
  return query.trim().toLowerCase();
}

/** First word in the session containing `query` (case-insensitive), or null. */
export function findMatch(session: Session, query: string): string | null {
  const q = normalizeQuery(query);
  if (!q) return null;
  return sessionWords(session).find((w) => w.toLowerCase().includes(q)) ?? null;
}

export type HistoryEntry = { session: Session; match: string | null };

/**
 * Sessions matching `query` (all of them when the query is empty), with the
 * word that matched. Order is preserved.
 */
export function searchSessions(sessions: readonly Session[], query: string): HistoryEntry[] {
  const q = normalizeQuery(query);
  if (!q) return sessions.map((session) => ({ session, match: null }));
  const out: HistoryEntry[] = [];
  for (const session of sessions) {
    const match = findMatch(session, q);
    if (match !== null) out.push({ session, match });
  }
  return out;
}
