import type { Metadata } from "next";

export const metadata: Metadata = { title: "Stats" };

// Stub until Milestone 6.
export default function StatsPage() {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="m-0 font-display text-4xl font-bold tracking-[-0.03em]">Stats</h1>
      <p className="m-0 text-muted">Streaks and set times will show up here.</p>
    </section>
  );
}
