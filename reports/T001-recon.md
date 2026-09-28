# T001 report

## What I changed

- Froze the legacy course content into `content/legacy/` (see **Census** — copied `static/courses/*.json` and `static/tracks.json`, preserving their paths under `static/`) and wrote `content/legacy/MANIFEST.sha256` (28 entries: 27 courses + `tracks.json`).
- Added `scratch/legality_census.py`, a throwaway script (kept out of the real pipeline; not imported by any app code) that runs python-chess's `Board.status()` over the starting FEN and every `fenAfter` position in each level's scripted main line.
- Added `reports/T001-legality-census.csv` (8,584 rows) — the output of that script.
- Wrote this report.
- No app code, content, tests or configuration were changed. `git diff master` (this branch's base) is scoped to `AGENTS.md`/`CLAUDE.md`/`docs/`/`tasks/` (from the prior commit, not this task) plus `content/legacy/`, `reports/` and `scratch/` from this task.

## Stack

- **Framework:** SvelteKit 2 (`@sveltejs/kit` ^2.50.1) with Svelte 5 (`svelte` ^5.48.2), built by Vite 7. [package.json:1-40](package.json)
- **Adapter / hosting:** `@sveltejs/adapter-node` — produces a standard Node server (not a serverless/edge target), chosen specifically so the server process can spawn a native Stockfish binary via `child_process`. [svelte.config.js:1-12](svelte.config.js)
- **Deploy:** Render.com Blueprint (`render.yaml`), Node 22, `npm ci && npm run build && bash scripts/fetch-stockfish.sh`, `node build` to start, sitting behind Cloudflare in front of Render's own edge (two proxy hops — `ADDRESS_HEADER: cf-connecting-ip`). [render.yaml:1-45](render.yaml)
- **Package manager:** npm (`package-lock.json` present, `.npmrc` present, `npm ci` in the deploy build command).
- **Language:** TypeScript throughout `src/`, plus a large `scripts/` tree of standalone `.mjs` (ESM, no TS) content-generation/build scripts. `tsconfig.json` explicitly excludes `scripts/` from type-checking. [tsconfig.json:1-9](tsconfig.json)
- **Test runner:** Vitest 4. `npm test` = `vitest run`. [package.json:9-10](package.json)
- **Chess libraries and exact resolved versions** (from `package-lock.json`):
  - `chess.js` **1.4.0** — legality/move-generation/game-state, used client-side only (see below). [package-lock.json](package-lock.json)
  - `chessground` **9.2.1** — the interactive board UI (Lichess's board widget); does not itself know chess rules, it is driven by whatever `dests` map it's given. [package-lock.json](package-lock.json)
  - `stockfish` **16.0.0** (npm package, WASM build) — bundled at `static/engines/stockfish-nnue-16-single.js`, run client-side as a Web Worker. [src/lib/engine/stockfishClient.ts:1-6](src/lib/engine/stockfishClient.ts#L1-L6)
  - A separately-fetched **native** Stockfish binary (`sf_16.1`, `x86-64-sse41-popcnt` build) is downloaded at deploy build time into `./bin/stockfish` by `scripts/fetch-stockfish.sh`, for server-side use via `STOCKFISH_PATH`. [scripts/fetch-stockfish.sh:1-20](scripts/fetch-stockfish.sh)
- **Where chess logic actually runs:**
  - **Course Learn/Practice (the content this task is about): 100% client-side.** `src/lib/trainer/engine.ts` wraps a `chess.js` `Chess` instance that lives entirely in the browser; there is no server round-trip to validate a course move. [src/lib/trainer/engine.ts:1-20](src/lib/trainer/engine.ts#L1-L20)
  - **Position evaluation** (used by course Practice for judging any move, not just the scripted one) calls the **Lichess public tablebase API** directly from the client (`$lib/courses/tablebase.ts`, fetch to `tablebase.lichess.ovh`), not a local engine. [src/routes/courses/[courseId]/practice/+page.svelte:16](src/routes/courses/%5BcourseId%5D/practice/%2Bpage.svelte#L16)
  - **Server-side chess:** I could not find a live server route that uses Stockfish at request time. `src/lib/engine/stockfishClient.ts`'s own header comment points to `src/lib/server/stockfishPool.ts` and an implied `/api/analyze` route (also named in a `svelte.config.js` CSP comment and in `render.yaml`'s `STOCKFISH_PATH`/`STOCKFISH_POOL_SIZE` vars) — **neither exists in the current tree** (`find src -iname '*stockfishPool*'` and `find src/routes -iname '*analyze*'` both return nothing). The native binary fetched at build time therefore appears to be dead deploy-config weight right now; flagging this as a discrepancy, not fixing it. [src/lib/engine/stockfishClient.ts:1-6](src/lib/engine/stockfishClient.ts#L1-L6)
  - The only other consumer of Stockfish/python-chess-equivalent logic is **offline, dev-time only**: `scripts/_engine.ts` and the `scripts/courses/build-*.mjs` / `propose-*.mjs` generators spawn Stockfish and query tablebases while *authoring* course JSON. This never runs for a live user.

## Content format (field table)

Course content is static JSON at `static/courses/<course-id>.json`, one file per course, plus a registry `static/tracks.json` grouping courses into homepage sections. Both are fetched by the client at runtime (`fetch('/courses/${courseId}.json')`) — there is no database or CMS involved, so the "propose a read-only export command" fallback in the task brief does not apply. [src/lib/courses/types.ts:1-92](src/lib/courses/types.ts) is the source of truth the app and the generator scripts both target; field meanings below are inferred from where each field is actually read.

**Hierarchy:** Track → Course (one technique) → Line (a distinct defensive/attacking situation, ~5-26 per course) → Variant (a randomized alternate starting position for Practice mode; not a separate taught line). [src/lib/courses/types.ts:6-13](src/lib/courses/types.ts#L6-L13)

| Field | Type | Meaning | Example / citation |
|---|---|---|---|
| `Track.id`/`title`/`description` | string | Homepage section heading (e.g. "Rook Endgame Essentials"), not its own page. | [static/tracks.json](static/tracks.json), read at [src/routes/courses/[courseId]/+page.ts](src/routes/courses/%5BcourseId%5D/%2Bpage.ts) |
| `CourseListing.available` | boolean | `false` → course renders "coming soon" on the homepage; all other listing fields are then optional. | [src/lib/courses/types.ts:33-42](src/lib/courses/types.ts#L33-L42) |
| `CourseListing.startFen`/`lineIds` | string / string[] | Denormalized copy of the full course's first-line FEN and line-id order, used so the homepage doesn't have to fetch every course JSON. Cross-checked for drift against the real course file by [src/lib/courses/courseManifest.test.ts:11-28](src/lib/courses/courseManifest.test.ts#L11-L28). | |
| `Course.id`/`trackId`/`title`/`description` | string | Identity and homepage/course-page copy. | [src/lib/courses/types.ts:44-50](src/lib/courses/types.ts#L44-L50) |
| `Line.id` | string (kebab-case, content-derived, e.g. `two-sides-two-jobs`) | Stable identity for progress-tracking, URLs (`/courses/:courseId/:lineId/learn`) and the entitlements/free-tier gate. | [src/routes/courses/[courseId]/[lineId]/learn/+page.svelte:29-30](src/routes/courses/%5BcourseId%5D/%5BlineId%5D/learn/%2Bpage.svelte#L29-L30) |
| `Line.startFen` | FEN string | The position the lesson opens on. Loaded directly with no legality check — see **Move handling trace**. | [src/lib/trainer/engine.ts:178-182](src/lib/trainer/engine.ts#L178-L182) |
| `Line.sideToMove` | `'white'\|'black'` | Declared separately from the FEN's own side-to-move field (not derived from it) — used only for board orientation, never cross-checked against `startFen`'s own `w`/`b` token anywhere I found. | [src/routes/courses/[courseId]/[lineId]/learn/+page.svelte:186](src/routes/courses/%5BcourseId%5D/%5BlineId%5D/learn/%2Bpage.svelte#L186) |
| `Line.expectedResult` | `'win'\|'draw'` | What "success" means for this line in Practice mode — win lines must end in checkmate, draw lines end by holding a tablebase/chess.js-recognized draw or reaching 30 played moves. | [src/routes/courses/[courseId]/practice/+page.svelte:144-152](src/routes/courses/%5BcourseId%5D/practice/%2Bpage.svelte#L144-L152) |
| `Line.mainLine` | `MainLineStep[]` | The single verified move sequence taught in Learn mode. Every step (both colors) carries its own `fenBefore`/`fenAfter` — the app never recomputes these from the FEN + move, it trusts the stored strings (see **Existing validation**). | [src/lib/courses/types.ts:74-83](src/lib/courses/types.ts#L74-L83) |
| `MainLineStep.mover` | `'white'\|'black'` | White = the learner's move (must be supplied via the board); Black = the "defender", played automatically. | [src/routes/courses/[courseId]/[lineId]/learn/+page.svelte:80](src/routes/courses/%5BcourseId%5D/%5BlineId%5D/learn/%2Bpage.svelte#L80) |
| `MainLineStep.moveSan`/`moveUci` | string | Two encodings of the same move. **`moveUci` is authoritative at runtime** — the learner's input is accepted purely by string-matching `orig+dest` against `moveUci.slice(0,4)`; `moveSan` is display-only (hint text, "Play `Nf3`."). Multiple accepted moves are not supported — exactly one `moveUci` is "correct" per step. | [src/routes/courses/[courseId]/[lineId]/learn/+page.svelte:117-136](src/routes/courses/%5BcourseId%5D/%5BlineId%5D/learn/%2Bpage.svelte#L117-L136) |
| `MainLineStep.fenBefore`/`fenAfter` | FEN string | Stored (not recomputed) position before/after this ply. | see above |
| `MainLineStep.coachText` | string, optional | The explanation bubble shown after this step. Falls back to a generic `"Play {san}."` when absent. Passed through `displayCoachText()`, which also repairs/re-derives some wording from the verified SAN rather than trusting the stored prose outright. | [src/routes/courses/[courseId]/[lineId]/learn/+page.svelte:208-213](src/routes/courses/%5BcourseId%5D/%5BlineId%5D/learn/%2Bpage.svelte#L208-L213), [src/lib/courses/coachCopy.ts](src/lib/courses/coachCopy.ts) |
| `MainLineStep.checkpointId` | string, optional | Links this step to a `PlanCheckpoint` label shown as a pill above the coach bubble. | [src/routes/courses/[courseId]/[lineId]/learn/+page.svelte:214-216](src/routes/courses/%5BcourseId%5D/%5BlineId%5D/learn/%2Bpage.svelte#L214-L216) |
| `Line.planCheckpoints[].id`/`label`/`order` | | Named milestones within the line's plan; `order` is not read by the runtime I found (only used at generation/review time). | [src/lib/courses/types.ts:68-72](src/lib/courses/types.ts#L68-L72) |
| `Line.variants[].fen`/`sideToMove`/`expectedResult`/`transform` | | Alternate starting positions (e.g. mirrored/shifted) used only by Practice mode's random start-position pool; `transform` documents how it was derived from the line (e.g. "mirrored") but isn't consumed by the runtime. | [src/routes/courses/[courseId]/practice/+page.svelte:63-66](src/routes/courses/%5BcourseId%5D/practice/%2Bpage.svelte#L63-L66) |
| Arrows / highlights | *not stored in the course JSON at all* | Teaching arrows/square highlights are **computed live in the client** from `courseId` + line + step index by `lessonVisuals()` — a hand-authored, per-course-and-step lookup, not content in the JSON file. | [src/lib/courses/lessonVisuals.ts](src/lib/courses/lessonVisuals.ts) |
| Course ordering | `static/tracks.json`'s array order (tracks and, within a track, courses) + each course's own `lines` array order | Homepage and in-course progression order. No explicit `order` integer field. | [static/tracks.json](static/tracks.json) |

## Move handling trace

**Loading:** `onMount` fetches `/courses/${courseId}.json`, finds the requested `Line` by id, then `engine.loadFen(line.startFen)` → `game.load(fen)` (chess.js). [src/routes/courses/[courseId]/[lineId]/learn/+page.svelte:172-187](src/routes/courses/%5BcourseId%5D/%5BlineId%5D/learn/%2Bpage.svelte#L172-L187), [src/lib/trainer/engine.ts:178-182](src/lib/trainer/engine.ts#L178-L182)

**Position validation: none beyond chess.js's own `Chess.load()`/constructor check**, which itself only enforces 11 structural FEN criteria (field count, exactly one king per side present, no pawns on rank 1/8, etc.) — it does **not** check whether the side *not* to move is currently in check. [node_modules/chess.js/dist/esm/chess.js:1598-1702](node_modules/chess.js/dist/esm/chess.js#L1598-L1702) (`validateFen`, all 11 criteria enumerated; no "opposite king not attacked" criterion exists). There is no app-level legality gate on top of this anywhere in the load path.

**Deciding a learner's move is correct — the two modes differ:**
- **Learn mode:** pure coordinate-string comparison. `onUserMove(orig, dest)` computes `want = step.moveUci.slice(0, 4)` and checks `orig + dest !== want`; only on a match does it call `engine.applyMoveToGame(...)`, which calls chess.js's `game.move(...)`. The scripted move is never itself re-validated for legality against the current position at this point — chess.js is trusted to reject it if it somehow isn't legal, but chess.js's definition of "legal" is what the root-cause section below is about. [src/routes/courses/[courseId]/[lineId]/learn/+page.svelte:117-137](src/routes/courses/%5BcourseId%5D/%5BlineId%5D/learn/%2Bpage.svelte#L117-L137)
- **Practice mode:** the *only* one of the two that checks arbitrary (not just scripted) moves — it queries the Lichess tablebase for every move from the current position and looks up the played `orig+dest` in that response; move quality ("preserved"/not) comes from the tablebase's WDL verdict for the resulting position, not from a fixed "the" correct move. If the tablebase lookup fails, `phase = 'error'` (fails closed, no silent fallback). [src/routes/courses/[courseId]/practice/+page.svelte:106-142](src/routes/courses/%5BcourseId%5D/practice/%2Bpage.svelte#L106-L142)
- **Both modes** ultimately rely on `chessground`'s `dests` map to restrict which squares the player can even drag to; that map is built from `game.moves({verbose:true})` (chess.js's own legal-move generator). [src/lib/trainer/engine.ts:75-84](src/lib/trainer/engine.ts#L75-L84)

**On an unexpected/wrong move:** Learn mode reverts the board (`engine.revertToCurrent()`), disables input, shows the "Not quite — try again" phase for 700ms, then re-prompts the same step. Wrong attempts are counted (`wrongAttempts`) but I found no cap/behavior change based on that count. [src/routes/courses/[courseId]/[lineId]/learn/+page.svelte:117-136](src/routes/courses/%5BcourseId%5D/%5BlineId%5D/learn/%2Bpage.svelte#L117-L136) Practice mode instead moves to a terminal `'failed'` phase and reveals the correct SAN — it does not allow retrying that attempt. [src/routes/courses/[courseId]/practice/+page.svelte:125-141](src/routes/courses/%5BcourseId%5D/practice/%2Bpage.svelte#L125-L141)

**Promotions:** both modes hardcode/derive the promotion piece from `moveUci`'s 5th character when present, defaulting to `'q'` when the engine functions are called without one (`applyMoveToGame(from, to, promotion = 'q')`); there is no promotion-choice UI in the traced code. [src/lib/trainer/engine.ts:450-454](src/lib/trainer/engine.ts#L450-L454)

**Opponent (defender) replies:** Learn mode auto-plays every consecutive `mover === 'black'` step from the recorded `mainLine`, with a fixed 500ms/350ms delay, stopping either at the next White step or `engine.isGameOver()`. [src/routes/courses/[courseId]/[lineId]/learn/+page.svelte:68-88](src/routes/courses/%5BcourseId%5D/%5BlineId%5D/learn/%2Bpage.svelte#L68-L88) Practice mode instead picks a **random** legal reply from the tablebase's moves that keep the position at the line's target verdict (falling back to all legal moves if none do) — i.e. the defender is not scripted, it's live-computed every attempt. [src/routes/courses/[courseId]/practice/+page.svelte:157-183](src/routes/courses/%5BcourseId%5D/practice/%2Bpage.svelte#L157-L183)

## King-capture root cause

I could not find a commit, issue, or test named after a specific historical "Short-Side Defence king-capture incident" in this repo's history (`git log --all -i --grep` for king/capture/illegal variants found nothing matching) — the most recent related work is `f8671dd "Rebuild short-side defence course"` (2026-09-28), which replaced the entire course content and added a new regression test, `shortSideDefenseCourse.test.ts`, but its commit message doesn't describe what was wrong with the old content. **I'm therefore reporting the mechanism that would allow this class of bug, verified against the actual shipped content, rather than a specific incident I can point to by commit.** This is a limitation — flagged under "What I did NOT verify" below.

**The mechanism, confirmed end-to-end:**

1. `chess.js`'s FEN loader/constructor only rejects 11 structural malformations (piece counts, exactly one king per side, castling/en-passant string shape, etc.). It has **no check for whether the side not-to-move is currently in check** — an actually-illegal chess position that FIDE rules and python-chess both reject. [node_modules/chess.js/dist/esm/chess.js:1598-1702](node_modules/chess.js/dist/esm/chess.js#L1598-L1702)
2. Given such a position, chess.js's move generator (`_moves()`) builds "pseudo-legal" moves for every piece belonging to the side to move — including, when applicable, a capture landing on the enemy king's square — then filters that list down to "legal" moves by replaying each one and checking only whether **the moving side's own king** ends up attacked. It never excludes "captures the enemy king" as a move category; the source comment literally says so: *"return all pseudo-legal moves (this includes moves that allow the king to be captured)"*. A capture of the opponent's already-checked king therefore survives this filter and is reported to callers as a completely ordinary legal move. [node_modules/chess.js/dist/esm/chess.js:2412-2436](node_modules/chess.js/dist/esm/chess.js#L2412-L2436) (capture generation, no king exclusion), [node_modules/chess.js/dist/esm/chess.js:2473-2480](node_modules/chess.js/dist/esm/chess.js#L2473-L2480) (the comment and the "own king only" filter)
3. This list is exactly what feeds `chessground`'s `dests` (via `toCgDests()`), so the board UI itself will let the player drag a piece onto the enemy king and complete the capture; nothing downstream re-checks it. [src/lib/trainer/engine.ts:75-84](src/lib/trainer/engine.ts#L75-L84)
4. The content pipeline's own closest-to-a-legality-check, `course-explanations.test.ts`, replays every course's recorded `mainLine` through a fresh `new Chess(line.startFen)` and asserts each scripted move is accepted and lands on the stored `fenAfter` — but since it only asks chess.js "is this move legal", and chess.js's notion of legal has the gap described above, this test **passes on positions python-chess flags as illegal** (see **Legality census summary** below — all 29 flagged positions are in currently-shipped, currently-tested, currently-passing course content). [scripts/courses/course-explanations.test.ts:34-56](scripts/courses/course-explanations.test.ts#L34-L56)
5. The new `shortSideDefenseCourse.test.ts` regression test added in the Sep 28 rebuild asserts `game.inCheck()` is `false` on each line's `startFen` — but `Chess.inCheck()` reports whether the **side to move** is in check, which is a normal, legal condition (an ordinary "you're in check, respond" opening). It does not, and structurally cannot, detect the *non-mover* being in check — the actual illegal condition this whole incident is about. I'm flagging this because it means that specific new guard would not catch a recurrence of the reported bug, not because it's wrong to have. [src/lib/courses/shortSideDefenseCourse.test.ts:25-36](src/lib/courses/shortSideDefenseCourse.test.ts#L25-L36)

## Existing validation

| Check | What it checks | How to run | Passes? |
|---|---|---|---|
| Full Vitest suite (29 files, 229 tests) — includes all rows below plus unrelated app tests (billing, email, arcade, auth) | Mixed; content-relevant ones are broken out below | `npx vitest run` | **229/229 pass** |
| `scripts/courses/course-explanations.test.ts` | Replays every course's `mainLine` through chess.js from `startFen`, asserting each move is legal-per-chess.js and lands on the stored `fenAfter`; win lines must end in checkmate | part of the suite above | Pass (see **King-capture root cause** for the gap this leaves) |
| `scripts/courses/verified-facts.test.ts` | Unit tests for `facts.mjs`'s tactic-recognition (skewer/king-move/capture) and for `verify.mjs`'s text-claim rejection, using hand-built fixture positions, not the shipped course files | part of the suite above | Pass |
| `src/lib/courses/courseManifest.test.ts` | For every `available` course, the homepage listing's `title`/`description`/`startFen`/`lineIds` match the full course JSON | part of the suite above | Pass |
| `src/lib/courses/shortSideDefenseCourse.test.ts` | Short-Side Defence only: line-id order, 2 kings + 2 rooks + no game-over + mover-not-in-check on every `startFen`, opening move isn't a capture, expected-result sequence | part of the suite above | Pass — see gap noted above |
| `src/lib/courses/coachCopy.test.ts`, `courseCoachText.test.ts`, `lessonVisuals.test.ts`, `entitlements.test.ts` | Coach-text formatting/repair, teaching-arrow overlays, free/premium course gating — no chess-legality content | part of the suite above | Pass |
| `src/lib/engine/convertDefense.test.ts` | Defender-move selection logic (Stockfish/tablebase paths) for a different subsystem (arcade "Convert It"/"Hold the Draw" modes), not courses | part of the suite above | Pass |
| `scripts/courses/verify.mjs` | A **text-claim linter**, not a legality check: flags coach-text prose that names an unverified move, mischaracterizes a check-block/king-move reply, etc. It's a library function (`verifyCoachText`) called from inside `generate-line.mjs`/`apply-manual-coach-text.mjs` during content generation — it has no standalone CLI entry point and cannot be re-run against already-shipped JSON without going through the generation pipeline (external API keys, tablebase/engine access). I did not attempt to run it. | n/a (not independently runnable) | n/a |
| `npx svelte-check` | TypeScript/template errors across the whole app | `npx svelte-check --output human` | **0 errors, 0 warnings** |

I ran every test file in the repo (not just the course-related ones) and svelte-check; both are clean. I did not run `npm run build` (out of scope — no app behavior is being changed and a production build wasn't needed to answer this task).

## Census

27 courses, 457 lines (levels) total, across 5 tracks in `static/tracks.json`:

| Track | Courses |
|---|---|
| `pawn-endgame-foundations` | opposition-key-squares, square-of-the-pawn, triangulation, outflanking, rook-pawn-exception, breakthrough, trade-or-dont-trade |
| `rook-endgames` | cutting-off-the-king, rook-behind-the-passed-pawn, lucena-position, philidor-position, vancura-position, short-side-defense |
| `minor-piece-endgames` | bishop-knight-mate, knight-vs-pawns, bishop-vs-pawns, wrong-bishop, opposite-bishops, bishop-vs-knight, minor-piece-pawn-vs-minor |
| `queen-and-fortress-endgames` | queen-vs-pawn-7th, queen-vs-rook, stalemate-perpetual, queen-pawn-vs-queen, rook-vs-bishop, rook-vs-knight |
| `basic-checkmates` | basic-checkmates |

Per-course line counts: basic-checkmates 6, bishop-knight-mate 12, bishop-vs-knight 5, bishop-vs-pawns 22, breakthrough 17, cutting-off-the-king 20, knight-vs-pawns 26, lucena-position 8, minor-piece-pawn-vs-minor 26, opposite-bishops 20, opposition-key-squares 22, outflanking 20, philidor-position 22, queen-pawn-vs-queen 20, queen-vs-pawn-7th 20, queen-vs-rook 5, rook-behind-the-passed-pawn 22, rook-pawn-exception 19, rook-vs-bishop 14, rook-vs-knight 20, short-side-defense 7, square-of-the-pawn 23, stalemate-perpetual 12, trade-or-dont-trade 20, triangulation 20, vancura-position 13, wrong-bishop 16. **Total: 457.**

## Legality census summary

`scratch/legality_census.py` checked 8,584 positions (each course's `startFen` plus every `mainLine` step's `fenAfter`) with python-chess's `Board.status()`:

| status_flags | count |
|---|---|
| VALID | 8,555 |
| OPPOSITE_CHECK | 29 |

All 29 `OPPOSITE_CHECK` positions occur at `position_index 0` — i.e. they are **starting positions** (`Line.startFen`), not positions reached partway through a scripted line. Zero `fenAfter` positions (the positions actually produced by replaying `mainLine`) triggered any flag. They span 11 of the 27 courses. Full detail (course, level_id, exact FEN) is in `reports/T001-legality-census.csv`; per the task brief I'm not interpreting the chess further than the flag name here.

## What I did NOT verify

- I did not find the specific historical incident AGENTS.md/the task brief refer to (commit, issue, or bug report naming a Short-Side Defence king-capture) — I'm reporting the general mechanism plus objective evidence (29 `OPPOSITE_CHECK` starting positions in currently-shipped content) rather than a specific traced event. If there's a report/issue link I should have found, please point me to it.
- I did not check `Line.variants[].fen` (Practice mode's randomized alternate starts) for legality — the task brief scopes the census to "the starting FEN of every level" and "every position reached by playing the level's scripted moves", and variants are neither; flagging as a gap since they are real board positions served to users. Happy to extend the census to them if wanted.
- I did not verify `Line.sideToMove` against each `startFen`'s own embedded side-to-move token for consistency — I noted they're stored/read independently but didn't cross-check all 457.
- I did not run `npm run build` or exercise the app in a browser — no behavior changed, so I relied on the existing automated test suite and svelte-check.
- I did not attempt to run `scripts/courses/verify.mjs` (see **Existing validation** — it's not independently runnable against shipped content).
- I have not attempted to reproduce an actual king-capture in the running UI (e.g., manually loading one of the 29 flagged FENs and seeing whether a capture is offered) — the task says not to change app behavior, and doing this write-up already required only reading chess.js's source, which I'm confident is sufficient to explain the mechanism, but a live repro would be stronger confirmation if wanted for the Phase 1/2 write-up.

## Chess content concerns found (reported only, nothing fixed)

- **29 starting positions across 11 courses are illegal chess positions** per python-chess (`OPPOSITE_CHECK` — either the side not to move is already under attack, or, in several `outflanking` cases, the two kings are positioned adjacent to each other). Full list in `reports/T001-legality-census.csv`. I have not fixed or altered any of this content, per the standing rule.
- The one existing test that comes closest to a legality gate (`course-explanations.test.ts`) currently passes on all 29 of these positions, because chess.js's legality notion doesn't cover "is the opponent's king already in check." This isn't a test bug exactly — it's testing something different (internal consistency of the recorded line) — but it means there is currently **no automated check anywhere in this repo that would catch this class of illegal content**, including on new courses as they're generated.
- The new `shortSideDefenseCourse.test.ts` guard (added alongside the Sep 28 short-side-defense rebuild) checks `game.inCheck()`, which is the mover's check status, not the non-mover's — it would not catch a recurrence of the specific illegal-position class described in AGENTS.md's incident summary.

## Open questions for tech lead / owner

1. Do you have a link to the original king-capture incident report/commit? I couldn't locate one in git history and want to make sure Phase 1's schema/Phase 2's pipeline are built against the real failure mode, not my inference of it.
2. Should the legality census be extended to `Line.variants[].fen` (Practice mode's alternate starts) before Phase 1 locks the spec? They're real positions served to users but were out of this task's literal scope.
3. `render.yaml`/`STOCKFISH_PATH`/`stockfishClient.ts`'s comment all reference a server-side `stockfishPool.ts` and `/api/analyze` route that don't exist in the current tree — is server-side Stockfish planned to come back (in which case Phase 2's pipeline should plan for a server chess-logic surface too), or is this leftover deploy config that should eventually be cleaned up? Out of scope for me to touch, but worth tech lead awareness.
4. The target repo layout in `AGENTS.md` shows `content/levels/` for new-spec levels and `proposals/` for agent drafts — neither exists yet, which is expected since this is Phase 0, just confirming Phase 1 is where these get created.

## Suggestions (out of scope)

- Given how cheap and decisive `python-chess`'s `Board.status()` is, Phase 2's core pipeline should almost certainly gate on it directly (probably via the exact same `OPPOSITE_CHECK`/`TOO_MANY_KINGS`/etc. flags this census used) rather than trusting chess.js's weaker legality notion anywhere in the real pipeline.
- Worth deciding explicitly whether `Line.sideToMove` should be derived from `startFen` rather than stored independently, since nothing currently guarantees they agree.
