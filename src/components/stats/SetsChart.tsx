"use client";

import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDay } from "@/lib/dates";
import type { SessionAverage } from "@/lib/stats";
import { formatSecondsBare } from "@/lib/time";

// Recharts needs literal colors (SVG fills); these mirror the theme tokens.
const ACCENT = "#c6f432";
const BAR = "#3a3a52"; // recessive bars; values are labelled so low contrast is OK
const HOVER = "#1c1c28"; // surface-2

type Datum = { key: string; number: number; sec: number; label: string; at: number };

/** "Seconds per set · last 14 sessions": one bar per session, latest in accent. */
export function SetsChart({ data, latestIsToday }: { data: SessionAverage[]; latestIsToday: boolean }) {
  const rows: Datum[] = data.map((d) => ({
    key: d.id,
    number: d.number,
    sec: d.avgMs / 1000,
    label: formatSecondsBare(d.avgMs),
    at: d.at,
  }));
  const first = rows[0];
  const last = rows.at(-1);

  return (
    <div className="flex flex-col gap-2">
      <div className="h-[220px] border-b border-border-strong font-mono" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 20, right: 0, bottom: 0, left: 0 }} barCategoryGap={8}>
            <XAxis dataKey="key" hide />
            <YAxis hide domain={[0, "dataMax"]} />
            <Tooltip
              cursor={{ fill: HOVER, radius: 6 }}
              isAnimationActive={false}
              content={({ active, payload }) => {
                const d = payload?.[0]?.payload as Datum | undefined;
                if (!active || !d) return null;
                return (
                  <div className="rounded-btn border border-border-strong bg-surface-2 px-3 py-2 font-sans text-[13px] shadow-lg">
                    <div className="font-mono text-xs text-muted">
                      #{d.number} · {formatDay(d.at)}
                    </div>
                    <div className="text-text">
                      <span className="font-mono font-bold">{d.label}s</span> per set
                    </div>
                  </div>
                );
              }}
            />
            <Bar dataKey="sec" radius={[6, 6, 0, 0]} maxBarSize={40} isAnimationActive={false}>
              {rows.map((d, i) => (
                <Cell key={d.key} fill={i === rows.length - 1 ? ACCENT : BAR} />
              ))}
              <LabelList dataKey="label" position="top" fill="#9a9ab0" fontSize={11} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {first && last && (
        <div className="flex justify-between font-mono text-xs text-faint" aria-hidden="true">
          <span>#{first.number}</span>
          <span>
            #{last.number}
            {latestIsToday ? " (today)" : ""}
          </span>
        </div>
      )}

      {/* Table view of the same data for screen readers. */}
      <table className="sr-only">
        <caption>Average seconds per set, last {rows.length} sessions, oldest first</caption>
        <thead>
          <tr>
            <th scope="col">Session</th>
            <th scope="col">Date</th>
            <th scope="col">Seconds per set</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.key}>
              <td>#{d.number}</td>
              <td>{formatDay(d.at)}</td>
              <td>{d.label}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
