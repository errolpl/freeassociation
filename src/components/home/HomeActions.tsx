"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { db } from "@/lib/db";
import { abandonInProgressSessions, getInProgressSession } from "@/lib/db/sessions";
import { CHAINS_PER_SESSION } from "@/lib/session/constants";

const primary =
  "inline-flex h-15 items-center gap-2.5 rounded-btn-lg bg-accent px-8 font-display text-xl font-bold text-on-accent no-underline transition-colors hover:bg-accent-hover disabled:opacity-60";
const secondary =
  "inline-flex h-15 items-center rounded-btn-lg border border-border-strong px-6 text-base font-medium text-text no-underline transition-colors hover:border-accent";

/** Start session + Resume (when a session is in progress). */
export function HomeActions() {
  const router = useRouter();
  const inProgress = useLiveQuery(() => getInProgressSession(db), []);
  const [starting, setStarting] = useState(false);

  async function startFresh() {
    if (!inProgress) return;
    const word = inProgress.chains.length;
    if (!window.confirm(`Start a new session? Your session in progress (word ${word} of ${CHAINS_PER_SESSION}) will be ended.`)) {
      return;
    }
    setStarting(true);
    await abandonInProgressSessions(db);
    router.push("/practice");
  }

  const startLabel = (
    <>
      Start session <span aria-hidden="true">→</span>
    </>
  );

  return (
    <div className="mt-2 flex flex-wrap gap-3">
      {inProgress ? (
        <button type="button" onClick={startFresh} disabled={starting} className={primary}>
          {startLabel}
        </button>
      ) : (
        <Link href="/practice" className={primary}>
          {startLabel}
        </Link>
      )}
      {inProgress && (
        <Link href="/practice" className={secondary}>
          Resume · word {inProgress.chains.length} of {CHAINS_PER_SESSION}
        </Link>
      )}
    </div>
  );
}
