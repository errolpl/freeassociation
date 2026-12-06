# Free Association Trainer — CLAUDE.md

## What this app is
A single-user web app (runs locally on a MacBook) for practicing free association:
1. The app shows a random seed word.
2. The user types 3 associations (single words or short phrases).
3. The 3rd association becomes the next prompt. Repeat until there are 3 rounds of 3 associations for that word.
4. The app shows a new seed word. Repeat until 5 seed words are done.
One session = 5 chains x 3 rounds x 3 associations = 45 associations.

## Stack
- Next.js (App Router, TypeScript, `src/` dir) + Tailwind CSS
- dexie + dexie-react-hooks: IndexedDB persistence (`useLiveQuery`)
- motion (Framer Motion): prompt/chain transitions
- recharts: stats chart
- date-fns: streaks and date grouping
- zod: validate API responses and imported backups
- vitest: unit tests for the session reducer, stats and word filtering
No backend database, no auth. All user data lives in the browser.

## Environment
- `.env.local`: `WORDNIK_API_KEY=...` (server-only; never prefix with NEXT_PUBLIC)
- Add `.env.local` to `.gitignore`; commit a `.env.example`

## Words
### Primary: Wordnik via route handler
`src/app/api/words/route.ts` — `GET /api/words?count=12`
- Calls `https://api.wordnik.com/v4/words.json/randomWords` with:
  `hasDictionaryDef=true`, `minCorpusCount=10000`, `minDictionaryCount=20`,
  `minLength=3`, `maxLength=12`, `limit=<count * 2>`,
  `excludePartOfSpeech=proper-noun,proper-noun-plural,proper-noun-posessive,suffix,family-name,idiom,affix,abbreviation`
- Server-side filtering: lowercase; keep only `/^[a-z]+(-[a-z]+)?$/`; dedupe. No blocklist.
- Response: `{ words: string[], source: "wordnik" | "fallback" }`. `cache: "no-store"`.
- Wordnik is off while `WORDNIK_API_KEY` is unset/empty: no request, no warning; words come from the fallback + modern lists (`source: "fallback"`). Setting the key turns it on.
- Timeout 4s. On any error, timeout or fewer than `count` usable words → top up from the fallback list and mark `source: "fallback"`.
### Fallback list
`src/lib/words/fallback.ts` — ~250 hand-picked words, a mix of nouns, verbs, adjectives and feelings (e.g. napkin, orbit, jealous, whisper, harvest). Used only when Wordnik fails or is offline.
### Modern / slang words
`src/lib/words/modern.ts` — ~100 hand-picked slang and modern words (e.g. rizz, delulu, doomscroll, situationship), which Wordnik's dictionary filters screen out. Every response mixes in `round(count / 6)` of them (2 of 12), shuffled in with the Wordnik/fallback words. `source` describes only the dictionary words.
### Client rules
- At session start, fetch 12 words (5 seeds + spares for re-rolls).
- Skip any word used as a seed in the last 30 days (check Dexie).
- If spares run out on re-roll, fetch more.
- Show a subtle "offline words" badge when `source === "fallback"`.

## Data model (`src/lib/db/types.ts`)
```ts
type Round = {
  index: 0 | 1 | 2;
  prompt: string;              // seed word for round 0, else previous round's 3rd association
  associations: string[];      // up to 3, trimmed
  offsetsMs: number[];         // ms from round start to each submit
  startedAt: number;           // epoch ms — when the prompt appeared
  durationMs?: number;         // set when the 3rd association is submitted
};
type Chain = {
  index: 0 | 1 | 2 | 3 | 4;
  seedWord: string;
  wordSource: "wordnik" | "fallback";
  rerolls: string[];           // words skipped before starting
  rounds: Round[];             // up to 3
};
type Session = {
  id: string;                  // crypto.randomUUID()
  number: number;              // 1, 2, 3… for display (#24)
  status: "in_progress" | "completed" | "abandoned";
  startedAt: number;
  completedAt?: number;
  chains: Chain[];             // up to 5
  spareWords: string[];        // unused words from the fetch
};
```
Dexie (`src/lib/db/index.ts`): one table
`sessions: "id, status, startedAt, completedAt, number"`.
On first load call `navigator.storage.persist()` to reduce the chance of eviction.

## Session flow (`src/lib/session/reducer.ts`)
Pure reducer + actions, fully unit-tested:
- `START(words)` → new session, chain 0, round 0, prompt = seed word, startedAt = now
- `SUBMIT(text)` → trimmed and non-empty (max 40 chars); appends association + offset.
  - On the 3rd association: set durationMs. If round < 2 → next round with prompt = that association. If round 2 → chain done.
- `BACK` → removes the last association in the current round (Shift+Enter or Backspace on an empty input)
- `REROLL` → only allowed in round 0 with 0 associations; pushes current seed into `rerolls`, takes next spare, resets startedAt
- `NEXT_CHAIN` → starts the next chain with the next seed (auto after a short animation)
- `FINISH` → status completed, completedAt
- `ABANDON` → status abandoned ("End session")
Autosave: write the session to Dexie after every action. Refreshing mid-session resumes exactly where you left off; the stopwatch keeps running from `startedAt`.
Timing: the stopwatch starts when the prompt appears (not on first keystroke).

## Routes & screens
Mockups (reference for look and layout): `/design/*.dc.html`. Match them closely.
- `/` Home — Start session (primary), Resume (if an in-progress session exists, shows "word N of 5"), streak with last-7-days strip, avg/set, total sessions, and the last session's 5 chains as `seed → r1 end → r2 end → final`.
- `/practice` — one screen, no page changes during a session:
  - Header: logo, 5-segment progress (word N / 5), stopwatch `00:07.4` (updates ~10x/sec, monospace), "End session" (confirm first).
  - Prompt card: "ROUND N OF 3 · ASSOCIATE FROM", huge prompt word, seed-word chip.
  - 3 inputs stacked, numbered; filled ones show `+2.1s` offsets; the active one is highlighted; the 3rd is labeled "NEXT PROMPT".
  - Keyboard: autofocus, Enter = submit, Shift+Enter = back. No mouse needed.
  - Re-roll button: active only in round 1 before typing; otherwise disabled with "Re-roll — round 1 only".
  - Right column "THIS CHAIN": a card per round (done / live / locked) showing `prompt → a · b · [c]`, with time.
  - Session strip: 5 slots, done words filled, current one outlined, future ones locked.
  - Transition: when round ends, animate the 3rd association moving up into the prompt slot.
  - After chain 5 → redirect to `/session/[id]`.
- `/session/[id]` — Session complete / detail: title, total time, avg/set, fastest set (flag "NEW BEST" if it's an all-time best), 5 chain rows with full associations and per-round times. Buttons: New session, Back home, See in history.
- `/history` — sessions newest first; click a row to expand into 5 chain cards; search box filters by any word in any chain; Export backup / Import buttons.
- `/stats` — tiles: sessions, current streak (+ best), avg/set (vs last week), fastest set (with that chain); bar chart of avg seconds/set for the last 14 completed sessions (latest bar in accent); avg by round (round 1 / 2 / 3).

## Stats definitions (`src/lib/stats.ts`, unit-tested)
- Only completed sessions count.
- Set time = `round.durationMs`. Avg/set = mean over all rounds in scope.
- Current streak = consecutive local calendar days with ≥1 completed session, counting back from today (or yesterday if none today yet). Best streak = longest ever.
- "vs last week" = avg/set for the last 7 days minus the 7 days before.

## Backup
- Export: downloads `free-association-backup-YYYY-MM-DD.json` = `{ app: "free-association", version: 1, exportedAt, sessions: Session[] }`.
- Import: validate with zod, merge by `id` (skip existing), show a count of added sessions.

## Design tokens (Tailwind theme)
- Colors: bg `#0A0A10`, surface `#14141D`, surface-2 `#1C1C28`, border `#262636`, border-strong `#33334A`, text `#F4F4F8`, text-2 `#C4C4D4`, muted `#9A9AB0`, faint `#7C7C94`, accent (lime) `#C6F432`, accent-2 (violet) `#A98CFF`. Text on accent = `#0A0A10`.
- Fonts (next/font/google): Space Grotesk 500/700 (headings, words), Inter 400/500/600 (UI), JetBrains Mono 500/700 (timers, numbers, labels).
- Radius: cards 16–24px, buttons 10–16px, pills full. Touch targets ≥44px.
- Labels: uppercase mono, 12–13px, letter-spacing 0.1em.
- Dark theme only. No gradients, no emoji.

## Conventions
- Pages are server components; anything touching Dexie or the reducer is a client component (`"use client"`).
- Keep logic in `src/lib/*` (pure, testable); components stay thin.
- Accessible: real buttons/inputs/labels, visible focus rings in accent.

## Milestones (build one at a time; plan first, then implement, then run tests)
1. Scaffold: create-next-app, Tailwind tokens, fonts, layout shell, `.env.example`.
2. Words: `/api/words` route with Wordnik + filtering + fallback list; vitest for filtering.
3. Practice flow in memory: reducer (+ tests) and the `/practice` screen matching the mockup, keyboard flow, stopwatch, re-roll.
4. Persistence: Dexie, autosave every action, resume from Home, recent-seed exclusion.
5. Session complete + History (expand, search) + chain visuals and transition animation.
6. Stats page + stats lib (+ tests).
7. Polish: export/import, End-session confirm, empty states, offline-words badge.
