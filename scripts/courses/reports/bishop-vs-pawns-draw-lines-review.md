# Bishop vs Pawns (bishop-vs-pawns-draw) — proposed line list

Generated 2026-09-20T22:00:34.133Z. Searched 98 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | Black a2 pawn, White bishop on a1 (draw for White) | `8/8/8/8/8/k7/p1K5/B7 w - - 0 1` | draw | — | K,K,K,K | — |
| 2 | Black a2 pawn, White bishop on a4 (draw for White) | `8/8/8/8/B7/k7/p7/K7 w - - 0 1` | draw | — | B,K,B,K | — |
| 3 | Black a2 pawn, White bishop on a5 (draw for White) | `8/8/8/B7/8/k7/p1K5/8 w - - 0 1` | draw | — | B,P,K,R | file, file |
| 4 | Black a2 pawn, White bishop on b1 (draw for White) | `8/8/8/8/8/k7/p7/KB6 w - - 0 1` | draw | — | B,K,K,K | other |
| 5 | Black a2 pawn, White bishop on b1 (draw for White) | `8/8/8/8/8/8/p1K5/kB6 w - - 0 1` | draw | — | B,K,K,K | — |
| 6 | Black a2 pawn, White bishop on b1 (draw for White) | `8/8/8/8/8/k7/p1K5/1B6 w - - 0 1` | draw | — | B,K,B,K | — |
| 7 | Black a2 pawn, White bishop on b3 (draw for White) | `8/8/8/8/8/kB6/p1K5/8 w - - 0 1` | draw | — | B,K,B,K | other |
| 8 | Black a2 pawn, White bishop on b4 (draw for White) | `8/8/8/8/1B6/k7/p1K5/8 w - - 0 1` | draw | — | B,K,K,P | other, other |
| 9 | Black a2 pawn, White bishop on b5 (draw for White) | `8/8/8/1B6/8/k7/p7/K7 w - - 0 1` | draw | — | B,K,B,K | other |
| 10 | Black a2 pawn, White bishop on b6 (draw for White) | `8/8/1B6/8/8/k7/p1K5/8 w - - 0 1` | draw | — | B,K,B,K | other, file |
| 11 | Black a2 pawn, White bishop on c3 (draw for White) | `8/8/8/8/8/k1B5/p1K5/8 w - - 0 1` | draw | — | B,K,B,P | other |
| 12 | Black a2 pawn, White bishop on c5 (draw for White) | `8/8/8/2B5/8/k7/p1K5/8 w - - 0 1` | draw | — | B,K,B,K | other, other |

## Rejected candidates

| Reason | Count |
|---|---|
| terminal or check at the start | 56 |
| not a draw for White (category=win) | 7 |
| probe failed: Invalid FEN: missing black king | 7 |
| duplicate of "..." (same signature: B,K,B,K||cap:false) | 4 |
| duplicate of "..." (same signature: B,K,K,K||cap:true) | 4 |
| probe produced too few moves to judge distinctness | 3 |
| not a draw for White (category=loss) | 3 |
| duplicate of "..." (same signature: B,K,B,K||cap:true) | 2 |
