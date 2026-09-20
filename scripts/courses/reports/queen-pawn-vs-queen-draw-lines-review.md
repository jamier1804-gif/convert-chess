# Queen and Pawn vs Queen (draw lines) — proposed line list

Generated 2026-09-20T22:32:12.815Z. Searched 17 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | c5 pawn, queens a5/c7 (draw) | `2k5/2q5/8/Q1P5/8/8/1K6/8 w - - 0 1` | draw | — | Q,K,Q,K | rank, other, rank, file, rank |
| 2 | c5 pawn, queens a5/c7 (draw) | `1k6/2q5/8/Q1P5/8/8/1K6/8 w - - 0 1` | draw | — | Q,K,K,Q | file, file, other |
| 3 | c5 pawn, queens a5/c7 (draw) | `3k4/2q5/8/Q1P5/8/8/1K6/8 w - - 0 1` | draw | — | Q,K,K,K | other |
| 4 | c5 pawn, queens a5/c7 (draw) | `2k5/2q5/8/Q1P5/8/8/3K4/8 w - - 0 1` | draw | — | Q,K,K,K | file |
| 5 | c5 pawn, queens a5/c8 (draw) | `1kq5/8/8/Q1P5/8/8/1K6/8 w - - 0 1` | draw | — | Q,K,K,Q | file, file, file, rank |
| 6 | c5 pawn, queens a5/c8 (draw) | `2qk4/8/8/Q1P5/8/8/1K6/8 w - - 0 1` | draw | — | Q,Q,Q,K | rank, rank |
| 7 | c5 pawn, queens a5/c8 (draw) | `1kq5/8/8/Q1P5/8/8/3K4/8 w - - 0 1` | draw | — | Q,K,K,Q | file, rank, file |
| 8 | c5 pawn, queens a5/c8 (draw) | `2qk4/8/8/Q1P5/8/8/3K4/8 w - - 0 1` | draw | — | Q,Q,K,Q | rank, rank, other, file |
| 9 | c5 pawn, queens a5/a7 (draw) | `1k6/q7/8/Q1P5/8/8/3K4/8 w - - 0 1` | draw | — | Q,K,Q,K | rank, rank, file |
| 10 | c5 pawn, queens a5/e7 (draw) | `2k5/4q3/8/Q1P5/8/8/1K6/8 w - - 0 1` | draw | — | Q,K,Q,K | rank, rank, rank, rank, rank |

## Rejected candidates

| Reason | Count |
|---|---|
| duplicate of "..." (same signature: Q,K,K,K|other|cap:true) | 3 |
| not a draw for White (category=win) | 2 |
| tablebase lookup failed | 2 |
