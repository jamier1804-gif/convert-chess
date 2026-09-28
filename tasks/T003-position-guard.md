# T003: Position-legality guard v0

**Assignee:** Claude Code
**Branch:** `task/T003-position-guard`
**Depends on:** T001 (legacy freeze + legality census), T002 (fixture corpus)
**Read first:** `AGENTS.md`, `reports/T001-recon.md`, `reports/T002-known-bad.md`

## Goal

T001 found that nothing in this repository currently rejects an illegal chess position, and hand-counted 29 illegal starting positions in the live content using a throwaway script. T002 built a fixture corpus that pins down exactly which illegal shapes must be caught. This task turns that into the first real, reusable piece of `verify/`: a small position-legality checker, proven against T002's fixtures, then run once over the frozen legacy content so the owner has an authoritative list instead of a scratch script's output.

This is deliberately narrow. It is not Phase 1's full verification pipeline — no move-tree walking, no solution-set comparison, no concept or text checks. Just: given a FEN, is the position itself legal, and can we prove the checker is right using T002's known-bad/known-good fixtures.

**Amendment (owner/tech lead, live direction, same day):** two things are added to the scope below. Neither edits chess content — both only change whether/how a line is offered to a learner, which the ownership table already allows ("Website runtime: assigned per task"):

- Flagged lines are hidden behind an **"Under review"** label in the running app rather than being left playable. The interface must never load an illegal `startFen` into the board.
- A CI gate is added so a newly-introduced illegal position cannot ship un-flagged.

## Do

1. **Build the checker.** Add `verify/legality/` containing:
   - A pinned `requirements.txt` (`python-chess==1.11.2`, matching the version T001 and T002 both already used — record in your report if a different version is already vendored elsewhere and you had to reconcile it).
   - A function that takes a FEN and returns python-chess's `Board.status()` result, translated to a list of flag names (reuse the flag-name logic already written once in T001's `scratch/legality_census.py` and once more in T002's `scratch/check_legality_status.py` — this task is where that logic stops being copy-pasted between scratch scripts and becomes the one real implementation).
   - A **documented mapping table** from each fixture's `expected_rejection` value (T002's human-readable labels, e.g. `OPPOSITE_SIDE_IN_CHECK`) to the `Board.status()` flag name(s) that must be present for that fixture to count as correctly rejected (e.g. `OPPOSITE_CHECK`). Put this table in code, not just the report — Phase 2's real pipeline will need it too.
2. **Prove it against T002's fixtures.** Write a runner (in `verify/legality/`, not `scratch/` — this is the real check, meant to be run again and again) that:
   - Loads every fixture under `verify/fixtures/known_bad/legality/` and `verify/fixtures/known_bad/annotation/`, `.../legacy/`, wherever `category: legality` appears, plus everything under `verify/fixtures/known_good/legality/`.
   - For each known-bad fixture, asserts the checker's flags include whatever the mapping table says `expected_rejection` requires.
   - For each known-good fixture, asserts the checker returns no flags (`VALID`).
   - Reports pass/fail per fixture. **Do not edit a fixture to make it pass.** If the checker disagrees with a fixture, that is a finding, not a bug to silently route around.
   - T002's own report already lists three coverage gaps (double check no legal move could produce, promoted-piece count exceeding missing pawns, adjacent kings only reachable via the same flag as ordinary opposite-check). Confirm your runner reproduces the same three gaps against the same fixtures — do not attempt to write your own detection logic for these. Rule 1 in `AGENTS.md` is explicit: chess facts come from oracles, not your own reasoning. If python-chess's oracle doesn't cover a case, the checker's answer for it is `UNKNOWN`, not a hand-rolled guess, and `UNKNOWN` never counts as a pass.
3. **Run it over the frozen legacy content.** Using `content/legacy/static/courses/*.json` (the read-only freeze from T001 — do not read `static/courses/` directly for this step), check every `startFen` and every `mainLine[].fenAfter`, same scope as T001's census. Output `reports/T003-legacy-legality.csv` with columns `course, level_id, position_index, fen, flags`. This should reproduce T001's 8,584-row, 29-flagged result — if it doesn't match, that's the headline finding of your report, not something to reconcile quietly.
4. **Report.** Include: the fixture pass/fail table, the three (or more, if you find others) coverage gaps, confirmation the legacy re-run matches or a clear diff against T001's numbers, and the mapping table itself.
5. **Generate a live-content review-flags manifest.** Run the same checker (function from step 1, not a re-implementation) over the **live** `static/courses/*.json` (not `content/legacy/`, which is a frozen historical snapshot — the running app serves `static/`) and write `static/course-review-flags.json`: for every course, the list of `lineId`s whose `startFen` is not `VALID`. This file is generated, not hand-authored — never edit it directly; regenerate it.
6. **Gate the running app on that manifest — hide, don't edit.** A flagged line must never have its position loaded into the board or be offered as a Practice opponent. Concretely:
   - The course page (`src/routes/courses/[courseId]/+page.svelte`) shows an "Under review" state for a flagged line instead of a link into Learn.
   - The Learn route (`.../[lineId]/learn/+page.svelte`) checks the manifest before calling `engine.loadFen` and, if flagged, shows an "Under review" phase instead — it must not reach the code path that loads the FEN.
   - Practice mode (`.../practice/+page.svelte`) excludes flagged lines from its shuffled queue, and the "finish every line before Practice unlocks" gate counts only non-flagged lines, so one flagged line doesn't permanently lock a course's Practice mode.
   - This changes no `Line` content, only what the runtime does with a `Line` id it already has.
7. **CI gate.** Add a GitHub Actions workflow that regenerates `static/course-review-flags.json` from `static/courses/*.json` on every push/PR and fails the job if the regenerated file differs from what's committed (`git diff --exit-code`). This is what makes "no new illegal position can ship" actually true: a PR that introduces a newly-illegal position, or fixes one, must regenerate and commit the manifest, or CI fails with a message saying so.

## Do not

- Do not touch `content/legacy/` — still read-only, still frozen.
- Do not edit any `Line`'s `startFen`, `mainLine`, or any other chess-content field in `static/courses/*.json`, including the 29 already-flagged ones. Hide, never fix.
- Do not edit anything under `verify/fixtures/` — that's Codex's, per `AGENTS.md`'s ownership table, and T002's independence rule cuts both ways.
- Do not invent detection logic for the coverage gaps T002 found. An `UNKNOWN` or a documented gap is an acceptable answer; a hard-coded special case is not.
- Do not build any part of the move-tree/solution-set pipeline yet — that's Phase 2, after the owner gate.

## Acceptance criteria

- `verify/legality/` exists with a pinned `requirements.txt`, the checker, the expected-rejection mapping table, and the fixture-proving runner.
- The runner's fixture pass/fail results are in `reports/T003-position-guard.md`, using the standard report format, and every coverage gap is called out explicitly.
- `reports/T003-legacy-legality.csv` exists and its VALID/flagged counts are reconciled against `reports/T001-legality-census.csv` in the report (match confirmed, or the discrepancy explained).
- `static/course-review-flags.json` exists, is generated (not hand-edited), and its flagged-line count matches the report.
- No flagged line's `startFen` can be loaded through Learn or offered through Practice — state how you verified this (test and/or manual check).
- A CI workflow exists that fails on drift between the committed manifest and a fresh regeneration.
- `git diff master` shows changes only under `verify/legality/`, `reports/`, `static/course-review-flags.json`, the specific runtime files listed in step 6, `.github/workflows/`, and, if genuinely needed for a one-off check, `scratch/`. No `static/courses/*.json` content changes.
