# Lucena lesson — generation review report

Generated 2026-09-20T14:28:19.230Z

## Canonical position

FEN: `3K4/3P1k2/8/8/8/8/3r4/R7 w - - 0 1`
Tablebase: win, dtz=11
[Open in Lichess analysis](https://lichess.org/analysis/standard/3K4%2F3P1k2%2F8%2F8%2F8%2F8%2F3r4%2FR7_w_-_-_0_1)

## Plan checkpoints reached

- **Cut off the king** (`cut-off-king`): ply 1
- **King out** (`king-out`): ply 5
- **Build the bridge** (`build-bridge`): ply 9

## Main line

| Ply | Mover | Move | Checkpoint | Coach text | Verified |
|---|---|---|---|---|---|
| 1 | white | Re1 | cut-off-king |  | — |
| 2 | black | Rc2 |  |  | — |
| 3 | white | Rf1+ |  |  | — |
| 4 | black | Kg7 |  |  | — |
| 5 | white | Ke7 | king-out |  | — |
| 6 | black | Re2+ |  |  | — |
| 7 | white | Kd8 |  |  | — |
| 8 | black | Rc2 |  |  | — |
| 9 | white | Rf4 | build-bridge |  | — |
| 10 | black | Rc1 |  |  | — |
| 11 | white | Ke7 |  |  | — |
| 12 | black | Re1+ |  |  | — |
| 13 | white | Kd6 |  |  | — |
| 14 | black | Rd1+ |  |  | — |
| 15 | white | Kc6 |  |  | — |
| 16 | black | Kg6 |  |  | — |
| 17 | white | Rc4 |  |  | — |
| 18 | black | Kg7 |  |  | — |
| 19 | white | Kc7 |  |  | — |
| 20 | black | Rh1 |  |  | — |
| 21 | white | Rg4+ |  |  | — |
| 22 | black | Kf7 |  |  | — |
| 23 | white | Rf4+ |  |  | — |
| 24 | black | Ke6 |  |  | — |
| 25 | white | Re4+ |  |  | — |
| 26 | black | Kf7 |  |  | — |
| 27 | white | Rf4+ |  |  | — |
| 28 | black | Kg6 |  |  | — |
| 29 | white | Rg4+ |  |  | — |
| 30 | black | Kf5 |  |  | — |
| 31 | white | Rg5+ |  |  | — |
| 32 | black | Kxg5 |  |  | — |
| 33 | white | d8=Q+ |  |  | — |

## Flagged issues (steps that ship without coach text)

- **Ply 1 (Re1)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 3 (Rf1+)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 5 (Ke7)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 9 (Rf4)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 11 (Ke7)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 13 (Kd6)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 15 (Kc6)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 17 (Rc4)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 19 (Kc7)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 21 (Rg4+)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 23 (Rf4+)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 25 (Re4+)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 27 (Rf4+)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 29 (Rg4+)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 31 (Rg5+)**: Claude API unavailable for this run (see pre-flight check above)
- **Ply 33 (d8=Q+)**: Claude API unavailable for this run (see pre-flight check above)

## Full move list with FENs

**1. Re1**
- Before: `3K4/3P1k2/8/8/8/8/3r4/R7 w - - 0 1` — [analysis](https://lichess.org/analysis/standard/3K4%2F3P1k2%2F8%2F8%2F8%2F8%2F3r4%2FR7_w_-_-_0_1)
- After: `3K4/3P1k2/8/8/8/8/3r4/4R3 b - - 1 1`
- Alternatives: Ra2 (throws the win away), Rd1 (throws the win away)

**2. ... Rc2**
- Before: `3K4/3P1k2/8/8/8/8/3r4/4R3 b - - 1 1` — [analysis](https://lichess.org/analysis/standard/3K4%2F3P1k2%2F8%2F8%2F8%2F8%2F3r4%2F4R3_b_-_-_1_1)
- After: `3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 2 2`
- Alternatives: Rf2 (still loses (best try)), Rd3 (still loses (best try))

**3. Rf1+**
- Before: `3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 2 2` — [analysis](https://lichess.org/analysis/standard/3K4%2F3P1k2%2F8%2F8%2F8%2F8%2F2r5%2F4R3_w_-_-_2_2)
- After: `3K4/3P1k2/8/8/8/8/2r5/5R2 b - - 3 2`
- Alternatives: Rc1 (only draws), Re6 (only draws), Re2 (throws the win away)

**4. ... Kg7**
- Before: `3K4/3P1k2/8/8/8/8/2r5/5R2 b - - 3 2` — [analysis](https://lichess.org/analysis/standard/3K4%2F3P1k2%2F8%2F8%2F8%2F8%2F2r5%2F5R2_b_-_-_3_2)
- After: `3K4/3P2k1/8/8/8/8/2r5/5R2 w - - 4 3`
- Alternatives: Kg6 (still loses (best try)), Ke6 (still loses (best try))

**5. Ke7**
- Before: `3K4/3P2k1/8/8/8/8/2r5/5R2 w - - 4 3` — [analysis](https://lichess.org/analysis/standard/3K4%2F3P2k1%2F8%2F8%2F8%2F8%2F2r5%2F5R2_w_-_-_4_3)
- After: `8/3PK1k1/8/8/8/8/2r5/5R2 b - - 5 3`
- Alternatives: Rc1 (only draws), Rf2 (only draws), Rf6 (only draws), Rf7+ (only draws)

**6. ... Re2+**
- Before: `8/3PK1k1/8/8/8/8/2r5/5R2 b - - 5 3` — [analysis](https://lichess.org/analysis/standard/8%2F3PK1k1%2F8%2F8%2F8%2F8%2F2r5%2F5R2_b_-_-_5_3)
- After: `8/3PK1k1/8/8/8/8/4r3/5R2 w - - 6 4`
- Alternatives: Rd2 (still loses (best try)), Rc7 (still loses (best try))

**7. Kd8**
- Before: `8/3PK1k1/8/8/8/8/4r3/5R2 w - - 6 4` — [analysis](https://lichess.org/analysis/standard/8%2F3PK1k1%2F8%2F8%2F8%2F8%2F4r3%2F5R2_w_-_-_6_4)
- After: `3K4/3P2k1/8/8/8/8/4r3/5R2 b - - 7 4`
- Alternatives: Kd6 (still wins)

**8. ... Rc2**
- Before: `3K4/3P2k1/8/8/8/8/4r3/5R2 b - - 7 4` — [analysis](https://lichess.org/analysis/standard/3K4%2F3P2k1%2F8%2F8%2F8%2F8%2F4r3%2F5R2_b_-_-_7_4)
- After: `3K4/3P2k1/8/8/8/8/2r5/5R2 w - - 8 5`
- Alternatives: Rd2 (still loses (best try)), Ra2 (still loses (best try))

**9. Rf4**
- Before: `3K4/3P2k1/8/8/8/8/2r5/5R2 w - - 8 5` — [analysis](https://lichess.org/analysis/standard/3K4%2F3P2k1%2F8%2F8%2F8%2F8%2F2r5%2F5R2_w_-_-_8_5)
- After: `3K4/3P2k1/8/8/5R2/8/2r5/8 b - - 9 5`
- Alternatives: Rc1 (only draws), Rf2 (only draws), Rf6 (only draws), Rf7+ (only draws)

**10. ... Rc1**
- Before: `3K4/3P2k1/8/8/5R2/8/2r5/8 b - - 9 5` — [analysis](https://lichess.org/analysis/standard/3K4%2F3P2k1%2F8%2F8%2F5R2%2F8%2F2r5%2F8_b_-_-_9_5)
- After: `3K4/3P2k1/8/8/5R2/8/8/2r5 w - - 10 6`
- Alternatives: Kg6 (still loses (best try)), Rc3 (still loses (best try))

**11. Ke7**
- Before: `3K4/3P2k1/8/8/5R2/8/8/2r5 w - - 10 6` — [analysis](https://lichess.org/analysis/standard/3K4%2F3P2k1%2F8%2F8%2F5R2%2F8%2F8%2F2r5_w_-_-_10_6)
- After: `8/3PK1k1/8/8/5R2/8/8/2r5 b - - 11 6`
- Alternatives: Rf1 (only draws), Rc4 (only draws), Rf6 (only draws), Rf7+ (only draws)

**12. ... Re1+**
- Before: `8/3PK1k1/8/8/5R2/8/8/2r5 b - - 11 6` — [analysis](https://lichess.org/analysis/standard/8%2F3PK1k1%2F8%2F8%2F5R2%2F8%2F8%2F2r5_b_-_-_11_6)
- After: `8/3PK1k1/8/8/5R2/8/8/4r3 w - - 12 7`
- Alternatives: Rd1 (still loses (best try)), Rc7 (still loses (best try))

**13. Kd6**
- Before: `8/3PK1k1/8/8/5R2/8/8/4r3 w - - 12 7` — [analysis](https://lichess.org/analysis/standard/8%2F3PK1k1%2F8%2F8%2F5R2%2F8%2F8%2F4r3_w_-_-_12_7)
- After: `8/3P2k1/3K4/8/5R2/8/8/4r3 b - - 13 7`
- Alternatives: Re4 (only draws), Kd8 (still wins)

**14. ... Rd1+**
- Before: `8/3P2k1/3K4/8/5R2/8/8/4r3 b - - 13 7` — [analysis](https://lichess.org/analysis/standard/8%2F3P2k1%2F3K4%2F8%2F5R2%2F8%2F8%2F4r3_b_-_-_13_7)
- After: `8/3P2k1/3K4/8/5R2/8/8/3r4 w - - 14 8`
- Alternatives: Ra1 (still loses (best try)), Rb1 (still loses (best try))

**15. Kc6**
- Before: `8/3P2k1/3K4/8/5R2/8/8/3r4 w - - 14 8` — [analysis](https://lichess.org/analysis/standard/8%2F3P2k1%2F3K4%2F8%2F5R2%2F8%2F8%2F3r4_w_-_-_14_8)
- After: `8/3P2k1/2K5/8/5R2/8/8/3r4 b - - 15 8`
- Alternatives: Kc5 (only draws), Ke5 (only draws), Rd4 (only draws)

**16. ... Kg6**
- Before: `8/3P2k1/2K5/8/5R2/8/8/3r4 b - - 15 8` — [analysis](https://lichess.org/analysis/standard/8%2F3P2k1%2F2K5%2F8%2F5R2%2F8%2F8%2F3r4_b_-_-_15_8)
- After: `8/3P4/2K3k1/8/5R2/8/8/3r4 w - - 16 9`
- Alternatives: Kh6 (still loses (best try)), Rc1+ (still loses (best try))

**17. Rc4**
- Before: `8/3P4/2K3k1/8/5R2/8/8/3r4 w - - 16 9` — [analysis](https://lichess.org/analysis/standard/8%2F3P4%2F2K3k1%2F8%2F5R2%2F8%2F8%2F3r4_w_-_-_16_9)
- After: `8/3P4/2K3k1/8/2R5/8/8/3r4 b - - 17 9`
- Alternatives: d8=Q (only draws), d8=R (only draws), d8=B (only draws), d8=N (only draws)

**18. ... Kg7**
- Before: `8/3P4/2K3k1/8/2R5/8/8/3r4 b - - 17 9` — [analysis](https://lichess.org/analysis/standard/8%2F3P4%2F2K3k1%2F8%2F2R5%2F8%2F8%2F3r4_b_-_-_17_9)
- After: `8/3P2k1/2K5/8/2R5/8/8/3r4 w - - 18 10`
- Alternatives: Kf6 (still loses (best try)), Kf7 (still loses (best try))

**19. Kc7**
- Before: `8/3P2k1/2K5/8/2R5/8/8/3r4 w - - 18 10` — [analysis](https://lichess.org/analysis/standard/8%2F3P2k1%2F2K5%2F8%2F2R5%2F8%2F8%2F3r4_w_-_-_18_10)
- After: `8/2KP2k1/8/8/2R5/8/8/3r4 b - - 19 10`
- Alternatives: d8=Q (only draws), d8=R (only draws), d8=B (only draws), d8=N (only draws)

**20. ... Rh1**
- Before: `8/2KP2k1/8/8/2R5/8/8/3r4 b - - 19 10` — [analysis](https://lichess.org/analysis/standard/8%2F2KP2k1%2F8%2F8%2F2R5%2F8%2F8%2F3r4_b_-_-_19_10)
- After: `8/2KP2k1/8/8/2R5/8/8/7r w - - 20 11`
- Alternatives: Kf6 (still loses (best try)), Kf7 (still loses (best try))

**21. Rg4+**
- Before: `8/2KP2k1/8/8/2R5/8/8/7r w - - 20 11` — [analysis](https://lichess.org/analysis/standard/8%2F2KP2k1%2F8%2F8%2F2R5%2F8%2F8%2F7r_w_-_-_20_11)
- After: `8/2KP2k1/8/8/6R1/8/8/7r b - - 21 11`
- Alternatives: d8=B (only draws), d8=N (only draws), Rc1 (only draws)

**22. ... Kf7**
- Before: `8/2KP2k1/8/8/6R1/8/8/7r b - - 21 11` — [analysis](https://lichess.org/analysis/standard/8%2F2KP2k1%2F8%2F8%2F6R1%2F8%2F8%2F7r_b_-_-_21_11)
- After: `8/2KP1k2/8/8/6R1/8/8/7r w - - 22 12`
- Alternatives: Kh6 (still loses (best try)), Kh7 (still loses (best try))

**23. Rf4+**
- Before: `8/2KP1k2/8/8/6R1/8/8/7r w - - 22 12` — [analysis](https://lichess.org/analysis/standard/8%2F2KP1k2%2F8%2F8%2F6R1%2F8%2F8%2F7r_w_-_-_22_12)
- After: `8/2KP1k2/8/8/5R2/8/8/7r b - - 23 12`
- Alternatives: d8=B (only draws), d8=N+ (only draws), Kb6 (only draws), Kb7 (only draws)

**24. ... Ke6**
- Before: `8/2KP1k2/8/8/5R2/8/8/7r b - - 23 12` — [analysis](https://lichess.org/analysis/standard/8%2F2KP1k2%2F8%2F8%2F5R2%2F8%2F8%2F7r_b_-_-_23_12)
- After: `8/2KP4/4k3/8/5R2/8/8/7r w - - 24 13`
- Alternatives: Kg6 (still loses (best try)), Kg7 (still loses (best try))

**25. Re4+**
- Before: `8/2KP4/4k3/8/5R2/8/8/7r w - - 24 13` — [analysis](https://lichess.org/analysis/standard/8%2F2KP4%2F4k3%2F8%2F5R2%2F8%2F8%2F7r_w_-_-_24_13)
- After: `8/2KP4/4k3/8/4R3/8/8/7r b - - 25 13`
- Alternatives: d8=B (only draws), d8=N+ (only draws), Rf5 (only draws), Rf7 (only draws)

**26. ... Kf7**
- Before: `8/2KP4/4k3/8/4R3/8/8/7r b - - 25 13` — [analysis](https://lichess.org/analysis/standard/8%2F2KP4%2F4k3%2F8%2F4R3%2F8%2F8%2F7r_b_-_-_25_13)
- After: `8/2KP1k2/8/8/4R3/8/8/7r w - - 26 14`
- Alternatives: Kf5 (still loses (best try)), Kd5 (still loses (best try))

**27. Rf4+**
- Before: `8/2KP1k2/8/8/4R3/8/8/7r w - - 26 14` — [analysis](https://lichess.org/analysis/standard/8%2F2KP1k2%2F8%2F8%2F4R3%2F8%2F8%2F7r_w_-_-_26_14)
- After: `8/2KP1k2/8/8/5R2/8/8/7r b - - 27 14`
- Alternatives: d8=B (only draws), d8=N+ (only draws)

**28. ... Kg6**
- Before: `8/2KP1k2/8/8/5R2/8/8/7r b - - 27 14` — [analysis](https://lichess.org/analysis/standard/8%2F2KP1k2%2F8%2F8%2F5R2%2F8%2F8%2F7r_b_-_-_27_14)
- After: `8/2KP4/6k1/8/5R2/8/8/7r w - - 28 15`
- Alternatives: Ke6 (still loses (best try)), Kg7 (still loses (best try))

**29. Rg4+**
- Before: `8/2KP4/6k1/8/5R2/8/8/7r w - - 28 15` — [analysis](https://lichess.org/analysis/standard/8%2F2KP4%2F6k1%2F8%2F5R2%2F8%2F8%2F7r_w_-_-_28_15)
- After: `8/2KP4/6k1/8/6R1/8/8/7r b - - 29 15`
- Alternatives: d8=B (only draws), d8=N (only draws), Rf5 (only draws), Rf7 (only draws)

**30. ... Kf5**
- Before: `8/2KP4/6k1/8/6R1/8/8/7r b - - 29 15` — [analysis](https://lichess.org/analysis/standard/8%2F2KP4%2F6k1%2F8%2F6R1%2F8%2F8%2F7r_b_-_-_29_15)
- After: `8/2KP4/8/5k2/6R1/8/8/7r w - - 30 16`
- Alternatives: Kf7 (still loses (best try)), Kh5 (still loses (best try))

**31. Rg5+**
- Before: `8/2KP4/8/5k2/6R1/8/8/7r w - - 30 16` — [analysis](https://lichess.org/analysis/standard/8%2F2KP4%2F8%2F5k2%2F6R1%2F8%2F8%2F7r_w_-_-_30_16)
- After: `8/2KP4/8/5kR1/8/8/8/7r b - - 31 16`
- Alternatives: d8=R (only draws), d8=B (only draws), d8=N (only draws), Re4 (only draws)

**32. ... Kxg5**
- Before: `8/2KP4/8/5kR1/8/8/8/7r b - - 31 16` — [analysis](https://lichess.org/analysis/standard/8%2F2KP4%2F8%2F5kR1%2F8%2F8%2F8%2F7r_b_-_-_31_16)
- After: `8/2KP4/8/6k1/8/8/8/7r w - - 0 17`
- Alternatives: Ke6 (still loses (best try)), Ke4 (still loses (best try))

**33. d8=Q+**
- Before: `8/2KP4/8/6k1/8/8/8/7r w - - 0 17` — [analysis](https://lichess.org/analysis/standard/8%2F2KP4%2F8%2F6k1%2F8%2F8%2F8%2F7r_w_-_-_0_17)
- After: `3Q4/2K5/8/6k1/8/8/8/7r b - - 0 17`
- Alternatives: d8=R (only draws), d8=B+ (only draws), d8=N (only draws), Kb6 (only draws)

## Practice variants

24 variants generated.

| # | FEN | Transform | DTZ |
|---|---|---|---|
| 1 | `4K3/4P1k1/8/8/8/8/4r3/1R6 w - - 0 1` | shift-files-+1 | 11 |
| 2 | `5K2/5P1k/8/8/8/8/5r2/2R5 w - - 0 1` | shift-files-+2 | 5 |
| 3 | `4K3/2k1P3/8/8/8/8/4r3/7R w - - 0 1` | mirror-files | 11 |
| 4 | `2K5/k1P5/8/8/8/8/2r5/5R2 w - - 0 1` | mirror-files+shift--2 | 5 |
| 5 | `3K4/1k1P4/8/8/8/8/3r4/6R1 w - - 0 1` | mirror-files+shift--1 | 11 |
| 6 | `3K4/3P2k1/8/8/8/8/3r4/R7 w - - 0 1` | nudge-bk-1,0 | 9 |
| 7 | `3K1k2/3P4/8/8/8/8/3r4/R7 w - - 0 1` | nudge-bk-0,1 | 9 |
| 8 | `3K4/3P4/5k2/8/8/8/3r4/R7 w - - 0 1` | nudge-bk-0,-1 | 9 |
| 9 | `3K2k1/3P4/8/8/8/8/3r4/R7 w - - 0 1` | nudge-bk-1,1 | 9 |
| 10 | `3K4/3P4/4k3/8/8/8/3r4/R7 w - - 0 1` | nudge-bk--1,-1 | 5 |
| 11 | `3K4/3P4/6k1/8/8/8/3r4/R7 w - - 0 1` | nudge-bk-1,-1 | 9 |
| 12 | `3K4/3P3k/8/8/8/8/3r4/R7 w - - 0 1` | nudge-bk-2,0 | 7 |
| 13 | `3K4/3P4/8/5k2/8/8/3r4/R7 w - - 0 1` | nudge-bk-0,-2 | 9 |
| 14 | `3K4/3P1k2/8/8/8/8/4r3/R7 w - - 0 1` | nudge-br-1,0 | 9 |
| 15 | `3K4/3P1k2/8/8/8/8/2r5/R7 w - - 0 1` | nudge-br--1,0 | 15 |
| 16 | `3K4/3P1k2/8/8/8/3r4/8/R7 w - - 0 1` | nudge-br-0,1 | 11 |
| 17 | `3K4/3P1k2/8/8/8/4r3/8/R7 w - - 0 1` | nudge-br-1,1 | 9 |
| 18 | `3K4/3P1k2/8/8/8/2r5/8/R7 w - - 0 1` | nudge-br--1,1 | 15 |
| 19 | `3K4/3P1k2/8/8/8/8/5r2/R7 w - - 0 1` | nudge-br-2,0 | 11 |
| 20 | `3K4/3P1k2/8/8/8/8/1r6/R7 w - - 0 1` | nudge-br--2,0 | 9 |
| 21 | `3K4/3P1k2/8/8/3r4/8/8/R7 w - - 0 1` | nudge-br-0,2 | 11 |
| 22 | `3K4/3P1k2/8/8/8/8/3r4/1R6 w - - 0 1` | nudge-wR-1,0 | 11 |
| 23 | `3K4/3P1k2/8/8/8/R7/3r4/8 w - - 0 1` | nudge-wR-0,2 | 11 |
| 24 | `4K1k1/4P3/8/8/8/8/4r3/1R6 w - - 0 1` | shift-+1+nudge-bk-0,1 | 11 |
