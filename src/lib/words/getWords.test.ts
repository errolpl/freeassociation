import { afterEach, describe, expect, it, vi } from "vitest";
import { FALLBACK_WORDS } from "./fallback";
import { DEFAULT_COUNT, MAX_COUNT, getWords, modernShare, parseCount } from "./getWords";
import { MODERN_WORDS } from "./modern";
import { buildWordnikUrl, fetchWordnikWords } from "./wordnik";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function wordnikBody(words: string[]) {
  return words.map((word, id) => ({ id, word }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("parseCount", () => {
  it.each([
    [null, DEFAULT_COUNT],
    ["", DEFAULT_COUNT],
    ["abc", DEFAULT_COUNT],
    ["5", 5],
    ["7.9", 7],
    ["0", 1],
    ["-3", 1],
    ["999", MAX_COUNT],
  ])("parseCount(%j) = %d", (input, expected) => {
    expect(parseCount(input)).toBe(expected);
  });
});

describe("buildWordnikUrl", () => {
  it("uses the documented params and asks for 2× count", () => {
    const url = new URL(buildWordnikUrl(12, "KEY"));
    expect(url.origin + url.pathname).toBe("https://api.wordnik.com/v4/words.json/randomWords");
    const p = url.searchParams;
    expect(p.get("hasDictionaryDef")).toBe("true");
    expect(p.get("minCorpusCount")).toBe("10000");
    expect(p.get("minDictionaryCount")).toBe("20");
    expect(p.get("minLength")).toBe("3");
    expect(p.get("maxLength")).toBe("12");
    expect(p.get("limit")).toBe("24");
    expect(p.get("api_key")).toBe("KEY");
    expect(p.get("excludePartOfSpeech")?.split(",")).toEqual([
      "proper-noun",
      "proper-noun-plural",
      "proper-noun-posessive",
      "suffix",
      "family-name",
      "idiom",
      "affix",
      "abbreviation",
    ]);
  });
});

describe("fetchWordnikWords", () => {
  it("throws without an API key and never calls fetch", async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    await expect(fetchWordnikWords(3, undefined, fetchImpl)).rejects.toThrow(/WORDNIK_API_KEY/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("passes no-store and a timeout signal", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(wordnikBody(["kite"])));
    await fetchWordnikWords(1, "KEY", fetchImpl);
    const init = fetchImpl.mock.calls[0][1];
    expect(init?.cache).toBe("no-store");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("rejects an unexpected response shape", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ message: "nope" }));
    await expect(fetchWordnikWords(1, "KEY", fetchImpl)).rejects.toThrow();
  });
});

describe("modernShare", () => {
  it.each([
    [1, 0],
    [5, 1],
    [12, 2],
    [50, 8],
  ])("modernShare(%d) = %d", (count, expected) => {
    expect(modernShare(count)).toBe(expected);
  });
});

/** Split a response into words from the modern list and everything else. */
function partition(words: string[]) {
  const modern = words.filter((w) => MODERN_WORDS.includes(w));
  const rest = words.filter((w) => !MODERN_WORDS.includes(w));
  return { modern, rest };
}

describe("getWords", () => {
  it("returns filtered Wordnik words plus mixed-in modern words", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        jsonResponse(
          wordnikBody(["Napkin", "New York", "orbit", "orbit", "Mr. Jones", "jealous", "whisper", "harvest", "kite"]),
        ),
      );
    const res = await getWords(6, "KEY", fetchImpl);
    expect(res.source).toBe("wordnik");
    expect(res.words).toHaveLength(6);
    const { modern, rest } = partition(res.words);
    expect(modern).toHaveLength(1);
    expect([...rest].sort()).toEqual(["harvest", "jealous", "napkin", "orbit", "whisper"]);
  });

  it("only asks Wordnik for the non-modern share", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(wordnikBody([])));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await getWords(12, "KEY", fetchImpl);
    const url = new URL(String(fetchImpl.mock.calls[0][0]));
    expect(url.searchParams.get("limit")).toBe("20"); // (12 - 2) * 2
  });

  it("tops up from the fallback list when Wordnik returns too few usable words", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(wordnikBody(["zephyr", "Mr. Smith"])));
    const res = await getWords(12, "KEY", fetchImpl);
    expect(res.source).toBe("fallback");
    expect(res.words).toHaveLength(12);
    expect(new Set(res.words).size).toBe(12);
    expect(res.words).toContain("zephyr");
    const { modern, rest } = partition(res.words);
    expect(modern).toHaveLength(2);
    for (const w of rest.filter((w) => w !== "zephyr")) expect(FALLBACK_WORDS).toContain(w);
  });

  it.each([
    ["a network error", () => Promise.reject(new TypeError("fetch failed"))],
    ["a timeout", () => Promise.reject(new DOMException("timed out", "TimeoutError"))],
    ["a 500", () => Promise.resolve(jsonResponse({ error: "boom" }, 500))],
    ["a 401", () => Promise.resolve(jsonResponse({ error: "bad key" }, 401))],
  ])("falls back entirely on %s, still mixing in modern words", async (_label, impl) => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(impl);
    const res = await getWords(12, "KEY", fetchImpl);
    expect(res.source).toBe("fallback");
    expect(res.words).toHaveLength(12);
    const { modern, rest } = partition(res.words);
    expect(modern).toHaveLength(2);
    for (const w of rest) expect(FALLBACK_WORDS).toContain(w);
  });

  it.each([undefined, ""])(
    "with no API key (%j), Wordnik is off: no request, no warning, fallback + modern words",
    async (apiKey) => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const fetchImpl = vi.fn<typeof fetch>();
      const res = await getWords(12, apiKey, fetchImpl);
      expect(fetchImpl).not.toHaveBeenCalled();
      expect(warn).not.toHaveBeenCalled();
      expect(res.source).toBe("fallback");
      expect(res.words).toHaveLength(12);
      expect(new Set(res.words).size).toBe(12);
      const { modern, rest } = partition(res.words);
      expect(modern).toHaveLength(2);
      for (const w of rest) expect(FALLBACK_WORDS).toContain(w);
    },
  );

  it("returns no modern words for count=1", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const res = await getWords(1, undefined);
    expect(res.words).toHaveLength(1);
    expect(partition(res.words).modern).toHaveLength(0);
  });
});
