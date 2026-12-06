import { HomeActions } from "@/components/home/HomeActions";
import { HomeStats } from "@/components/home/HomeStats";
import { LastSession } from "@/components/home/LastSession";

export default function HomePage() {
  return (
    <>
      <div className="flex flex-wrap items-stretch gap-8">
        <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-6 rounded-card-xl border border-border bg-surface p-12">
          <span className="font-mono text-[13px] tracking-[0.12em] text-accent-2">
            DAILY DRILL · 5 WORDS · 45 ASSOCIATIONS
          </span>
          <h1 className="m-0 font-display text-[72px] font-bold leading-none tracking-[-0.04em]">
            Train your brain
            <br />
            to go <span className="text-accent">sideways.</span>
          </h1>
          <p className="m-0 max-w-[540px] text-[17px] leading-normal text-muted">
            Get a random word. Fire off three associations. The last one becomes your next prompt.
            Three rounds per word, five words per session.
          </p>
          <HomeActions />
        </section>
        <HomeStats />
      </div>
      <LastSession />
    </>
  );
}
