import { Logo } from "@/components/shell/Logo";
import { CHAINS_PER_SESSION } from "@/lib/session/constants";
import { formatStopwatch } from "@/lib/time";
import { Elapsed } from "./Elapsed";

type Props = {
  /** 1-based word number; 0 while loading. */
  wordNumber: number;
  /** Words fully done (for the progress segments). */
  wordsDone: number;
  /** Current round's start; undefined while loading. */
  roundStartedAt?: number;
  /** Set once the current round is finished: freezes the clock. */
  roundDurationMs?: number;
  onEnd?: () => void;
};

export function PracticeHeader({ wordNumber, wordsDone, roundStartedAt, roundDurationMs, onEnd }: Props) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <Logo />

      <div className="flex items-center gap-3">
        <span className="font-mono text-[13px] tracking-[0.08em] text-muted">
          WORD {Math.max(wordNumber, 1)} / {CHAINS_PER_SESSION}
        </span>
        <div
          className="flex gap-1.5"
          role="progressbar"
          aria-label="Words completed"
          aria-valuemin={0}
          aria-valuemax={CHAINS_PER_SESSION}
          aria-valuenow={wordsDone}
        >
          {Array.from({ length: CHAINS_PER_SESSION }, (_, i) => {
            const filled = i < wordsDone || i === wordNumber - 1;
            return (
              <span
                key={i}
                className={`h-2 w-9 rounded-[4px] ${filled ? "bg-accent" : "bg-border"}`}
              />
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex flex-col items-end">
          <span className="text-[11px] tracking-[0.12em] text-muted">SET TIME</span>
          <span
            role="timer"
            aria-label="Set time"
            className="font-mono text-[28px] font-bold tabular-nums text-accent"
          >
            {roundStartedAt === undefined ? (
              formatStopwatch(0)
            ) : (
              <Elapsed
                startedAt={roundStartedAt}
                frozenMs={roundDurationMs}
                format={formatStopwatch}
              />
            )}
          </span>
        </div>
        <button
          type="button"
          onClick={onEnd}
          disabled={!onEnd}
          className="h-11 rounded-btn border border-border px-4 text-sm font-medium text-text-2 transition-colors hover:border-border-strong hover:text-text disabled:opacity-50"
        >
          End session
        </button>
      </div>
    </header>
  );
}
