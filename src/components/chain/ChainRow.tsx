import { Fragment } from "react";
import type { Chain } from "@/lib/db/types";
import { chainSetTimes } from "@/lib/stats";
import { formatSecondsBare } from "@/lib/time";

/**
 * Session-complete row: "01  napkin → dinner · candlelight · **wax** → … → [echo]   6.2 · 8.0 · 7.1s".
 * Handles partial chains (ended early): only rounds that exist are shown.
 */
export function ChainRow({ chain }: { chain: Chain }) {
  const times = chainSetTimes(chain);
  const lastRound = chain.rounds.length - 1;

  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 rounded-[18px] border border-border bg-surface px-5 py-4 font-display">
      <span className="w-7 font-mono text-[13px] text-faint">
        {String(chain.index + 1).padStart(2, "0")}
      </span>
      <strong className="min-w-[110px] text-[22px] text-text">{chain.seedWord}</strong>
      {chain.rounds.map((round, i) => {
        const lead = round.associations.slice(0, -1);
        const end = round.associations.at(-1);
        const complete = round.durationMs !== undefined;
        const isFinal = i === lastRound && complete && chain.rounds.length === 3;
        return (
          <Fragment key={i}>
            <span className="text-faint" aria-hidden="true">→</span>
            <span className="text-[15px] text-text-2">
              {lead.map((w) => `${w} · `).join("")}
              {end !== undefined &&
                (isFinal ? (
                  <strong className="rounded-full bg-accent px-2.5 py-0.5 text-on-accent">{end}</strong>
                ) : (
                  <strong className="text-text">{end}</strong>
                ))}
              {!complete && <span className="text-faint"> …</span>}
            </span>
          </Fragment>
        );
      })}
      <span className="ml-auto font-mono text-[13px] text-muted">
        {times.length > 0 ? `${times.map(formatSecondsBare).join(" · ")}s` : "—"}
      </span>
    </div>
  );
}
