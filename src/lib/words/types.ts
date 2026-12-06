export type WordSource = "wordnik" | "fallback";

export type WordsResponse = {
  words: string[];
  source: WordSource;
};
