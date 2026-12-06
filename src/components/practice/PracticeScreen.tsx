"use client";

import { useRouter } from "next/navigation";
import { useEffect, useReducer, useRef, useState } from "react";
import { db } from "@/lib/db";
import {
  getInProgressSession,
  nextSessionNumber,
  recentSeedWords,
  saveSession,
} from "@/lib/db/sessions";
import {
  ASSOCIATIONS_PER_ROUND,
  CHAINS_PER_SESSION,
  MIN_SPARES,
  WORDS_PER_FETCH,
} from "@/lib/session/constants";
import { initialPracticeState, normalizeAssociation, practiceReducer } from "@/lib/session/reducer";
import {
  canReroll,
  currentChain,
  currentRound,
  isAwaitingNext,
  isRerollWindow,
  isSessionComplete,
} from "@/lib/session/selectors";
import { fetchWords } from "@/lib/words/client";
import { gatherFreshWords } from "@/lib/words/fresh";
import { AssociationInputs } from "./AssociationInputs";
import { ChainPanel } from "./ChainPanel";
import { PracticeHeader } from "./PracticeHeader";
import { PromptCard, type FlyFrom } from "./PromptCard";
import { SessionStrip } from "./SessionStrip";

/** Pause on a finished chain before the next word appears. */
const CHAIN_PAUSE_MS = 1200;

export function PracticeScreen() {
  const router = useRouter();
  const [state, dispatch] = useReducer(practiceReducer, initialPracticeState);
  const [draft, setDraft] = useState("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  /** Seeds used in the last 30 days: never offered as new seeds. */
  const recentSeedsRef = useRef<ReadonlySet<string>>(new Set());
  /** Where the 3rd association was typed, for the fly-into-prompt transition. */
  const flyFromRef = useRef<FlyFrom | null>(null);

  const session = state.session;

  // Load: resume the in-progress session if there is one, else start a new
  // one (skipping seeds used in the last 30 days).
  useEffect(() => {
    const controller = new AbortController();
    const cancelled = () => controller.signal.aborted;

    (async () => {
      const recent = await recentSeedWords(db, Date.now());
      if (cancelled()) return;
      recentSeedsRef.current = recent;

      const existing = await getInProgressSession(db);
      if (cancelled()) return;
      if (existing) {
        dispatch({ type: "RESUME", session: existing });
        return;
      }

      const [number, { words, source }] = await Promise.all([
        nextSessionNumber(db),
        gatherFreshWords(() => fetchWords(WORDS_PER_FETCH, controller.signal), recent, {
          target: WORDS_PER_FETCH,
          minimum: CHAINS_PER_SESSION,
        }),
      ]);
      if (cancelled()) return;
      dispatch({ type: "START", words, source, id: crypto.randomUUID(), number, now: Date.now() });
    })().catch((err: unknown) => {
      if (cancelled()) return;
      setLoadError(err instanceof Error ? err.message : "Couldn't load words");
    });

    return () => controller.abort();
  }, [attempt]);

  // Autosave: every action produces a new session object; write it through.
  useEffect(() => {
    if (!session) return;
    saveSession(db, session).catch((err: unknown) => console.error("[autosave] failed", err));
  }, [session]);

  // Keep a couple of spare words around for re-rolls and the next chains.
  const sparesLow = session?.status === "in_progress" && session.spareWords.length < MIN_SPARES;
  useEffect(() => {
    if (!sparesLow) return;
    const controller = new AbortController();
    gatherFreshWords(() => fetchWords(WORDS_PER_FETCH, controller.signal), recentSeedsRef.current, {
      target: WORDS_PER_FETCH,
      minimum: MIN_SPARES,
    })
      .then(({ words, source }) => dispatch({ type: "ADD_SPARES", words, source }))
      .catch(() => {
        /* Retried next time spares are needed; NEXT_CHAIN waits for them. */
      });
    return () => controller.abort();
  }, [sparesLow]);

  // Chain finished: short pause, then the next word (or finish the session).
  const awaitingNext = session ? isAwaitingNext(session) : false;
  const allDone = session ? isSessionComplete(session) : false;
  const spareCount = session?.spareWords.length ?? 0;
  useEffect(() => {
    if (!awaitingNext) return;
    const t = setTimeout(() => {
      dispatch(allDone ? { type: "FINISH", now: Date.now() } : { type: "NEXT_CHAIN", now: Date.now() });
    }, CHAIN_PAUSE_MS);
    return () => clearTimeout(t);
  }, [awaitingNext, allDone, spareCount]);

  // Done → session detail page.
  const completedId = session?.status === "completed" ? session.id : null;
  useEffect(() => {
    if (completedId) router.push(`/session/${completedId}`);
  }, [completedId, router]);

  if (!session) {
    return (
      <div className="flex flex-col gap-7">
        <PracticeHeader wordNumber={0} wordsDone={0} />
        <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-card-lg border border-border bg-surface p-10 text-center">
          {loadError ? (
            <>
              <p className="m-0 text-text-2">Couldn&apos;t load words: {loadError}</p>
              <button
                type="button"
                onClick={() => {
                  setLoadError(null);
                  setAttempt((n) => n + 1);
                }}
                className="h-11 rounded-btn bg-accent px-5 font-display font-bold text-on-accent"
              >
                Try again
              </button>
            </>
          ) : (
            <span className="label">Picking your words…</span>
          )}
        </div>
      </div>
    );
  }

  const chain = currentChain(session)!;
  const round = currentRound(session)!;
  const wordsDone = session.chains.length - (awaitingNext ? 0 : 1);
  const locked = awaitingNext || session.status !== "in_progress";
  const rerollWindow = isRerollWindow(session);
  const rerollReady = canReroll(session);

  function submit() {
    if (!draft.trim()) return;
    if (round.associations.length === ASSOCIATIONS_PER_ROUND - 1) {
      const input = document.getElementById(`association-${ASSOCIATIONS_PER_ROUND}`);
      if (input) {
        flyFromRef.current = {
          word: normalizeAssociation(draft),
          rect: input.getBoundingClientRect(),
          fontSize: parseFloat(getComputedStyle(input).fontSize),
        };
      }
    }
    dispatch({ type: "SUBMIT", text: draft, now: Date.now() });
    setDraft("");
  }

  function back() {
    const last = round.associations.at(-1);
    if (last === undefined || locked) return;
    dispatch({ type: "BACK" });
    setDraft(last);
  }

  function reroll() {
    dispatch({ type: "REROLL", now: Date.now() });
    setDraft("");
  }

  async function endSession() {
    if (!session || !window.confirm("End this session? It will be marked as abandoned.")) return;
    // Save before navigating away so the abandon can't be lost with the unmount.
    await saveSession(db, { ...session, status: "abandoned" });
    dispatch({ type: "ABANDON" });
    router.push("/");
  }

  return (
    <div className="flex flex-col gap-7">
      <PracticeHeader
        wordNumber={chain.index + 1}
        wordsDone={wordsDone}
        roundStartedAt={round.startedAt}
        roundDurationMs={round.durationMs}
        onEnd={session.status === "in_progress" ? endSession : undefined}
      />

      <div className="flex flex-wrap items-start gap-7">
        <main className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          <PromptCard
            prompt={awaitingNext ? round.associations.at(-1)! : round.prompt}
            seedWord={chain.seedWord}
            roundIndex={round.index}
            chainDone={awaitingNext}
            flyFromRef={flyFromRef}
          />

          <AssociationInputs
            associations={round.associations}
            offsetsMs={round.offsetsMs}
            focusKey={`${chain.index}:${chain.seedWord}:${round.index}:${round.associations.length}`}
            locked={locked}
            draft={draft}
            onDraftChange={setDraft}
            onSubmit={submit}
            onBack={back}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted">
            <span>
              <Kbd>Enter</Kbd> lock in &amp; move on · <Kbd>⇧ Enter</Kbd> go back
            </span>
            {rerollWindow ? (
              <button
                type="button"
                onClick={reroll}
                disabled={!rerollReady}
                className="h-8 rounded-lg border border-border-strong px-3 text-[13px] font-medium text-text-2 transition-colors hover:border-accent hover:text-text disabled:opacity-50"
              >
                ↻ Re-roll{rerollReady ? "" : " — loading…"}
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="h-8 rounded-lg border border-dashed border-border-strong px-3 text-[13px] font-medium text-faint"
              >
                ↻ Re-roll — round 1 only
              </button>
            )}
          </div>
        </main>

        <aside className="flex min-w-0 flex-[1_1_340px] flex-col gap-4">
          <ChainPanel chain={chain} />
          <SessionStrip chains={session.chains} />
        </aside>
      </div>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded-md border border-border bg-surface-2 px-2 py-0.5 font-mono text-text">
      {children}
    </kbd>
  );
}
