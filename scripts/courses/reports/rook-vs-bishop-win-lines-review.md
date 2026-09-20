# Rook vs Bishop (win lines) — proposed line list

Generated 2026-09-20T22:33:28.130Z. Searched 112 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | defending king in the a8 corner, bishop b7, rook h1 (win for White) | `k7/1b6/1K6/8/8/8/8/7R w - - 0 1` | win | — | R,B,R | rank, rank |
| 2 | defending king in the a8 corner, bishop a6, rook a1 (win for White) | `k7/8/b1K5/8/8/8/8/R7 w - - 0 1` | win | — | K,K,R,K | file |
| 3 | defending king in the a8 corner, bishop a6, rook h1 (win for White) | `k7/8/b1K5/8/8/8/8/7R w - - 0 1` | win | — | R,K,R,K | rank |
| 4 | defending king in the a8 corner, bishop b8, rook h1 (win for White) | `kb6/8/1K6/8/8/8/8/7R w - - 0 1` | win | — | R,B,R,K | file, other, file, rank |

## Rejected candidates

| Reason | Count |
|---|---|
| terminal or check at the start | 48 |
| not a win for White (category=draw) | 29 |
| duplicate of "..." (same signature: R,B,R|rank,rank|cap:true) | 10 |
| duplicate of "..." (same signature: R,B,R,K|file,other,file,rank|cap:true) | 10 |
| duplicate of "..." (same signature: R,K,R,K|rank|cap:true) | 4 |
| exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line | 4 |
| duplicate of "..." (same signature: K,K,R,K|file|cap:false) | 2 |
| tablebase lookup failed | 1 |
