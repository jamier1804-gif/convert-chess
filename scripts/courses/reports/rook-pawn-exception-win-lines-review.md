# The Rook Pawn Exception (win lines) — proposed line list

Generated 2026-09-20T21:08:14.818Z. Searched 3000 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | a2 pawn, king a1 vs king c2, White to move (win) | `8/8/8/8/8/8/P1k5/K7 w - - 0 1` | win | — | P,K,P,K | other |
| 2 | a2 pawn, king a1 vs king d2, White to move (win) | `8/8/8/8/8/8/P2k4/K7 w - - 0 1` | win | — | K,K,K,K | — |
| 3 | a2 pawn, king a3 vs king e3, White to move (win) | `8/8/8/8/8/K3k3/P7/8 w - - 0 1` | win | — | K,K,P,K | — |
| 4 | a2 pawn, king a4 vs king b2, White to move (win) | `8/8/8/8/K7/8/Pk6/8 w - - 0 1` | win | — | P,K,K,K | — |
| 5 | a2 pawn, king b4 vs king b2, White to move (win) | `8/8/8/8/1K6/8/Pk6/8 w - - 0 1` | win | — | P,K,P,K | — |

## Rejected candidates

| Reason | Count |
|---|---|
| not a win for White (category=draw) | 1908 |
| terminal or check at the start | 613 |
| duplicate of "..." (same signature: K,K,K,K||cap:false) | 172 |
| not a win for White (category=loss) | 158 |
| duplicate of "..." (same signature: K,K,P,K||cap:false) | 62 |
| duplicate of "..." (same signature: P,K,K,K||cap:false) | 57 |
| duplicate of "..." (same signature: P,K,P,K||cap:false) | 19 |
| exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line | 5 |
| duplicate of "..." (same signature: P,K,P,K|other|cap:false) | 1 |
