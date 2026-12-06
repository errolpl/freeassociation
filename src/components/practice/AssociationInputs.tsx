"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { ASSOCIATIONS_PER_ROUND, MAX_ASSOCIATION_LENGTH } from "@/lib/session/constants";
import { formatOffset, offsetGaps } from "@/lib/time";

type Props = {
  associations: string[];
  offsetsMs: number[];
  /** Changes whenever the active slot should (re)take focus. */
  focusKey: string;
  /** No active slot (chain finished / session over). */
  locked: boolean;
  draft: string;
  onDraftChange: (value: string) => void;
  onSubmit: () => void;
  onBack: () => void;
};

const PLACEHOLDERS = [
  "First thing that comes to mind…",
  "And the next…",
  "This one becomes your next word…",
];

export function AssociationInputs({
  associations,
  offsetsMs,
  focusKey,
  locked,
  draft,
  onDraftChange,
  onSubmit,
  onBack,
}: Props) {
  const activeRef = useRef<HTMLInputElement>(null);
  const activeIndex = locked ? -1 : associations.length;
  const gaps = offsetGaps(offsetsMs);

  useEffect(() => {
    activeRef.current?.focus();
  }, [focusKey]);

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (e.shiftKey) onBack();
      else onSubmit();
    } else if (e.key === "Backspace" && draft === "") {
      e.preventDefault();
      onBack();
    }
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      {Array.from({ length: ASSOCIATIONS_PER_ROUND }, (_, i) => {
        const filled = i < associations.length;
        const active = i === activeIndex;
        const isLast = i === ASSOCIATIONS_PER_ROUND - 1;
        const inputId = `association-${i + 1}`;

        return (
          <label
            key={i}
            htmlFor={inputId}
            className={`flex items-center gap-4 rounded-card-sm transition-colors ${
              active
                ? "border-2 border-accent bg-surface-active px-[19px] py-[9px] shadow-[0_0_0_6px_rgba(198,244,50,0.12)]"
                : "border border-border bg-surface px-5 py-2.5"
            } ${!filled && !active ? "opacity-60" : ""}`}
          >
            <span
              className={`flex size-9 shrink-0 items-center justify-center rounded-btn font-mono font-bold ${
                active ? "bg-accent text-on-accent" : "bg-border text-text-2"
              }`}
            >
              {i + 1}
            </span>

            {active ? (
              <input
                ref={activeRef}
                id={inputId}
                aria-label={`Association ${i + 1}${isLast ? " (becomes the next prompt)" : ""}`}
                value={draft}
                onChange={(e) => onDraftChange(e.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={MAX_ASSOCIATION_LENGTH}
                placeholder={PLACEHOLDERS[i]}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="next"
                className="h-11 min-w-0 flex-1 bg-transparent font-display text-2xl font-medium text-text outline-none focus-visible:outline-none"
              />
            ) : (
              <input
                id={inputId}
                aria-label={`Association ${i + 1}`}
                value={associations[i] ?? ""}
                readOnly
                disabled={!filled}
                tabIndex={-1}
                className="h-11 min-w-0 flex-1 bg-transparent font-display text-2xl font-medium text-text outline-none"
              />
            )}

            {filled ? (
              <span className="font-mono text-[13px] text-faint">{formatOffset(gaps[i])}</span>
            ) : isLast ? (
              <span
                className={`text-xs font-semibold tracking-[0.08em] ${active ? "text-accent" : "text-faint"}`}
              >
                NEXT PROMPT
              </span>
            ) : null}
          </label>
        );
      })}
    </form>
  );
}
