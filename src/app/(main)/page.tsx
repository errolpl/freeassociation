// Placeholder Home for Milestone 1 (shell + tokens check). Real Home lands in Milestone 4.
export default function HomePage() {
  return (
    <section className="flex flex-col gap-6 rounded-card-xl border border-border bg-surface p-12">
      <span className="font-mono text-[13px] tracking-[0.12em] text-accent-2">
        DAILY DRILL · 5 WORDS · 45 ASSOCIATIONS
      </span>
      <h1 className="m-0 font-display text-[72px] font-bold leading-none tracking-[-0.04em]">
        Train your brain
        <br />
        to go <span className="text-accent">sideways.</span>
      </h1>
      <p className="m-0 max-w-[540px] text-[17px] leading-normal text-muted">
        Get a random word. Fire off three associations. The last one becomes
        your next prompt. Three rounds per word, five words per session.
      </p>
      <div className="mt-2 flex flex-wrap gap-3">
        <button
          type="button"
          disabled
          className="inline-flex h-15 items-center gap-2.5 rounded-btn-lg bg-accent px-8 font-display text-xl font-bold text-on-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          Start session <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
