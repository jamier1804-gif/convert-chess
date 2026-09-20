# Queen vs Pawn on the 7th (win lines) — proposed line list

Generated 2026-09-20T22:16:05.924Z. Searched 23 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | b2 pawn, defending king b1, White king b7, queen d5 (win for White) | `8/1K6/8/3Q4/8/8/1p6/1k6 w - - 0 1` | win | — | Q,K,Q,K | file, other |
| 2 | d2 pawn, defending king d1, White king d7, queen d5 (win for White) | `8/3K4/8/3Q4/8/8/3p4/3k4 w - - 0 1` | win | — | K,K,Q,K | file, rank |
| 3 | e2 pawn, defending king e1, White king e7, queen d5 (win for White) | `8/4K3/8/3Q4/8/8/4p3/4k3 w - - 0 1` | win | — | Q,K,Q,K | file, file |
| 4 | e2 pawn, defending king e1, White king e7, queen e4 (win for White) | `8/4K3/8/8/4Q3/8/4p3/4k3 w - - 0 1` | win | — | K,K,Q,K | file, other |
| 5 | b2 pawn, defending king b1, White king b7, queen g4 (win for White) | `8/1K6/8/8/6Q1/8/1p6/1k6 w - - 0 1` | win | — | Q,K,Q,K | file, file, file |
| 6 | e2 pawn, defending king e1, White king e7, queen g4 (win for White) | `8/4K3/8/8/6Q1/8/4p3/4k3 w - - 0 1` | win | — | Q,K,Q,K | other, rank |
| 7 | b2 pawn, defending king b1, White king b7, queen h5 (win for White) | `8/1K6/8/7Q/8/8/1p6/1k6 w - - 0 1` | win | — | Q,K,Q,K | other |
| 8 | e2 pawn, defending king e1, White king e7, queen h5 (win for White) | `8/4K3/8/7Q/8/8/4p3/4k3 w - - 0 1` | win | — | Q,K,Q,K | file, rank |
| 9 | b2 pawn, defending king b1, White king b8, queen d5 (win for White) | `1K6/8/8/3Q4/8/8/1p6/1k6 w - - 0 1` | win | — | K,K,Q,K | other, other, file, file |
| 10 | d2 pawn, defending king d1, White king d8, queen d5 (win for White) | `3K4/8/8/3Q4/8/8/3p4/3k4 w - - 0 1` | win | — | Q,K,Q,K | file |

## Rejected candidates

| Reason | Count |
|---|---|
| not a win for White (category=draw) | 9 |
| duplicate of "..." (same signature: Q,K,Q,K|file,file|cap:false) | 2 |
| probe produced too few moves to judge distinctness | 1 |
| duplicate of "..." (same signature: Q,K,Q,K|file,file,file|cap:false) | 1 |
