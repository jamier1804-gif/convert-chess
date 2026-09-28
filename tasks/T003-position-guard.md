# T003: Position-legality guard v0

**Assignee:** Claude Code
**Branch:** `task/T003-position-guard`
**Depends on:** T001 (legacy freeze + legality census), T002 (fixture corpus)
**Read first:** `AGENTS.md`, `reports/T001-recon.md`, `reports/T002-known-bad.md`

## Goal

T001 found that nothing in this repository currently rejects an illegal chess position, and hand-counted 29 illegal starting positions in the live content using a throwaway script. T002 built a fixture corpus that pins down exactly which illegal shapes must be caught. This task turns that into the first real, reusable piece of `verify/`: a small position-legality checker, proven against T002's fixtures, then run once over the frozen legacy content so the owner has an authoritative list instead of a scratch script's output.

This is deliberately narrow. It is not Phase 1's full verification pipeline — no move-tree walking, no solution-set comparison, no concept or text checks. Just: given a FEN, is the position itself legal, and can we prove the checker is right using T002's known-bad/known-good fixtures.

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

## Do not

- Do not touch `content/legacy/`, `static/courses/`, or any other app content.
- Do not fix, reclassify, or "improve" any of the 29 flagged legacy positions. Report only.
- Do not edit anything under `verify/fixtures/` — that's Codex's, per `AGENTS.md`'s ownership table, and T002's independence rule cuts both ways.
- Do not invent detection logic for the coverage gaps T002 found. An `UNKNOWN` or a documented gap is an acceptable answer; a hard-coded special case is not.
- Do not build any part of the move-tree/solution-set pipeline yet — that's Phase 2, after the owner gate.

## Acceptance criteria

- `verify/legality/` exists with a pinned `requirements.txt`, the checker, the expected-rejection mapping table, and the fixture-proving runner.
- The runner's fixture pass/fail results are in `reports/T003-position-guard.md`, using the standard report format, and every coverage gap is called out explicitly.
- `reports/T003-legacy-legality.csv` exists and its VALID/flagged counts are reconciled against `reports/T001-legality-census.csv` in the report (match confirmed, or the discrepancy explained).
- `git diff master` shows changes only under `verify/legality/`, `reports/` and, if genuinely needed for a one-off check, `scratch/`.
