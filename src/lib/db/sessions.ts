import type { AppDB } from "./index";
import type { Session } from "./types";

/** Seeds used within this many days are skipped for new sessions. */
export const RECENT_SEED_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export async function saveSession(db: AppDB, session: Session): Promise<void> {
  await db.sessions.put(session);
}

export async function getSession(db: AppDB, id: string): Promise<Session | undefined> {
  return db.sessions.get(id);
}

/** The newest in-progress session, if any. */
export async function getInProgressSession(db: AppDB): Promise<Session | undefined> {
  const sessions = await db.sessions.where("status").equals("in_progress").sortBy("startedAt");
  return sessions.at(-1);
}

/** Mark every in-progress session abandoned (used when starting a fresh one). */
export async function abandonInProgressSessions(db: AppDB): Promise<number> {
  return db.sessions.where("status").equals("in_progress").modify({ status: "abandoned" });
}

/** Display number for the next session: highest so far + 1. */
export async function nextSessionNumber(db: AppDB): Promise<number> {
  const last = await db.sessions.orderBy("number").last();
  return (last?.number ?? 0) + 1;
}

/** Seed words of sessions (any status) started within the last `days` days. */
export async function recentSeedWords(
  db: AppDB,
  now: number,
  days: number = RECENT_SEED_DAYS,
): Promise<Set<string>> {
  const sessions = await db.sessions
    .where("startedAt")
    .aboveOrEqual(now - days * DAY_MS)
    .toArray();
  const words = new Set<string>();
  for (const s of sessions) for (const chain of s.chains) words.add(chain.seedWord);
  return words;
}

/** Completed sessions, newest first. */
export async function listCompletedSessions(db: AppDB): Promise<Session[]> {
  return db.sessions.where("status").equals("completed").reverse().sortBy("startedAt");
}
