import type { Chain } from "@/lib/db/types";

/** Round-end words of a chain, in order: [r1 end, r2 end, final]. Partial chains give fewer. */
export function chainEnds(chain: Chain): string[] {
  return chain.rounds
    .filter((r) => r.associations.length === 3)
    .map((r) => r.associations[2]);
}
