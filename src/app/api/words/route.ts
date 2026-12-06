import { NextResponse, type NextRequest } from "next/server";
import { getWords, parseCount } from "@/lib/words/getWords";

/** GET /api/words?count=12 → { words: string[], source: "wordnik" | "fallback" } */
export async function GET(request: NextRequest) {
  const count = parseCount(request.nextUrl.searchParams.get("count"));
  const body = await getWords(count, process.env.WORDNIK_API_KEY);
  return NextResponse.json(body, {
    headers: { "Cache-Control": "no-store" },
  });
}
