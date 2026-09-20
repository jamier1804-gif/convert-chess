# The Square of the Pawn (win lines) — proposed line list

Generated 2026-09-20T20:59:37.569Z. Searched 1524 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | b2 pawn, defending king on a1, White to move (win) | `8/8/8/8/8/8/1P6/k6K w - - 0 1` | win | — | P,K,P,K | — |
| 2 | b2 pawn, defending king on a2, White to move (win) | `8/8/8/8/8/8/kP6/7K w - - 0 1` | win | — | P,K,P,K | other |
| 3 | b2 pawn, defending king on b1, White to move (win) | `8/8/8/8/8/8/1P6/1k5K w - - 0 1` | win | — | P,K,K,K | — |
| 4 | b2 pawn, defending king on d1, White to move (win) | `8/8/8/8/8/8/1P6/3k3K w - - 0 1` | win | — | K,K,P,K | — |
| 5 | b2 pawn, defending king on d2, White to move (win) | `8/8/8/8/8/8/1P1k4/7K w - - 0 1` | win | — | P,K,K,K | other |
| 6 | b2 pawn, defending king on g8, White to move (win) | `6k1/8/8/8/8/8/1P6/7K w - - 0 1` | win | — | K,K,K,K | — |
| 7 | b4 pawn, defending king on b3, White to move (win) | `8/8/8/8/1P6/1k6/8/7K w - - 0 1` | win | — | P,K,K,K | file |
| 8 | b5 pawn, defending king on a4, White to move (win) | `8/8/8/1P6/k7/8/8/7K w - - 0 1` | win | — | P,K,P,K | file |
| 9 | b5 pawn, defending king on g7, White to move (win) | `8/6k1/8/1P6/8/8/8/7K w - - 0 1` | win | — | K,K,P,K | other |
| 10 | b5 pawn, defending king on g8, White to move (win) | `6k1/8/8/1P6/8/8/8/7K w - - 0 1` | win | — | K,K,K,K | other |

## Rejected candidates

| Reason | Count |
|---|---|
| not a win for White (category=draw) | 1222 |
| duplicate of "..." (same signature: P,K,P,K||cap:false) | 73 |
| terminal or check at the start | 64 |
| duplicate of "..." (same signature: K,K,K,K||cap:false) | 42 |
| duplicate of "..." (same signature: P,K,K,K||cap:false) | 38 |
| exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line | 30 |
| not a win for White (category=loss) | 16 |
| duplicate of "..." (same signature: K,K,P,K||cap:false) | 8 |
| duplicate of "..." (same signature: P,K,P,K|other|cap:false) | 8 |
| duplicate of "..." (same signature: P,K,P,K|file|cap:false) | 7 |
| duplicate of "..." (same signature: K,K,K,K|other|cap:false) | 3 |
| duplicate of "..." (same signature: P,K,K,K|other|cap:false) | 2 |
| duplicate of "..." (same signature: K,K,P,K|other|cap:false) | 1 |
