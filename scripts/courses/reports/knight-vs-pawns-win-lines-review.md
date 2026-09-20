# Knight vs Pawns (win lines) — proposed line list

Generated 2026-09-20T21:59:51.025Z. Searched 4000 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | Black a3 pawn, White knight on a4 (win for White) | `8/8/8/8/N7/p1K5/k7/8 w - - 0 1` | win | — | K,K,N,K | other |
| 2 | Black a3 pawn, White knight on b1 (win for White) | `8/8/8/8/8/p1K5/k7/1N6 w - - 0 1` | win | — | K,K,N,K | — |
| 3 | Black a3 pawn, White knight on b3 (win for White) | `8/8/8/8/8/pNK5/k7/8 w - - 0 1` | win | — | N,K,K,K | — |
| 4 | Black a3 pawn, White knight on d3 (win for White) | `8/8/8/8/8/p1KN4/k7/8 w - - 0 1` | win | — | K,K,N,P | other |

## Rejected candidates

| Reason | Count |
|---|---|
| terminal or check at the start | 2345 |
| not a win for White (category=draw) | 1499 |
| not a win for White (category=loss) | 76 |
| tablebase lookup failed | 65 |
| probe produced too few moves to judge distinctness | 5 |
| duplicate of "..." (same signature: K,K,N,K|other|cap:false) | 5 |
| duplicate of "..." (same signature: K,K,N,K||cap:false) | 1 |
