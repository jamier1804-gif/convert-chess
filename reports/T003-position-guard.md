# T003 report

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
