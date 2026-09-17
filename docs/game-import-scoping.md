# Game import → endgame weakness diagnosis — scoping

Status: **scoping, not started.** This is the piece that turns ConvertChess
from "five drills" into "a trainer that knows what you're bad at." Everything
else is polish on things that already work; this has real unknowns, so it's
worth thinking through before any code.

## The idea in one line

Pull a player's game history from Lichess / Chess.com, find the games that
reached an endgame, work out which endgame *type* and whether they converted /
held / threw it, and turn that into the same per-category signal the app
already shows (`/api/skill-attempts` GET → the "Endgame accuracy by type"
card), plus a targeted "start here" recommendation.

## What already exists (reuse, don't rebuild)

| Piece | Where | Note |
|---|---|---|
| Account linking UI | `src/lib/components/LinkedAccountSection.svelte` | **orphaned** — not imported anywhere. Lichess + Chess.com username, writes `profiles.linked_username` / `linked_platform` / `linked_games_at_link` / `linked_at`. Migrations `profiles_lichess_link.sql`, `profiles_linked_account.sql` are applied. |
| New-games detection | same file, `fetchLichessCount()` | snapshots Lichess total game count at link time so we can tell when to re-analyse. Chess.com has no equivalent. |
| Endgame classifier | `src/lib/endgame/categories.ts` `classifyEndgame(fen, themes)` | 5 coarse buckets (pawn / rook / minor / queen / other). Tag-first, FEN fallback. |
| Category storage + reader | `skill_attempts.category` + `GET /api/skill-attempts` | already aggregates accuracy-by-category with a min-sample gate and `weakestCategory`. |
| Engine (browser) | `src/lib/engine/stockfishClient.ts`, `sharedStockfish.ts` | Stockfish WASM, one shared worker. |
| Tablebase | `src/lib/engine/tablebase.ts` | Lichess Syzygy proxy — exact result for ≤7-piece positions. |

## Pipeline — and the judgment call at each step

### 1. Pull games
- **Lichess:** `GET https://lichess.org/api/games/user/{username}` — NDJSON or
  PGN, no OAuth for public games, supports `since`, `max`, `perfType`,
  `rated`. Also `GET /api/user/{username}` for `perfs` (ratings per time
  control) and total count. **Must be called server-side** (requires a
  `User-Agent`, which browsers can't set), **1 request at a time**, backoff
  on 429. See `src/lib/import/lichess.ts` header for the verified specifics.
- **Chess.com:** `GET https://api.chess.com/pub/player/{u}/games/archives` →
  list of monthly archive URLs → fetch each (PGN). No `since`, no filtering;
  you pull whole months and filter client/server side. Clunkier, no OAuth
  needed for public games.
- **Judgment calls:**
  - How many games? Last N (e.g. 200) vs last 90 days vs "enough per
    category." Too few → noisy diagnosis; too many → stale + slow + old
    skill level.
  - Which time controls? Bullet endgames are near-worthless as a technique
    signal. Probably rapid + classical + correspondence only; maybe blitz.
  - Rated only.
  - Neither platform gives phase/quality analysis — we compute everything.

### 2. Detect "reached an endgame"
Walk the PGN move by move; flag the first ply where the position is an
endgame.
- **Judgment call — the boundary.** Candidates: total non-king non-pawn
  material ≤ some threshold (e.g. ≤ 13 points a side, or "queens off + ≤ 1
  rook + ≤ 1 minor"); OR piece count ≤ 12; OR a hybrid. Every definition has
  false positives (an early queen trade that's still a middlegame pawn storm)
  and false negatives (a sharp 7-piece middlegame). Get this wrong and the
  whole diagnosis is measuring the wrong positions.
  - Reuse the same rule the two live modes' pool generators use, for
    consistency (`generate-endgame-rush-pool.mjs` ≤10 pieces; SoB gen [4,10]).
  - Also record *how* the endgame was entered (which trade), for later.

### 3. Classify the type
`classifyEndgame(fen)` gives the coarse bucket for free.
- **Judgment call — granularity.** Coarse (pawn/rook/minor/queen) ships now
  and matches the existing card. Finer (Lucena / Philidor / opposition /
  wrong-bishop / R+B vs R …) is far more useful advice but needs a real
  pattern matcher, and many real endgames don't fit a named bucket. Start
  coarse; leave a `subtype` column null for later.

### 4. Judge the outcome: converted / held / threw it away
Need an eval at endgame entry and knowledge of the game result.
- **"Should have won"**: eval at entry ≥ threshold (tablebase win if ≤7
  pieces; else engine cp ≥ e.g. +1.5 from the player's POV). "Should have
  drawn": entry eval within [−1.5, +1.5] or tablebase draw.
- **Outcome**: compare to the game's actual result. Winning entry + draw/loss
  = *threw it*. Drawn entry + loss = *failed to hold*. Winning entry + win =
  *converted*.
- **Better (Phase 2)**: per-move eval sweep to find the exact move the eval
  crossed the threshold — "you were winning until 41…Rd2, which let the king
  in." This is the genuinely valuable output and also the expensive one.
- **Judgment calls:**
  - **Attribution.** Winning-then-drew can be (a) the player's technical
    error, (b) a genuine fortress / tablebase draw they couldn't have won,
    (c) opponent found the only save. Only (a) is a weakness. Distinguishing
    needs at least the entry eval to be a *real* win, not +1.5 that was
    always a draw with best play — so tablebase-backed where possible, and a
    deeper check on the borderline.
  - **Their side.** Player is White in ~half the games; everything is from
    the player's POV, not White's.
  - **Threshold values** are the calibration knobs — they decide how harsh
    the diagnosis reads.

### 5. Aggregate + surface
- Roll up to per-category: `reached`, `converted`, `threw`, `held`, `lost` +
  a rate. This is exactly the shape the profile card already renders; feed it
  the same way (either write synthetic `skill_attempts` rows tagged
  `source: 'import'`, or a parallel `imported_endgames` table + a second
  reader — leaning parallel table so in-app play and history analysis stay
  distinguishable).
- Recommendation: weakest category → the matching mode ("Your rook endings:
  38% converted. → Finish It").
- Optional Phase 0 feature: surface the actual thrown games as replayable
  positions ("you drew this R+P ending 6 days ago — try it again"), which is
  differentiated and needs none of the modelling.

## Where the engine runs (the cost question)

Rough size: 200 games × ~1 endgame each × (1 entry eval + result) at depth
~18 ≈ 200–400 evals for Phase 1; Phase 2 (per-move sweep over the endgame
portion) is ~20–40× that.

- **Browser Stockfish WASM** (already have it): free infra, but a few-minute
  job on the user's machine, and Phase 2 is too heavy for it.
- **Server**: predictable, can be deep, but it's a compute cost per link +
  per refresh. Queue + progress UI.
- **Offline / batch**: analyse on link, store, only re-analyse deltas
  (`linked_games_at_link` already supports detecting new games on Lichess).
- Likely answer: Phase 1 in the browser (entry eval only, shallow), Phase 2
  server-side and opt-in.

### Tablebase API — probed 2026-09, it's friendly

`https://tablebase.lichess.ovh/standard` (a different host from the games API,
so a separate rate limiter): 6 rapid sequential lookups all `200` at ~100ms
each, **no 429**. `access-control-allow-origin: *` (browser fetch works — the
games export's UA problem does NOT apply here) and `cache-control:
max-age=1209600` (14 days), so the HTTP cache absorbs repeats. No
`RateLimit-*` headers on a normal response. So a Phase-1 import doing a few
hundred lookups is ~20–40s strictly sequential, less with a small concurrency
cap (2–3) — **not** the "must ship Syzygy locally" problem a 1-at-a-time limit
would have forced. Be polite anyway: light concurrency, back off on any 429.
Caveat: it only covers **≤7 pieces**, and the endgame boundary is ≤12, so most
entry positions still need Stockfish for the "was this winning" check — the
tablebase is the exact-verdict layer for the reduced ones, not the workhorse.

## Phasing

- **Phase 0 — "replay your losses"** (days). Revive `LinkedAccountSection`,
  pull the player's drawn/lost endgames, offer them as positions to replay.
  No weakness model. Differentiated, cheap, and it de-risks the API work.

  **Status — core built, `src/lib/import/` (tested, no UI yet):**
  - `lichess.ts` — `fetchLichessGames(username, opts)` (public export API,
    NDJSON, no auth) + `parseNdjsonGames` / `lichessLineToRawGame` (unit-tested
    against the documented line shape). `fetchImpl` is injectable.
  - `endgame.ts` — `analyzeGame(game, username)`: walks the PGN, finds the
    first ply at `pieceCount ≤ ENDGAME_PIECE_MAX` (12), returns entry FEN /
    move number / entering move / `classifyEndgame` category, plus the
    player's colour and W/D/L result. Never throws (bad PGN → not reached).
  - `index.ts` — `findReplayableEndgames(username)` → `{ gamesPulled,
    reachedEndgame, positions[] }`; `toReplayable()` keeps only drawn/lost
    endgames, newest first, capped.
  - 10 tests in `endgame.test.ts` (fixtures are chess.js-generated legal
    games).
  - **Resolved (was a 404 mystery):** the games-export endpoint **requires a
    `User-Agent` header** — without one it returns 404, which is what the
    first probes hit. With a UA it works (429 only under burst). Since
    browser `fetch()` cannot set `User-Agent`, the game pull **must be a
    server route** (`/api/import/lichess`), not a client call — this settles
    the fetch half of open question #3. Also verified: path is
    `/api/games/user/{username}` (legacy `/api/user/{username}/games` is
    gone), and Lichess allows **1 concurrent request** here — sequential
    only, with backoff on 429.

  **Play view — BUILT: `/replay` (`src/routes/replay/+page.svelte`).**
  - Loads a position from the in-memory `replaySession` store
    (`src/lib/import/replayStore.ts`), or from `?fen=&color=&from=&src=` URL
    params as a testing/sharing fallback.
  - Plays it out against the shared Stockfish worker (`getBestMove`, 700ms),
    player on their original side, 80-ply cap then eval-adjudicated.
  - **Win condition = beat your own result** (`replayCore.ts`): lost it →
    success is a draw *or* win; drew it → success is only a win. `judgeReplay`
    returns `{ outcome, success, unchanged, headline }`. 7 unit tests.
  - Result screen: outcome, headline, "Try again" / "Next position" / link to
    the original game.
  - Not a `GameKey` / no `skill_attempts` write (Phase 0 = no diagnosis); fires
    `replay_opened` / `replay_finished` analytics.

  **Persistence — decided (open q #4):** the replay session is kept in
  `localStorage` (`cc-replay-session`), same pattern as the mode-stat blobs —
  survives a refresh, no new tables, and we don't become the custodian of
  someone's game positions. Re-import to refresh. `replayStore.ts` hydrates on
  load and persists on every change; carries `username` + `importedAt`.

  **Empty state — handled:** `toReplayable` has two tiers. Primary is
  drawn/lost endgames. If that doesn't fill the limit, it tops up with the
  player's LONGEST won endgames (`endgamePlies ≥ 24`) — a strong player with
  no recent losses still gets real work, framed honestly ("a long endgame you
  won — replay it", `tier: 'long-win'`, goal stays "win"). Default fetch `max`
  is 300 so the pool is deep enough; the server route can widen `max` / drop
  `since` if `findReplayableEndgames` still comes back sparse.
  `FindResult.longWinCount` tells the caller how much of the list is fallback.

  **"Cleaner" is now concrete, not vibes.** Each `ReplayableEndgame` carries
  `originalPlies` (the endgame length in the source game). The result screen
  shows "N moves this time · M in the original endgame — cleaner." only when
  the player cleared the bar AND the game ended by rule (not the move cap).
  It's context, not a score — Phase 0 doesn't grade efficiency. Headlines no
  longer promise cleanliness the mode can't measure.

  **Phase 0 is complete and wired end to end:**
  - `POST /api/import/lichess` (`src/routes/api/import/lichess/+server.ts`) —
    auth-gated, validates the username, calls `findReplayableEndgames()`
    server-side (where the UA header works), maps 404/429/other to
    `user_not_found` / `rate_limited` / `fetch_failed`.
  - `EndgameReplaySection.svelte` on `/profile` — link a Lichess username
    (persisted to `profiles.linked_username` / `linked_platform`), "Import &
    replay" → POST → `startReplaySession(positions, { username })` →
    `goto('/replay')`. Shows the found/grinds/scanned counts and a friendly
    "nothing to replay — nice" empty state.
  - Route returns 401 unauthenticated (verified); the live Lichess fetch and
    the signed-in flow need a real session + non-rate-limited IP to exercise
    (do it on your own games — that's what will tell you if the ≤12 boundary
    and the tiering feel right).
  - **Promoted to the homepage** as a 6th "Rematch" card (violet, 3+3 grid).
    Three states, all from localStorage: `N to replay` → Resume (/replay);
    linked → Import (/profile); else `New` → Get started (/profile). Copy
    makes no diagnosis claim. Reversible in one line if a real import shows
    the boundary pulls middlegames.
- **Phase 1 — coarse diagnosis. BUILT 2026-09-09, engine-free, homepage-first.**
  Steps 1–3 as before; step 4 is *result-only* — no eval at entry at all. We
  roll each reached endgame up per category into `{ reached, won, drawn, lost }`
  and flag the bucket with the worst loss rate (min 4 reached; tie-break to more
  absolute losses). The claim is deliberately weaker than the doc's original
  step 4: **"you reached 11 rook endings and lost 7"**, never "you were winning
  and threw it". That removes the attribution problem (fortress vs error vs
  opponent-only-move) and the whole engine-cost question — Phase 1 needs neither
  Stockfish nor the tablebase.
  - `src/lib/import/diagnose.ts` — `diagnoseEndgames(analyses)` → `AccountDiagnosis`
    (`categories[5]`, `totalReached`, `weakest`, `recommendation`). `MIN_REACHED = 4`.
    weakest→mode map + reason copy lives here (pawn/minor→Endgame Rush,
    rook→Finish It, queen→Hold the Draw, other→Mate Rush).
  - `src/lib/import/chesscom.ts` — `fetchChesscomGames()` (archives API, walks
    months newest-first, no UA/auth/CORS issue; still called server-side).
    **Chess.com parity shipped at launch** (open q #7 → both).
  - `src/lib/import/index.ts` `analyzeAccount(username, { platform, limit })` →
    `AccountAnalysis` = one fetch+analyze pass giving BOTH the diagnosis and the
    replay `positions[]`.
  - `POST /api/analyze { username, platform }` — **no auth** (username is public;
    value is the diagnosis, not anything account-bound). Distinct from the older
    auth-gated `/api/import/lichess`, which `/profile` still uses unchanged.
  - `src/lib/import/diagnosisStore.ts` — localStorage `cc-endgame-diagnosis`
    (same custody stance as `replayStore`), svelte store + `saveDiagnosis` /
    `clearDiagnosis`.
  - **Homepage (`src/routes/+page.svelte`) rebuilt around it.** Default hero is
    now "connect your Lichess/Chess.com account" (platform toggle + username +
    Analyze); escape hatch = "Jump to the modes ↓" (the grid is always rendered
    below; the Rematch band is hidden once a diagnosis exists — the hero owns
    the replay flow). After analysis the hero is a **guided two-step**, not a
    dashboard — the bars/dashboard read as overwhelming for a beginner:
      - **Step 1 — replay your losses.** `replayStage` (`start` / `resume` /
        `recommend`, derived from the `replaySession` store vs the stored
        positions) shows one CTA: "Replay your N lost endgames" or "Resume — N
        left". No category bars, no mode pick yet.
      - **Step 2 — the mode pick.** Only after every position is replayed (or
        there were no losses to replay) does the hero switch to "Now drill your
        biggest leak: {type}" + one "Practice it — {mode}" CTA + the reason
        line. "Replay them again" / "Re-analyze" as quiet links.
    `/replay` mirrors this: `sessionComplete` (set when `nextPosition()` runs
    out) turns the `empty` phase into a "That's all N replayed → Practice it —
    {mode}" screen, and the last position's result screen gets a
    "Done — see what to drill →" forward CTA instead of dead-ending on "Try
    again". Empty states for `gamesPulled === 0` / `reachedEndgame === 0`. The
    old cold-open Safe-or-Blunder intro test is gone from the homepage
    (`introTest.ts` + analytics kept). Analytics: `diagnosis_started` /
    `diagnosis_completed` / `diagnosis_replay_clicked` (carries `resumed`) /
    `diagnosis_start_here_clicked` / `replay_session_completed`.
  - Open qs settled here: #3 no engine; #4 neither — a private localStorage blob,
    no `skill_attempts` rows written from import; #5 homepage hero, not a page or
    `/profile`; #7 both platforms. Still open: #2/#6, and whether the result-only
    signal is sharp enough or Phase 2 eval work is needed to make it trustworthy.

- **Training packs — BUILT 2026-09-09.** Step 2 is no longer one "practice it"
  button — it's a **personalised pack drawn from across all five modes**, every
  station filtered to the weak endgame type but played by its own mode's rules.
  - **Weakness model upgraded** (`diagnose.ts`): categories are now ranked by
    *lift* — how far a category's loss rate exceeds the player's OWN overall
    endgame loss rate (`LIFT_THRESHOLD = 12`, `MIN_REACHED = 4`), not by absolute
    loss rate. `AccountDiagnosis.weaknesses[]` (ranked) is new; `weakest` /
    `recommendation` kept. Soft single-entry fallback for thin accounts, but
    stays silent when a real sample sits at/below the player's average (losses
    spread evenly → no single leak). `rankWeaknesses()` exported + tested.
  - **`src/lib/training/pack.ts`** — `buildPack(category)` → `TrainingPack` with
    an ordered `stations[]` (judge → solve → convert → hold → mate). Capability
    matrix: Endgame Rush + Safe or Blunder cover every category; Finish It only
    rook + queen archetypes; Hold the Draw rook/pawn/minor defensive archetypes;
    Mate Rush is the "other" bucket's foundational station. Each station is a
    deep link `?category=<cat>&pack=1` (+ `time=90` for Endgame Rush).
  - **`src/lib/training/packRuns.ts`** — localStorage `cc-pack-runs`
    (`{"<mode>:<category>": ISO}`), written by every mode's run-end handler when
    launched in pack mode. A station shows done when its timestamp is newer than
    the diagnosis `storedAt` (re-analyzing resets the pack).
  - **Mode deep-link support added:** `pickRoundOrder` in `convertIt.ts` +
    `holdTheDraw.ts` take a types list (`CONVERT_TYPES_BY_CATEGORY` /
    `HOLD_TYPES_BY_CATEGORY`); `convert-it` / `hold-the-draw` pages read
    `?category`/`?pack` (3 rounds in pack mode) + `recordPackRun` on end;
    `safe-or-blunder` adds `.eq('endgame_category', …)` to its 4 queries + a
    12-call cap in pack mode; `/endgame-rush/mixed` filters the pool by
    `classifyEndgame(fen, themes)` and passes `initialTime` + an `onComplete`
    callback into `TimeTrial` (new `onComplete` prop).
  - **Homepage Step 2** renders the pack as a checklist (`{n}/{total} done`,
    per-station rows, "pack complete" state, "also showing up: …" line from
    `weaknesses[1..]`). `/replay` completion links to the first pack station.
    Events: `pack_station_clicked`.

- **Blunder sweep — BUILT 2026-09-09.** The replay set is now "endgames you
  threw", not "endgames you didn't win" — most of Phase 2's step 4, done in the
  browser instead of on a server engine.
  - `endgameLine(game, username)` (`endgame.ts`, wired into `analyzeAccount`) →
    `sweepCandidates[]`: newest ≤24 lost/drawn games' endgame portions as
    `{fen, uci, san, ply, byPlayer}[]` lines, starting 2 plies before the
    ≤12-piece boundary. The server no longer returns replay `positions`.
  - `src/lib/import/blunderScan.ts` (browser only — do not re-export from
    `index.ts`): `bandFromCp` — asymmetric bands (winning ≥ +150, losing ≤ −90).
    `EvalFen` returns `{cp, exact}` (`exact` = tablebase-confirmed).
    `scanCandidateForBlunder` walks with the fast 40ms eval, **re-verifies a
    hit's before/after at 250ms**, and returns the FIRST confirmed player move
    dropping winning/holdable → worse. **`target: 'draw'` is only ever produced
    from a tablebase-EXACT draw** (`bandBefore === 'holdable' && !before.exact`
    → skipped): "you were roughly equal (−0.9) and blundered" is not a fair
    drill — defending −0.9 vs full-strength Stockfish for 40 moves is beyond
    anyone. `cpBefore` is kept only for 'win' drills (a proven draw's 0/DTZ
    number is noise). `scanForBlunders`: 24 cap, `MAX_SCAN_PLAYER_MOVES=20`,
    `timeBudgetMs=45s`, concurrency 3; no-blunder games dropped. Net: fewer
    "hold" drills (7-piece-or-fewer, tablebase-proven), plentiful "win" drills.
  - `/replay` intro screen stays generic ("You had a drawn endgame, then played
    a losing move. Hold the draw this time.") — the specific
    "you were winning (+2.1), you played Bf4" line only appears in the board
    panel once play starts, so the start screen doesn't spoil the move to avoid.
    `target: 'draw'` panel copy: "This is a drawn position. In the game you
    played Bf4, which loses — hold the draw from here." (no eval number).
  - **`/replay` ends the round the instant you regress** (like Finish It / Hold
    the Draw), rather than grinding to move 40. `checkSlip()` runs after every
    player move: 'win' drills eval the position (`evalPosition`, 400ms) and fail
    if player-POV cp < `STILL_WINNING_CP` (150); 'draw' drills check
    `getTablebaseAll` and fail if the category flipped to a win for the
    opponent. On a slip, `failWith()` rewinds the board to the pre-slip
    position, draws the engine's best move as a green arrow, and the panel shows
    "You played X. The move that held it: Y." A live eval bar (player-POV,
    lifted from Finish It's `ci-eval-bar-*`) shows on 'win' drills; 'draw'
    drills get a "Tablebase: still a draw ✓" pill. The move-40 cap +
    eval-adjudication stays as a backstop.
  - Homepage `analyze()` is two-phase: `/api/analyze` (fast) → `scanForBlunders`
    with a progress bar → `saveDiagnosis(analysis, positions, {scanned,
    blundersFound})`. `StoredDiagnosis` gained `positions`/`scanned`/`blundersFound`.
  - `/replay` blunder mode: task "You were winning here (+2.4). In the game you
    played Rxb3 and let it slip — win it from here."; `judgeVsTarget(target,
    outcome)` win condition; `?fen=` URL fallback keeps the old `judgeReplay`
    "beat your result" path. `replayCore.judgeVsTarget` + `TARGET_HEADLINES` added.
  - Open q #2 effectively settled (browser bands, no server engine). Not done:
    per-move sweep to find the exact move within a multi-move slip, finer
    archetypes, rating context.
- **Phase 2 — finer archetypes + rating context** (weeks). Lucena/Philidor/etc.
  detection, "how you compare to your rating" context. (The move-that-lost-it is
  now covered by the browser blunder sweep above.)

## Open questions to decide before Phase 1

1. Endgame-boundary definition — pick one, write it down, use it everywhere.
2. "Winning / drawn" thresholds and whether tablebase is required for the
   "should have won" claim.
3. Engine location + budget for Phase 1 (browser shallow vs server).
4. Storage: synthetic `skill_attempts` rows vs a dedicated `imported_endgames`
   table.
5. Surface: new `/diagnosis` page vs a section on `/profile`.
6. Privacy / ToS: we'd be storing an analysis of someone's game history.
   Lichess and Chess.com ToS both allow public-game use; confirm, and decide
   retention + "unlink deletes it."
7. Chess.com parity: worth supporting at launch, or Lichess-first given the
   cleaner API and the new-games snapshot?
8. Sample-size gate per category before we show a number (mirror the
   `MIN_ATTEMPTS = 8` rule already in the GET endpoint).
