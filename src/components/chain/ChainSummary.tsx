import { chainEnds } from "@/lib/chain";
import type { Chain } from "@/lib/db/types";

/** Home "Last session" tile: seed → r1 end → r2 end → **final**. */
export function ChainSummary({ chain }: { chain: Chain }) {
  const ends = chainEnds(chain);
  const final = ends.length === 3 ? ends[2] : undefined;
  const middle = final ? ends.slice(0, 2) : ends;

  return (
    <div className="rounded-card-sm border border-border bg-surface p-4 font-display">
      <strong>{chain.seedWord}</strong>{" "}
      <span className="text-faint">
        {middle.map((w) => `→ ${w} `).join("")}
        {final && "→"}
      </span>{" "}
      {final && <strong className="text-accent">{final}</strong>}
    </div>
  );
}
