# Trade or Don't Trade — proposed line list

Generated 2026-09-20T21:12:10.926Z. Searched 1380 candidates.

Every entry is a K+R+P vs K+R position (White up a pawn) where the rooks can
trade. Both the R+P vs R position AND the resulting K+P vs K after the trade
are independently tablebase-verified. "Trading wins" entries: the resulting pawn
ending is still a win. "Trading throws it away" entries: the position is winning
overall, but this specific trade leads to only a draw.

## Trading wins

| # | Name | Start FEN | Trade move | Position after trade | After-trade result |
|---|---|---|---|---|---|
| 1 | b3 pawn, rooks on the a-file — trading wins | `8/2k5/r7/8/8/1P6/R7/K7 w - - 0 1` | Rxa6 | `8/2k5/R7/8/8/1P6/8/K7 b - - 0 1` | loss |
| 2 | b3 pawn, rooks on the a-file — trading wins | `2k5/8/r7/8/8/1P6/R7/K7 w - - 0 1` | Rxa6 | `2k5/8/R7/8/8/1P6/8/K7 b - - 0 1` | loss |
| 3 | b3 pawn, rooks on the a-file — trading wins | `8/r1k5/8/8/8/1P6/R7/K7 w - - 0 1` | Rxa7+ | `8/R1k5/8/8/8/1P6/8/K7 b - - 0 1` | loss |
| 4 | b3 pawn, rooks on the a-file — trading wins | `2k5/r7/8/8/8/1P6/R7/K7 w - - 0 1` | Rxa7 | `2k5/R7/8/8/8/1P6/8/K7 b - - 0 1` | loss |
| 5 | b3 pawn, rooks on the a-file — trading wins | `r7/2k5/8/8/8/1P6/R7/K7 w - - 0 1` | Rxa8 | `R7/2k5/8/8/8/1P6/8/K7 b - - 0 1` | loss |
| 6 | b3 pawn, rooks on the a-file — trading wins | `r1k5/8/8/8/8/1P6/R7/K7 w - - 0 1` | Rxa8+ | `R1k5/8/8/8/8/1P6/8/K7 b - - 0 1` | loss |
| 7 | b3 pawn, rooks on the a-file — trading wins | `8/2k5/r7/8/8/RP6/8/K7 w - - 0 1` | Rxa6 | `8/2k5/R7/8/8/1P6/8/K7 b - - 0 1` | loss |
| 8 | b3 pawn, rooks on the a-file — trading wins | `2k5/8/r7/8/8/RP6/8/K7 w - - 0 1` | Rxa6 | `2k5/8/R7/8/8/1P6/8/K7 b - - 0 1` | loss |
| 9 | b3 pawn, rooks on the a-file — trading wins | `8/2k5/r7/8/8/RP6/K7/8 w - - 0 1` | Rxa6 | `8/2k5/R7/8/8/1P6/K7/8 b - - 0 1` | loss |
| 10 | b3 pawn, rooks on the a-file — trading wins | `2k5/8/r7/8/8/RP6/K7/8 w - - 0 1` | Rxa6 | `2k5/8/R7/8/8/1P6/K7/8 b - - 0 1` | loss |

## Trading throws it away

| # | Name | Start FEN | Trade move | Position after trade | After-trade result |
|---|---|---|---|---|---|
| 1 | f5 pawn, rooks on the h-file — trading throws it away | `7r/6k1/8/5P2/8/8/8/4K2R w - - 0 1` | Rxh8 | `7R/6k1/8/5P2/8/8/8/4K3 b - - 0 1` | draw |
| 2 | f5 pawn, rooks on the h-file — trading throws it away | `7r/6k1/8/5P2/8/8/4K3/7R w - - 0 1` | Rxh8 | `7R/6k1/8/5P2/8/8/4K3/8 b - - 0 1` | draw |
| 3 | f5 pawn, rooks on the h-file — trading throws it away | `7r/6k1/8/5P2/8/8/7R/4K3 w - - 0 1` | Rxh8 | `7R/6k1/8/5P2/8/8/8/4K3 b - - 0 1` | draw |
| 4 | f5 pawn, rooks on the h-file — trading throws it away | `7r/6k1/8/5P2/8/8/4K2R/8 w - - 0 1` | Rxh8 | `7R/6k1/8/5P2/8/8/4K3/8 b - - 0 1` | draw |
| 5 | f5 pawn, rooks on the h-file — trading throws it away | `7r/6k1/8/5P2/8/7R/8/4K3 w - - 0 1` | Rxh8 | `7R/6k1/8/5P2/8/8/8/4K3 b - - 0 1` | draw |
| 6 | f5 pawn, rooks on the h-file — trading throws it away | `7r/6k1/8/5P2/8/7R/4K3/8 w - - 0 1` | Rxh8 | `7R/6k1/8/5P2/8/8/4K3/8 b - - 0 1` | draw |
| 7 | f6 pawn, rooks on the h-file — trading throws it away | `6kr/8/5P2/8/8/8/8/4K2R w - - 0 1` | Rxh8+ | `6kR/8/5P2/8/8/8/8/4K3 b - - 0 1` | draw |
| 8 | f6 pawn, rooks on the h-file — trading throws it away | `6kr/8/5P2/8/8/8/4K3/7R w - - 0 1` | Rxh8+ | `6kR/8/5P2/8/8/8/4K3/8 b - - 0 1` | draw |
| 9 | f6 pawn, rooks on the h-file — trading throws it away | `6kr/8/5P2/8/8/8/7R/4K3 w - - 0 1` | Rxh8+ | `6kR/8/5P2/8/8/8/8/4K3 b - - 0 1` | draw |
| 10 | f6 pawn, rooks on the h-file — trading throws it away | `6kr/8/5P2/8/8/8/4K2R/8 w - - 0 1` | Rxh8+ | `6kR/8/5P2/8/8/8/4K3/8 b - - 0 1` | draw |

## Rejection summary

notWin=259, noTradeMove=3, tradeProbeFail=0, duplicate/mirror=0