# Queen and Pawn vs Queen (win lines) — proposed line list

Generated 2026-09-20T22:32:38.425Z. Searched 474 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | c5 pawn, queens a5/a7 (win) | `2k5/q7/8/Q1P5/8/8/1K6/8 w - - 0 1` | win | — | Q,K,Q,K | file |
| 2 | c5 pawn, queens e5/e7 (win) | `2k5/4q3/8/2P1Q3/8/8/1K6/8 w - - 0 1` | win | — | Q,K,P,K | file |
| 3 | d5 pawn, queens b5/f7 (win) | `3k4/5q2/8/1Q1P4/K7/8/8/8 w - - 0 1` | win | — | Q,K,Q,K | rank, rank, rank, rank, file |
| 4 | d5 pawn, queens f5/f7 (win) | `4k3/5q2/8/3P1Q2/K7/8/8/8 w - - 0 1` | win | — | Q,K,Q,K | rank, rank, file |
| 5 | d5 pawn, queens d3/d2 (win) | `3k4/8/8/3P4/K7/3Q4/3q4/8 w - - 0 1` | win | — | Q,K,K,K | rank |
| 6 | d5 pawn, queens d3/d2 (win) | `2k5/8/8/3P4/K7/3Q4/3q4/8 w - - 0 1` | win | — | Q,K,Q,K | rank |
| 7 | d5 pawn, queens c4/f7 (win) | `4k3/5q2/8/3P4/K1Q5/8/8/8 w - - 0 1` | win | — | Q,K,Q,K | rank, rank, file, other |
| 8 | e5 pawn, queens g5/g7 (win) | `4k3/6q1/8/4P1Q1/1K6/8/8/8 w - - 0 1` | win | — | Q,K,K,K | file |
| 9 | e5 pawn, queens g5/g7 (win) | `5k2/6q1/8/4P1Q1/1K6/8/8/8 w - - 0 1` | win | — | Q,K,K,K | other |
| 10 | e5 pawn, queens e3/e2 (win) | `4k3/8/8/4P3/1K6/4Q3/4q3/8 w - - 0 1` | win | — | Q,K,Q,K | other |

## Rejected candidates

| Reason | Count |
|---|---|
| not a win for White (category=draw) | 336 |
| terminal or check at the start | 96 |
| tablebase lookup failed | 17 |
| duplicate of "..." (same signature: Q,K,Q,K|file|cap:true) | 13 |
| duplicate of "..." (same signature: Q,K,P,K|file|cap:true) | 1 |
| duplicate of "..." (same signature: Q,K,Q,K|rank,rank,rank,rank|cap:false) | 1 |
