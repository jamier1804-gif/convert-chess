# Evaluation harness

A small, deterministic quality gate: run the full pipeline
(parse → analyse → classify → evidence packet → coach → verifier) over sample
games with **known** mistakes and check that each expected property holds.

## Running

From the `chess-coach/` directory, with Stockfish available:

```bash
python -m evals.run                 # all cases
python -m evals.run hanging_queen   # one or more cases by name
```

- Requires Stockfish (`STOCKFISH_PATH` or on `PATH`). If it isn't found the run
  prints `SKIPPED` and exits 0.
- Exit code equals the number of **failed** cases (0 = all passed), so it can
  gate CI. It's also wrapped by `tests/test_evals.py` (skips without Stockfish).

## What each case checks

For the one known mistake in each game:

1. **mistake_detected** — the move is classified as something other than `ok`.
2. **classification_ok** — severity meets the case's floor (`min_classification`)
   and matches `expected_classification` when one is given.
3. **best_move_matches** — the engine's best move equals `expected_best_move`
   (only when that move is deterministic; otherwise skipped).
4. **no_illegal_moves** — the coach explanation mentions no move that isn't in
   the evidence packet (via the groundedness verifier).
5. **no_unsupported_mate** — the explanation makes no mate claim the packet
   doesn't support.
6. **includes_engine_line** — the explanation surfaces the engine's best line.

## Included sample games

| case                  | theme                          |
| --------------------- | ------------------------------ |
| `hanging_queen`       | hangs the queen                |
| `missed_mate_in_one`  | had mate in one, played else   |
| `allowed_mate_in_one` | walks into mate in one         |
| `bad_sacrifice`       | unsound piece sacrifice        |
| `endgame_blunder`     | drops a rook in an endgame     |

## Adding a new eval case

1. Open [`cases.py`](cases.py) and append an `EvalCase` to `CASES`:

   ```python
   EvalCase(
       name="my_case",                     # unique, short
       description="One-line what/why.",
       pgn="1. e4 e5 2. ...",              # or include [SetUp]/[FEN] headers
       move_number=7,                       # the move under test
       move_side="white",                   # side that made it
       played_san="Be2",                    # SAN (check/mate suffix optional)
       min_classification="blunder",        # severity floor
       expected_classification="allowed_mate",  # optional exact label
       expected_best_move="Qe2",            # optional, only if deterministic
       side="white",                        # which side(s) to analyse
       depth=14, multipv=3,                 # optional overrides
   )
   ```

2. Confirm the real classification/best move first (so expectations match
   reality rather than a guess):

   ```bash
   python -m evals.run my_case
   ```

3. Prefer **short** games (miniatures) or `[FEN]` start positions so analysis is
   fast. Leave `expected_best_move=None` when the best move can shift with depth.
   Endgame positions are fine even though Syzygy tablebases aren't wired in yet —
   they're evaluated purely by engine eval for now.
