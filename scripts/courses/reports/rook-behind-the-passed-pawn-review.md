# Rook Behind the Passed Pawn — generation review

Generated 2026-09-20T19:07:22.782Z

6 lines shipped, 0 dropped.

## Lines

### Escort to Promotion

- Result: **win** (dtz 9)
- Start: `8/8/1P6/1R6/8/2k5/8/K6r w - - 0 1` — [analysis](https://lichess.org/analysis/standard/8%2F8%2F1P6%2F1R6%2F8%2F2k5%2F8%2FK6r_w_-_-_0_1)
- Why it's distinct: The baseline setup: pawn on the 6th with the rook right behind it on the same file, defending king close by trying to interfere and a defending rook far away trying to check from the side.
- Main line: 16 plies, 0 practice variants
- Coach text: 0 steps have it, 16 failed verification and shipped without text
  - ply 1 (Ka2): Claude API unavailable this run
  - ply 2 (Rh2+): Claude API unavailable this run
  - ply 3 (Ka3): Claude API unavailable this run
  - ply 4 (Rh6): Claude API unavailable this run
  - ply 5 (Rb2): Claude API unavailable this run
  - ply 6 (Rf6): Claude API unavailable this run
  - ply 7 (Ka2): Claude API unavailable this run
  - ply 8 (Rf8): Claude API unavailable this run
  - ply 9 (b7): Claude API unavailable this run
  - ply 10 (Rb8): Claude API unavailable this run
  - ply 11 (Ka3): Claude API unavailable this run
  - ply 12 (Kd3): Claude API unavailable this run
  - ply 13 (Rb5): Claude API unavailable this run
  - ply 14 (Kc3): Claude API unavailable this run
  - ply 15 (Ka4): Claude API unavailable this run
  - ply 16 (Kd4): Claude API unavailable this run

### Outrunning the Cutoff

- Result: **win** (dtz 1)
- Start: `r7/8/8/3P4/8/8/3R4/k5K1 w - - 0 1` — [analysis](https://lichess.org/analysis/standard/r7%2F8%2F8%2F3P4%2F8%2F8%2F3R4%2Fk5K1_w_-_-_0_1)
- Why it's distinct: A less-advanced pawn (4th rank) with the defending rook cutting the king off along the a-file rather than blockading — shows the technique holds even against a defending rook, not just a bare king.
- Main line: 16 plies, 16 practice variants
- Coach text: 0 steps have it, 16 failed verification and shipped without text
  - ply 1 (Kf2): Claude API unavailable this run
  - ply 2 (Rf8+): Claude API unavailable this run
  - ply 3 (Ke2): Claude API unavailable this run
  - ply 4 (Re8+): Claude API unavailable this run
  - ply 5 (Kd1): Claude API unavailable this run
  - ply 6 (Rd8): Claude API unavailable this run
  - ply 7 (d6): Claude API unavailable this run
  - ply 8 (Rd7): Claude API unavailable this run
  - ply 9 (Kc2): Claude API unavailable this run
  - ply 10 (Ka2): Claude API unavailable this run
  - ply 11 (Rd3): Claude API unavailable this run
  - ply 12 (Rb7): Claude API unavailable this run
  - ply 13 (Kc3): Claude API unavailable this run
  - ply 14 (Rd7): Claude API unavailable this run
  - ply 15 (Rd1): Claude API unavailable this run
  - ply 16 (Ra7): Claude API unavailable this run

### Rook-Pawn Case

- Result: **win** (dtz 1)
- Start: `8/8/8/8/P4k2/8/R7/6K1 w - - 0 1` — [analysis](https://lichess.org/analysis/standard/8%2F8%2F8%2F8%2FP4k2%2F8%2FR7%2F6K1_w_-_-_0_1)
- Why it's distinct: An a-file (rook) pawn against a bare king — verifies the principle holds even at the very edge of the board.
- Main line: 16 plies, 24 practice variants
- Coach text: 0 steps have it, 16 failed verification and shipped without text
  - ply 1 (Rf2+): Claude API unavailable this run
  - ply 2 (Ke3): Claude API unavailable this run
  - ply 3 (Ra2): Claude API unavailable this run
  - ply 4 (Kf3): Claude API unavailable this run
  - ply 5 (Kh2): Claude API unavailable this run
  - ply 6 (Ke4): Claude API unavailable this run
  - ply 7 (Ra3): Claude API unavailable this run
  - ply 8 (Ke5): Claude API unavailable this run
  - ply 9 (Rh3): Claude API unavailable this run
  - ply 10 (Kd6): Claude API unavailable this run
  - ply 11 (a5): Claude API unavailable this run
  - ply 12 (Kc5): Claude API unavailable this run
  - ply 13 (Rh6): Claude API unavailable this run
  - ply 14 (Kb4): Claude API unavailable this run
  - ply 15 (a6): Claude API unavailable this run
  - ply 16 (Kc3): Claude API unavailable this run

### Getting There First

- Result: **win** (dtz 1)
- Start: `8/8/8/8/1k4P1/8/8/RK6 w - - 0 1` — [analysis](https://lichess.org/analysis/standard/8%2F8%2F8%2F8%2F1k4P1%2F8%2F8%2FRK6_w_-_-_0_1)
- Why it's distinct: The rook starts NOT yet behind the pawn (a1, same rank as the king) — shows the setup process rather than the position already in place.
- Main line: 16 plies, 16 practice variants
- Coach text: 0 steps have it, 16 failed verification and shipped without text
  - ply 1 (g5): Claude API unavailable this run
  - ply 2 (Kc4): Claude API unavailable this run
  - ply 3 (g6): Claude API unavailable this run
  - ply 4 (Kd3): Claude API unavailable this run
  - ply 5 (g7): Claude API unavailable this run
  - ply 6 (Ke4): Claude API unavailable this run
  - ply 7 (Kc1): Claude API unavailable this run
  - ply 8 (Kf5): Claude API unavailable this run
  - ply 9 (Kc2): Claude API unavailable this run
  - ply 10 (Ke6): Claude API unavailable this run
  - ply 11 (Rf1): Claude API unavailable this run
  - ply 12 (Kd7): Claude API unavailable this run
  - ply 13 (Re1): Claude API unavailable this run
  - ply 14 (Kc7): Claude API unavailable this run
  - ply 15 (Re6): Claude API unavailable this run
  - ply 16 (Kd7): Claude API unavailable this run

### F-File, Defending King Beside It

- Result: **win** (dtz 1)
- Start: `8/8/8/8/1k3P2/8/5R2/1K6 w - - 0 1` — [analysis](https://lichess.org/analysis/standard/8%2F8%2F8%2F8%2F1k3P2%2F8%2F5R2%2F1K6_w_-_-_0_1)
- Why it's distinct: An f-file pawn with the defending king positioned to the side rather than blocking dead ahead — a different defensive try from every other line.
- Main line: 16 plies, 24 practice variants
- Coach text: 0 steps have it, 16 failed verification and shipped without text
  - ply 1 (Kc2): Claude API unavailable this run
  - ply 2 (Kc5): Claude API unavailable this run
  - ply 3 (f5): Claude API unavailable this run
  - ply 4 (Kd4): Claude API unavailable this run
  - ply 5 (Re2): Claude API unavailable this run
  - ply 6 (Kd5): Claude API unavailable this run
  - ply 7 (f6): Claude API unavailable this run
  - ply 8 (Kd6): Claude API unavailable this run
  - ply 9 (f7): Claude API unavailable this run
  - ply 10 (Kc5): Claude API unavailable this run
  - ply 11 (Kc3): Claude API unavailable this run
  - ply 12 (Kb6): Claude API unavailable this run
  - ply 13 (Re6+): Claude API unavailable this run
  - ply 14 (Kc7): Claude API unavailable this run
  - ply 15 (Rg6): Claude API unavailable this run
  - ply 16 (Kb8): Claude API unavailable this run

### G-File Case

- Result: **win** (dtz 1)
- Start: `8/8/8/1k6/6P1/8/6R1/1K6 w - - 0 1` — [analysis](https://lichess.org/analysis/standard/8%2F8%2F8%2F1k6%2F6P1%2F8%2F6R1%2F1K6_w_-_-_0_1)
- Why it's distinct: A g-file pawn with the defending king already nearby (b5) rather than distant — a tighter race than the other lines.
- Main line: 11 plies, 24 practice variants
- Coach text: 0 steps have it, 11 failed verification and shipped without text
  - ply 1 (Rc2): Claude API unavailable this run
  - ply 2 (Ka4): Claude API unavailable this run
  - ply 3 (g5): Claude API unavailable this run
  - ply 4 (Ka3): Claude API unavailable this run
  - ply 5 (g6): Claude API unavailable this run
  - ply 6 (Kb4): Claude API unavailable this run
  - ply 7 (g7): Claude API unavailable this run
  - ply 8 (Ka3): Claude API unavailable this run
  - ply 9 (Rb2): Claude API unavailable this run
  - ply 10 (Ka4): Claude API unavailable this run
  - ply 11 (g8=Q): Claude API unavailable this run
