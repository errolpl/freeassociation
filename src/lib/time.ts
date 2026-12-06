/** Whole tenths of a second, floored, so a ticking clock never runs ahead. */
function tenths(ms: number): number {
  return Math.floor(Math.max(0, ms) / 100);
}

/** Stopwatch: 7400 → "00:07.4", 83_250 → "01:23.2". Minutes keep counting past 59. */
export function formatStopwatch(ms: number): string {
  const t = tenths(ms);
  const minutes = Math.floor(t / 600);
  const seconds = Math.floor((t % 600) / 10);
  const tenth = t % 10;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenth}`;
}

/** Short seconds: 6200 → "6.2s". */
export function formatSeconds(ms: number): string {
  return `${(tenths(ms) / 10).toFixed(1)}s`;
}

/** Gap between submissions: 2100 → "+2.1s". */
export function formatOffset(ms: number): string {
  return `+${formatSeconds(ms)}`;
}

/** Clock-style total: 124_500 → "2:04", 3_725_000 → "62:05". Floors to the second. */
export function formatClock(ms: number): string {
  const total = Math.floor(Math.max(0, ms) / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** Signed change in seconds with a true minus: −1900 → "−1.9s", 400 → "+0.4s". */
export function formatDelta(ms: number): string {
  return `${ms < 0 ? "\u2212" : "+"}${formatSeconds(Math.abs(ms))}`;
}

/** Bare seconds with one decimal: 6200 → "6.2". */
export function formatSecondsBare(ms: number): string {
  return (tenths(ms) / 10).toFixed(1);
}

/** Gaps between consecutive submits, from offsets measured from round start. */
export function offsetGaps(offsetsMs: readonly number[]): number[] {
  return offsetsMs.map((ms, i) => ms - (i === 0 ? 0 : offsetsMs[i - 1]));
}
