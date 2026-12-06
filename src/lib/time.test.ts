import { describe, expect, it } from "vitest";
import { formatOffset, formatSeconds, formatStopwatch, offsetGaps } from "./time";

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
