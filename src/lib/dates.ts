import { format, isSameDay, isSameYear, subDays } from "date-fns";

/**
 * History row label, uppercase, in local time:
 * today → "TODAY 11:04 PM", yesterday → "YESTERDAY 9:12 AM",
 * this year → "THU DEC 3", older → "THU DEC 3, 2025".
 */
export function formatWhen(ts: number, now: number = Date.now()): string {
  let label: string;
  if (isSameDay(ts, now)) label = `Today ${format(ts, "h:mm a")}`;
  else if (isSameDay(ts, subDays(now, 1))) label = `Yesterday ${format(ts, "h:mm a")}`;
  else if (isSameYear(ts, now)) label = format(ts, "EEE MMM d");
  else label = format(ts, "EEE MMM d, yyyy");
  return label.toUpperCase();
}

/** Session title date: "FRI DEC 4". */
export function formatDay(ts: number): string {
  return format(ts, "EEE MMM d").toUpperCase();
}
