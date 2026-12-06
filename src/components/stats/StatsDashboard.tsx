"use client";

import { isSameDay } from "date-fns";
import Link from "next/link";
import type { SetRef } from "@/lib/stats";
import { formatSeconds } from "@/lib/time";
import { SetsChart } from "./SetsChart";
import { formatDays, useStatsSummary, weekNote } from "./useStatsSummary";

const ROUND_LABELS = ["Round 1 · from seed word", "Round 2", "Round 3"];

/** `/stats`: KPI tiles, seconds-per-set chart, avg by round. */
export function StatsDashboard() {
  const stats = useStatsSummary();

  return (
    <div className="flex flex-col gap-7">
      <h1 className="m-0 font-display text-[56px] font-bold leading-none tracking-[-0.03em]">Stats</h1>

      {stats === undefined ? null : stats.sessions === 0 ? (
        <section className="flex flex-col items-start gap-3 rounded-card border border-dashed border-border-strong p-10">
          <h2 className="m-0 font-display text-2xl font-bold">No stats yet.</h2>
          <p className="m-0 text-muted">Finish your first session to see streaks and set times.</p>
          <Link
            href="/practice"
            className="inline-flex h-12 items-center rounded-btn-lg bg-accent px-6 font-display font-bold text-on-accent no-underline"
          >
            Start session →
          </Link>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
            <Kpi
              label="SESSIONS"
              value={stats.sessions.toLocaleString("en-US")}
              note={`${stats.associations.toLocaleString("en-US")} associations`}
            />
            <Kpi
              label="CURRENT STREAK"
              value={formatDays(stats.currentStreak)}
              note={`Best: ${formatDays(stats.bestStreak)}`}
            />
            <AvgKpi avgMs={stats.avgSetMs} deltaMs={stats.week.deltaMs} />
            <Kpi
              label="FASTEST SET"
              value={stats.fastest ? formatSeconds(stats.fastest.ms) : "—"}
              note={stats.fastest ? describeSet(stats.fastest) : ""}
            />
          </div>

          <div className="flex flex-wrap items-stretch gap-4">
            <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-[18px] rounded-card border border-border bg-surface p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="m-0 font-display text-xl font-bold">
                  Seconds per set · last {stats.recent.length === 1 ? "session" : `${stats.recent.length} sessions`}
                </h2>
                <span className="text-[13px] text-muted">lower is faster</span>
              </div>
              <SetsChart
                data={stats.recent}
                latestIsToday={!!stats.recent.at(-1) && isSameDay(stats.recent.at(-1)!.at, stats.last7[6].day)}
              />
            </section>

            <RoundBars byRound={stats.byRound} />
          </div>
        </>
      )}
    </div>
  );
}

/** "lime → tequila · salt · margarita" */
function describeSet(set: SetRef): string {
  return `${set.prompt} → ${set.associations.join(" · ")}`;
}

function Kpi({ label, value, note, good = false }: { label: string; value: string; note: string; good?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-card border border-border bg-surface px-6 py-[22px]">
      <span className="text-xs tracking-[0.12em] text-muted">{label}</span>
      <span className="font-mono text-[40px] font-bold leading-[1.1]">{value}</span>
      <span className={`truncate text-[13px] ${good ? "text-accent" : "text-muted"}`} title={note}>
        {note}
      </span>
    </div>
  );
}

function AvgKpi({ avgMs, deltaMs }: { avgMs: number | null; deltaMs: number | null }) {
  const note = weekNote(deltaMs, "vs last week");
  return <Kpi label="AVG / SET" value={avgMs === null ? "—" : formatSeconds(avgMs)} note={note.text} good={note.good} />;
}

function RoundBars({ byRound }: { byRound: (number | null)[] }) {
  const max = Math.max(...byRound.map((v) => v ?? 0));
  const [r1, r2, r3] = byRound;
  const r1Slowest = r1 !== null && r1 >= (r2 ?? 0) && r1 >= (r3 ?? 0);

  return (
    <section className="flex min-w-0 flex-[1_1_320px] flex-col gap-[18px] rounded-card border border-border bg-surface p-6">
      <h2 className="m-0 font-display text-xl font-bold">Avg by round</h2>
      {byRound.map((ms, i) => (
        <div key={i} className="flex flex-col gap-1.5">
          <div className="flex justify-between text-sm">
            <span className="text-text-2">{ROUND_LABELS[i]}</span>
            <span className="font-mono">{ms === null ? "—" : formatSeconds(ms)}</span>
          </div>
          <div className="h-2.5 rounded-[5px] bg-border">
            <div
              className="h-2.5 rounded-[5px] bg-accent-2"
              style={{ width: ms === null || max === 0 ? 0 : `${(ms / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
      <p className="m-0 text-[13px] leading-normal text-muted">
        {r1Slowest
          ? "Round 1 is slowest: the random seed word is the hardest jump. Rounds 2–3 build on your own words."
          : "Round 1 starts from a random seed word; rounds 2–3 build on your own words."}
      </p>
    </section>
  );
}
