"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { ChainRow } from "@/components/chain/ChainRow";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { db } from "@/lib/db";
import { getSession, listCompletedSessions } from "@/lib/db/sessions";
import type { Session } from "@/lib/db/types";
import { formatDay } from "@/lib/dates";
import { CHAINS_PER_SESSION } from "@/lib/session/constants";
import { avgSetMs, fastestSet, isAllTimeBest, sessionTotalMs } from "@/lib/stats";
import { formatClock, formatSeconds } from "@/lib/time";

const btnPrimary =
  "inline-flex h-14 items-center rounded-[14px] bg-accent px-7 font-display text-lg font-bold text-on-accent no-underline transition-colors hover:bg-accent-hover";
const btnOutline =
  "inline-flex h-14 items-center rounded-[14px] border border-border-strong px-6 text-base font-medium text-text no-underline transition-colors hover:border-accent";
const btnGhost =
  "inline-flex h-14 items-center rounded-[14px] px-6 text-base font-medium text-text-2 no-underline transition-colors hover:text-text";

/** `/session/[id]`: session complete / detail, loaded from IndexedDB. */
export function SessionDetail() {
  const { id } = useParams<{ id: string }>();
  // null = not found, undefined = still loading.
  const session = useLiveQuery(async () => (await getSession(db, id)) ?? null, [id]);
  const completed = useLiveQuery(() => listCompletedSessions(db), []);

  if (session === undefined) {
    return <Shell status="">{null}</Shell>;
  }

  if (session === null) {
    return (
      <Shell status="">
        <Message title="Session not found." body="It may have been from another browser, or the data was cleared.">
          <Link href="/" className={btnPrimary}>Back home</Link>
          <Link href="/history" className={btnGhost}>History</Link>
        </Message>
      </Shell>
    );
  }

  if (session.status === "in_progress") {
    return (
      <Shell status={`WORD ${session.chains.length} / ${CHAINS_PER_SESSION}`}>
        <Message title="Still in progress." body="Pick up where you left off.">
          <Link href="/practice" className={btnPrimary}>Resume →</Link>
          <Link href="/" className={btnOutline}>Back home</Link>
        </Message>
      </Shell>
    );
  }

  return <Completed session={session} all={completed ?? []} />;
}

function Completed({ session, all }: { session: Session; all: Session[] }) {
  const done = session.status === "completed";
  const avg = avgSetMs([session]);
  const fastest = fastestSet([session]);
  const newBest = done && isAllTimeBest(session, all);

  return (
    <Shell status={done ? `WORD ${CHAINS_PER_SESSION} / ${CHAINS_PER_SESSION} · DONE` : "ENDED EARLY"}>
      <section className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[13px] tracking-[0.12em] text-accent-2">
            SESSION #{session.number} · {formatDay(session.startedAt)}
          </span>
          <h1 className="m-0 font-display text-[80px] font-bold leading-none tracking-[-0.04em]">
            {done ? (
              <>
                Chain <span className="text-accent">complete.</span>
              </>
            ) : (
              <>
                Session <span className="text-muted">ended.</span>
              </>
            )}
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Tile label="TOTAL" value={formatClock(sessionTotalMs(session))} />
          <Tile label="AVG / SET" value={avg === null ? "—" : formatSeconds(avg)} />
          <Tile
            label={newBest ? "FASTEST SET · NEW BEST" : "FASTEST SET"}
            value={fastest ? formatSeconds(fastest.ms) : "—"}
            highlight={newBest}
          />
        </div>
      </section>

      <section className="flex flex-col gap-3" aria-label="Chains">
        {session.chains.map((chain) => (
          <ChainRow key={chain.index} chain={chain} />
        ))}
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/practice" className={btnPrimary}>New session →</Link>
        <Link href="/" className={btnOutline}>Back home</Link>
        {done && (
          <Link href={`/history#${session.id}`} className={btnGhost}>See in history</Link>
        )}
      </div>
    </Shell>
  );
}

function Shell({ status, children }: { status: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-8">
      <SiteHeader>
        <span className="font-mono text-[13px] tracking-[0.08em] text-muted">{status}</span>
      </SiteHeader>
      {children}
    </div>
  );
}

function Message({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-6 rounded-card-xl border border-border bg-surface p-12">
      <h1 className="m-0 font-display text-5xl font-bold tracking-[-0.03em]">{title}</h1>
      <p className="m-0 text-muted">{body}</p>
      <div className="flex flex-wrap gap-3">{children}</div>
    </section>
  );
}

function Tile({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div
      className={`flex flex-col gap-0.5 rounded-card-sm border bg-surface px-5 py-3.5 ${
        highlight ? "border-accent" : "border-border"
      }`}
    >
      <span className={`text-xs tracking-[0.1em] ${highlight ? "text-accent" : "text-muted"}`}>{label}</span>
      <span className="font-mono text-[26px] font-bold">{value}</span>
    </div>
  );
}
