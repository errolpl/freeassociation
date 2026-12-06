import { differenceInCalendarDays, format, startOfDay, subDays } from "date-fns";
import type { Chain, Round, Session } from "@/lib/db/types";
import { ROUNDS_PER_CHAIN } from "@/lib/session/constants";

/*
 * Stats definitions (CLAUDE.md):
 * - Only completed sessions count (the multi-session helpers filter for you).
 * - Set time = round.durationMs. Avg/set = mean over all rounds in scope.
 * - Days are local calendar days of a session's completedAt.
 */

/** A finished set (round) with where it happened. */
export type SetRef = {
  ms: number;
  chainIndex: number;
  roundIndex: number;
  /** The chain's seed word. */
  seedWord: string;
  /** The round's prompt and associations, for display ("lime → tequila · salt · margarita"). */
  prompt: string;
  associations: string[];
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
      prompt: round.prompt,
      associations: round.associations,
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

// ---------------------------------------------------------------------------
// Multi-session stats (Stats page, Home tiles). All ignore non-completed sessions.

export function completedSessions(sessions: readonly Session[]): Session[] {
  return sessions.filter((s) => s.status === "completed");
}

/** When a session counts as "done" for day-based stats. */
export function sessionTime(session: Session): number {
  return session.completedAt ?? session.startedAt;
}

function dayKey(ts: number | Date): string {
  return format(ts, "yyyy-MM-dd");
}

/** Local calendar days (yyyy-MM-dd) with at least one completed session. */
export function activeDays(sessions: readonly Session[]): Set<string> {
  return new Set(completedSessions(sessions).map((s) => dayKey(sessionTime(s))));
}

/** Total associations typed across completed sessions. */
export function totalAssociations(sessions: readonly Session[]): number {
  return completedSessions(sessions).reduce(
    (sum, s) => sum + s.chains.reduce((n, c) => n + c.rounds.reduce((m, r) => m + r.associations.length, 0), 0),
    0,
  );
}

/**
 * Consecutive local days with ≥1 completed session, counting back from today,
 * or from yesterday if there's none today yet (the streak isn't broken until
 * a whole day is missed).
 */
export function currentStreak(sessions: readonly Session[], now: number): number {
  const days = activeDays(sessions);
  let day = startOfDay(now);
  if (!days.has(dayKey(day))) day = subDays(day, 1);
  let streak = 0;
  while (days.has(dayKey(day))) {
    streak++;
    day = subDays(day, 1);
  }
  return streak;
}

/** Longest run of consecutive active days ever. */
export function bestStreak(sessions: readonly Session[]): number {
  const days = [...activeDays(sessions)].sort().map((k) => new Date(`${k}T00:00:00`));
  let best = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && differenceInCalendarDays(days[i], days[i - 1]) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

/** The last `n` local days, oldest first, ending today: was each one active? */
export function recentDays(
  sessions: readonly Session[],
  now: number,
  n = 7,
): { day: number; active: boolean }[] {
  const days = activeDays(sessions);
  const today = startOfDay(now);
  return Array.from({ length: n }, (_, i) => {
    const day = subDays(today, n - 1 - i);
    return { day: day.getTime(), active: days.has(dayKey(day)) };
  });
}

export type WeekComparison = {
  /** Avg/set over the last 7 days (today + 6 before), or null. */
  thisWeekMs: number | null;
  /** Avg/set over the 7 days before that, or null. */
  lastWeekMs: number | null;
  /** thisWeek − lastWeek (negative = faster), or null if either is missing. */
  deltaMs: number | null;
};

/** "vs last week": avg/set for the last 7 days minus the 7 days before. */
export function weekComparison(sessions: readonly Session[], now: number): WeekComparison {
  const thisStart = subDays(startOfDay(now), 6).getTime();
  const lastStart = subDays(startOfDay(now), 13).getTime();
  const done = completedSessions(sessions);
  const thisWeek = done.filter((s) => sessionTime(s) >= thisStart && sessionTime(s) <= now);
  const lastWeek = done.filter((s) => sessionTime(s) >= lastStart && sessionTime(s) < thisStart);
  const thisWeekMs = avgSetMs(thisWeek);
  const lastWeekMs = avgSetMs(lastWeek);
  return {
    thisWeekMs,
    lastWeekMs,
    deltaMs: thisWeekMs === null || lastWeekMs === null ? null : thisWeekMs - lastWeekMs,
  };
}

export type SessionAverage = { id: string; number: number; at: number; avgMs: number };

/** Avg/set of the last `n` completed sessions, oldest → newest (chart order). */
export function recentSessionAverages(sessions: readonly Session[], n = 14): SessionAverage[] {
  return completedSessions(sessions)
    .sort((a, b) => sessionTime(a) - sessionTime(b))
    .slice(-n)
    .flatMap((s) => {
      const avgMs = avgSetMs([s]);
      return avgMs === null ? [] : [{ id: s.id, number: s.number, at: sessionTime(s), avgMs }];
    });
}

/** Avg set time for round 1, 2 and 3 across completed sessions (null = no data). */
export function avgByRound(sessions: readonly Session[]): (number | null)[] {
  const sets = completedSessions(sessions).flatMap(sessionSets);
  return Array.from({ length: ROUNDS_PER_CHAIN }, (_, r) => {
    const times = sets.filter((s) => s.roundIndex === r).map((s) => s.ms);
    return times.length ? times.reduce((a, b) => a + b, 0) / times.length : null;
  });
}

export type StatsSummary = {
  sessions: number;
  associations: number;
  currentStreak: number;
  bestStreak: number;
  avgSetMs: number | null;
  week: WeekComparison;
  fastest: SetRef | null;
  /** Chart data: last 14 completed sessions, oldest → newest. */
  recent: SessionAverage[];
  byRound: (number | null)[];
  /** Home strip: last 7 days, oldest → today. */
  last7: { day: number; active: boolean }[];
};

/** Everything the Stats page and Home tiles show, from all sessions at `now`. */
export function summarize(sessions: readonly Session[], now: number): StatsSummary {
  const done = completedSessions(sessions);
  return {
    sessions: done.length,
    associations: totalAssociations(done),
    currentStreak: currentStreak(done, now),
    bestStreak: bestStreak(done),
    avgSetMs: avgSetMs(done),
    week: weekComparison(done, now),
    fastest: fastestSet(done),
    recent: recentSessionAverages(done),
    byRound: avgByRound(done),
    last7: recentDays(done, now),
  };
}
