"use client";

import { animate, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { ROUNDS_PER_CHAIN } from "@/lib/session/constants";

/** Where a just-submitted 3rd association was on screen, to fly it into the prompt slot. */
export type FlyFrom = { word: string; rect: DOMRect; fontSize: number };

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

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
  /** Set by the screen on the 3rd submit; read when the new prompt mounts. */
  flyFromRef: RefObject<FlyFrom | null>;
};

export function PromptCard({ prompt, seedWord, roundIndex, chainDone, flyFromRef }: Props) {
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
      <PromptWord word={prompt} flyFromRef={flyFromRef} />
      <p className="m-0 text-[15px] text-muted">{hint}</p>
    </section>
  );
}

/**
 * The huge prompt word. When it changes:
 * - if it's the association just submitted as 3rd, it flies up from that
 *   input and grows into place (the "moves up into the prompt slot" transition);
 * - otherwise (new chain, re-roll, resume) it fades up in.
 * Skipped entirely with prefers-reduced-motion.
 */
function PromptWord({ word, flyFromRef }: { word: string; flyFromRef: RefObject<FlyFrom | null> }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const reduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduceMotion) return;
    const from = flyFromRef.current?.word === word ? flyFromRef.current : null;

    if (from) {
      const to = el.getBoundingClientRect();
      const scale = from.fontSize / parseFloat(getComputedStyle(el).fontSize);
      const x = from.rect.left - to.left;
      // Align vertical centres: the scaled word's centre on the input's centre.
      const y = from.rect.top + from.rect.height / 2 - to.top - (to.height * scale) / 2;
      // Apply the start frame before paint so the word never flashes in place.
      el.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
      const controls = animate(
        el,
        { x: [x, 0], y: [y, 0], scale: [scale, 1], color: ["#f4f4f8", "#c6f432"] },
        { duration: 0.55, ease: EASE_OUT },
      );
      return () => controls.complete();
    }

    el.style.opacity = "0";
    const controls = animate(el, { opacity: [0, 1], y: [16, 0] }, { duration: 0.3, ease: EASE_OUT });
    return () => controls.complete();
  }, [word, reduceMotion, flyFromRef]);

  return (
    <h1
      ref={ref}
      className={`m-0 origin-top-left font-display font-bold leading-none tracking-[-0.04em] text-accent will-change-transform [overflow-wrap:anywhere] ${promptSize(word)}`}
    >
      {word}
    </h1>
  );
}
