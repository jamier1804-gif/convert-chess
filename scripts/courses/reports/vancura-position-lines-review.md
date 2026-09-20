# Vancura Defense — proposed line list

Generated 2026-09-20T17:50:05.140Z. Searched 108 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | e-file — pawn on the 6th (typical), attacking rook already forced in front to shield it, defending king in the near corner | `8/4r3/1R2p3/4k3/8/8/8/7K w - - 0 1` | draw | 0 | K,R,R,R | rank |
| 2 | e-file — pawn on the 7th (about to queen), attacking rook already forced in front to shield it, defending king in the near corner | `4r3/1R2p3/4k3/8/8/8/8/7K w - - 0 1` | draw | 0 | R,K,K,K | rank, file |
| 3 | d-file — pawn on the 6th (typical), attacking rook already forced in front to shield it, defending king in the near corner | `8/3r4/3p4/3k4/6R1/8/8/K7 w - - 0 1` | draw | 0 | K,K,R,R | — |
| 4 | d-file — pawn on the 7th (about to queen), attacking rook already forced in front to shield it, defending king in the near corner | `3r4/3p4/3k4/6R1/8/8/8/K7 w - - 0 1` | draw | 0 | K,R,K,R | file, rank |
| 5 | c-file — pawn on the 6th (typical), attacking rook already forced in front to shield it, defending king in the near corner | `8/2r5/2p3R1/2k5/8/8/8/K7 w - - 0 1` | draw | 0 | K,R,K,K | — |
| 6 | c-file — pawn on the 5th (earlier), attacking rook already forced in front to shield it, defending king in the near corner | `8/8/2r5/2p5/2k5/6R1/8/K7 w - - 0 1` | draw | 0 | K,K,K,R | rank, rank |
| 7 | c-file — pawn on the 7th (about to queen), attacking rook already forced in front to shield it, defending king in the near corner | `2r5/2p3R1/2k5/8/8/8/8/K7 w - - 0 1` | draw | 0 | R,R,R,R | — |
| 8 | f-file — pawn on the 6th (typical), attacking rook already forced in front to shield it, defending king in the near corner | `8/5r2/5p2/5k2/1R6/8/8/7K w - - 0 1` | draw | 0 | K,R,K,K | rank, rank |
| 9 | b-file — pawn on the 6th (typical), attacking rook already forced in front to shield it, defending king in the near corner | `8/1r6/1p4R1/1k6/8/8/8/K7 w - - 0 1` | draw | 0 | K,R,R,R | rank, rank, file |
| 10 | b-file — pawn on the 6th (typical), attacking rook already forced in front to shield it, defending king in the near corner | `8/1r6/1p6/1k6/6R1/8/8/K7 w - - 0 1` | draw | 0 | R,R,K,R | file, rank |
| 11 | b-file — pawn on the 5th (earlier), attacking rook already forced in front to shield it, defending king in the near corner | `8/8/1r6/1p4R1/1k6/8/8/K7 w - - 0 1` | draw | 0 | K,R,K,R | — |
| 12 | b-file — pawn on the 7th (about to queen), attacking rook already forced in front to shield it, defending king in the near corner | `1r6/1p4R1/1k6/8/8/8/8/K7 w - - 0 1` | draw | 0 | R,K,R,R | rank |
| 13 | b-file — pawn on the 7th (about to queen), attacking rook already forced in front to shield it, defending king in the near corner | `1r6/1p6/1k6/6R1/8/8/8/K7 w - - 0 1` | draw | 0 | K,R,K,R | rank, file, file, file |

## Rejected candidates

| Reason | Count |
|---|---|
| terminal or check at the start | 36 |
| not a draw for White (category=loss) | 33 |
| exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line | 10 |
| tablebase lookup failed | 6 |
| probe failed: tablebase lookup failed at 8/5r2/4p3/4k3/R7/8/6K1/8 b - - 3 2 | 1 |
| probe failed: tablebase lookup failed at 8/8/4r3/4p3/1R2k3/8/8/7K b - - 1 1 | 1 |
| probe failed: tablebase lookup failed at 8/8/4r3/4p3/4k3/6R1/8/7K b - - 1 1 | 1 |
| probe failed: tablebase lookup failed at 5r2/4p3/3k4/2R5/8/8/6K1/8 w - - 4 3 | 1 |
| probe failed: tablebase lookup failed at 8/2r5/2p5/2k5/8/8/6R1/K7 b - - 1 1 | 1 |
| probe failed: tablebase lookup failed at 8/8/8/8/1kp5/7R/1K2r3/8 w - - 2 5 | 1 |
| probe failed: tablebase lookup failed at 3r4/8/8/1kp5/8/1K4R1/8/8 b - - 5 6 | 1 |
| probe failed: tablebase lookup failed at 8/8/5r2/1R3p2/5k2/8/6K1/8 b - - 1 1 | 1 |
| duplicate of "..." (same signature: K,R,R,R|rank|cap:false) | 1 |
| probe failed: tablebase lookup failed at 8/8/8/6pk/1r6/5RK1/8/8 b - - 11 6 | 1 |
