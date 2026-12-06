import type { Metadata } from "next";

export const metadata: Metadata = { title: "History" };

// Stub until Milestone 5.
export default function HistoryPage() {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="m-0 font-display text-4xl font-bold tracking-[-0.03em]">History</h1>
      <p className="m-0 text-muted">Your past sessions will show up here.</p>
    </section>
  );
}
