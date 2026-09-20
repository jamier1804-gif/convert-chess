# The Lucena Position — generation review

Generated 2026-09-20T16:14:15.471Z

8 lines shipped, 0 dropped.

## Lines

### Checks From Behind

- Result: **win** (dtz 11)
- Start: `3K4/3P1k2/8/8/8/8/3r4/R7 w - - 0 1` — [analysis](https://lichess.org/analysis/standard/3K4%2F3P1k2%2F8%2F8%2F8%2F8%2F3r4%2FR7_w_-_-_0_1)
- Why it's distinct: The baseline Lucena setup: pawn on a central file, the defending king cut off two files away, and the defending rook checking from directly behind the pawn along its file. Every other line in this course changes at least one of: the direction the defender checks from, which side the defending king is cut off toward, the pawn's file (including the rook-pawn exception), or the winning idea required at the key decision point.
- Checkpoints: King to the queening square (ply 0) → Cut off the king (ply 1) → King out (ply 7) → Build the bridge (ply 15)
- Main line: 29 plies, 24 practice variants
- Coach text: 0 steps have it, 29 failed verification and shipped without text
  - ply 1 (Re1): Claude API unavailable this run
  - ply 2 (Rc2): Claude API unavailable this run
  - ply 3 (Re5): Claude API unavailable this run
  - ply 4 (Rc1): Claude API unavailable this run
  - ply 5 (Rf5+): Claude API unavailable this run
  - ply 6 (Kg6): Claude API unavailable this run
  - ply 7 (Ke8): Claude API unavailable this run
  - ply 8 (Re1+): Claude API unavailable this run
  - ply 9 (Kf8): Claude API unavailable this run
  - ply 10 (Rd1): Claude API unavailable this run
  - ply 11 (Rf7): Claude API unavailable this run
  - ply 12 (Kg5): Claude API unavailable this run
  - ply 13 (Ke8): Claude API unavailable this run
  - ply 14 (Kg6): Claude API unavailable this run
  - ply 15 (Rf4): Claude API unavailable this run
  - ply 16 (Re1+): Claude API unavailable this run
  - ply 17 (Kf8): Claude API unavailable this run
  - ply 18 (Rd1): Claude API unavailable this run
  - ply 19 (Ke7): Claude API unavailable this run
  - ply 20 (Re1+): Claude API unavailable this run
  - ply 21 (Kd6): Claude API unavailable this run
  - ply 22 (Rd1+): Claude API unavailable this run
  - ply 23 (Kc6): Claude API unavailable this run
  - ply 24 (Kg5): Claude API unavailable this run
  - ply 25 (Rc4): Claude API unavailable this run
  - ply 26 (Rd3): Claude API unavailable this run
  - ply 27 (Kc7): Claude API unavailable this run
  - ply 28 (Rd2): Claude API unavailable this run
  - ply 29 (d8=Q+): Claude API unavailable this run

### Checks From the Side

- Result: **win** (dtz 9)
- Start: `3K4/3P1k2/8/8/8/6r1/8/R7 w - - 0 1` — [analysis](https://lichess.org/analysis/standard/3K4%2F3P1k2%2F8%2F8%2F8%2F6r1%2F8%2FR7_w_-_-_0_1)
- Why it's distinct: Rook checks from the side (a rank, not the pawn's file), on the SAME side as the king's cutoff — a genuinely different first phase than "Checks From Behind" since the checks come from a different direction.
- Checkpoints: King to the queening square (ply 0) → Cut off the king (ply 1) → King out (ply 5) → Build the bridge (ply 9)
- Main line: 29 plies, 24 practice variants
- Coach text: 0 steps have it, 29 failed verification and shipped without text
  - ply 1 (Re1): Claude API unavailable this run
  - ply 2 (Rc3): Claude API unavailable this run
  - ply 3 (Rf1+): Claude API unavailable this run
  - ply 4 (Kg7): Claude API unavailable this run
  - ply 5 (Ke8): Claude API unavailable this run
  - ply 6 (Re3+): Claude API unavailable this run
  - ply 7 (Kd8): Claude API unavailable this run
  - ply 8 (Kg6): Claude API unavailable this run
  - ply 9 (Rf4): Claude API unavailable this run
  - ply 10 (Rc3): Claude API unavailable this run
  - ply 11 (Ke7): Claude API unavailable this run
  - ply 12 (Re3+): Claude API unavailable this run
  - ply 13 (Kd6): Claude API unavailable this run
  - ply 14 (Rd3+): Claude API unavailable this run
  - ply 15 (Kc6): Claude API unavailable this run
  - ply 16 (Rd1): Claude API unavailable this run
  - ply 17 (Rc4): Claude API unavailable this run
  - ply 18 (Kf5): Claude API unavailable this run
  - ply 19 (Kc7): Claude API unavailable this run
  - ply 20 (Ra1): Claude API unavailable this run
  - ply 21 (Rc5+): Claude API unavailable this run
  - ply 22 (Kf4): Claude API unavailable this run
  - ply 23 (Rc4+): Claude API unavailable this run
  - ply 24 (Kf3): Claude API unavailable this run
  - ply 25 (Rc3+): Claude API unavailable this run
  - ply 26 (Kf4): Claude API unavailable this run
  - ply 27 (Rf3+): Claude API unavailable this run
  - ply 28 (Kxf3): Claude API unavailable this run
  - ply 29 (d8=Q): Claude API unavailable this run

### Checks From the Opposite Side

- Result: **win** (dtz 5)
- Start: `5K2/3k1P2/8/8/8/7r/8/R7 w - - 0 1` — [analysis](https://lichess.org/analysis/standard/5K2%2F3k1P2%2F8%2F8%2F8%2F7r%2F8%2FR7_w_-_-_0_1)
- Why it's distinct: Rook checks from the side, OPPOSITE the king's cutoff direction — a third check-direction pattern distinct from both "Checks From Behind" and "Checks From the Side".
- Checkpoints: King to the queening square (ply 0) → Cut off the king (ply 1) → King out (ply 5) → Build the bridge (ply 9)
- Main line: 23 plies, 20 practice variants
- Coach text: 0 steps have it, 23 failed verification and shipped without text
  - ply 1 (Re1): Claude API unavailable this run
  - ply 2 (Rg3): Claude API unavailable this run
  - ply 3 (Rh1): Claude API unavailable this run
  - ply 4 (Kd6): Claude API unavailable this run
  - ply 5 (Ke8): Claude API unavailable this run
  - ply 6 (Re3+): Claude API unavailable this run
  - ply 7 (Kf8): Claude API unavailable this run
  - ply 8 (Rf3): Claude API unavailable this run
  - ply 9 (Rh4): Claude API unavailable this run
  - ply 10 (Kd5): Claude API unavailable this run
  - ply 11 (Rg4): Claude API unavailable this run
  - ply 12 (Ke6): Claude API unavailable this run
  - ply 13 (Rg7): Claude API unavailable this run
  - ply 14 (Ke5): Claude API unavailable this run
  - ply 15 (Kg8): Claude API unavailable this run
  - ply 16 (Re3): Claude API unavailable this run
  - ply 17 (Rg5+): Claude API unavailable this run
  - ply 18 (Ke6): Claude API unavailable this run
  - ply 19 (Rg1): Claude API unavailable this run
  - ply 20 (Rf3): Claude API unavailable this run
  - ply 21 (Rg7): Claude API unavailable this run
  - ply 22 (Kd6): Claude API unavailable this run
  - ply 23 (f8=Q+): Claude API unavailable this run

### The Rook-Pawn Exception

- Result: **draw** (dtz 0)
- Start: `K7/P1k5/8/8/8/8/r7/7R w - - 0 1` — [analysis](https://lichess.org/analysis/standard/K7%2FP1k5%2F8%2F8%2F8%2F8%2Fr7%2F7R_w_-_-_0_1)
- Why it's distinct: A rook-pawn (a-file) with the king cut off only 2 files does NOT win — the only line in this course with a different expected result. Taught immediately before the next line as a direct contrast: same pawn, one more file of cutoff distance, opposite result.
- Main line: 8 plies, 9 practice variants
- Coach text: 0 steps have it, 8 failed verification and shipped without text
  - ply 1 (Rc1+): Claude API unavailable this run
  - ply 2 (Kd7): Claude API unavailable this run
  - ply 3 (Rd1+): Claude API unavailable this run
  - ply 4 (Kc8): Claude API unavailable this run
  - ply 5 (Rc1+): Claude API unavailable this run
  - ply 6 (Kd7): Claude API unavailable this run
  - ply 7 (Rd1+): Claude API unavailable this run
  - ply 8 (Kc8): Claude API unavailable this run

### The Rook-Pawn Exception — Just Enough Room

- Result: **win** (dtz 19)
- Start: `K7/P2k4/8/8/8/8/r7/7R w - - 0 1` — [analysis](https://lichess.org/analysis/standard/K7%2FP2k4%2F8%2F8%2F8%2F8%2Fr7%2F7R_w_-_-_0_1)
- Why it's distinct: Same pawn file and same rook style as "The Rook-Pawn Exception", only the cutoff distance differs (3 files instead of 2) — this is the exact boundary case where the result flips from draw to win.
- Checkpoints: King to the queening square (ply 0) → Cut off the king (ply 13) → King out (ply 1) → Build the bridge (ply 15)
- Main line: 31 plies, 15 practice variants
- Coach text: 0 steps have it, 31 failed verification and shipped without text
  - ply 1 (Kb7): Claude API unavailable this run
  - ply 2 (Rb2+): Claude API unavailable this run
  - ply 3 (Ka6): Claude API unavailable this run
  - ply 4 (Ra2+): Claude API unavailable this run
  - ply 5 (Kb6): Claude API unavailable this run
  - ply 6 (Rb2+): Claude API unavailable this run
  - ply 7 (Kc5): Claude API unavailable this run
  - ply 8 (Rc2+): Claude API unavailable this run
  - ply 9 (Kb4): Claude API unavailable this run
  - ply 10 (Rc8): Claude API unavailable this run
  - ply 11 (Kb5): Claude API unavailable this run
  - ply 12 (Ke6): Claude API unavailable this run
  - ply 13 (Rd1): Claude API unavailable this run
  - ply 14 (Kf5): Claude API unavailable this run
  - ply 15 (Rd4): Claude API unavailable this run
  - ply 16 (Ra8): Claude API unavailable this run
  - ply 17 (Ra4): Claude API unavailable this run
  - ply 18 (Ke5): Claude API unavailable this run
  - ply 19 (Kb6): Claude API unavailable this run
  - ply 20 (Ke6): Claude API unavailable this run
  - ply 21 (Kb7): Claude API unavailable this run
  - ply 22 (Rg8): Claude API unavailable this run
  - ply 23 (Ra6+): Claude API unavailable this run
  - ply 24 (Kf5): Claude API unavailable this run
  - ply 25 (Ra5+): Claude API unavailable this run
  - ply 26 (Kf4): Claude API unavailable this run
  - ply 27 (Ra4+): Claude API unavailable this run
  - ply 28 (Kg3): Claude API unavailable this run
  - ply 29 (Ra3+): Claude API unavailable this run
  - ply 30 (Kf4): Claude API unavailable this run
  - ply 31 (a8=Q): Claude API unavailable this run

### Checks From Beside Its Own King

- Result: **win** (dtz 5)
- Start: `K7/P2kr3/8/8/8/8/8/7R w - - 0 1` — [analysis](https://lichess.org/analysis/standard/K7%2FP2kr3%2F8%2F8%2F8%2F8%2F8%2F7R_w_-_-_0_1)
- Why it's distinct: Defending rook checks from directly beside its own king — a pattern that only produced real (non-trivial) content at the board edge; every central-file attempt at this placement was too easy to be worth teaching.
- Checkpoints: King to the queening square (ply 0) → Cut off the king (ply 5) → King out (ply 1) → Build the bridge (ply 7)
- Main line: 35 plies, 19 practice variants
- Coach text: 0 steps have it, 35 failed verification and shipped without text
  - ply 1 (Kb8): Claude API unavailable this run
  - ply 2 (Re8+): Claude API unavailable this run
  - ply 3 (Kb7): Claude API unavailable this run
  - ply 4 (Re2): Claude API unavailable this run
  - ply 5 (Rb1): Claude API unavailable this run
  - ply 6 (Re7): Claude API unavailable this run
  - ply 7 (Rb4): Claude API unavailable this run
  - ply 8 (Ke6+): Claude API unavailable this run
  - ply 9 (Ka6): Claude API unavailable this run
  - ply 10 (Re8): Claude API unavailable this run
  - ply 11 (Re4+): Claude API unavailable this run
  - ply 12 (Kd6): Claude API unavailable this run
  - ply 13 (Rxe8): Claude API unavailable this run
  - ply 14 (Kc5): Claude API unavailable this run
  - ply 15 (Re4): Claude API unavailable this run
  - ply 16 (Kc6): Claude API unavailable this run
  - ply 17 (Re1): Claude API unavailable this run
  - ply 18 (Kc5): Claude API unavailable this run
  - ply 19 (Re8): Claude API unavailable this run
  - ply 20 (Kd4): Claude API unavailable this run
  - ply 21 (Kb5): Claude API unavailable this run
  - ply 22 (Kd3): Claude API unavailable this run
  - ply 23 (Kb6): Claude API unavailable this run
  - ply 24 (Kc2): Claude API unavailable this run
  - ply 25 (Kb5): Claude API unavailable this run
  - ply 26 (Kd1): Claude API unavailable this run
  - ply 27 (Re7): Claude API unavailable this run
  - ply 28 (Kc1): Claude API unavailable this run
  - ply 29 (Re8): Claude API unavailable this run
  - ply 30 (Kb1): Claude API unavailable this run
  - ply 31 (Re2): Claude API unavailable this run
  - ply 32 (Kc1): Claude API unavailable this run
  - ply 33 (Rg2): Claude API unavailable this run
  - ply 34 (Kb1): Claude API unavailable this run
  - ply 35 (a8=Q): Claude API unavailable this run

### Reaching the Position

- Result: **win** (dtz 23)
- Start: `8/3P1k2/8/2K5/8/8/3r4/R7 w - - 0 1` — [analysis](https://lichess.org/analysis/standard/8%2F3P1k2%2F8%2F2K5%2F8%2F8%2F3r4%2FR7_w_-_-_0_1)
- Why it's distinct: The attacking king starts away from the queening square entirely (not yet in the standard setup) — every other line in this course begins with the king already in position. Verified: the tablebase's own best play spends its first several moves walking the king in and dodging checks before the familiar technique (cut off, king out, build the bridge) begins.
- Checkpoints: King to the queening square (ply 7) → Cut off the king (ply 9) → King out (ply 0) → Build the bridge (ply 11)
- Main line: 20 plies, 20 practice variants
- Coach text: 0 steps have it, 20 failed verification and shipped without text
  - ply 1 (Kc6): Claude API unavailable this run
  - ply 2 (Rc2+): Claude API unavailable this run
  - ply 3 (Kd6): Claude API unavailable this run
  - ply 4 (Rd2+): Claude API unavailable this run
  - ply 5 (Kc7): Claude API unavailable this run
  - ply 6 (Rc2+): Claude API unavailable this run
  - ply 7 (Kd8): Claude API unavailable this run
  - ply 8 (Kg6): Claude API unavailable this run
  - ply 9 (Rf1): Claude API unavailable this run
  - ply 10 (Kg7): Claude API unavailable this run
  - ply 11 (Rf4): Claude API unavailable this run
  - ply 12 (Kg6): Claude API unavailable this run
  - ply 13 (Ke7): Claude API unavailable this run
  - ply 14 (Re2+): Claude API unavailable this run
  - ply 15 (Kf8): Claude API unavailable this run
  - ply 16 (Rd2): Claude API unavailable this run
  - ply 17 (Rf7): Claude API unavailable this run
  - ply 18 (Rd1): Claude API unavailable this run
  - ply 19 (Ke8): Claude API unavailable this run
  - ply 20 (Rd3): Claude API unavailable this run

### Spot the Check

- Result: **win** (dtz 15)
- Start: `3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 2 2` — [analysis](https://lichess.org/analysis/standard/3K4%2F3P1k2%2F8%2F8%2F8%2F8%2F2r5%2F4R3_w_-_-_2_2)
- Why it's distinct: A short "spot the mistake" line starting 2 plies into the position (after 1.Re1 Rc2) — the tablebase confirms the tempting Re2 throws the win away, where the correct Rf1+ keeps it. A genuinely different start position from line 1's own opening move, not a relabeling of it.
- Checkpoints: King to the queening square (ply 0) → Cut off the king (ply 0) → King out (ply 5) → Build the bridge (ply 1)
- Main line: 10 plies, 21 practice variants
- Coach text: 0 steps have it, 10 failed verification and shipped without text
  - ply 1 (Re4): Claude API unavailable this run
  - ply 2 (Rc1): Claude API unavailable this run
  - ply 3 (Rf4+): Claude API unavailable this run
  - ply 4 (Kg6): Claude API unavailable this run
  - ply 5 (Ke7): Claude API unavailable this run
  - ply 6 (Re1+): Claude API unavailable this run
  - ply 7 (Kd6): Claude API unavailable this run
  - ply 8 (Rd1+): Claude API unavailable this run
  - ply 9 (Kc6): Claude API unavailable this run
  - ply 10 (Rd3): Claude API unavailable this run
