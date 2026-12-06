import { HomeActions } from "@/components/home/HomeActions";
import { LastSession } from "@/components/home/LastSession";

// Streak and avg/set tiles arrive with the stats page (Milestone 6).
export default function HomePage() {
  return (
    <>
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
      <HomeActions />
    </section>
    <LastSession />
    </>
  );
}
