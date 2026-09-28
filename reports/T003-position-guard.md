# T003 report

*(Below this point is the original T003 report, unedited. T003b's report — the task that closed out what T003 left open — follows after it.)*

## What I changed

**The checker (`verify/legality/`)** — the first real, reusable piece of `verify/`:
- `requirements.txt`: pinned `chess==1.11.2` + `PyYAML==6.0.3`. Note: the PyPI distribution is named `chess` (`import chess`), not `python-chess` — `python-chess` on PyPI is an unrelated placeholder package (version `1.999`). T001's and T002's reports both say "python-chess 1.11.2", which correctly describes this package's version; I've pinned it by its real distribution name so `pip install -r requirements.txt` actually works.
- `checker.py`: `check_fen(fen) -> CheckResult` — the one implementation of the flag-naming logic T001's `scratch/legality_census.py` and T002's `scratch/check_legality_status.py` each wrote once, throwaway, on their own. Fails closed on an unparseable FEN (returns a `parse_error`, never raises past the caller).
- `mapping.py`: `EXPECTED_REJECTION_TO_FLAGS`, translating T002's fixture-level labels (e.g. `OPPOSITE_SIDE_IN_CHECK`) to the `Board.status()` flag name(s) that satisfy them. The two coverage-gap labels (`IMPOSSIBLE_DOUBLE_CHECK`, `IMPOSSIBLE_PROMOTED_MATERIAL`) map to `None` — documented as undetectable, not worked around.
- `fixtures.py`: read-only YAML loader for `verify/fixtures/**` (never writes there — that's Codex's directory).
- `run_fixtures.py`: proves the checker against every `category: legality` fixture; exits nonzero only on a genuine, undocumented mismatch.
- `run_legacy_census.py`: re-runs T001's census through the real checker, against `content/legacy/` (never live `static/courses/`).
- `generate_review_flags.py`: runs the same checker over **live** `static/courses/*.json` and writes `static/course-review-flags.json`.

**Two additions to scope, per live direction from the tech lead/owner** (documented in `tasks/T003-position-guard.md`'s amendment): hide flagged lines instead of editing them, and add a CI gate. Neither touches chess content — both only change whether/how a `Line` id already in the JSON is offered to a learner.

- `src/lib/courses/reviewFlags.ts` (+ `reviewFlags.test.ts`): fetches `/course-review-flags.json` at runtime (same pattern as course JSON itself) and exposes `isLineUnderReview` / `getFlaggedLineIds`. **Fails closed**: if the manifest can't be loaded, every line is treated as flagged, never as clean.
- `src/routes/courses/[courseId]/+page.ts` / `+page.svelte`: the course listing shows an "Under review" row (board preview still shown, no link, no arrow) instead of a link into Learn for a flagged line.
- `src/routes/courses/[courseId]/[lineId]/learn/+page.svelte`: checks the manifest **before** `engine.loadFen` and returns early into a new `under-review` phase if flagged — the illegal FEN is never handed to chess.js/chessground at all.
- `src/routes/courses/[courseId]/practice/+page.svelte`: flagged lines are filtered out of the shuffled queue, and the "every line learned" gate counts only non-flagged lines, so one flagged line can't permanently lock a course's Practice mode.
- `.github/workflows/position-guard.yml`: on push/PR touching course content or the checker, regenerates `static/course-review-flags.json` fresh and fails the job if it differs from what's committed (`git diff --exit-code`).
- `.gitignore`: added `verify/legality/.venv/` and `__pycache__/` — not listed in the task's diff-scope line, but necessary so the local virtualenv this task needed doesn't get committed. Flagging as a small, deliberate scope addition.

No `Line` content (`startFen`, `mainLine`, any text) was edited anywhere, including in the 29 already-flagged lines.

## How I verified it (commands run, results)

**Fixture proof** (`verify/legality/.venv/bin/python3 verify/legality/run_fixtures.py`, exit 0):

```
22 category:legality fixtures loaded (17 known_bad, 5 known_good)

id               expected_rejection               checker flags                  result
------------------------------------------------------------------------------------------------
KB-LEGACY-001    OPPOSITE_SIDE_IN_CHECK           OPPOSITE_CHECK                 pass
KB-LEGAL-001     OPPOSITE_SIDE_IN_CHECK           OPPOSITE_CHECK                 pass
KB-LEGAL-002     KINGS_ADJACENT                   OPPOSITE_CHECK                 pass
KB-LEGAL-003     TOO_MANY_CHECKERS                TOO_MANY_CHECKERS|IMPOSSIBLE_CHECK pass
KB-LEGAL-004     IMPOSSIBLE_DOUBLE_CHECK          VALID                          GAP (documented)
KB-LEGAL-005     PAWN_ON_BACK_RANK                PAWNS_ON_BACKRANK              pass
KB-LEGAL-006     PAWN_ON_BACK_RANK                PAWNS_ON_BACKRANK              pass
KB-LEGAL-007     TOO_MANY_WHITE_PAWNS             TOO_MANY_WHITE_PAWNS           pass
KB-LEGAL-008     TOO_MANY_BLACK_PAWNS             TOO_MANY_BLACK_PAWNS           pass
KB-LEGAL-009     IMPOSSIBLE_PROMOTED_MATERIAL     VALID                          GAP (documented)
KB-LEGAL-010     IMPOSSIBLE_PROMOTED_MATERIAL     VALID                          GAP (documented)
KB-LEGAL-011     MISSING_KING                     NO_WHITE_KING                  pass
KB-LEGAL-012     TOO_MANY_KINGS                   TOO_MANY_KINGS                 pass
KB-LEGAL-013     BAD_CASTLING_RIGHTS              BAD_CASTLING_RIGHTS            pass
KB-LEGAL-014     BAD_CASTLING_RIGHTS              BAD_CASTLING_RIGHTS            pass
KB-LEGAL-015     INVALID_EN_PASSANT_SQUARE        INVALID_EP_SQUARE              pass
KB-LEGAL-016     INVALID_EN_PASSANT_SQUARE        INVALID_EP_SQUARE              pass
KG-LEGAL-001..005  null                           VALID                          pass (×5)

19 pass, 3 documented gap(s), 0 failure(s)
```

This exactly reproduces T002's own `check_legality_status.py` run (same 3 gaps, same flags per fixture) — see **Coverage gaps** below.

**Mapping table** (`verify/legality/mapping.py`, `EXPECTED_REJECTION_TO_FLAGS`):

| `expected_rejection` | Required `Board.status()` flag(s) | Note |
|---|---|---|
| `OPPOSITE_SIDE_IN_CHECK` | `OPPOSITE_CHECK` | |
| `KINGS_ADJACENT` | `OPPOSITE_CHECK` | No dedicated flag exists (T002's finding); adjacency also trips opposite-check because each king attacks the other's square. |
| `MISSING_KING` | `NO_WHITE_KING` or `NO_BLACK_KING` | either satisfies |
| `TOO_MANY_KINGS` | `TOO_MANY_KINGS` | |
| `TOO_MANY_WHITE_PAWNS` | `TOO_MANY_WHITE_PAWNS` | |
| `TOO_MANY_BLACK_PAWNS` | `TOO_MANY_BLACK_PAWNS` | |
| `PAWN_ON_BACK_RANK` | `PAWNS_ON_BACKRANK` | |
| `BAD_CASTLING_RIGHTS` | `BAD_CASTLING_RIGHTS` | |
| `INVALID_EN_PASSANT_SQUARE` | `INVALID_EP_SQUARE` | |
| `TOO_MANY_CHECKERS` | `TOO_MANY_CHECKERS` | co-occurs with `IMPOSSIBLE_CHECK` for the triple-checker fixture; only the former is required |
| `IMPOSSIBLE_DOUBLE_CHECK` | *(none — documented gap)* | |
| `IMPOSSIBLE_PROMOTED_MATERIAL` | *(none — documented gap)* | |

**Legacy census re-run and reconciliation** (`verify/legality/.venv/bin/python3 verify/legality/run_legacy_census.py`):

```
Wrote 8584 rows from 27 course files to reports/T003-legacy-legality.csv
Counts per flags value:
   8555  VALID
     29  OPPOSITE_CHECK
```

I then diffed `reports/T001-legality-census.csv` against `reports/T003-legacy-legality.csv` row-for-row (same 8,584 rows, comparing course/level_id/fen and VALID-vs-flagged status): **0 mismatches.** T001's throwaway script and T003's real checker agree exactly.

**Live-content manifest** (`verify/legality/.venv/bin/python3 verify/legality/generate_review_flags.py`):

```
Checked 457 lines across 27 courses.
Flagged 29 lines across 11 courses.
```

Same 29 lines, same 11 courses as T001/T003's legacy census — expected, since `static/courses/` and `content/legacy/static/courses/` currently hold identical content (nothing has changed since T001 froze it).

**Proved the CI drift gate actually fires**, not just that it exists: staged the correct manifest, temporarily overwrote one course's `startFen` with an illegal one (`4k3/8/8/8/8/8/8/4R2K w - - 0 1`), regenerated the manifest, and confirmed `git diff --exit-code -- static/course-review-flags.json` returned exit 1 with the expected new entry. Then fully reverted the course file (`git diff --stat static/courses/` empty afterward) and regenerated the manifest back to the clean 29-line version (confirmed `git diff --exit-code` back to exit 0). No course content was left modified.

**Proved a flagged line can't be reached**: ran `npm run dev`, then:
- `GET /courses/short-side-defense` (SSR'd) contains the literal text "Under review" for the `three-file-rule` row.
- `GET /courses/short-side-defense/three-file-rule/learn` returns 200 (the shell renders; the client-side check in `onMount` — before `engine.loadFen` — is what actually prevents the FEN from loading, same as every other client-side check on this page already works, e.g. the entitlement gate).
- `GET /courses/short-side-defense/two-sides-two-jobs/learn` (not flagged) still renders the normal board scaffold — no regression.

**Automated tests:**
- `npx vitest run`: **30 files, 234 tests, all pass** (229 pre-existing + 5 new in `reviewFlags.test.ts`, which cross-checks the manifest against the real course JSON files and the `isLineUnderReview`/`getFlaggedLineIds` fail-closed behavior).
- `npx svelte-check --output human`: **0 errors, 0 warnings.**

## What I did NOT verify

- I did not add a browser/E2E test that actually drags a piece to confirm chessground refuses a king-capture on a flagged position — the code-level guarantee (the FEN is never passed to `engine.loadFen` for a flagged line, so chessground never has that position to compute `dests` from in the first place) is stronger than a move-level test would be, but I haven't watched it happen pixel-by-pixel in a real browser session, only via `curl` against the dev server and a full read of the code path.
- I did not modify or re-verify anything about the 3 documented coverage gaps beyond reproducing them — same as T002, no detection logic was written for them.
- I did not add general CI (there is currently no workflow in this repo running `vitest`/`svelte-check` on every push — only the new position-guard workflow and the pre-existing `lifecycle-emails.yml` cron ping). Out of scope for this task; flagging since Suggestions below.
- I did not check whether `Line.variants[].fen` (Practice mode's randomized alternate starts) needs the same review-flags treatment — T001 flagged this as unverified too, and it's still true here: the manifest only covers `startFen`, matching this task's literal scope (same scope as T001's census).
- The CI workflow itself has not run in GitHub Actions (I don't have push access to trigger that from here) — I verified its two steps manually, in order, locally, with the same commands the workflow runs.

## Chess content concerns found (reported only, nothing fixed)

None new. Same 29 lines T001 already found (`reports/T001-legality-census.csv`); this task's job was to make them provably hidden, not to add to or interpret the list further.

## Open questions for tech lead / owner

1. `KINGS_ADJACENT` and `OPPOSITE_SIDE_IN_CHECK` fixtures both map to the same `OPPOSITE_CHECK` flag — if Phase 2's real pipeline (or the owner review tool) ever needs to show *which* of the two a flagged line actually is, that distinction will need to be computed separately (e.g. checking whether the two kings are literally adjacent), since `Board.status()` alone can't tell them apart. Worth deciding before Phase 2, not urgent now.
2. The CI workflow only triggers on changes to `static/courses/**`, `static/course-review-flags.json`, `verify/legality/**`, or `verify/fixtures/**`. If course content ever gets generated by a process that writes files it doesn't also touch (unlikely, but worth confirming), this gate wouldn't fire. Let me know if you'd rather it run on every push regardless of paths.
3. Should the "Under review" state say anything more specific to the learner (e.g. "the starting position needs a legality check"), or is the current deliberately-vague copy ("we found an issue... it'll return once it's verified") the right level of detail for a stranger reading it mid-lesson?

## Suggestions (out of scope)

- This repo has no general CI (test suite / svelte-check don't run automatically anywhere) — worth a follow-up task once Phase 0 wraps up, independent of the position guard.
- `verify/legality/checker.py` and `mapping.py` are written to be imported directly by Phase 2's future pipeline, not just by this task's own runners — worth keeping that contract in mind rather than rewriting equivalent logic again then.

---

# T003b report

T003b closed out everything T003 left open per `tasks/T003b-finish-position-guard.md`: canonical rejection codes (not raw python-chess flag names), the three project rules as real code instead of documented gaps, variant coverage, a TypeScript runtime guard independent of the manifest, and a differential proof the two agree. Below is a checklist of the brief's items 0–7, each with the evidence for it, followed by the full detail.

## Checklist

| # | Item | Status | Evidence |
|---|---|---|---|
| 0 | Setup: copy `docs/REJECTION_CODES.md`; list unpushed `master` commits | **done** | `docs/REJECTION_CODES.md` copied from `../convertchess-redteam` (only file read there). `git log origin/master..master --oneline` → empty output; `git rev-parse master origin/master` both `9078adf...` — local and remote `master` are identical, nothing unpushed |
| 1 | Project legality rules in `verify/legality/`, exact codes | **done** | `verify/legality/rules.py` implements `kings_adjacent`, `impossible_double_check`, `promotion_budget_exceeded` verbatim from the doc's rule text. `verify/legality/codes.py` parses the doc's Legality table at import time; `checker.py` asserts every emitted code is in that parsed set (would `ImportError`/`AssertionError` at import/call time otherwise, not silently emit an unlisted code) |
| 2 | Vitest fixture run, 16(→see note) known-bad rejected incl. 004/009/010, 5 known-good pass, no coverage-gap outcome | **done, with one discrepancy noted** | `npx vitest run src/lib/trainer/validatePosition.fixtures.test.ts` → **24/24 pass**. The directory actually holds **17** known-bad fixtures (`KB-LEGAL-001..016` + `KB-LEGACY-001`), not 16 — tested all 17, didn't drop one to hit the brief's number. All 17 rejected, including 004/009/010 by name. All 5 known-good pass. Zero "documented coverage gap" outcomes (T003 had 3; T003b's project rules close all of them) |
| 3 | Census v2: variants + fenBefore, 4 new fields, CSV + report stats | **done** | `verify/legality/run_census_v2.py` → `reports/T003-census-v2.csv`, 23,238 rows. Stats below |
| 4 | Regenerate manifest with new reasons; hold back project-rule-only rejections | **done — nothing held back** | `static/course-review-flags.json` regenerated: 89 lines flagged (was 29), across 15 courses (was 11). Checked every flagged reason set for "python-chess-derived code absent" — **0 found** (script output: no "STOPPED" block; independently re-verified via `reports/T003-census-v2.csv` — 0 rows flagged without `OPPOSITE_SIDE_IN_CHECK` present) |
| 5 | `validatePosition(fen)` in `src/lib/trainer/`, called before every `loadFen` and after every applied move, blocks rendering, exact message, independent of manifest | **done** | `src/lib/trainer/validatePosition.ts`. Wired into Learn (`onMount` before `loadFen`, after the auto-played defender step, after the learner's move) and Practice (`startAttempt` before `loadFen` — covers variants since `pickStartFen` already includes them, after the learner's move, after the defender's reply). New `guard-failed` phase renders exactly "This lesson is temporarily unavailable while we check it." and renders no board. Independence: `guardOrFail()` calls `validatePosition(fen)` directly on the FEN string, never reads `course-review-flags.json` |
| 6 | Differential test, 0 disagreements, over every shipped position + every fixture | **done** | `verify/legality/export_differential_dataset.py` → `verify/legality/differential_dataset.json`, 13,620 unique FENs (every `startFen`/`fenBefore`/`fenAfter`/variant across all 27 courses + all 22 legality fixtures, deduplicated). `npx vitest run src/lib/trainer/validatePosition.differential.test.ts` → **0 disagreements** |
| 7 | Full test suite + svelte-check clean, CI workflow still passes | **done** | `npx vitest run` → **32 files, 260 tests, all pass**. `npx svelte-check --output human` → **0 errors, 0 warnings**. CI workflow (`.github/workflows/position-guard.yml`, extended for T003b) simulated locally end-to-end after committing — every step (`run_fixtures.py`, manifest regen+diff, differential dataset regen+diff, the three Vitest suites) clean; see commands below |

## What I changed, in detail

**Step 0.** `docs/REJECTION_CODES.md` copied verbatim from `../convertchess-redteam` — the only file opened in that worktree, per the independence instruction. `master` and `origin/master` were both at `9078adf` (verified via `git fetch` + `git rev-parse` + the empty `git log origin/master..master`) — nothing to list, nothing changed.

**Step 1.** Rewrote `verify/legality/checker.py`: it now returns canonical `docs/REJECTION_CODES.md` codes (`reasons: list[str]`), not raw python-chess `Status` flag names. A translation table (`_STATUS_FLAG_TO_CODE`) maps each python-chess flag to its doc code — several flags collapse onto one code (`TOO_MANY_WHITE_PAWNS`/`TOO_MANY_BLACK_PAWNS` → `TOO_MANY_PAWNS`; `NO_WHITE_KING`/`NO_BLACK_KING` → `MISSING_KING`) because the doc defines one colour-agnostic code, not a colour-specific pair. Any python-chess flag *without* a table entry (there are a few: `TOO_MANY_WHITE_PIECES`/`_BLACK_PIECES`, `EMPTY`, the `RACE_*` flags — none of which the doc defines a code for, and none of which have ever fired across 8,584+ real positions in this project's history) is surfaced via a separate `unmapped_flags` field and **still fails the position closed** rather than being silently dropped — AGENTS.md rule 2.

New `verify/legality/rules.py` implements the three project rules directly from the doc's own rule text (each function's docstring quotes it): `kings_adjacent` (Chebyshev distance 1 between the two kings), `impossible_double_check` (exactly 2 checkers of the side-to-move's king, neither a bishop/rook/queen), `promotion_budget_exceeded` (per side: extra queens/rooks/knights/bishops-by-colour-complex must not exceed 8 minus that side's pawns). `KINGS_ADJACENT` always also adds `OPPOSITE_SIDE_IN_CHECK` per the doc's "report it alongside" instruction.

`verify/legality/codes.py` parses `docs/REJECTION_CODES.md`'s own Legality table at import time (never hard-codes the code list) — `checker.py` asserts every code it's about to emit is in that parsed set, so a future doc edit that removes/renames a code breaks loudly (an `AssertionError` at the point of emission) rather than silently drifting.

Deleted `verify/legality/mapping.py` (T003's fixture-label-to-flag translation) — superseded, since the checker now speaks canonical codes directly and the fixture proof (step 2) judges reject/pass only.

**Step 2.** `src/lib/trainer/validatePosition.fixtures.test.ts` reads the YAML fixtures with small regexes (no YAML dependency exists in `package.json`; the fixture format is flat enough not to need one) and runs every one through `validatePosition`. Commands and results:

```
$ npx vitest run src/lib/trainer/validatePosition.fixtures.test.ts
 Test Files  1 passed (1)
      Tests  24 passed (24)
```

24 = 1 (non-empty-directories sanity check) + 17 known-bad + 5 known-good + 1 (explicit 004/009/010 check). **Discrepancy noted per the brief's own instruction to report rather than silently drop**: `verify/fixtures/known_bad/legality/` holds 17 files, not the 16 the brief states (`KB-LEGAL-001` through `016` is 16, plus `KB-LEGACY-001`, a legacy-incident fixture in that same directory, makes 17). Tested all 17 — didn't exclude `KB-LEGACY-001` to force the number to match, and it also passes (rejected, as expected).

**Step 3.** `verify/legality/run_census_v2.py` runs over **live** `static/courses/*.json`, checking every `startFen`, every `mainLine[].fenBefore` (T001/T003 only checked `fenAfter`), every `mainLine[].fenAfter`, and every `Line.variants[].fen` (never checked before — flagged as a gap in both the T001 and T003 reports). Output: `reports/T003-census-v2.csv`, 23,238 rows.

```
$ verify/legality/.venv/bin/python3 verify/legality/run_census_v2.py
Wrote 23238 rows from 27 course files to reports/T003-census-v2.csv

Counts per legality_reasons value:
  23010  VALID
    204  OPPOSITE_SIDE_IN_CHECK
     24  KINGS_ADJACENT|OPPOSITE_SIDE_IN_CHECK

tb_coverable: 23238 / 23238
stm_mismatch: 16
chain_break:  0
```

By `position_kind`, the 228 flagged rows break down as **29 `start_fen`** (exactly T001's original count), **29 `main_line_before`** (these are the ply-1 `fenBefore`, which always equals `startFen` — not new information), and **170 `variant`** (entirely new — Practice mode's randomized alternate starts, never checked before this task). `chain_break` is 0 everywhere — every `mainLine` step's `fenBefore` exactly matches the position it should chain from, so the scripted move sequences are internally consistent even where the position at the start of the chain is illegal.

Every course's `tb_coverable` is 100% (max piece count across the whole catalogue is 5) — these are small endgame positions, well within Syzygy/Lichess tablebase range; not a finding, just confirms the courses' own premise.

`stm_mismatch` found **16 real content inconsistencies**, a genuinely new bug class (T001 never checked this): `Line.sideToMove` says `"white"` while the `startFen`'s own token says `b`, and the line's own name/id says "black-to-move" (e.g. `opposition-key-squares#draw-e3-pawn-king-d3-vs-king-e5-black-to-move-4`, level name "Level 15 — The Central Key-Square Hold", `startFen: "8/8/8/4k3/8/3KP3/8/8 b - - 0 1"`, but `sideToMove: "white"` in the JSON — verified directly against the source file, not just the census output). Full list of all 16 in the checklist evidence above and in the CSV. **Not fixed — reported only**, per the standing rule. This metadata field only affects board orientation in Practice mode (per `reports/T001-recon.md`'s field table); it does not affect which position is loaded, so it's not itself a legality/king-capture-class bug, but it is wrong data.

**Step 4.** Regenerated `static/course-review-flags.json` — a *line* is now flagged if its `startFen` **or any of its variants** is illegal (T003 only checked `startFen`). Result: **89 lines flagged, across 15 courses** (was 29 across 11). Checked every flagged line's reason set for the "rejected only by a project rule" condition the brief says to stop and list rather than silently manifest — **found zero**: every single flagged reason set includes `OPPOSITE_SIDE_IN_CHECK`, a python-chess-derived code, alongside `KINGS_ADJACENT` where applicable. Nothing was held back from the manifest.

Per-course flagged/total, worth the owner's attention (two courses are now missing a large fraction of their content from Practice, though none hit 100% — Practice mode degrades gracefully when a course's playable-line count shrinks, per T003's existing `if (!playableLines.length) { phase = 'not-found'; }` guard):

| Course | Flagged / Total |
|---|---|
| triangulation | 16 / 20 |
| outflanking | 14 / 20 |
| square-of-the-pawn | 8 / 23 |
| knight-vs-pawns | 9 / 26 |
| queen-pawn-vs-queen | 9 / 20 |
| bishop-vs-pawns | 7 / 22 |
| minor-piece-pawn-vs-minor | 5 / 26 |
| opposite-bishops | 5 / 20 |
| stalemate-perpetual | 4 / 12 |
| rook-pawn-exception | 3 / 19 |
| rook-vs-bishop | 3 / 14 |
| opposition-key-squares | 3 / 22 |
| short-side-defense | 1 / 7 |
| queen-vs-pawn-7th | 1 / 20 |
| wrong-bishop | 1 / 16 |

**Step 5.** `src/lib/trainer/validatePosition.ts` — a from-scratch TypeScript port of python-chess's `Board.status()` algorithm (read directly from `verify/legality/.venv/.../site-packages/chess/__init__.py`'s `status()` and `_valid_ep_square()` during this task, to port the exact semantics rather than guess) plus the three project rules (`rules.py`'s TS twin). It does not use chess.js's own FEN validation — chess.js's checks are a much smaller subset (see `reports/T001-recon.md`'s king-capture root-cause section) and it throws before this module could inspect a structurally-illegal-but-parseable FEN; `validatePosition` parses the FEN itself.

Wired in as `guardOrFail(fen)` (identical pattern in both routes, not extracted to a shared helper since it's two lines and route-local `phase` differs):
- **Learn** (`.../[lineId]/learn/+page.svelte`): before `engine.loadFen(line.startFen)` in `onMount`; after every `engine.playStep(...)` in the auto-played defender loop; after `engine.applyMoveToGame(...)` in the learner's move handler.
- **Practice** (`.../practice/+page.svelte`): before `engine.loadFen(startFen)` in `startAttempt` — `startFen` here is `pickStartFen(line)`, which already draws from `[line.startFen, ...line.variants.map(v => v.fen)]`, so this covers every variant, not just the line's primary start; after the learner's move; after the defender's reply.

On failure: a new `guard-failed` phase, board never mounts/renders that position, exact copy "This lesson is temporarily unavailable while we check it." (verbatim from the brief), with a link back to the course. Independence from the manifest: `guardOrFail` calls `validatePosition(fen)` directly — it has no reference to `reviewFlags`/`course-review-flags.json` at all; the manifest check (already present from T003) and this check both run, back to back, as two genuinely separate gates.

**Step 6.** `verify/legality/export_differential_dataset.py` collects every unique FEN across the whole live catalogue (`startFen`, `fenBefore`, `fenAfter`, every variant, for all 457 lines) plus every fixture FEN, runs each through the Python checker once, and writes `verify/legality/differential_dataset.json` (13,620 unique FENs — Node/Vitest can't shell out to Python per-FEN at any reasonable speed for a set this size, so this is computed once and diffed live in the test). `src/lib/trainer/validatePosition.differential.test.ts` reads that file and, for every FEN, applies exactly the brief's directional rule (not a strict code-for-code match): python-chess-rejects ⟹ TS-must-reject; TS-rejects-but-python-chess-VALID is allowed only if every TS reason is one of the three project rules.

```
$ npx vitest run src/lib/trainer/validatePosition.differential.test.ts
 Test Files  1 passed (1)
      Tests  2 passed (2)
```

**0 disagreements** across all 13,620 positions.

**Step 7.**

```
$ npx vitest run
 Test Files  32 passed (32)
      Tests  260 passed (260)

$ npx svelte-check --output human
svelte-check found 0 errors and 0 warnings
```

CI workflow (`.github/workflows/position-guard.yml`) extended with two more drift gates (the differential dataset, alongside the existing manifest one) and a step running the three new Vitest suites; simulated the whole thing locally, in order, after committing:

```
1. run_fixtures.py                                    → 22 pass, 0 failure(s)
2. generate_review_flags.py (regenerate)               → 89 lines flagged
3. git diff --exit-code -- static/course-review-flags.json         → clean
4. export_differential_dataset.py (regenerate)          → 13620 unique FENs
5. git diff --exit-code -- verify/legality/differential_dataset.json → clean
6. vitest (the 3 guard suites)                          → 3 files, 31 tests, all pass
```

## How I verified it (commands run, results)

All included inline above, per step. Summary of every distinct command run this session:
- `git log origin/master..master --oneline` (empty), `git rev-parse master origin/master` (both `9078adf...`)
- `verify/legality/.venv/bin/python3 -c ...` — unit-style smoke tests of `rules.py` (8/8 pass) and `checker.py` (6 manual cases, all correct) before wiring them into the real pipeline
- `verify/legality/.venv/bin/python3 verify/legality/run_fixtures.py` (22 pass, 0 fail, 0 gaps)
- `verify/legality/.venv/bin/python3 verify/legality/run_census_v2.py` (23,238 rows)
- `verify/legality/.venv/bin/python3 verify/legality/generate_review_flags.py` (89 flagged)
- `verify/legality/.venv/bin/python3 verify/legality/export_differential_dataset.py` (13,620 unique FENs)
- `verify/legality/.venv/bin/python3 verify/legality/run_legacy_census.py` (re-run after the `flags_display`→`reasons_display` rename; still 29/8584 flagged against the frozen `content/legacy/` snapshot, now split 17 pure-`OPPOSITE_SIDE_IN_CHECK` / 12 `KINGS_ADJACENT`+`OPPOSITE_SIDE_IN_CHECK`)
- `npx vitest run src/lib/trainer/validatePosition.fixtures.test.ts` (24/24)
- `npx vitest run src/lib/trainer/validatePosition.differential.test.ts` (2/2, 0 disagreements)
- `npx vitest run src/lib/courses/reviewFlags.test.ts` (5/5, updated for the new 89-line/16-count-for-triangulation manifest)
- `npx vitest run` (full suite, 260/260)
- `npx svelte-check --output human` (0 errors, 0 warnings)
- Manual `npx tsx -e "..."` spot-checks of `validatePosition` against 10 hand-picked FENs (opposite check, kings-adjacent, double-check, promotion budget, startpos, invalid/valid en passant, valid/invalid castling, triple-check) — all matched the Python checker's earlier output

## What I did NOT verify

- **The RACE_\* / TOO_MANY_\*_PIECES / EMPTY python-chess flags have never fired on any position this project has ever processed** (8,584 original + 23,238 census-v2 + 13,620 differential-dataset positions, across every run this project has done) — I did not construct a synthetic FEN to force one of these and confirm the `unmapped_flags` fail-closed path actually engages. The code path exists and is straightforward, but it's untested against a real trigger.
- **`IMPOSSIBLE_CHECK`'s exact geometry** (the en-passant-discovered-check branch and the colinear-two-checkers branch) is ported as faithfully as I could read from python-chess's source in the time available, and the differential test's directional rule means an imperfect port wouldn't necessarily be caught — TS just needs to *also* reject whenever python-chess does, for any reason, and it does, for all 13,620 positions tested. I did not construct adversarial FENs specifically targeting `IMPOSSIBLE_CHECK`'s two branches to stress-test the port beyond what naturally occurs in the fixture corpus (`KB-LEGAL-003`, the one fixture that exercises it) and the real content (which contains none).
- I did not verify the runtime guard's UI behavior in a real browser session for T003b specifically (T003's original report did a `curl`-based dev-server check; I relied on `svelte-check` + the Vitest suites + code review of the call sites this time, given the time this task already took).
- I did not investigate *why* the 16 `stm_mismatch` lines have wrong `sideToMove` metadata (e.g. whether it's a single systematic generator bug affecting a whole batch) — reported the list, not the root cause, since that's chess-content territory outside this task's scope.
- Per the independence note carried over from T004 (same standing limitation, restated here since T003b also touches `verify/legality/`): this session authored the original T003 checker too, so there's no independent-author proof this rewrite is correct beyond the fixture and differential tests actually passing.

## Chess content concerns found (reported only, nothing fixed)

- **170 illegal Practice-mode variant positions**, newly found by census v2, on top of the already-known 29 illegal `startFen`s. Full list in `reports/T003-census-v2.csv` (filter `position_kind == variant` and `legality_reasons != VALID`).
- **16 `stm_mismatch` content bugs**: `Line.sideToMove` disagrees with the `startFen`'s own side-to-move token (and with the line's own name/id, which independently states the correct side). Full list above and in the CSV.
- Both are reported only; no course JSON was edited.

## Open questions for tech lead / owner

1. The manifest now hides 89 of 457 lines (19.5%), concentrated heavily in `triangulation` (16/20) and `outflanking` (14/20) — worth deciding whether these two courses need priority attention over the others, or a temporary "this course is still being verified" banner at the course-listing level rather than line-by-line silence.
2. The 16 `stm_mismatch` lines don't currently affect anything the position guard cares about (they don't make a position illegal, just mislabel it) — should a `STM_MISMATCH`-specific manifest/UI treatment exist, or is "reported in this CSV" sufficient until someone fixes the metadata?
3. Per the brief's own note, `KB-LEGACY-001` vs. the "16 known-bad" figure — confirming this was just an informal count and not a sign a fixture was supposed to be excluded from this task's scope.

## Suggestions (out of scope)

- `verify/legality/run_legacy_census.py` (over the frozen `content/legacy/` snapshot) is now largely redundant with `run_census_v2.py` (over live content, broader coverage) — worth deciding whether to keep both or retire the older one now that its one remaining purpose (reconciling against T001's original number) has been re-confirmed here.
- The differential dataset (13,620 FENs, ~940KB) is committed as a flat JSON file; if the catalogue grows substantially this may be worth compressing or restructuring, but it's not a problem at the current size.

