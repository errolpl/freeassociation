import { describe, expect, it } from "vitest";
import {
  formatClock,
  formatDelta,
  formatOffset,
  formatSeconds,
  formatSecondsBare,
  formatStopwatch,
  offsetGaps,
} from "./time";

describe("formatStopwatch", () => {
  it.each([
    [0, "00:00.0"],
    [7400, "00:07.4"],
    [7499, "00:07.4"], // floors, never runs ahead
    [59_999, "00:59.9"],
    [60_000, "01:00.0"],
    [83_250, "01:23.2"],
    [3_600_000, "60:00.0"],
    [-50, "00:00.0"],
  ])("%d ms → %s", (ms, expected) => {
    expect(formatStopwatch(ms)).toBe(expected);
  });
});

describe("formatSeconds / formatOffset", () => {
  it("formats tenths of a second", () => {
    expect(formatSeconds(6200)).toBe("6.2s");
    expect(formatSeconds(6299)).toBe("6.2s");
    expect(formatSeconds(12_000)).toBe("12.0s");
    expect(formatOffset(2100)).toBe("+2.1s");
  });
});

describe("offsetGaps", () => {
  it("turns offsets from round start into gaps between submits", () => {
    expect(offsetGaps([2100, 4700, 7400])).toEqual([2100, 2600, 2700]);
    expect(offsetGaps([])).toEqual([]);
  });
});

describe("formatClock / formatSecondsBare", () => {
  it.each([
    [0, "0:00"],
    [124_500, "2:04"],
    [59_999, "0:59"],
    [3_725_000, "62:05"],
  ])("formatClock(%d) = %s", (ms, expected) => {
    expect(formatClock(ms)).toBe(expected);
  });

  it("formats bare seconds", () => {
    expect(formatSecondsBare(8000)).toBe("8.0");
    expect(formatSecondsBare(7149)).toBe("7.1");
  });
});

describe("formatDelta", () => {
  it("signs with a true minus for faster and plus for slower", () => {
    expect(formatDelta(-1900)).toBe("\u22121.9s");
    expect(formatDelta(400)).toBe("+0.4s");
  });
});
