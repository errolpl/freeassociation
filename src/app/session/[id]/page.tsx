import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/shell/SiteHeader";

export const metadata: Metadata = { title: "Session complete" };

// Stub until Milestone 5. Sessions aren't persisted yet (Milestone 4), so
// there's nothing to load for this id.
export default function SessionPage() {
  return (
    <div className="flex flex-col gap-10">
      <SiteHeader>
        <span className="font-mono text-[13px] tracking-[0.08em] text-muted">WORD 5 / 5 · DONE</span>
      </SiteHeader>
      <section className="flex flex-col gap-6 rounded-card-xl border border-border bg-surface p-12">
        <h1 className="m-0 font-display text-5xl font-bold tracking-[-0.03em]">Session complete.</h1>
        <p className="m-0 text-muted">Session details arrive in a later milestone.</p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/practice"
            className="inline-flex h-14 items-center rounded-btn-lg bg-accent px-7 font-display text-lg font-bold text-on-accent no-underline"
          >
            New session
          </Link>
          <Link
            href="/"
            className="inline-flex h-14 items-center rounded-btn-lg border border-border-strong px-6 text-text no-underline"
          >
            Back home
          </Link>
        </div>
      </section>
    </div>
  );
}
