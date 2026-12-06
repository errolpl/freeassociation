"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChainCard } from "@/components/chain/ChainCard";
import { db } from "@/lib/db";
import { listCompletedSessions } from "@/lib/db/sessions";
import { formatWhen } from "@/lib/dates";
import { searchSessions } from "@/lib/history";
import { sessionTotalMs } from "@/lib/stats";
import { formatClock } from "@/lib/time";

function hashId(): string | null {
  if (typeof window === "undefined") return null;
  return decodeURIComponent(window.location.hash.slice(1)) || null;
}

/** `/history`: completed sessions newest first, expandable, searchable. */
export function HistoryList() {
  const sessions = useLiveQuery(() => listCompletedSessions(db), []);
  const [query, setQuery] = useState("");
  // "See in history" links here as /history#<id>: that session starts open.
  const [openId, setOpenId] = useState<string | null>(hashId);
  const scrolledRef = useRef(false);

  // Once the list has loaded, scroll the linked session into view (once).
  useEffect(() => {
    const id = hashId();
    if (scrolledRef.current || !id || !sessions?.some((s) => s.id === id)) return;
    scrolledRef.current = true;
    document.getElementById(`session-${id}`)?.scrollIntoView({ block: "center" });
  }, [sessions]);

  const entries = searchSessions(sessions ?? [], query);

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="m-0 font-display text-[56px] font-bold leading-none tracking-[-0.03em]">History</h1>
        <label className="box-border flex h-11 w-[280px] max-w-full items-center gap-2 rounded-xl border border-border bg-surface px-3.5 focus-within:border-accent">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="text-muted">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any word in your chains"
            aria-label="Search history"
            className="min-w-0 flex-1 bg-transparent text-sm text-text outline-none focus-visible:outline-none"
          />
        </label>
      </div>

      {sessions === undefined ? null : sessions.length === 0 ? (
        <Empty
          title="No sessions yet."
          body="Finish a session and it'll show up here, chain by chain."
          action={
            <Link
              href="/practice"
              className="inline-flex h-12 items-center rounded-btn-lg bg-accent px-6 font-display font-bold text-on-accent no-underline"
            >
              Start session →
            </Link>
          }
        />
      ) : entries.length === 0 ? (
        <Empty title="No matches." body={`No chain contains “${query.trim()}”.`} />
      ) : (
        <section className="flex flex-col gap-2.5" aria-label="Sessions">
          {entries.map(({ session, match }) => {
            const open = openId === session.id;
            const panelId = `session-${session.id}-chains`;
            return (
              <div
                key={session.id}
                id={`session-${session.id}`}
                className={`flex flex-col gap-4 border bg-surface transition-colors ${
                  open ? "rounded-card border-accent-2 px-6 py-5" : "rounded-card-sm border-border px-6 py-4 hover:border-border-strong"
                }`}
              >
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setOpenId(open ? null : session.id)}
                  className="-m-2 flex min-h-11 flex-wrap items-center gap-3 rounded-btn p-2 text-left"
                >
                  <span className={`w-[190px] font-mono text-[13px] ${open ? "text-accent-2" : "text-muted"}`}>
                    #{session.number} · {formatWhen(session.startedAt)}
                  </span>
                  <span className="font-display text-[17px] text-text-2">
                    {session.chains.map((c) => c.seedWord).join(" · ")}
                  </span>
                  {match && (
                    <span className="rounded-full bg-surface-2 px-2.5 py-0.5 font-mono text-xs text-accent-2">
                      MATCH · {match}
                    </span>
                  )}
                  <span className="ml-auto font-mono text-sm text-text">
                    {formatClock(sessionTotalMs(session))}
                  </span>
                  <span aria-hidden="true" className={open ? "text-muted" : "text-faint"}>
                    {open ? "▴" : "▾"}
                  </span>
                </button>

                {open && (
                  <div id={panelId} className="flex flex-col gap-3">
                    <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-2.5">
                      {session.chains.map((chain) => (
                        <ChainCard key={chain.index} chain={chain} highlight={match} />
                      ))}
                    </div>
                    <Link
                      href={`/session/${session.id}`}
                      className="self-start text-sm text-accent no-underline hover:text-accent-hover"
                    >
                      Full details →
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}

function Empty({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <section className="flex flex-col items-start gap-3 rounded-card border border-dashed border-border-strong p-10">
      <h2 className="m-0 font-display text-2xl font-bold">{title}</h2>
      <p className="m-0 text-muted">{body}</p>
      {action}
    </section>
  );
}
