# Cutting Off the King — proposed line list

Generated 2026-09-20T18:58:20.485Z. Searched 66 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | file-cutoff, d-file pawn on rank 3, gap 2 — against a bare king | `8/8/8/8/5k2/3P4/3K4/3R4 w - - 0 1` | win | 1 | R,K,R,K | rank |
| 2 | file-cutoff, e-file pawn on rank 3, gap 2 — against a bare king | `8/8/8/8/6k1/4P3/4K3/4R3 w - - 0 1` | win | 1 | P,K,P,K | other |
| 3 | file-cutoff, c-file pawn on rank 3, gap 2 — against a bare king | `8/8/8/8/4k3/2P5/2K5/2R5 w - - 0 1` | win | 1 | K,K,R,K | — |
| 4 | file-cutoff, f-file pawn on rank 3, gap 2 — against a bare king | `8/8/8/8/7k/5P2/5K2/5R2 w - - 0 1` | win | 1 | R,K,R,K | — |
| 5 | rank-cutoff, d-file pawn on rank 2, gap 2 — against a bare king | `8/8/2k5/8/1R6/8/3P4/3K4 w - - 0 1` | win | 1 | K,K,K,K | — |
| 6 | rank-cutoff, e-file pawn on rank 2, gap 2 — against a bare king | `8/8/3k4/8/6R1/8/4P3/4K3 w - - 0 1` | win | 1 | P,K,K,K | — |
| 7 | file-cutoff, d-file pawn on rank 3, gap 2 — against a bare king | `8/8/8/5k2/8/3P4/3K4/3R4 w - - 0 1` | win | 1 | R,K,R,K | file |
| 8 | file-cutoff, c-file pawn on rank 3, gap 2 — against a bare king | `8/8/8/4k3/8/2P5/2K5/2R5 w - - 0 1` | win | 1 | P,K,P,K | rank |
| 9 | file-cutoff, f-file pawn on rank 3, gap 2 — against a bare king | `8/8/8/7k/8/5P2/5K2/5R2 w - - 0 1` | win | 1 | P,K,P,K | — |
| 10 | rank-cutoff, c-file pawn on rank 2, gap 2 — against a bare king | `8/8/3k4/8/1R6/8/2P5/2K5 w - - 0 1` | win | 1 | K,K,P,K | — |
| 11 | file-cutoff, d-file pawn on rank 3, gap 2 — against a defending rook | `5r2/8/8/8/5k2/3P4/3K4/3R4 w - - 0 1` | win | 3 | R,K,P,K | file, other, file |
| 12 | file-cutoff, e-file pawn on rank 3, gap 2 — against a defending rook | `6r1/8/8/8/6k1/4P3/4K3/4R3 w - - 0 1` | win | 3 | R,K,P,K | file, other |
| 13 | file-cutoff, c-file pawn on rank 3, gap 2 — against a defending rook | `4r3/8/8/8/4k3/2P5/2K5/2R5 w - - 0 1` | win | 3 | R,K,P,K | file, other, rank |
| 14 | rank-cutoff, d-file pawn on rank 2, gap 3 — against a bare king | `8/2k5/8/1R6/8/8/3P4/3K4 w - - 0 1` | win | 1 | R,K,K,K | — |
| 15 | file-cutoff, d-file pawn on rank 3, gap 2 — against a defending rook | `5r2/8/8/5k2/8/3P4/3K4/3R4 w - - 0 1` | win | 3 | R,K,R,K | file, rank |
| 16 | file-cutoff, e-file pawn on rank 3, gap 2 — against a defending rook | `6r1/8/8/6k1/8/4P3/4K3/4R3 w - - 0 1` | win | 3 | R,K,R,K | file |
| 17 | file-cutoff, f-file pawn on rank 3, gap 2 — against a defending rook | `7r/8/8/7k/8/5P2/5K2/5R2 w - - 0 1` | win | 3 | R,K,P,K | file, other, other |
| 18 | file-cutoff, f-file pawn on rank 3, gap 2 — against a defending rook | `3r4/8/8/3k4/8/5P2/5K2/5R2 w - - 0 1` | win | 3 | R,K,R,K | file, file |
| 19 | file-cutoff, d-file pawn on rank 3, gap 3 — against a bare king | `8/8/8/8/6k1/3P4/3K4/3R4 w - - 0 1` | win | 1 | P,K,R,K | file |
| 20 | file-cutoff, e-file pawn on rank 3, gap 3 — against a bare king | `8/8/8/8/7k/4P3/4K3/4R3 w - - 0 1` | win | 1 | R,K,K,K | file |

## Rejected candidates

| Reason | Count |
|---|---|
| exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line | 16 |
| not a win for White (category=draw) | 16 |
| tablebase lookup failed | 4 |
| duplicate of "..." (same signature: R,K,R,K|file|cap:false) | 2 |
| duplicate of "..." (same signature: R,K,R,K|rank|cap:false) | 1 |
| duplicate of "..." (same signature: K,K,K,K||cap:false) | 1 |
| duplicate of "..." (same signature: R,K,R,K||cap:false) | 1 |
| duplicate of "..." (same signature: R,K,P,K|file,other,file|cap:true) | 1 |
| duplicate of "..." (same signature: R,K,K,K||cap:false) | 1 |
| duplicate of "..." (same signature: R,K,R,K|file|cap:true) | 1 |
| duplicate of "..." (same signature: K,K,R,K||cap:false) | 1 |
| duplicate of "..." (same signature: R,K,P,K|file,other,other|cap:false) | 1 |
