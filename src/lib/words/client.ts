import { z } from "zod";
import type { WordsResponse } from "./types";

const wordsResponseSchema = z.object({
  words: z.array(z.string()),
  source: z.enum(["wordnik", "fallback"]),
});

/** Browser-side: GET /api/words and validate the shape. Throws on failure. */
export async function fetchWords(count: number, signal?: AbortSignal): Promise<WordsResponse> {
  const res = await fetch(`/api/words?count=${count}`, { cache: "no-store", signal });
  if (!res.ok) throw new Error(`/api/words responded ${res.status}`);
  return wordsResponseSchema.parse(await res.json());
}
