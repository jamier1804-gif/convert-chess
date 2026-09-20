# Bishop vs Knight — proposed line list

Generated 2026-09-20T21:57:32.364Z. Searched 185 geometries.

This topic is mostly positional judgement, not a forced technique — a bare
win/draw split doesn't capture "which piece is generally better." Each
geometry was tried BOTH ways (White knight vs Black bishop, and White bishop vs
Black knight, same king/pawn squares) and only kept if the piece assignment
actually flips the tablebase result — that's the only genuinely verifiable claim
available here. 145 of 185 tried geometries gave the SAME result either way
(piece type didn't matter) and were rejected.

Of the 16 that DID flip, most were near-duplicates of each other (same pawn
file, same idea, king or knight shifted one square) — real distinctness
here is much thinner than the raw accepted count suggests. Curated down to 5
genuinely different configurations: three knight-wins/bishop-draws examples on
different knight squares, one bishop-wins/knight-draws example (the other
direction of the flip), and one on a different pawn file.

## Shipped candidates (curated from 16 accepted, see git history for the full list)

| # | Name | Start FEN | N-vs-B result | B-vs-N result |
|---|---|---|---|---|
| 1 | a4 pawn — with a knight this wins, with a bishop in the same spot it only draws | `k7/8/b7/1K6/P2N4/8/8/8 w - - 0 1` | win | draw |
| 2 | a4 pawn — with a bishop this wins, with a knight in the same spot it only draws | `8/k7/1n6/1K6/P2B4/8/8/8 w - - 0 1` | draw | win |
| 3 | a4 pawn — with a knight this wins, with a bishop in the same spot it only draws | `k7/8/b7/1K6/P7/4N3/8/8 w - - 0 1` | win | draw |
| 4 | a4 pawn — with a knight this wins, with a bishop in the same spot it only draws | `k7/8/b7/1K6/P7/2N5/8/8 w - - 0 1` | win | draw |
| 5 | c4 pawn — with a knight this wins, with a bishop in the same spot it only draws | `8/2k5/2b5/1K6/2PN4/8/8/8 w - - 0 1` | win | draw |
