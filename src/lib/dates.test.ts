import { describe, expect, it } from "vitest";
import { formatDay, formatWhen } from "./dates";

// Local-time constructors keep these stable in any timezone.
const NOW = new Date(2026, 11, 5, 14, 0).getTime(); // Sat Dec 5 2026, 2:00 PM

describe("formatWhen", () => {
  it("today shows the time", () => {
    expect(formatWhen(new Date(2026, 11, 5, 9, 4).getTime(), NOW)).toBe("TODAY 9:04 AM");
    expect(formatWhen(new Date(2026, 11, 5, 0, 1).getTime(), NOW)).toBe("TODAY 12:01 AM");
  });

  it("yesterday shows the time", () => {
    expect(formatWhen(new Date(2026, 11, 4, 23, 4).getTime(), NOW)).toBe("YESTERDAY 11:04 PM");
  });

  it("earlier this year shows the day", () => {
    expect(formatWhen(new Date(2026, 11, 3, 10, 0).getTime(), NOW)).toBe("THU DEC 3");
    expect(formatWhen(new Date(2026, 10, 30, 10, 0).getTime(), NOW)).toBe("MON NOV 30");
  });

  it("other years include the year", () => {
    expect(formatWhen(new Date(2025, 11, 31, 10, 0).getTime(), NOW)).toBe("WED DEC 31, 2025");
  });
});

describe("formatDay", () => {
  it("formats the session title date", () => {
    expect(formatDay(new Date(2026, 11, 4, 23, 0).getTime())).toBe("FRI DEC 4");
  });
});
