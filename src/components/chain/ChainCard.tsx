import { chainEnds } from "@/lib/chain";
import type { Chain } from "@/lib/db/types";

/**
 * History card: seed, then ↓ each round's end word, with the final word as
 * an accent pill. `highlight` underlines a word that matched the search.
 */
export function ChainCard({ chain, highlight }: { chain: Chain; highlight?: string | null }) {
  const ends = chainEnds(chain);
  const final = ends.length === 3 ? ends[2] : undefined;
  const steps = final ? ends.slice(0, 2) : ends;
  const mark = (w: string) =>
    highlight && w === highlight ? "underline decoration-accent-2 decoration-2 underline-offset-4" : "";

  return (
    <div className="flex flex-col gap-1.5 rounded-[14px] bg-surface-2 p-3.5 font-display">
      <strong className={`text-lg ${mark(chain.seedWord)}`}>{chain.seedWord}</strong>
      <span className="text-[13px] leading-normal text-muted">
        {steps.map((w, i) => (
          <span key={i} className="block">
            ↓ <span className={mark(w)}>{w}</span>
          </span>
        ))}
        {final && <span className="block">↓</span>}
      </span>
      {final && (
        <span
          className={`self-start rounded-full bg-accent px-2.5 py-0.5 text-sm font-bold text-on-accent ${mark(final)}`}
        >
          {final}
        </span>
      )}
    </div>
  );
}
