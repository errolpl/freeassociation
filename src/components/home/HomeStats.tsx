"use client";

import { format } from "date-fns";
import { formatDays, useStatsSummary, weekNote } from "@/components/stats/useStatsSummary";
import { formatSeconds } from "@/lib/time";

/** Home right column: current streak + last-7-days strip, avg/set, sessions. */
export function HomeStats() {
  const stats = useStatsSummary();

  const streak = stats ? formatDays(stats.currentStreak) : "—";
  const avg = stats?.avgSetMs != null ? formatSeconds(stats.avgSetMs) : "—";
  const week = stats ? weekNote(stats.week.deltaMs, "this week") : null;

  return (
    <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4" aria-label="Your stats">
      <div className="flex flex-col gap-1.5 rounded-card border border-border bg-surface p-6">
        <span className="text-xs tracking-[0.12em] text-muted">CURRENT STREAK</span>
        <span className="font-display text-[56px] font-bold leading-none text-accent">{streak}</span>
        <div className="mt-2.5 grid grid-cols-7 gap-1.5" role="list" aria-label="Last 7 days">
          {(stats?.last7 ?? Array.from({ length: 7 }, (_, i) => ({ day: i, active: false }))).map((d) => (
            <span
              key={d.day}
              role="listitem"
              aria-label={stats ? `${format(d.day, "EEEE")}: ${d.active ? "practiced" : "no session"}` : undefined}
              className={`h-7 rounded-md ${d.active ? "bg-accent" : "bg-border-strong"}`}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex min-w-0 flex-col gap-1 rounded-card border border-border bg-surface p-5">
          <span className="text-xs tracking-[0.12em] text-muted">AVG / SET</span>
          <span className="font-mono text-[28px] font-bold">{avg}</span>
          <span className={`text-[13px] ${week?.good ? "text-accent" : "text-muted"}`}>{week?.text ?? " "}</span>
        </div>
        <div className="flex min-w-0 flex-col gap-1 rounded-card border border-border bg-surface p-5">
          <span className="text-xs tracking-[0.12em] text-muted">SESSIONS</span>
          <span className="font-mono text-[28px] font-bold">{stats ? stats.sessions.toLocaleString("en-US") : "—"}</span>
          <span className="text-[13px] text-muted">
            {stats ? `${stats.associations.toLocaleString("en-US")} associations` : " "}
          </span>
        </div>
      </div>
    </aside>
  );
}
