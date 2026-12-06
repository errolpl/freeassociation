"use client";

import { useEffect, useState } from "react";

/**
 * Live elapsed time since `startedAt`, re-rendered ~10x/sec. Pass `frozenMs`
 * to stop the clock and show a fixed value instead.
 */
export function Elapsed({
  startedAt,
  frozenMs,
  format,
}: {
  startedAt: number;
  frozenMs?: number;
  format: (ms: number) => string;
}) {
  const [now, setNow] = useState(() => Date.now());
  const running = frozenMs === undefined;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [running]);

  const ms = running ? Math.max(0, now - startedAt) : frozenMs;
  return <>{format(ms)}</>;
}
