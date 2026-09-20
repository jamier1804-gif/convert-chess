# Lucena course — proposed line list

Generated 2026-09-20T15:45:23.617Z. Searched 276 candidate positions.

**This is a proposal only — no main lines, coach text, or variants have been generated
for any of these yet.** Line 1 ("Checks From Behind") already exists and is not re-listed here.

## Proposed lines

| # | Name | Start FEN | Result | DTZ | Pre-achieved | Checkpoint order (first 10 plies) | Check directions seen |
|---|---|---|---|---|---|---|---|
| line-2 | d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank | `3K4/3P1k2/8/8/8/6r1/8/R7 w - - 0 1` | win | 9 | — | cut-off-king → king-out → build-bridge | file |
| line-3 | d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file | `3K4/3P3k/8/8/8/8/3r4/R7 w - - 0 1` | win | 7 | — | cut-off-king → king-out → build-bridge | file, file |
| line-4 | c-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank | `2K5/2P1k3/8/8/8/5r2/8/7R w - - 0 1` | win | 5 | — | cut-off-king → king-out | file |
| line-5 | c-file pawn, king cut off 2 files toward the queenside, defender checks from the side (rook toward the kingside), along a rank | `2K5/k1P5/8/8/8/5r2/8/7R w - - 0 1` | win | 5 | — | king-out | — |
| line-6 | f-file pawn, king cut off 2 files toward the queenside, defender checks from the side (rook toward the kingside), along a rank | `5K2/3k1P2/8/8/8/7r/8/R7 w - - 0 1` | win | 5 | — | cut-off-king → king-out | file, file |
| line-7 | b-file pawn, king cut off 3 files toward the kingside, defender checks from behind, along the pawn's file | `1K6/1P2k3/8/8/8/8/1r6/7R w - - 0 1` | win | 5 | — | cut-off-king → king-out | file, file, rank |
| line-8 | b-file pawn, king cut off 4 files toward the kingside, defender checks from the side (rook toward the queenside), along a rank | `1K6/1P3k2/8/8/8/r7/8/7R w - - 0 1` | win | 7 | — | cut-off-king → king-out → build-bridge | file, file, rank |
| line-9 | a-file pawn — does not win (rook-pawn exception) | `K7/P1k5/8/8/8/8/r7/7R w - - 0 1` | draw | 0 | — | — | — |
| line-10 | a-file pawn, king cut off 3 files toward the kingside, defender checks from behind, along the pawn's file | `K7/P2k4/8/8/8/8/r7/7R w - - 0 1` | win | 19 | — | king-out | file, file, file, file |
| line-11 | a-file pawn, king cut off 3 files toward the kingside, defender checks from beside its own king (rook toward the queenside) | `K7/P1rk4/8/8/8/8/8/7R w - - 0 1` | win | 11 | — | king-out → cut-off-king | rank |
| line-12 | a-file pawn, king cut off 3 files toward the kingside, defender checks from beside its own king (rook toward the kingside) | `K7/P2kr3/8/8/8/8/8/7R w - - 0 1` | win | 5 | — | king-out → cut-off-king | rank, rank, rank |
| line-13 | a-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file | `K7/P3k3/8/8/8/8/r7/7R w - - 0 1` | win | 7 | — | cut-off-king → king-out | rank, rank |
| line-14 | a-file pawn, king cut off 4 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank | `K7/P3k3/8/8/8/3r4/8/7R w - - 0 1` | win | 9 | — | cut-off-king → king-out | rank, rank, rank |
| line-15 | h-file pawn — does not win (rook-pawn exception) | `7K/5k1P/8/8/8/4r3/8/R7 w - - 0 1` | draw | 0 | — | — | — |
| line-16 | h-file pawn, king cut off 3 files toward the queenside, defender checks from the side (rook toward the queenside), along a rank | `7K/4k2P/8/8/8/4r3/8/R7 w - - 0 1` | win | 15 | — | king-out | file, file, file, rank |

## Rejected candidates

| Reason | Count |
|---|---|
| too trivial (dtz=3) | 88 |
| duplicate of "..." (same signature: |cut-off-king,king-out,build-bridge|false|file) | 52 |
| too trivial (dtz=1) | 50 |
| tablebase lookup failed | 24 |
| duplicate of "..." (same signature: |cut-off-king,king-out,build-bridge|false|file,file) | 23 |
| exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line | 14 |
| duplicate of "..." (same signature: |cut-off-king,king-out|false|file) | 4 |
| duplicate of "..." (same signature: |cut-off-king,king-out|false|file,file) | 2 |
| duplicate of "..." (same signature: draw|0) | 2 |
| duplicate of "..." (same signature: |king-out|true|file,file,file,file) | 1 |
| duplicate of "..." (same signature: draw|7) | 1 |

Full per-candidate rejection list:

- `3K4/3P1k2/8/8/8/8/3r4/R7 w - - 0 1` (pawn d, gap 2, rook behind-file) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `3K4/3P1k2/8/8/8/r7/8/R7 w - - 0 1` (pawn d, gap 2, rook side-rank-q) — too trivial (dtz=1)
- `3K4/3Prk2/8/8/8/8/8/R7 w - - 0 1` (pawn d, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `3K4/3P1kr1/8/8/8/8/8/R7 w - - 0 1` (pawn d, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `3K4/3P1k2/8/8/8/8/8/R6r w - - 0 1` (pawn d, gap 2, rook far-corner) — too trivial (dtz=1)
- `3K4/3P1k2/8/8/8/8/3r4/7R w - - 0 1` (pawn d, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/3P1k2/8/8/8/r7/8/7R w - - 0 1` (pawn d, gap 2, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/3P1k2/8/8/8/6r1/8/7R w - - 0 1` (pawn d, gap 2, rook side-rank-k) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/3Prk2/8/8/8/8/8/7R w - - 0 1` (pawn d, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `3K4/3P1kr1/8/8/8/8/8/7R w - - 0 1` (pawn d, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `3K4/1k1P4/8/8/8/8/3r4/R7 w - - 0 1` (pawn d, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/1k1P4/8/8/8/r7/8/R7 w - - 0 1` (pawn d, gap 2, rook side-rank-q) — too trivial (dtz=1)
- `3K4/1k1P4/8/8/8/6r1/8/R7 w - - 0 1` (pawn d, gap 2, rook side-rank-k) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/rk1P4/8/8/8/8/8/R7 w - - 0 1` (pawn d, gap 2, rook beside-king-q) — too trivial (dtz=1)
- `3K4/1krP4/8/8/8/8/8/R7 w - - 0 1` (pawn d, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `3K4/1k1P4/8/8/8/8/8/R6r w - - 0 1` (pawn d, gap 2, rook far-corner) — too trivial (dtz=1)
- `3K4/1k1P4/8/8/8/8/3r4/7R w - - 0 1` (pawn d, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/1k1P4/8/8/8/r7/8/7R w - - 0 1` (pawn d, gap 2, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/1k1P4/8/8/8/6r1/8/7R w - - 0 1` (pawn d, gap 2, rook side-rank-k) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/rk1P4/8/8/8/8/8/7R w - - 0 1` (pawn d, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `3K4/1krP4/8/8/8/8/8/7R w - - 0 1` (pawn d, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `3K4/3P2k1/8/8/8/8/3r4/R7 w - - 0 1` (pawn d, gap 3, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/3P2k1/8/8/8/r7/8/R7 w - - 0 1` (pawn d, gap 3, rook side-rank-q) — too trivial (dtz=1)
- `3K4/3P2k1/8/8/8/6r1/8/R7 w - - 0 1` (pawn d, gap 3, rook side-rank-k) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/3P1rk1/8/8/8/8/8/R7 w - - 0 1` (pawn d, gap 3, rook beside-king-q) — too trivial (dtz=3)
- `3K4/3P2kr/8/8/8/8/8/R7 w - - 0 1` (pawn d, gap 3, rook beside-king-k) — too trivial (dtz=3)
- `3K4/3P2k1/8/8/8/8/8/R6r w - - 0 1` (pawn d, gap 3, rook far-corner) — too trivial (dtz=1)
- `3K4/3P2k1/8/8/8/8/3r4/7R w - - 0 1` (pawn d, gap 3, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/3P2k1/8/8/8/r7/8/7R w - - 0 1` (pawn d, gap 3, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/3P2k1/8/8/8/6r1/8/7R w - - 0 1` (pawn d, gap 3, rook side-rank-k) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/3P1rk1/8/8/8/8/8/7R w - - 0 1` (pawn d, gap 3, rook beside-king-q) — too trivial (dtz=3)
- `3K4/3P2kr/8/8/8/8/8/7R w - - 0 1` (pawn d, gap 3, rook beside-king-k) — too trivial (dtz=1)
- `3K4/k2P4/8/8/8/8/3r4/R7 w - - 0 1` (pawn d, gap 3, rook behind-file) — tablebase lookup failed
- `3K4/k2P4/8/8/8/r7/8/R7 w - - 0 1` (pawn d, gap 3, rook side-rank-q) — too trivial (dtz=1)
- `3K4/k2P4/8/8/8/6r1/8/R7 w - - 0 1` (pawn d, gap 3, rook side-rank-k) — tablebase lookup failed
- `3K4/kr1P4/8/8/8/8/8/R7 w - - 0 1` (pawn d, gap 3, rook beside-king-k) — tablebase lookup failed
- `3K4/k2P4/8/8/8/8/8/R6r w - - 0 1` (pawn d, gap 3, rook far-corner) — tablebase lookup failed
- `3K4/k2P4/8/8/8/8/3r4/7R w - - 0 1` (pawn d, gap 3, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/k2P4/8/8/8/r7/8/7R w - - 0 1` (pawn d, gap 3, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/k2P4/8/8/8/6r1/8/7R w - - 0 1` (pawn d, gap 3, rook side-rank-k) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `3K4/kr1P4/8/8/8/8/8/7R w - - 0 1` (pawn d, gap 3, rook beside-king-k) — too trivial (dtz=3)
- `3K4/3P3k/8/8/8/r7/8/R7 w - - 0 1` (pawn d, gap 4, rook side-rank-q) — too trivial (dtz=1)
- `3K4/3P3k/8/8/8/6r1/8/R7 w - - 0 1` (pawn d, gap 4, rook side-rank-k) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `3K4/3P2rk/8/8/8/8/8/R7 w - - 0 1` (pawn d, gap 4, rook beside-king-q) — too trivial (dtz=3)
- `3K4/3P3k/8/8/8/8/8/R6r w - - 0 1` (pawn d, gap 4, rook far-corner) — too trivial (dtz=1)
- `3K4/3P3k/8/8/8/8/3r4/7R w - - 0 1` (pawn d, gap 4, rook behind-file) — tablebase lookup failed
- `3K4/3P3k/8/8/8/r7/8/7R w - - 0 1` (pawn d, gap 4, rook side-rank-q) — tablebase lookup failed
- `3K4/3P3k/8/8/8/6r1/8/7R w - - 0 1` (pawn d, gap 4, rook side-rank-k) — tablebase lookup failed
- `3K4/3P2rk/8/8/8/8/8/7R w - - 0 1` (pawn d, gap 4, rook beside-king-q) — tablebase lookup failed
- `4K3/4P1k1/8/8/8/8/4r3/R7 w - - 0 1` (pawn e, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/4P1k1/8/8/8/1r6/8/R7 w - - 0 1` (pawn e, gap 2, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/4P1k1/8/8/8/7r/8/R7 w - - 0 1` (pawn e, gap 2, rook side-rank-k) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/4Prk1/8/8/8/8/8/R7 w - - 0 1` (pawn e, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `4K3/4P1kr/8/8/8/8/8/R7 w - - 0 1` (pawn e, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `4K3/4P1k1/8/8/8/8/4r3/7R w - - 0 1` (pawn e, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/4P1k1/8/8/8/1r6/8/7R w - - 0 1` (pawn e, gap 2, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/4P1k1/8/8/8/7r/8/7R w - - 0 1` (pawn e, gap 2, rook side-rank-k) — too trivial (dtz=1)
- `4K3/4Prk1/8/8/8/8/8/7R w - - 0 1` (pawn e, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `4K3/4P1kr/8/8/8/8/8/7R w - - 0 1` (pawn e, gap 2, rook beside-king-k) — too trivial (dtz=1)
- `4K3/4P1k1/8/8/8/8/8/r6R w - - 0 1` (pawn e, gap 2, rook far-corner) — too trivial (dtz=1)
- `4K3/2k1P3/8/8/8/8/4r3/R7 w - - 0 1` (pawn e, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/2k1P3/8/8/8/1r6/8/R7 w - - 0 1` (pawn e, gap 2, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/2k1P3/8/8/8/7r/8/R7 w - - 0 1` (pawn e, gap 2, rook side-rank-k) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/1rk1P3/8/8/8/8/8/R7 w - - 0 1` (pawn e, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `4K3/2krP3/8/8/8/8/8/R7 w - - 0 1` (pawn e, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `4K3/2k1P3/8/8/8/8/4r3/7R w - - 0 1` (pawn e, gap 2, rook behind-file) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `4K3/2k1P3/8/8/8/1r6/8/7R w - - 0 1` (pawn e, gap 2, rook side-rank-q) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `4K3/2k1P3/8/8/8/7r/8/7R w - - 0 1` (pawn e, gap 2, rook side-rank-k) — too trivial (dtz=1)
- `4K3/1rk1P3/8/8/8/8/8/7R w - - 0 1` (pawn e, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `4K3/2krP3/8/8/8/8/8/7R w - - 0 1` (pawn e, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `4K3/2k1P3/8/8/8/8/8/r6R w - - 0 1` (pawn e, gap 2, rook far-corner) — too trivial (dtz=1)
- `4K3/4P2k/8/8/8/8/4r3/R7 w - - 0 1` (pawn e, gap 3, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/4P2k/8/8/8/1r6/8/R7 w - - 0 1` (pawn e, gap 3, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/4P2k/8/8/8/7r/8/R7 w - - 0 1` (pawn e, gap 3, rook side-rank-k) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/4P1rk/8/8/8/8/8/R7 w - - 0 1` (pawn e, gap 3, rook beside-king-q) — too trivial (dtz=3)
- `4K3/4P2k/8/8/8/8/4r3/7R w - - 0 1` (pawn e, gap 3, rook behind-file) — tablebase lookup failed
- `4K3/4P2k/8/8/8/1r6/8/7R w - - 0 1` (pawn e, gap 3, rook side-rank-q) — tablebase lookup failed
- `4K3/4P2k/8/8/8/7r/8/7R w - - 0 1` (pawn e, gap 3, rook side-rank-k) — too trivial (dtz=1)
- `4K3/4P1rk/8/8/8/8/8/7R w - - 0 1` (pawn e, gap 3, rook beside-king-q) — tablebase lookup failed
- `4K3/4P2k/8/8/8/8/8/r6R w - - 0 1` (pawn e, gap 3, rook far-corner) — tablebase lookup failed
- `4K3/1k2P3/8/8/8/8/4r3/R7 w - - 0 1` (pawn e, gap 3, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/1k2P3/8/8/8/1r6/8/R7 w - - 0 1` (pawn e, gap 3, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/1k2P3/8/8/8/7r/8/R7 w - - 0 1` (pawn e, gap 3, rook side-rank-k) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/rk2P3/8/8/8/8/8/R7 w - - 0 1` (pawn e, gap 3, rook beside-king-q) — too trivial (dtz=1)
- `4K3/1kr1P3/8/8/8/8/8/R7 w - - 0 1` (pawn e, gap 3, rook beside-king-k) — too trivial (dtz=3)
- `4K3/1k2P3/8/8/8/8/4r3/7R w - - 0 1` (pawn e, gap 3, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `4K3/1k2P3/8/8/8/1r6/8/7R w - - 0 1` (pawn e, gap 3, rook side-rank-q) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `4K3/1k2P3/8/8/8/7r/8/7R w - - 0 1` (pawn e, gap 3, rook side-rank-k) — too trivial (dtz=1)
- `4K3/rk2P3/8/8/8/8/8/7R w - - 0 1` (pawn e, gap 3, rook beside-king-q) — too trivial (dtz=3)
- `4K3/1kr1P3/8/8/8/8/8/7R w - - 0 1` (pawn e, gap 3, rook beside-king-k) — too trivial (dtz=3)
- `4K3/1k2P3/8/8/8/8/8/r6R w - - 0 1` (pawn e, gap 3, rook far-corner) — too trivial (dtz=1)
- `4K3/k3P3/8/8/8/8/4r3/R7 w - - 0 1` (pawn e, gap 4, rook behind-file) — tablebase lookup failed
- `4K3/k3P3/8/8/8/1r6/8/R7 w - - 0 1` (pawn e, gap 4, rook side-rank-q) — tablebase lookup failed
- `4K3/k3P3/8/8/8/7r/8/R7 w - - 0 1` (pawn e, gap 4, rook side-rank-k) — tablebase lookup failed
- `4K3/kr2P3/8/8/8/8/8/R7 w - - 0 1` (pawn e, gap 4, rook beside-king-k) — tablebase lookup failed
- `4K3/k3P3/8/8/8/8/4r3/7R w - - 0 1` (pawn e, gap 4, rook behind-file) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `4K3/k3P3/8/8/8/1r6/8/7R w - - 0 1` (pawn e, gap 4, rook side-rank-q) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `4K3/k3P3/8/8/8/7r/8/7R w - - 0 1` (pawn e, gap 4, rook side-rank-k) — too trivial (dtz=1)
- `4K3/kr2P3/8/8/8/8/8/7R w - - 0 1` (pawn e, gap 4, rook beside-king-k) — too trivial (dtz=3)
- `4K3/k3P3/8/8/8/8/8/r6R w - - 0 1` (pawn e, gap 4, rook far-corner) — too trivial (dtz=1)
- `2K5/2P1k3/8/8/8/8/2r5/R7 w - - 0 1` (pawn c, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `2K5/2P1k3/8/8/8/r7/8/R7 w - - 0 1` (pawn c, gap 2, rook side-rank-q) — too trivial (dtz=1)
- `2K5/2P1k3/8/8/8/5r2/8/R7 w - - 0 1` (pawn c, gap 2, rook side-rank-k) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `2K5/2Prk3/8/8/8/8/8/R7 w - - 0 1` (pawn c, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `2K5/2P1kr2/8/8/8/8/8/R7 w - - 0 1` (pawn c, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `2K5/2P1k3/8/8/8/8/8/R6r w - - 0 1` (pawn c, gap 2, rook far-corner) — too trivial (dtz=1)
- `2K5/2P1k3/8/8/8/8/2r5/7R w - - 0 1` (pawn c, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `2K5/2P1k3/8/8/8/r7/8/7R w - - 0 1` (pawn c, gap 2, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `2K5/2Prk3/8/8/8/8/8/7R w - - 0 1` (pawn c, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `2K5/2P1kr2/8/8/8/8/8/7R w - - 0 1` (pawn c, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `2K5/k1P5/8/8/8/8/2r5/R7 w - - 0 1` (pawn c, gap 2, rook behind-file) — tablebase lookup failed
- `2K5/k1P5/8/8/8/r7/8/R7 w - - 0 1` (pawn c, gap 2, rook side-rank-q) — too trivial (dtz=1)
- `2K5/k1P5/8/8/8/5r2/8/R7 w - - 0 1` (pawn c, gap 2, rook side-rank-k) — tablebase lookup failed
- `2K5/krP5/8/8/8/8/8/R7 w - - 0 1` (pawn c, gap 2, rook beside-king-k) — tablebase lookup failed
- `2K5/k1P5/8/8/8/8/8/R6r w - - 0 1` (pawn c, gap 2, rook far-corner) — tablebase lookup failed
- `2K5/k1P5/8/8/8/8/2r5/7R w - - 0 1` (pawn c, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `2K5/k1P5/8/8/8/r7/8/7R w - - 0 1` (pawn c, gap 2, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `2K5/krP5/8/8/8/8/8/7R w - - 0 1` (pawn c, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `2K5/2P2k2/8/8/8/8/2r5/R7 w - - 0 1` (pawn c, gap 3, rook behind-file) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `2K5/2P2k2/8/8/8/r7/8/R7 w - - 0 1` (pawn c, gap 3, rook side-rank-q) — too trivial (dtz=1)
- `2K5/2P2k2/8/8/8/5r2/8/R7 w - - 0 1` (pawn c, gap 3, rook side-rank-k) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `2K5/2P1rk2/8/8/8/8/8/R7 w - - 0 1` (pawn c, gap 3, rook beside-king-q) — too trivial (dtz=3)
- `2K5/2P2kr1/8/8/8/8/8/R7 w - - 0 1` (pawn c, gap 3, rook beside-king-k) — too trivial (dtz=3)
- `2K5/2P2k2/8/8/8/8/8/R6r w - - 0 1` (pawn c, gap 3, rook far-corner) — too trivial (dtz=1)
- `2K5/2P2k2/8/8/8/8/2r5/7R w - - 0 1` (pawn c, gap 3, rook behind-file) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `2K5/2P2k2/8/8/8/r7/8/7R w - - 0 1` (pawn c, gap 3, rook side-rank-q) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `2K5/2P2k2/8/8/8/5r2/8/7R w - - 0 1` (pawn c, gap 3, rook side-rank-k) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `2K5/2P1rk2/8/8/8/8/8/7R w - - 0 1` (pawn c, gap 3, rook beside-king-q) — too trivial (dtz=3)
- `2K5/2P2kr1/8/8/8/8/8/7R w - - 0 1` (pawn c, gap 3, rook beside-king-k) — too trivial (dtz=3)
- `2K5/2P3k1/8/8/8/8/2r5/R7 w - - 0 1` (pawn c, gap 4, rook behind-file) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `2K5/2P3k1/8/8/8/r7/8/R7 w - - 0 1` (pawn c, gap 4, rook side-rank-q) — too trivial (dtz=1)
- `2K5/2P3k1/8/8/8/5r2/8/R7 w - - 0 1` (pawn c, gap 4, rook side-rank-k) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `2K5/2P2rk1/8/8/8/8/8/R7 w - - 0 1` (pawn c, gap 4, rook beside-king-q) — too trivial (dtz=3)
- `2K5/2P3kr/8/8/8/8/8/R7 w - - 0 1` (pawn c, gap 4, rook beside-king-k) — too trivial (dtz=3)
- `2K5/2P3k1/8/8/8/8/8/R6r w - - 0 1` (pawn c, gap 4, rook far-corner) — too trivial (dtz=1)
- `2K5/2P3k1/8/8/8/8/2r5/7R w - - 0 1` (pawn c, gap 4, rook behind-file) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `2K5/2P3k1/8/8/8/r7/8/7R w - - 0 1` (pawn c, gap 4, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `2K5/2P3k1/8/8/8/5r2/8/7R w - - 0 1` (pawn c, gap 4, rook side-rank-k) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `2K5/2P2rk1/8/8/8/8/8/7R w - - 0 1` (pawn c, gap 4, rook beside-king-q) — too trivial (dtz=3)
- `2K5/2P3kr/8/8/8/8/8/7R w - - 0 1` (pawn c, gap 4, rook beside-king-k) — too trivial (dtz=1)
- `5K2/5P1k/8/8/8/8/5r2/R7 w - - 0 1` (pawn f, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `5K2/5P1k/8/8/8/2r5/8/R7 w - - 0 1` (pawn f, gap 2, rook side-rank-q) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `5K2/5P1k/8/8/8/7r/8/R7 w - - 0 1` (pawn f, gap 2, rook side-rank-k) — duplicate of "c-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out|false|file)
- `5K2/5Prk/8/8/8/8/8/R7 w - - 0 1` (pawn f, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `5K2/5P1k/8/8/8/8/5r2/7R w - - 0 1` (pawn f, gap 2, rook behind-file) — tablebase lookup failed
- `5K2/5P1k/8/8/8/2r5/8/7R w - - 0 1` (pawn f, gap 2, rook side-rank-q) — tablebase lookup failed
- `5K2/5P1k/8/8/8/7r/8/7R w - - 0 1` (pawn f, gap 2, rook side-rank-k) — too trivial (dtz=1)
- `5K2/5Prk/8/8/8/8/8/7R w - - 0 1` (pawn f, gap 2, rook beside-king-q) — tablebase lookup failed
- `5K2/5P1k/8/8/8/8/8/r6R w - - 0 1` (pawn f, gap 2, rook far-corner) — tablebase lookup failed
- `5K2/3k1P2/8/8/8/8/5r2/R7 w - - 0 1` (pawn f, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `5K2/3k1P2/8/8/8/2r5/8/R7 w - - 0 1` (pawn f, gap 2, rook side-rank-q) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `5K2/2rk1P2/8/8/8/8/8/R7 w - - 0 1` (pawn f, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `5K2/3krP2/8/8/8/8/8/R7 w - - 0 1` (pawn f, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `5K2/3k1P2/8/8/8/8/5r2/7R w - - 0 1` (pawn f, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `5K2/3k1P2/8/8/8/2r5/8/7R w - - 0 1` (pawn f, gap 2, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `5K2/3k1P2/8/8/8/7r/8/7R w - - 0 1` (pawn f, gap 2, rook side-rank-k) — too trivial (dtz=1)
- `5K2/2rk1P2/8/8/8/8/8/7R w - - 0 1` (pawn f, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `5K2/3krP2/8/8/8/8/8/7R w - - 0 1` (pawn f, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `5K2/3k1P2/8/8/8/8/8/r6R w - - 0 1` (pawn f, gap 2, rook far-corner) — too trivial (dtz=1)
- `5K2/2k2P2/8/8/8/8/5r2/R7 w - - 0 1` (pawn f, gap 3, rook behind-file) — duplicate of "c-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out|false|file)
- `5K2/2k2P2/8/8/8/2r5/8/R7 w - - 0 1` (pawn f, gap 3, rook side-rank-q) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `5K2/2k2P2/8/8/8/7r/8/R7 w - - 0 1` (pawn f, gap 3, rook side-rank-k) — duplicate of "f-file pawn, king cut off 2 files toward the queenside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out|false|file,file)
- `5K2/1rk2P2/8/8/8/8/8/R7 w - - 0 1` (pawn f, gap 3, rook beside-king-q) — too trivial (dtz=3)
- `5K2/2kr1P2/8/8/8/8/8/R7 w - - 0 1` (pawn f, gap 3, rook beside-king-k) — too trivial (dtz=3)
- `5K2/2k2P2/8/8/8/8/5r2/7R w - - 0 1` (pawn f, gap 3, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `5K2/2k2P2/8/8/8/2r5/8/7R w - - 0 1` (pawn f, gap 3, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `5K2/2k2P2/8/8/8/7r/8/7R w - - 0 1` (pawn f, gap 3, rook side-rank-k) — too trivial (dtz=1)
- `5K2/1rk2P2/8/8/8/8/8/7R w - - 0 1` (pawn f, gap 3, rook beside-king-q) — too trivial (dtz=3)
- `5K2/2kr1P2/8/8/8/8/8/7R w - - 0 1` (pawn f, gap 3, rook beside-king-k) — too trivial (dtz=3)
- `5K2/2k2P2/8/8/8/8/8/r6R w - - 0 1` (pawn f, gap 3, rook far-corner) — too trivial (dtz=1)
- `5K2/1k3P2/8/8/8/8/5r2/R7 w - - 0 1` (pawn f, gap 4, rook behind-file) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `5K2/1k3P2/8/8/8/2r5/8/R7 w - - 0 1` (pawn f, gap 4, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `5K2/1k3P2/8/8/8/7r/8/R7 w - - 0 1` (pawn f, gap 4, rook side-rank-k) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `5K2/rk3P2/8/8/8/8/8/R7 w - - 0 1` (pawn f, gap 4, rook beside-king-q) — too trivial (dtz=1)
- `5K2/1kr2P2/8/8/8/8/8/R7 w - - 0 1` (pawn f, gap 4, rook beside-king-k) — too trivial (dtz=3)
- `5K2/1k3P2/8/8/8/8/5r2/7R w - - 0 1` (pawn f, gap 4, rook behind-file) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `5K2/1k3P2/8/8/8/2r5/8/7R w - - 0 1` (pawn f, gap 4, rook side-rank-q) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `5K2/1k3P2/8/8/8/7r/8/7R w - - 0 1` (pawn f, gap 4, rook side-rank-k) — too trivial (dtz=1)
- `5K2/rk3P2/8/8/8/8/8/7R w - - 0 1` (pawn f, gap 4, rook beside-king-q) — too trivial (dtz=3)
- `5K2/1kr2P2/8/8/8/8/8/7R w - - 0 1` (pawn f, gap 4, rook beside-king-k) — too trivial (dtz=3)
- `5K2/1k3P2/8/8/8/8/8/r6R w - - 0 1` (pawn f, gap 4, rook far-corner) — too trivial (dtz=1)
- `1K6/1P1k4/8/8/8/8/1r6/R7 w - - 0 1` (pawn b, gap 2, rook behind-file) — too trivial (dtz=3)
- `1K6/1P1k4/8/8/8/r7/8/R7 w - - 0 1` (pawn b, gap 2, rook side-rank-q) — too trivial (dtz=1)
- `1K6/1P1k4/8/8/8/4r3/8/R7 w - - 0 1` (pawn b, gap 2, rook side-rank-k) — too trivial (dtz=3)
- `1K6/1Prk4/8/8/8/8/8/R7 w - - 0 1` (pawn b, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `1K6/1P1kr3/8/8/8/8/8/R7 w - - 0 1` (pawn b, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `1K6/1P1k4/8/8/8/8/8/R6r w - - 0 1` (pawn b, gap 2, rook far-corner) — too trivial (dtz=1)
- `1K6/1P1k4/8/8/8/8/1r6/7R w - - 0 1` (pawn b, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `1K6/1P1k4/8/8/8/r7/8/7R w - - 0 1` (pawn b, gap 2, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `1K6/1P1k4/8/8/8/4r3/8/7R w - - 0 1` (pawn b, gap 2, rook side-rank-k) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `1K6/1Prk4/8/8/8/8/8/7R w - - 0 1` (pawn b, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `1K6/1P1kr3/8/8/8/8/8/7R w - - 0 1` (pawn b, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `1K6/1P2k3/8/8/8/8/1r6/R7 w - - 0 1` (pawn b, gap 3, rook behind-file) — too trivial (dtz=3)
- `1K6/1P2k3/8/8/8/r7/8/R7 w - - 0 1` (pawn b, gap 3, rook side-rank-q) — too trivial (dtz=1)
- `1K6/1P2k3/8/8/8/4r3/8/R7 w - - 0 1` (pawn b, gap 3, rook side-rank-k) — too trivial (dtz=3)
- `1K6/1P1rk3/8/8/8/8/8/R7 w - - 0 1` (pawn b, gap 3, rook beside-king-q) — too trivial (dtz=3)
- `1K6/1P2kr2/8/8/8/8/8/R7 w - - 0 1` (pawn b, gap 3, rook beside-king-k) — too trivial (dtz=3)
- `1K6/1P2k3/8/8/8/8/8/R6r w - - 0 1` (pawn b, gap 3, rook far-corner) — too trivial (dtz=1)
- `1K6/1P2k3/8/8/8/r7/8/7R w - - 0 1` (pawn b, gap 3, rook side-rank-q) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `1K6/1P2k3/8/8/8/4r3/8/7R w - - 0 1` (pawn b, gap 3, rook side-rank-k) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `1K6/1P1rk3/8/8/8/8/8/7R w - - 0 1` (pawn b, gap 3, rook beside-king-q) — too trivial (dtz=3)
- `1K6/1P2kr2/8/8/8/8/8/7R w - - 0 1` (pawn b, gap 3, rook beside-king-k) — too trivial (dtz=3)
- `1K6/1P3k2/8/8/8/8/1r6/R7 w - - 0 1` (pawn b, gap 4, rook behind-file) — too trivial (dtz=3)
- `1K6/1P3k2/8/8/8/r7/8/R7 w - - 0 1` (pawn b, gap 4, rook side-rank-q) — too trivial (dtz=1)
- `1K6/1P3k2/8/8/8/4r3/8/R7 w - - 0 1` (pawn b, gap 4, rook side-rank-k) — too trivial (dtz=3)
- `1K6/1P2rk2/8/8/8/8/8/R7 w - - 0 1` (pawn b, gap 4, rook beside-king-q) — too trivial (dtz=3)
- `1K6/1P3kr1/8/8/8/8/8/R7 w - - 0 1` (pawn b, gap 4, rook beside-king-k) — too trivial (dtz=3)
- `1K6/1P3k2/8/8/8/8/8/R6r w - - 0 1` (pawn b, gap 4, rook far-corner) — too trivial (dtz=1)
- `1K6/1P3k2/8/8/8/8/1r6/7R w - - 0 1` (pawn b, gap 4, rook behind-file) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `1K6/1P3k2/8/8/8/4r3/8/7R w - - 0 1` (pawn b, gap 4, rook side-rank-k) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `1K6/1P2rk2/8/8/8/8/8/7R w - - 0 1` (pawn b, gap 4, rook beside-king-q) — too trivial (dtz=3)
- `1K6/1P3kr1/8/8/8/8/8/7R w - - 0 1` (pawn b, gap 4, rook beside-king-k) — too trivial (dtz=3)
- `6K1/4k1P1/8/8/8/8/6r1/R7 w - - 0 1` (pawn g, gap 2, rook behind-file) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `6K1/4k1P1/8/8/8/3r4/8/R7 w - - 0 1` (pawn g, gap 2, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `6K1/4k1P1/8/8/8/7r/8/R7 w - - 0 1` (pawn g, gap 2, rook side-rank-k) — duplicate of "c-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out|false|file)
- `6K1/3rk1P1/8/8/8/8/8/R7 w - - 0 1` (pawn g, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `6K1/4krP1/8/8/8/8/8/R7 w - - 0 1` (pawn g, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `6K1/4k1P1/8/8/8/8/6r1/7R w - - 0 1` (pawn g, gap 2, rook behind-file) — too trivial (dtz=3)
- `6K1/4k1P1/8/8/8/3r4/8/7R w - - 0 1` (pawn g, gap 2, rook side-rank-q) — too trivial (dtz=3)
- `6K1/4k1P1/8/8/8/7r/8/7R w - - 0 1` (pawn g, gap 2, rook side-rank-k) — too trivial (dtz=1)
- `6K1/3rk1P1/8/8/8/8/8/7R w - - 0 1` (pawn g, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `6K1/4krP1/8/8/8/8/8/7R w - - 0 1` (pawn g, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `6K1/4k1P1/8/8/8/8/8/r6R w - - 0 1` (pawn g, gap 2, rook far-corner) — too trivial (dtz=1)
- `6K1/3k2P1/8/8/8/8/6r1/R7 w - - 0 1` (pawn g, gap 3, rook behind-file) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `6K1/3k2P1/8/8/8/3r4/8/R7 w - - 0 1` (pawn g, gap 3, rook side-rank-q) — duplicate of "d-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out,build-bridge|false|file)
- `6K1/3k2P1/8/8/8/7r/8/R7 w - - 0 1` (pawn g, gap 3, rook side-rank-k) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `6K1/2rk2P1/8/8/8/8/8/R7 w - - 0 1` (pawn g, gap 3, rook beside-king-q) — too trivial (dtz=3)
- `6K1/3kr1P1/8/8/8/8/8/R7 w - - 0 1` (pawn g, gap 3, rook beside-king-k) — too trivial (dtz=3)
- `6K1/3k2P1/8/8/8/8/6r1/7R w - - 0 1` (pawn g, gap 3, rook behind-file) — too trivial (dtz=3)
- `6K1/3k2P1/8/8/8/3r4/8/7R w - - 0 1` (pawn g, gap 3, rook side-rank-q) — too trivial (dtz=3)
- `6K1/3k2P1/8/8/8/7r/8/7R w - - 0 1` (pawn g, gap 3, rook side-rank-k) — too trivial (dtz=1)
- `6K1/2rk2P1/8/8/8/8/8/7R w - - 0 1` (pawn g, gap 3, rook beside-king-q) — too trivial (dtz=3)
- `6K1/3kr1P1/8/8/8/8/8/7R w - - 0 1` (pawn g, gap 3, rook beside-king-k) — too trivial (dtz=3)
- `6K1/3k2P1/8/8/8/8/8/r6R w - - 0 1` (pawn g, gap 3, rook far-corner) — too trivial (dtz=1)
- `6K1/2k3P1/8/8/8/8/6r1/R7 w - - 0 1` (pawn g, gap 4, rook behind-file) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `6K1/2k3P1/8/8/8/3r4/8/R7 w - - 0 1` (pawn g, gap 4, rook side-rank-q) — duplicate of "d-file pawn, king cut off 4 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |cut-off-king,king-out,build-bridge|false|file,file)
- `6K1/2k3P1/8/8/8/7r/8/R7 w - - 0 1` (pawn g, gap 4, rook side-rank-k) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `6K1/1rk3P1/8/8/8/8/8/R7 w - - 0 1` (pawn g, gap 4, rook beside-king-q) — too trivial (dtz=3)
- `6K1/2kr2P1/8/8/8/8/8/R7 w - - 0 1` (pawn g, gap 4, rook beside-king-k) — too trivial (dtz=3)
- `6K1/2k3P1/8/8/8/8/6r1/7R w - - 0 1` (pawn g, gap 4, rook behind-file) — too trivial (dtz=3)
- `6K1/2k3P1/8/8/8/3r4/8/7R w - - 0 1` (pawn g, gap 4, rook side-rank-q) — too trivial (dtz=3)
- `6K1/2k3P1/8/8/8/7r/8/7R w - - 0 1` (pawn g, gap 4, rook side-rank-k) — too trivial (dtz=1)
- `6K1/1rk3P1/8/8/8/8/8/7R w - - 0 1` (pawn g, gap 4, rook beside-king-q) — too trivial (dtz=3)
- `6K1/2kr2P1/8/8/8/8/8/7R w - - 0 1` (pawn g, gap 4, rook beside-king-k) — too trivial (dtz=3)
- `6K1/2k3P1/8/8/8/8/8/r6R w - - 0 1` (pawn g, gap 4, rook far-corner) — too trivial (dtz=1)
- `K7/P1k5/8/8/8/3r4/8/7R w - - 0 1` (pawn a, gap 2, rook side-rank-k) — duplicate of "a-file pawn — does not win (rook-pawn exception)" (same signature: draw|0)
- `K7/Prk5/8/8/8/8/8/7R w - - 0 1` (pawn a, gap 2, rook beside-king-q) — too trivial (dtz=3)
- `K7/P1kr4/8/8/8/8/8/7R w - - 0 1` (pawn a, gap 2, rook beside-king-k) — duplicate of "a-file pawn — does not win (rook-pawn exception)" (same signature: draw|0)
- `K7/P2k4/8/8/8/3r4/8/7R w - - 0 1` (pawn a, gap 3, rook side-rank-k) — duplicate of "a-file pawn, king cut off 3 files toward the kingside, defender checks from behind, along the pawn's file" (same signature: |king-out|true|file,file,file,file)
- `K7/P2rk3/8/8/8/8/8/7R w - - 0 1` (pawn a, gap 4, rook beside-king-q) — too trivial (dtz=3)
- `K7/P3kr2/8/8/8/8/8/7R w - - 0 1` (pawn a, gap 4, rook beside-king-k) — duplicate of "f-file pawn, king cut off 2 files toward the queenside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out|false|file,file)
- `7K/5k1P/8/8/8/8/7r/R7 w - - 0 1` (pawn h, gap 2, rook behind-file) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `7K/4rk1P/8/8/8/8/8/R7 w - - 0 1` (pawn h, gap 2, rook beside-king-q) — duplicate of "h-file pawn — does not win (rook-pawn exception)" (same signature: draw|7)
- `7K/5krP/8/8/8/8/8/R7 w - - 0 1` (pawn h, gap 2, rook beside-king-k) — too trivial (dtz=3)
- `7K/4k2P/8/8/8/8/7r/R7 w - - 0 1` (pawn h, gap 3, rook behind-file) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `7K/3rk2P/8/8/8/8/8/R7 w - - 0 1` (pawn h, gap 3, rook beside-king-q) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `7K/4kr1P/8/8/8/8/8/R7 w - - 0 1` (pawn h, gap 3, rook beside-king-k) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `7K/3k3P/8/8/8/8/7r/R7 w - - 0 1` (pawn h, gap 4, rook behind-file) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `7K/3k3P/8/8/8/4r3/8/R7 w - - 0 1` (pawn h, gap 4, rook side-rank-q) — exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line
- `7K/2rk3P/8/8/8/8/8/R7 w - - 0 1` (pawn h, gap 4, rook beside-king-q) — duplicate of "c-file pawn, king cut off 2 files toward the kingside, defender checks from the side (rook toward the kingside), along a rank" (same signature: |cut-off-king,king-out|false|file)
- `7K/3kr2P/8/8/8/8/8/R7 w - - 0 1` (pawn h, gap 4, rook beside-king-k) — too trivial (dtz=3)
