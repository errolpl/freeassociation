"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { ChainSummary } from "@/components/chain/ChainSummary";
import { db } from "@/lib/db";
import { listCompletedSessions } from "@/lib/db/sessions";

/** Home "Last session": the latest completed session's 5 chains. Hidden until there is one. */
export function LastSession() {
  const last = useLiveQuery(async () => (await listCompletedSessions(db))[0] ?? null, []);
  if (!last) return null;

  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex items-baseline justify-between">
        <h2 className="m-0 font-display text-[22px] font-bold">
          <Link href={`/session/${last.id}`} className="text-text no-underline hover:text-accent">
            Last session
          </Link>
        </h2>
        <Link href="/history" className="text-sm text-accent no-underline hover:text-accent-hover">
          All history →
        </Link>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
        {last.chains.map((chain) => (
          <ChainSummary key={chain.index} chain={chain} />
        ))}
      </div>
    </section>
  );
}
