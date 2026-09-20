# Knight vs Pawns (draw lines) — proposed line list

Generated 2026-09-20T21:59:31.010Z. Searched 52 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | Black a2 pawn, White knight on a1 (draw for White) | `8/8/8/8/8/k7/p1K5/N7 w - - 0 1` | draw | — | K,K,K,K | — |
| 2 | Black a2 pawn, White knight on a4 (draw for White) | `8/8/8/8/N7/k7/p7/K7 w - - 0 1` | draw | — | N,K,N,K | other |
| 3 | Black a2 pawn, White knight on a4 (draw for White) | `8/8/8/8/N7/8/p1K5/k7 w - - 0 1` | draw | — | K,K,N,K | other |
| 4 | Black a2 pawn, White knight on a5 (draw for White) | `8/8/8/N7/8/k7/p1K5/8 w - - 0 1` | draw | — | N,P,N,K | — |
| 5 | Black a2 pawn, White knight on a6 (draw for White) | `8/8/N7/8/8/k7/p7/K7 w - - 0 1` | draw | — | N,K,N,K | — |
| 6 | Black a2 pawn, White knight on b1 (draw for White) | `8/8/8/8/8/k7/p1K5/1N6 w - - 0 1` | draw | — | K,K,N,K | other, other, other, other, other, other |
| 7 | Black a2 pawn, White knight on b2 (draw for White) | `8/8/8/8/8/k7/pNK5/8 w - - 0 1` | draw | — | N,K,K,P | other, other, other |
| 8 | Black a2 pawn, White knight on b3 (draw for White) | `8/8/8/8/8/kN6/p7/K7 w - - 0 1` | draw | — | N,K,K,K | — |
| 9 | Black a2 pawn, White knight on b3 (draw for White) | `8/8/8/8/8/kN6/p1K5/8 w - - 0 1` | draw | — | K,P,N,K | other |
| 10 | Black a2 pawn, White knight on b4 (draw for White) | `8/8/8/8/1N6/k7/p7/K7 w - - 0 1` | draw | — | N,K,N,K | other, other |
| 11 | Black a2 pawn, White knight on b4 (draw for White) | `8/8/8/8/1N6/8/p1K5/k7 w - - 0 1` | draw | — | K,K,N,K | — |
| 12 | Black a2 pawn, White knight on b4 (draw for White) | `8/8/8/8/1N6/k7/p1K5/8 w - - 0 1` | draw | — | N,K,N,K | other |

## Rejected candidates

| Reason | Count |
|---|---|
| terminal or check at the start | 29 |
| probe produced too few moves to judge distinctness | 5 |
| not a draw for White (category=loss) | 2 |
| duplicate of "..." (same signature: N,K,N,K|other|cap:false) | 1 |
| not a draw for White (category=win) | 1 |
| probe failed: Invalid FEN: missing black king | 1 |
| duplicate of "..." (same signature: N,K,N,K||cap:false) | 1 |
