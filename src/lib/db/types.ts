import type { WordSource } from "@/lib/words/types";

export type RoundIndex = 0 | 1 | 2;
export type ChainIndex = 0 | 1 | 2 | 3 | 4;

export type Round = {
  index: RoundIndex;
  /** Seed word for round 0, else the previous round's 3rd association. */
  prompt: string;
  /** Up to 3, trimmed. */
  associations: string[];
  /** ms from round start to each submit. */
  offsetsMs: number[];
  /** Epoch ms: when the prompt appeared. */
  startedAt: number;
  /** Set when the 3rd association is submitted. */
  durationMs?: number;
};

export type Chain = {
  index: ChainIndex;
  seedWord: string;
  wordSource: WordSource;
  /** Words skipped before starting. */
  rerolls: string[];
  /** Up to 3. */
  rounds: Round[];
};

export type SessionStatus = "in_progress" | "completed" | "abandoned";

export type Session = {
  /** crypto.randomUUID() */
  id: string;
  /** 1, 2, 3… for display (#24). */
  number: number;
  status: SessionStatus;
  startedAt: number;
  completedAt?: number;
  /** Up to 5. */
  chains: Chain[];
  /** Unused words from the fetch. */
  spareWords: string[];
};
