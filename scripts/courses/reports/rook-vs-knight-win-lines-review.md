# Rook vs Knight (win lines) — proposed line list

Generated 2026-09-20T22:35:03.638Z. Searched 92 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | king d5, knight a8, White king d8, rook b1 (win for White) | `n2K4/8/8/3k4/8/8/8/1R6 w - - 0 1` | win | — | R,K,R,N | — |
| 2 | king d5, knight a2, White king d2, rook b1 (win for White) | `8/8/8/3k4/8/8/n2K4/1R6 w - - 0 1` | win | — | R,N,K,K | other, file |
| 3 | king d5, knight h5, White king g5, rook f1 (win for White) | `8/8/8/3k2Kn/8/8/8/5R2 w - - 0 1` | win | — | K,K,K,K | — |
| 4 | king d5, knight h5, White king g5, rook b1 (win for White) | `8/8/8/3k2Kn/8/8/8/1R6 w - - 0 1` | win | — | R,K,K,K | file |
| 5 | king d5, knight h5, White king a5, rook f1 (win for White) | `8/8/8/K2k3n/8/8/8/5R2 w - - 0 1` | win | — | R,K,R,K | rank |
| 6 | king d5, knight h5, White king a5, rook b1 (win for White) | `8/8/8/K2k3n/8/8/8/1R6 w - - 0 1` | win | — | R,K,R,K | rank, rank, rank |
| 7 | king d5, knight h5, White king d8, rook f1 (win for White) | `3K4/8/8/3k3n/8/8/8/5R2 w - - 0 1` | win | — | R,K,R,K | rank, file |
| 8 | king d5, knight h5, White king d8, rook b1 (win for White) | `3K4/8/8/3k3n/8/8/8/1R6 w - - 0 1` | win | — | R,K,R,K | rank, rank |
| 9 | king e4, knight h7, White king h4, rook f8 (win for White) | `5R2/7n/8/8/4k2K/8/8/8 w - - 0 1` | win | — | R,N,R,K | — |
| 10 | king e4, knight b7, White king b4, rook d8 (win for White) | `3R4/1n6/8/8/1K2k3/8/8/8 w - - 0 1` | win | — | R,K,R,K | — |

## Rejected candidates

| Reason | Count |
|---|---|
| not a win for White (category=draw) | 70 |
| exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line | 8 |
| duplicate of "..." (same signature: R,K,R,K|rank|cap:true) | 2 |
| duplicate of "..." (same signature: R,K,R,K|rank,rank|cap:true) | 1 |
| duplicate of "..." (same signature: R,K,R,K|rank,file|cap:true) | 1 |
