# Stalemate and Perpetual Resources — proposed line list

Generated 2026-09-20T22:36:27.199Z. Searched 94 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | White king a1, rook a2 vs queen b3, king c3 (draw for White) | `8/8/8/8/8/1qk5/R7/K7 w - - 0 1` | draw | — | R,K,R,K | file, file, file, file, file, file, file |
| 2 | White king a1, rook a2 vs queen c2, king c3 (draw for White) | `8/8/8/8/8/2k5/R1q5/K7 w - - 0 1` | draw | — | R,K,K,K | file |
| 3 | White king a1, rook a2 vs queen b3, king d2 (draw for White) | `8/8/8/8/8/1q6/R2k4/K7 w - - 0 1` | draw | — | R,Q,R,K | rank, rank |
| 4 | White king a1, rook a2 vs queen c2, king d2 (draw for White) | `8/8/8/8/8/8/R1qk4/K7 w - - 0 1` | draw | — | R,K,R,K | — |
| 5 | White king a1, rook a2 vs queen b3, king e1 (draw for White) | `8/8/8/8/8/1q6/R7/K3k3 w - - 0 1` | draw | — | R,K,R,K | file, file, file, rank, rank, file, file |
| 6 | White king a1, rook a2 vs queen c2, king a5 (draw for White) | `8/8/8/k7/8/8/R1q5/K7 w - - 0 1` | draw | — | R,K,R,K | file, file, rank, rank, rank, rank, rank |
| 7 | White king a1, rook b1 vs queen b3, king c3 (draw for White) | `8/8/8/8/8/1qk5/8/KR6 w - - 0 1` | draw | — | R,K,K,K | rank |
| 8 | White king a1, rook b1 vs queen c2, king c3 (draw for White) | `8/8/8/8/8/2k5/2q5/KR6 w - - 0 1` | draw | — | R,K,R,K | rank, rank, rank, rank, rank, rank, rank |
| 9 | White king a1, rook b1 vs queen c1, king d2 (draw for White) | `8/8/8/8/8/8/3k4/KRq5 w - - 0 1` | draw | — | R,K,K,K | — |
| 10 | White king a1, rook b1 vs queen b3, king e1 (draw for White) | `8/8/8/8/8/1q6/8/KR2k3 w - - 0 1` | draw | — | R,K,R,K | rank, rank, file, file, file, file, file |
| 11 | White king a1, rook b2 vs queen b3, king d2 (draw for White) | `8/8/8/8/8/1q6/1R1k4/K7 w - - 0 1` | draw | — | R,K,R,K | rank, file, file, file, file, file, file |
| 12 | White king a1, rook a3 vs queen c2, king d2 (draw for White) | `8/8/8/8/8/R7/2qk4/K7 w - - 0 1` | draw | — | R,Q,K,K | file |

## Rejected candidates

| Reason | Count |
|---|---|
| terminal or check at the start | 45 |
| not a draw for White (category=win) | 24 |
| duplicate of "..." (same signature: R,K,K,K|rank|cap:true) | 4 |
| probe produced too few moves to judge distinctness | 2 |
| duplicate of "..." (same signature: R,K,K,K|file|cap:true) | 2 |
| duplicate of "..." (same signature: R,K,R,K|rank,rank,rank,rank|cap:false) | 2 |
| duplicate of "..." (same signature: R,K,R,K|file,file,file,file|cap:false) | 1 |
| duplicate of "..." (same signature: R,K,R,K||cap:true) | 1 |
| tablebase lookup failed | 1 |
