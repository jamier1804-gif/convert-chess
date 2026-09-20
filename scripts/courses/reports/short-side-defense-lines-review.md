# Short-Side Defense — proposed line list

Generated 2026-09-20T18:52:03.953Z. Searched 288 candidate positions.

## Accepted candidates

| # | Name | Start FEN | Result | DTZ | First moves | Check directions |
|---|---|---|---|---|---|---|
| 1 | d-file — defending king/rook confined to the kingside (short side), attacking rook cutting off on the long side at rank 1, defending rook on g1 | `6K1/8/3k4/3p4/8/8/8/r5R1 w - - 0 1` | draw | 0 | R,K,R,K | file |
| 2 | c-file — defending king/rook confined to the kingside (short side), attacking rook cutting off on the long side at rank 1, defending rook on g1 | `6K1/8/2k5/2p5/8/8/8/r5R1 w - - 0 1` | draw | 0 | R,K,K,P | file |
| 3 | c-file — defending king/rook confined to the kingside (short side), attacking rook cutting off on the long side at rank 1, defending rook on h1 | `6K1/8/2k5/2p5/8/8/8/r6R w - - 0 1` | draw | 0 | R,K,R,K | — |
| 4 | e-file — defending king/rook confined to the kingside (short side), attacking rook cutting off on the long side at rank 1, defending rook on g1 | `7K/8/4k3/4p3/8/8/8/r5R1 w - - 0 1` | draw | 0 | R,K,R,K | file, file, file, file |
| 5 | d-file — defending king/rook confined to the kingside (short side), attacking rook cutting off on the long side at rank 1, defending rook on g1 | `7K/8/3k4/3p4/8/8/8/r5R1 w - - 0 1` | draw | 0 | R,K,R,P | file |
| 6 | e-file — defending king/rook confined to the kingside (short side), attacking rook cutting off on the long side at rank 1, defending rook on h1 | `7K/8/4k3/4p3/8/8/8/r6R w - - 0 1` | draw | 0 | R,K,R,K | file, file |
| 7 | c-file — defending king/rook confined to the kingside (short side), attacking rook cutting off on the long side at rank 1, defending rook on h1 | `7K/8/2k5/2p5/8/8/8/r6R w - - 0 1` | draw | 0 | R,K,K,P | rank |
| 8 | c-file — defending king/rook confined to the kingside (short side), attacking rook cutting off on the long side at rank 2, defending rook on g2 | `6K1/8/2k5/2p5/8/8/r5R1/8 w - - 0 1` | draw | 0 | R,K,K,K | — |
| 9 | d-file — defending king/rook confined to the kingside (short side), attacking rook cutting off on the long side at rank 2, defending rook on h2 | `6K1/8/3k4/3p4/8/8/r6R/8 w - - 0 1` | draw | 0 | R,K,K,P | — |
| 10 | c-file — defending king/rook confined to the kingside (short side), attacking rook cutting off on the long side at rank 2, defending rook on h2 | `6K1/8/2k5/2p5/8/8/r6R/8 w - - 0 1` | draw | 0 | R,K,K,K | rank |
| 11 | f-file — defending king/rook confined to the kingside (short side), attacking rook cutting off on the long side at rank 2, defending rook on h2 | `7K/8/5k2/5p2/8/8/r6R/8 w - - 0 1` | draw | 0 | R,K,R,P | rank |
| 12 | e-file — defending king/rook confined to the kingside (short side), attacking rook cutting off on the long side at rank 3, defending rook on h3 | `6K1/8/4k3/4p3/8/r6R/8/8 w - - 0 1` | draw | 0 | R,K,R,P | — |
| 13 | e-file — defending king/rook confined to the queenside (short side), attacking rook cutting off on the long side at rank 3, defending rook on b3 | `K7/8/4k3/4p3/8/1R5r/8/8 w - - 0 1` | draw | 0 | R,K,R,K | file, file, file |

## Rejected candidates

| Reason | Count |
|---|---|
| not a draw for White (category=loss) | 189 |
| not a draw for White (category=win) | 20 |
| duplicate of "..." (same signature: R,K,R,K||cap:true) | 12 |
| exact mirror (or duplicate) of an already-accepted line — that's a Practice variant, not a new line | 12 |
| duplicate of "..." (same signature: R,K,R,K|file|cap:true) | 9 |
| duplicate of "..." (same signature: R,K,R,P||cap:true) | 7 |
| duplicate of "..." (same signature: R,K,R,P|file|cap:true) | 4 |
| tablebase lookup failed | 4 |
| duplicate of "..." (same signature: R,K,R,P|rank|cap:true) | 4 |
| probe failed: tablebase lookup failed at 6K1/8/8/4pk2/8/8/R7/8 w - - 1 2 | 2 |
| probe failed: tablebase lookup failed at 7K/8/4k3/4p3/8/R7/8/8 b - - 0 1 | 2 |
| duplicate of "..." (same signature: R,K,K,K||cap:true) | 2 |
| probe failed: tablebase lookup failed at 8/6K1/8/R3p3/5k2/8/8/8 b - - 4 3 | 1 |
| duplicate of "..." (same signature: R,K,K,P|file|cap:true) | 1 |
| duplicate of "..." (same signature: R,K,K,P||cap:true) | 1 |
| duplicate of "..." (same signature: R,K,R,K|file,file,file,file|cap:true) | 1 |
| duplicate of "..." (same signature: R,K,R,K|file,file|cap:true) | 1 |
| probe failed: tablebase lookup failed at 8/1K6/8/3k4/4p3/8/7R/8 w - - 0 4 | 1 |
| probe failed: tablebase lookup failed at 1K6/8/4k3/4p3/8/8/7R/8 b - - 0 1 | 1 |
| probe failed: tablebase lookup failed at 8/1K6/8/3kp3/8/7R/8/8 b - - 2 2 | 1 |
