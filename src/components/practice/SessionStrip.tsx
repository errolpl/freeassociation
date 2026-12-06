import type { Chain } from "@/lib/db/types";
import { CHAINS_PER_SESSION } from "@/lib/session/constants";

/** 5 slots: done words filled, current outlined, future locked. */
export function SessionStrip({ chains }: { chains: Chain[] }) {
  const currentIndex = chains.length - 1;
  return (
    <div className="mt-3 flex flex-col gap-4">
      <span className="label">SESSION</span>
      <ol className="m-0 grid list-none grid-cols-5 gap-2 p-0">
        {Array.from({ length: CHAINS_PER_SESSION }, (_, i) => {
          const chain = chains[i];
          if (!chain) {
            return (
              <li
                key={i}
                aria-label={`Word ${i + 1}, locked`}
                className="flex h-14 items-center justify-center rounded-xl border border-dashed border-border-strong font-mono text-faint"
              >
                {i + 1}
              </li>
            );
          }
          const current = i === currentIndex;
          return (
            <li
              key={i}
              title={chain.seedWord}
              aria-current={current ? "step" : undefined}
              className={`flex h-14 min-w-0 items-center justify-center rounded-xl border bg-surface-2 px-1 font-display text-sm font-bold ${
                current ? "border-accent text-text" : "border-border text-text-2"
              }`}
            >
              <span className="truncate">{chain.seedWord}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
