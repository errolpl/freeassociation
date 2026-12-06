"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { listCompletedSessions } from "@/lib/db/sessions";
import { summarize, type StatsSummary } from "@/lib/stats";
import { formatDelta } from "@/lib/time";

/**
 * Live stats from IndexedDB. `now` is read inside the query (not during
 * render), so it stays out of prerendering. undefined while loading.
 */
export function useStatsSummary(): StatsSummary | undefined {
  return useLiveQuery(async () => summarize(await listCompletedSessions(db), Date.now()), []);
}

export function formatDays(n: number): string {
  return `${n} ${n === 1 ? "day" : "days"}`;
}

/** Week-over-week note + whether it's an improvement (shown in accent). */
export function weekNote(deltaMs: number | null, suffix: string): { text: string; good: boolean } {
  if (deltaMs === null) return { text: "No sessions last week", good: false };
  if (Math.abs(deltaMs) < 100) return { text: `Same as last week`, good: false };
  return { text: `${formatDelta(deltaMs)} ${suffix}`, good: deltaMs < 0 };
}
