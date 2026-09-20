# Queen vs Pawn on the 7th (draw lines) — proposed line list

Generated 2026-09-20T22:16:07.200Z. Searched 41 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | a2 pawn, defending king a1, White king a7, queen d5 (draw for White) | `8/K7/8/3Q4/8/8/p7/k7 w - - 0 1` | draw | — | K,K,Q,K | file, file, file |
| 2 | a2 pawn, defending king a1, White king a7, queen e4 (draw for White) | `8/K7/8/8/4Q3/8/p7/k7 w - - 0 1` | draw | — | K,K,Q,K | file, rank, rank |
| 3 | a2 pawn, defending king a1, White king a7, queen g4 (draw for White) | `8/K7/8/8/6Q1/8/p7/k7 w - - 0 1` | draw | — | K,K,Q,K | rank, rank, rank, rank |
| 4 | a2 pawn, defending king a1, White king a7, queen h5 (draw for White) | `8/K7/8/7Q/8/8/p7/k7 w - - 0 1` | draw | — | K,K,Q,K | other, other, rank, file |
| 5 | a2 pawn, defending king a1, White king a8, queen e4 (draw for White) | `K7/8/8/8/4Q3/8/p7/k7 w - - 0 1` | draw | — | Q,K,Q,K | other, file, other |
| 6 | a2 pawn, defending king a1, White king a8, queen g4 (draw for White) | `K7/8/8/8/6Q1/8/p7/k7 w - - 0 1` | draw | — | K,K,Q,K | rank, other, other |
| 7 | a2 pawn, defending king a1, White king a8, queen h5 (draw for White) | `K7/8/8/7Q/8/8/p7/k7 w - - 0 1` | draw | — | Q,K,Q,K | rank, rank, rank, rank, rank |
| 8 | a2 pawn, defending king a1, White king b7, queen d5 (draw for White) | `8/1K6/8/3Q4/8/8/p7/k7 w - - 0 1` | draw | — | K,K,Q,K | rank, rank, other, rank |

## Rejected candidates

| Reason | Count |
|---|---|
| not a draw for White (category=win) | 24 |
| probe failed: Invalid FEN: missing black king | 8 |
| duplicate of "..." (same signature: K,K,Q,K|rank,rank,rank,rank|cap:false) | 1 |
