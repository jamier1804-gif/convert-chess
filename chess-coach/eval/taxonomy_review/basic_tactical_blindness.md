# basic_tactical_blindness — 20 examples for review (taxonomy_draft_version=v0-draft)

20 total moments mapped here, 17 distinct games. Sample skews toward lower-confidence/boundary cases (14 of 20).

### Moment b21ba99c-1725-41a8-9936-97fda3fcc29b
FEN: `r4rk1/1pp5/p2p3p/3Np1pQ/4P3/3P3P/PP3qP1/R3R2K b - - 1 20`
Board: https://lichess.org/analysis/r4rk1/1pp5/p2p3p/3Np1pQ/4P3/3P3P/PP3qP1/R3R2K_b_-_-_1_20
Played: **Rf7**   Best: **Kh7**
Claimed board_event: `allows_fork` — "Qg6+ is a fork: the queen checks the king on g8 and attacks the rook on f7."
Claimed thinking_error: `failed_to_reassess` (confidence 0.35) — "No single mechanical marker explains the miss; this looks like a subtle judgment error."
Evidence: "no concrete tactical mechanism matched"
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment 46cba468-2894-4144-ad48-9b596ffaf4ea
FEN: `r3k2r/p1p1nppp/1pbp1q2/1B1P4/1b2P3/2NQB3/PP3PPP/R4RK1 b kq - 0 13`
Board: https://lichess.org/analysis/r3k2r/p1p1nppp/1pbp1q2/1B1P4/1b2P3/2NQB3/PP3PPP/R4RK1_b_kq_-_0_13
Played: **a6**   Best: **Bxc3**
Claimed board_event: `allows_fork` — "Bxc6+ is a fork: the bishop checks the king on e8 and attacks the rook on a8."
Claimed thinking_error: `failed_to_reassess` (confidence 0.50) — "The move continues a plan without responding to what the opponent's reply lines show."
Evidence: "validated positional cause: worsens_king_safety"
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment d4b3fabf-5ddb-40d4-be78-2ba80efcf5e0
FEN: `r1b1k1nr/1p1p1ppp/5q2/p7/1bQp4/PPN1P3/2P2PPP/R3KB1R w KQkq - 0 12`
Board: https://lichess.org/analysis/r1b1k1nr/1p1p1ppp/5q2/p7/1bQp4/PPN1P3/2P2PPP/R3KB1R_w_KQkq_-_0_12
Played: **exd4**   Best: **axb4**
Claimed board_event: `allows_fork` — "Bxc3+ is a fork: the bishop checks the king on e1 and attacks the rook on a1."
Claimed thinking_error: `failed_to_reassess` (confidence 0.50) — "The move continues a plan without responding to what the opponent's reply lines show."
Evidence: "validated positional cause: worsens_mobility"
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment 2484fa19-2eb6-45cf-a8f7-ff74b568bce0
FEN: `k3rr2/pp6/1n2q2p/1NQp2p1/4p3/PP5P/2P2PP1/3RR1K1 b - - 2 25`
Board: https://lichess.org/analysis/k3rr2/pp6/1n2q2p/1NQp2p1/4p3/PP5P/2P2PP1/3RR1K1_b_-_-_2_25
Played: **h5**   Best: **Qe7**
Claimed board_event: `allows_fork` — "Nc7+ is a royal fork: the knight checks the king on a8 and attacks the queen on e6 and rook on e8."
Claimed thinking_error: `failed_to_reassess` (confidence 0.50) — "The move continues a plan without responding to what the opponent's reply lines show."
Evidence: "validated positional cause: worsens_mobility"
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment 4c7727eb-5944-4efc-8d45-b0d521fc9769
FEN: `1r2kb1r/p1p1p2p/bp1p1p1n/q5p1/3PPB2/2N2PQ1/PPP3PP/2KR3R w k - 0 16`
Board: https://lichess.org/analysis/1r2kb1r/p1p1p2p/bp1p1p1n/q5p1/3PPB2/2N2PQ1/PPP3PP/2KR3R_w_k_-_0_16
Played: **Bxg5**   Best: **Bd2**
Claimed board_event: `allows_fork` — "Qxg5+ is a royal fork: the queen checks the king on c1 and attacks the queen on g3."
Claimed thinking_error: `misjudged_exchange` (confidence 0.65) — "A trade looked even on the surface but nets material for the opponent once it plays out."
Evidence: "material_tactic.temporary_trade_sequence is non-empty and the stable net is negative."
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment f5b0a92b-9d3d-4c26-a524-0fbe58483446
FEN: `2k2q2/ppp5/2np4/2bN3Q/4P3/3P2p1/PPP2nK1/R7 b - - 1 25`
Board: https://lichess.org/analysis/2k2q2/ppp5/2np4/2bN3Q/4P3/3P2p1/PPP2nK1/R7_b_-_-_1_25
Played: **Ne5**   Best: **Kb8**
Claimed board_event: `allows_fork` — "Qf5+ is a royal fork: the queen checks the king on c8 and attacks the queen on f8."
Claimed thinking_error: `misjudged_exchange` (confidence 0.65) — "A trade looked even on the surface but nets material for the opponent once it plays out."
Evidence: "material_tactic.temporary_trade_sequence is non-empty and the stable net is negative."
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment 6af74408-d62d-4f77-af5e-dce335e7ec07
FEN: `2k2q2/ppp5/2np4/2b4Q/4Pp2/2NP2P1/PPP2nK1/R7 b - - 2 24`
Board: https://lichess.org/analysis/2k2q2/ppp5/2np4/2b4Q/4Pp2/2NP2P1/PPP2nK1/R7_b_-_-_2_24
Played: **fxg3**   Best: **Nd4**
Claimed board_event: `allows_fork` — "Qf5+ is a royal fork: the queen checks the king on c8 and attacks the queen on f8."
Claimed thinking_error: `misjudged_exchange` (confidence 0.65) — "A trade looked even on the surface but nets material for the opponent once it plays out."
Evidence: "material_tactic.temporary_trade_sequence is non-empty and the stable net is negative."
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment b8556bb0-237e-4990-924f-cd94a88e3d0a
FEN: `r5k1/1pp2r2/p2p3Q/3Np1p1/4P3/3P3P/PP3qP1/R3R2K b - - 0 21`
Board: https://lichess.org/analysis/r5k1/1pp2r2/p2p3Q/3Np1p1/4P3/3P3P/PP3qP1/R3R2K_b_-_-_0_21
Played: **Rh7**   Best: **Raf8**
Claimed board_event: `allows_fork` — "Nf6+ is a fork: the knight checks the king on g8 and attacks the rook on h7."
Claimed thinking_error: `misjudged_exchange` (confidence 0.65) — "A trade looked even on the surface but nets material for the opponent once it plays out."
Evidence: "material_tactic.temporary_trade_sequence is non-empty and the stable net is negative."
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment f811750e-847b-4fb7-a303-eb2c9ec4d5ae
FEN: `r1b1k1nr/1p1p1ppp/5q2/p1p5/1bQN4/1PN1P3/P1P2PPP/R3KB1R w KQkq - 0 11`
Board: https://lichess.org/analysis/r1b1k1nr/1p1p1ppp/5q2/p1p5/1bQN4/1PN1P3/P1P2PPP/R3KB1R_w_KQkq_-_0_11
Played: **a3**   Best: **Nb5**
Claimed board_event: `allows_fork` — "Bxc3+ is a fork: the bishop checks the king on e1 and attacks the rook on a1."
Claimed thinking_error: `misjudged_exchange` (confidence 0.75) — "A defender was doing two jobs at once; removing or distracting it let the point fall."
Evidence: "material_tactic mechanism: deflection"
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment 3066a9fd-17c1-4fc1-952d-5dedad1d5d9c
FEN: `5r2/k1p5/Ppb1p3/5pp1/2PPp1P1/1Q2P1q1/3K1RNr/1R6 w - - 1 35`
Board: https://lichess.org/analysis/5r2/k1p5/Ppb1p3/5pp1/2PPp1P1/1Q2P1q1/3K1RNr/1R6_w_-_-_1_35
Played: **Rg1**   Best: **Re2**
Claimed board_event: `allows_fork` — "Qxf2+ is a fork: the queen checks the king on d2 and attacks the rook on g1."
Claimed thinking_error: `did_not_check_destination_safety` (confidence 0.80) — "The moved piece landed on a square the opponent already attacked."
Evidence: "material_tactic mechanism: undefended_piece"
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment 9bcb3307-58bf-473e-8883-182a2a4835c2
FEN: `1k1r1b1r/p2n1ppp/4p3/q2n4/3N4/6P1/PP3P1P/2R1R2K b - - 1 19`
Board: https://lichess.org/analysis/1k1r1b1r/p2n1ppp/4p3/q2n4/3N4/6P1/PP3P1P/2R1R2K_b_-_-_1_19
Played: **Bc5**   Best: **Qxe1+**
Claimed board_event: `allows_fork` — "Nc6+ is a royal fork: the knight checks the king on b8 and attacks the queen on a5 and rook on d8."
Claimed thinking_error: `did_not_check_destination_safety` (confidence 0.80) — "The moved piece landed on a square the opponent already attacked."
Evidence: "material_tactic mechanism: undefended_piece"
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment 3dc4a993-144e-4b14-8fd4-b1dd527942e2
FEN: `r3k2r/p5pp/1p1p1p2/8/4P2P/P1K1nPP1/1PP5/R7 w kq - 0 26`
Board: https://lichess.org/analysis/r3k2r/p5pp/1p1p1p2/8/4P2P/P1K1nPP1/1PP5/R7_w_kq_-_0_26
Played: **Kd4**   Best: **Kd3**
Claimed board_event: `allows_fork` — "Nxc2+ is a fork: the knight checks the king on d4 and attacks the rook on a1."
Claimed thinking_error: `did_not_check_destination_safety` (confidence 0.80) — "The moved piece landed on a square the opponent already attacked."
Evidence: "material_tactic mechanism: undefended_piece"
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment ae55c791-4a69-4f49-939c-257335d0e935
FEN: `rn2kb1r/ppp2ppp/4p3/1N3b2/4pP2/6Q1/PPPP2PP/R1B1K2R b KQkq - 0 11`
Board: https://lichess.org/analysis/rn2kb1r/ppp2ppp/4p3/1N3b2/4pP2/6Q1/PPPP2PP/R1B1K2R_b_KQkq_-_0_11
Played: **c6**   Best: **Na6**
Claimed board_event: `allows_fork` — "Nc7+ is a fork: the knight checks the king on e8 and attacks the rook on a8."
Claimed thinking_error: `did_not_check_destination_safety` (confidence 0.80) — "The moved piece landed on a square the opponent already attacked."
Evidence: "material_tactic mechanism: undefended_piece"
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment 4e61b85e-9901-4f38-9ab5-12cc1fdadb48
FEN: `rn3rk1/ppp2pp1/4pn1p/3p3P/3P4/2NBPPq1/PPP5/R2QK1NR w KQ - 3 12`
Board: https://lichess.org/analysis/rn3rk1/ppp2pp1/4pn1p/3p3P/3P4/2NBPPq1/PPP5/R2QK1NR_w_KQ_-_3_12
Played: **Ke2**   Best: **Kf1**
Claimed board_event: `allows_fork` — "Qg2+ is a fork: the queen checks the king on e2 and attacks the rook on h1."
Claimed thinking_error: `did_not_check_destination_safety` (confidence 0.80) — "The moved piece landed on a square the opponent already attacked."
Evidence: "material_tactic mechanism: undefended_piece"
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment b15b0fc3-12e8-428f-8d06-50dd3d891906
FEN: `r1bk2n1/ppp2Np1/2q5/7Q/1b1P1p2/2N5/PPP3PP/R4RK1 b - - 3 16`
Board: https://lichess.org/analysis/r1bk2n1/ppp2Np1/2q5/7Q/1b1P1p2/2N5/PPP3PP/R4RK1_b_-_-_3_16
Played: **Kd7**   Best: **Ke7**
Claimed board_event: `allows_fork` — "Ne5+ is a royal fork: the knight checks the king on d7 and attacks the queen on c6."
Claimed thinking_error: `did_not_scan_forcing_moves` (confidence 0.85) — "The opponent's forcing reply — a check that also attacks another piece — wasn't accounted for."
Evidence: "material_tactic mechanism: fork"
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment 666d719d-49ff-497e-a38a-da7a6dd3666f
FEN: `3r1k1r/p1Nnnppp/1p1Qp3/3pP3/7q/1N2P3/PPP3PP/R4RK1 b - - 7 17`
Board: https://lichess.org/analysis/3r1k1r/p1Nnnppp/1p1Qp3/3pP3/7q/1N2P3/PPP3PP/R4RK1_b_-_-_7_17
Played: **Qg5**   Best: **h5**
Claimed board_event: `allows_fork` — "Nxe6+ is a royal fork: the knight checks the king on f8 and attacks the queen on g5 and rook on d8."
Claimed thinking_error: `forgot_piece_responsibility` (confidence 0.90) — "The queen that moved was defending the square that fell — its job wasn't checked before moving it."
Evidence: "material_tactic.mechanisms includes abandoned_defense (moved piece: queen)."
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment fd69fe86-75e4-45b7-b251-212048787067
FEN: `2kr2nr/ppp3pp/5p2/8/4P3/P1P1BB2/n1P1KPPP/2R4R w - - 1 16`
Board: https://lichess.org/analysis/2kr2nr/ppp3pp/5p2/8/4P3/P1P1BB2/n1P1KPPP/2R4R_w_-_-_1_16
Played: **Rcd1**   Best: **Rce1**
Claimed board_event: `allows_fork` — "Nxc3+ is a fork: the knight checks the king on e2 and attacks the rook on d1."
Claimed thinking_error: `forgot_piece_responsibility` (confidence 0.90) — "The rook that moved was defending the square that fell — its job wasn't checked before moving it."
Evidence: "material_tactic.mechanisms includes abandoned_defense (moved piece: rook)."
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment 34d1e912-202c-4a10-bd40-707787445357
FEN: `r4rk1/2pn1pp1/1b2q2p/pP2pN2/3pP1QB/3P4/2P2PPP/R4RK1 b - - 5 19`
Board: https://lichess.org/analysis/r4rk1/2pn1pp1/1b2q2p/pP2pN2/3pP1QB/3P4/2P2PPP/R4RK1_b_-_-_5_19
Played: **Qg6**   Best: **g6**
Claimed board_event: `allows_fork` — "Ne7+ is a royal fork: the knight checks the king on g8 and attacks the queen on g6."
Claimed thinking_error: `forgot_piece_responsibility` (confidence 0.90) — "The queen that moved was defending the square that fell — its job wasn't checked before moving it."
Evidence: "material_tactic.mechanisms includes abandoned_defense (moved piece: queen)."
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment 9911cda1-dc60-463c-afcc-73567a9dbc7b
FEN: `r2qk2r/pp3pp1/2n1p2p/8/p7/2QP4/3N1PPP/R5K1 b kq - 1 17`
Board: https://lichess.org/analysis/r2qk2r/pp3pp1/2n1p2p/8/p7/2QP4/3N1PPP/R5K1_b_kq_-_1_17
Played: **b5**   Best: **Qf6**
Claimed board_event: `allows_fork` — "Qxc6+ is a fork: the queen checks the king on e8 and attacks the rook on a8."
Claimed thinking_error: `forgot_piece_responsibility` (confidence 0.90) — "The pawn that moved was defending the square that fell — its job wasn't checked before moving it."
Evidence: "material_tactic.mechanisms includes abandoned_defense (moved piece: pawn)."
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---

### Moment d4cae564-e355-405e-9bba-4820004ef7e7
FEN: `r1b1kb1r/1p1n1ppp/p7/2p1PN2/1n2PB2/1q3N2/PPP2PPP/R3KB1R w KQkq - 0 12`
Board: https://lichess.org/analysis/r1b1kb1r/1p1n1ppp/p7/2p1PN2/1n2PB2/1q3N2/PPP2PPP/R3KB1R_w_KQkq_-_0_12
Played: **axb3**   Best: **cxb3**
Claimed board_event: `allows_fork` — "Nxc2+ is a fork: the knight checks the king on e1 and attacks the rook on a1."
Claimed thinking_error: `did_not_check_destination_safety` (confidence 0.92) — "The move captured on a square without checking what could recapture there."
Evidence: "the played move was itself a capture"; "material_tactic mechanism: undefended_piece"
Mapped weakness_type: `basic_tactical_blindness` (board_event=allows_fork)

Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous

---
