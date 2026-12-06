import { ROUNDS_PER_CHAIN } from "@/lib/session/constants";

/** Shrink very long prompts so they stay on one line in the card. */
function promptSize(word: string): string {
  if (word.length > 12) return "text-[72px]";
  if (word.length > 9) return "text-[96px]";
  return "text-[120px]";
}

type Props = {
  prompt: string;
  seedWord: string;
  /** 0-based round index. */
  roundIndex: number;
  /** Chain finished: waiting for the next word. */
  chainDone: boolean;
};

export function PromptCard({ prompt, seedWord, roundIndex, chainDone }: Props) {
  const label = chainDone
    ? "WORD DONE · NEXT ONE COMING"
    : `ROUND ${roundIndex + 1} OF ${ROUNDS_PER_CHAIN} · ASSOCIATE FROM`;

  const hint = chainDone
    ? "Nice. That chain is locked in."
    : roundIndex === 0
      ? "First thing that comes to mind. Don't think, just type."
      : `The last association from round ${roundIndex} is your new prompt. Go fast — first thing that comes to mind.`;

  return (
    <section
      aria-live="polite"
      className="flex flex-col gap-2.5 rounded-card-lg border border-border bg-surface px-10 py-9"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-[13px] tracking-[0.1em] text-accent-2">{label}</span>
        <span className="inline-flex h-8 items-center gap-2 rounded-full bg-surface-2 px-3 text-[13px] text-muted">
          Seed word: <strong className="text-text">{seedWord}</strong>
        </span>
      </div>
      <h1
        className={`m-0 font-display font-bold leading-none tracking-[-0.04em] text-accent [overflow-wrap:anywhere] ${promptSize(prompt)}`}
      >
        {prompt}
      </h1>
      <p className="m-0 text-[15px] text-muted">{hint}</p>
    </section>
  );
}
