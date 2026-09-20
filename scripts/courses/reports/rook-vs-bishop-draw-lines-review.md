# Rook vs Bishop (draw lines) — proposed line list

Generated 2026-09-20T22:33:26.157Z. Searched 58 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | defending king in the a8 corner, bishop a7, rook a1 (draw for White) | `k7/b7/2K5/8/8/8/8/R7 w - - 0 1` | draw | — | R,K,R,B | file, rank |
| 2 | defending king in the a8 corner, bishop a7, rook h1 (draw for White) | `k7/b7/2K5/8/8/8/8/7R w - - 0 1` | draw | — | K,B,R,B | other, other |
| 3 | defending king in the a8 corner, bishop a7, rook d4 (draw for White) | `k7/b7/2K5/8/3R4/8/8/8 w - - 0 1` | draw | — | R,B,R,B | rank, file, other |
| 4 | defending king in the a8 corner, bishop a7, rook e4 (draw for White) | `k7/b7/2K5/8/4R3/8/8/8 w - - 0 1` | draw | — | R,B,R,K | rank, rank, file, other |
| 5 | defending king in the a8 corner, bishop b8, rook a1 (draw for White) | `kb6/8/2K5/8/8/8/8/R7 w - - 0 1` | draw | — | K,K,R,B | other, file |
| 6 | defending king in the a8 corner, bishop b8, rook a1 (draw for White) | `kb6/8/1K6/8/8/8/8/R7 w - - 0 1` | draw | — | K,B,R,K | other, file, file |
| 7 | defending king in the a8 corner, bishop b8, rook h1 (draw for White) | `kb6/8/2K5/8/8/8/8/7R w - - 0 1` | draw | — | R,B,R,K | rank, rank, file |
| 8 | defending king in the a8 corner, bishop b8, rook d4 (draw for White) | `kb6/8/2K5/8/3R4/8/8/8 w - - 0 1` | draw | — | R,B,K,B | rank |
| 9 | defending king in the a8 corner, bishop b8, rook e4 (draw for White) | `kb6/8/2K5/8/4R3/8/8/8 w - - 0 1` | draw | — | R,B,R,K | file, file, other |
| 10 | defending king in the h8 corner, bishop g7, rook h1 (draw for White) | `7k/6b1/6K1/8/8/8/8/7R w - - 0 1` | draw | — | R,B,K,B | file |

## Rejected candidates

| Reason | Count |
|---|---|
| terminal or check at the start | 29 |
| not a draw for White (category=win) | 14 |
| exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line | 4 |
| tablebase lookup failed | 1 |
