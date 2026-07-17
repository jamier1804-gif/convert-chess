# Coach explanation eval harness

## Why this exists

The coach is a chain of components — engine pipeline, tactical/positional
detectors, MultiPV themes, knowledge providers (tablebase/opening), question
router, follow-up workflows, full-game review, template narrator, and the
anti-hallucination validators. A change in any link can silently degrade the
*chess quality* of an explanation without breaking a unit test. The harness
makes explanation quality measurable: golden positions with pinned expectations
run through the **real** deterministic stack on every test run.

The one thing that is faked is the *search*: a scripted engine returns pinned
MultiPV lines per position, so results never depend on Stockfish depth or
version. PVs are replayed on real boards, so detectors still operate on legal
positions — we test our analysis logic, not Stockfish.

## Where things live

| Piece | Path |
| --- | --- |
| Runner + scripted engine + scoring | `chess-coach/app/analysis/eval_harness.py` |
| Golden position/game dataset | `chess-coach/tests/fixtures/golden_positions.json` |
| Router benchmark | `chess-coach/tests/fixtures/router_benchmark.json` |
| Narrator validator benchmark | `chess-coach/tests/fixtures/narrator_validation.json` |
| Pytest wrapper (runs in normal suite) | `chess-coach/tests/test_eval_harness.py` |
| Frontend golden normalization evals | `src/lib/review/goldenReports.test.ts` |
| Optional real-Stockfish evals (slow) | `chess-coach/evals/` |

## Running

```bash
# Fast deterministic evals (also part of the normal backend suite):
npm run coach-eval                       # summary: PASS/FAIL + reason per case
npm run coach-eval -- allows_mate_001    # one case by id
cd chess-coach && .venv/bin/python -m pytest tests/test_eval_harness.py

# Optional slow evals against real Stockfish (needs the binary):
npm run coach-eval:engine
```

The CLI prints one line per case with a 0–1 score (passed checks / total
checks) and, for failures, the expected-vs-actual reason. Exit code = number of
failed cases, so it can gate CI.

## Case anatomy

```json
{
  "id": "allows_d4_pawn_break_001",
  "category": "positional",
  "workflow": "move_explanation",          // or "question" | "game_review"
  "setup_moves": ["e4", "e6", "d3", "d5", "Nd2", "c5"],  // or "fen"
  "move": "g3",                             // move under test (move_explanation)
  "engine_script": {
    "": [{"pv": ["c3"], "cp": 30}],        // lines for the start position
    "g3": [{"pv": ["d4"], "cp": 60}, ...], // lines after 1...g3 was played
    "c3": [{"pv": ["Nf6"], "cp": 20}]      // lines after the best move
  },
  "expected": { ... }
}
```

- **`setup_moves` over raw FENs** where possible: SAN from the start position is
  readable and guaranteed legal.
- **`engine_script` keys are SAN paths** from the case's start position (`""` =
  the start position itself). Unscripted positions get a bland ~+0.30 fallback,
  so script only the positions your expectations depend on. Scores are
  side-to-move POV centipawns (`cp`) or `mate`.
- **`question` workflow extras**: `question`, `game_context` (e.g.
  `pgnHistory` for opening cases), `previous_move` (builds a
  previous_analysis_report first), `providers` (`{"tablebase": {"wdl": 2,
  "dtz": 8}}` injects a scripted Syzygy; omit to exercise the
  Stockfish-only fallback).
- **`game_review` workflow extras**: `pgn`, optional `fen` (custom start),
  `options` (e.g. `max_analyzed_plies` for partial-review cases).

### Supported expectations

`question_type` / `question_type_any_of`, `classification` /
`classification_any_of`, `cause_type` / `cause_type_any_of`,
`must_mention` / `must_not_mention` (case-insensitive substrings on the prose),
`confidence_min` / `confidence_max`, `field_exists` / `field_absent` /
`field_equals` (dot-paths, e.g. `report.knowledge.tablebase_candidate`),
`no_unsupported_claims` (runs the real anti-hallucination validator on the
prose), and for game reviews: `critical_moment_count_min/max`,
`must_include_move_numbers`, `theme_any_of`, `summary_must_mention/must_not_mention`.

## Good vs bad expectations

- **Bad:** `"must_not_mention": ["mate"]` — substring matching means the word
  *material* contains `mate` and the case fails on honest prose. Use a phrase:
  `"forced mate"`.
- **Bad:** pinning `"classification": "mistake"` when the scripted loss sits
  near a threshold boundary. Use `classification_any_of` unless the script
  makes the band unambiguous (e.g. mate scores).
- **Good:** assert the *idea*, not the sentence: `must_mention: ["d4"]` rather
  than the full template wording, so template copy can evolve.
- **Good:** always add `no_unsupported_claims: true` — it re-runs the shipping
  validator against the case's own report, which has caught template wording
  that failed our own guardrails (e.g. an evidence string containing the bare
  word "mate").

## What is mocked vs real

Real: pipeline, detectors, positional validation, router, workflows, knowledge
provider logic, game review staging, template narrator, validators, frontend
normalizers. Mocked: engine search (scripted lines), Syzygy probing (scripted
WDL/DTZ), the LLM (template/deterministic narration only — LLM polish is a
rewrite layer and is validated separately in `test_narration.py`).

## Adding a case

1. Pick the smallest position that exhibits the idea; prefer `setup_moves`.
2. Script only the positions the expectation needs; give the played move a
   clear eval swing (or mate) so classification is stable.
3. Run `npm run coach-eval -- your_case_id` and read the actual
   cause/classification/prose in the failure diff; tighten expectations to the
   idea, not the wording.
4. The pytest wrapper picks new cases up automatically (parametrized by id).
