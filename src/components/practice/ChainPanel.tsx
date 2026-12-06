import type { Chain } from "@/lib/db/types";
import { ASSOCIATIONS_PER_ROUND, ROUNDS_PER_CHAIN } from "@/lib/session/constants";
import { formatSeconds } from "@/lib/time";
import { Elapsed } from "./Elapsed";

/** Right column "THIS CHAIN": one card per round: done / live / locked. */
export function ChainPanel({ chain }: { chain: Chain }) {
  return (
    <div className="flex flex-col gap-4">
      <span className="label">THIS CHAIN</span>
      {Array.from({ length: ROUNDS_PER_CHAIN }, (_, i) => {
        const round = chain.rounds[i];

        if (!round) {
          return (
            <div
              key={i}
              className="rounded-card-sm border border-dashed border-border-strong px-[18px] py-4 text-sm text-faint"
            >
              ROUND {i + 1} · unlocks after round {i}
            </div>
          );
        }

        const done = round.durationMs !== undefined;
        return (
          <div
            key={i}
            className={`flex flex-col gap-2.5 rounded-card-sm border px-[18px] py-4 ${
              done ? "border-border bg-surface" : "border-accent-2 bg-surface-active"
            }`}
          >
            <div className={`flex justify-between text-xs ${done ? "text-muted" : "text-accent-2"}`}>
              <span>ROUND {i + 1}{done ? "" : " · LIVE"}</span>
              <span className="font-mono tabular-nums">
                <Elapsed startedAt={round.startedAt} frozenMs={round.durationMs} format={formatSeconds} />
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 font-display text-base">
              <strong className="text-text">{round.prompt}</strong>
              <span className="text-faint" aria-hidden="true">→</span>
              {round.associations.map((word, j) => {
                const isNext = j === ASSOCIATIONS_PER_ROUND - 1;
                return (
                  <span
                    key={j}
                    className={`rounded-full px-2.5 py-[3px] ${
                      isNext ? "bg-accent font-bold text-on-accent" : "bg-surface-2 text-text-2"
                    }`}
                  >
                    {word}
                  </span>
                );
              })}
              {!done && (
                <span className="rounded-full border border-dashed border-accent-2 px-[9px] py-0.5 text-accent-2">
                  ?
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
