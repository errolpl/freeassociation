import { describe, expect, it } from "vitest";
import type { Chain } from "@/lib/db/types";
import { chainEnds } from "./chain";

const round = (index: 0 | 1 | 2, associations: string[]) => ({
  index,
  prompt: "p",
  associations,
  offsetsMs: [],
  startedAt: 0,
});

describe("chainEnds", () => {
  it("returns each finished round's 3rd association", () => {
    const chain: Chain = {
      index: 0,
      seedWord: "napkin",
      wordSource: "fallback",
      rerolls: [],
      rounds: [round(0, ["dinner", "candle", "wax"]), round(1, ["surf", "crayon", "museum"]), round(2, ["a", "b", "echo"])],
    };
    expect(chainEnds(chain)).toEqual(["wax", "museum", "echo"]);
  });

  it("skips an unfinished round", () => {
    const chain: Chain = {
      index: 0,
      seedWord: "napkin",
      wordSource: "fallback",
      rerolls: [],
      rounds: [round(0, ["dinner", "candle", "wax"]), round(1, ["surf"])],
    };
    expect(chainEnds(chain)).toEqual(["wax"]);
  });
});
