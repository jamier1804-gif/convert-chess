-- Safe or Blunder? Drills  (1200 total)

CREATE TABLE IF NOT EXISTS safe_or_blunder_drills (
  id                      SERIAL PRIMARY KEY,
  fen                     TEXT    NOT NULL,
  proposed_move_uci       TEXT    NOT NULL,
  proposed_move_san       TEXT    NOT NULL,
  is_safe                 BOOLEAN NOT NULL,
  refutation_move_uci     TEXT,
  refutation_move_san     TEXT,
  pattern_tag             TEXT    NOT NULL,
  explanation             TEXT    NOT NULL,
  difficulty              INTEGER NOT NULL,
  source_puzzle_id        TEXT,
  continuation_moves_uci  TEXT,
  created_at              TIMESTAMP DEFAULT NOW()
);

INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5p1p/4p3/4q3/3nN3/2Q3P1/PP3P1P/6K1 w - - 2 37',
  'e4d2',
  'Nd2',
  FALSE,
  'd4e2',
  'Ne2+',
  'fork',
  'After Nd2, Black plays Ne2+ forking your king and queen, forcing Kf1 Nxc3 and you lose your queen.',
  1550,
  '000Pw',
  '["d4e2", "g1f1", "e2c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r3r/pQNk1ppp/1qnb1n2/1B6/8/8/PPP3PP/3R1R1K w - - 5 19',
  'd1d6',
  'Rxd6+',
  FALSE,
  'd7d6',
  'Kxd6',
  'hangingPiece',
  'After Rxd6+ Kxd6, your queen on b7 is undefended and falls to Qxb6 axb6, losing your most valuable piece.',
  1437,
  '000lC',
  '["d7d6", "b7b6", "a7b6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3R4/8/K7/pB2b3/1p6/1P2k3/3p4/8 w - - 4 58',
  'a6a5',
  'Kxa5',
  FALSE,
  'e5c7',
  'Bc7+',
  'fork',
  'After Kxa5 Bc7+, your king gets forked with the rook, and Black wins the rook with Bxd8.',
  1110,
  '000rO',
  '["e5c7", "a5b4", "c7d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/pp2ppbp/1n1p2p1/3Pn3/2P5/2NBBP1P/PP3P2/R2QK2R b KQkq - 0 12',
  'e5c4',
  'Nexc4',
  FALSE,
  'd3c4',
  'Bxc4',
  'fork',
  'After Nexc4 Bxc4 Nxc4 Qa4+, your knight on c4 gets forked with your king and you lose it.',
  1506,
  '0017R',
  '["d3c4", "b6c4", "d1a4", "d8d7", "a4c4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7r/6k1/2b1pp2/8/P1N3p1/5nP1/4RP2/Q4K2 w - - 2 38',
  'e2e6',
  'Rxe6',
  FALSE,
  'h8h1',
  'Rh1+',
  'skewer',
  'After Rxe6, Black plays Rh1+ forcing your king to e2, then Rxa1 wins your queen via skewer.',
  1459,
  '001m3',
  '["h8h1", "f1e2", "h1a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1rb2rk1/q5P1/4p2p/3p3p/3P1P2/2P5/2QK3P/3R2R1 b - - 0 29',
  'f8f7',
  'Rf7',
  FALSE,
  'c2h7',
  'Qh7+',
  'attraction',
  'After Rf7, White plays Qh7+ forcing Kxh7, then g8=Q# is checkmate since your king gets trapped.',
  1039,
  '001w5',
  '["c2h7", "g8h7", "g7g8q"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/p3ppbp/Pp1q1np1/3PpbB1/2B5/2N5/1PPQ1PPP/3RR1K1 w - - 4 18',
  'f2f3',
  'f3',
  FALSE,
  'd6c5',
  'Qc5+',
  'fork',
  'After f3, Black plays Qc5+ forcing your king to h1, then Qxc4 wins your bishop with a royal fork.',
  959,
  '001wr',
  '["d6c5", "g1h1", "c5c4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/4R1k1/p5pp/3B4/5q2/8/5P1P/6K1 b - - 5 40',
  'g7f6',
  'Kf6',
  FALSE,
  'e7f7',
  'Rf7+',
  'skewer',
  'Kf6 allows Rf7+ Ke5 Rxf4, where the rook check skewers your king and queen, winning your queen.',
  1088,
  '001xl',
  '["e7f7", "f6e5", "f7f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/5ppp/4p3/4N3/8/1Pn5/5PPP/5RK1 w - - 0 28',
  'f1c1',
  'Rc1',
  FALSE,
  'c3e2',
  'Ne2+',
  'fork',
  'Rc1 allows Ne2+ forking your king and rook, forcing Kf1 Nxc1 and losing the rook.',
  654,
  '002GQ',
  '["c3e2", "g1f1", "e2c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3brk1/5pp1/p1nqpn1p/P2pN3/2pP4/2P1PN2/5PPP/RB1QK2R b KQ - 4 16',
  'c6e5',
  'Nxe5',
  FALSE,
  'd4e5',
  'dxe5',
  'fork',
  'After Nxe5 dxe5 Qe7 exf6, the pawn forks your queen and knight, winning material.',
  1205,
  '002IE',
  '["d4e5", "d6e7", "e5f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn1qr1k1/ppp3pQ/3p1pP1/3Pp3/2P1P3/8/PP3PP1/R1B1K3 b Q - 2 16',
  'g8f8',
  'Kf8',
  FALSE,
  'h7h8',
  'Qh8+',
  'deflection',
  'Kf8 allows Qh8+ forcing your king to e7, then Qxg7 is checkmate since the king has no escape squares.',
  908,
  '002Mm',
  '["h7h8", "f8e7", "h8g7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3kbnr/ppp1qppp/2n5/3pP3/5B2/4PQ2/PPP2PPP/RN2KB1R w KQkq - 1 7',
  'f1b5',
  'Bb5',
  FALSE,
  'e7b4',
  'Qb4+',
  'fork',
  'After Bb5 Qb4+ Nc3 Qxb2, Black''s queen forks your king and rook, winning the rook on a1.',
  1564,
  '002Tf',
  '["e7b4", "b1c3", "b4b2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r1k1/1p2R1p1/p2p2Pp/P1pP4/5q2/1R3p2/1P1Q3P/5B1K b - - 0 34',
  'f4d2',
  'Qxd2',
  FALSE,
  'e7e8',
  'Rxe8#',
  'hangingPiece',
  'After Qxd2, you''re immediately checkmated by Rxe8# because your back rank is completely undefended.',
  1231,
  '002Z9',
  '["e7e8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/7p/2b1k3/p2p1pPB/1n1P3P/N1p1P3/4K3/8 b - - 1 42',
  'c6b5',
  'Bb5+',
  FALSE,
  'a3b5',
  'Nxb5',
  'hangingPiece',
  'After Bb5+ Nxb5, your bishop gets captured for free since it has no defenders on b5.',
  1113,
  '002bK',
  '["a3b5", "c3c2", "e2d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r5r/p3kp2/4p2p/4P3/3R1Pp1/6P1/P1P4P/4K2R w K - 1 25',
  'd4a4',
  'Ra4',
  FALSE,
  'b8b1',
  'Rb1+',
  'defensiveMove',
  'Ra4 allows Rb1+ forcing your king to f2, then Rxh1 wins your rook since you can''t defend it.',
  1087,
  '0039T',
  '["b8b1", "e1f2", "b1h1", "a4a7", "e7f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5kp1/p3pb2/8/6Pp/1P4qP/P2RQ3/7K w - - 2 34',
  'e2g2',
  'Qg2',
  FALSE,
  'g3e1',
  'Qe1+',
  'deflection',
  'After Qg2, Black plays Qe1+ forcing your queen to g1, then Qxd2 wins your rook since it''s now undefended.',
  1096,
  '003IM',
  '["g3e1", "g2g1", "e1d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/3bqr1p/2rpp1pR/p7/Pp1QP3/1B3P2/1PP3P1/2KR4 w - - 6 22',
  'd4a7',
  'Qa7',
  FALSE,
  'e7g5',
  'Qg5+',
  'fork',
  'After Qa7 Qg5+ Kb1 Qxh6, your queen gets forked with check, allowing Black to capture your rook on h6.',
  993,
  '003Jb',
  '["e7g5", "c1b1", "g5h6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4k1r/pNqnppb1/6pn/2p3Np/7P/2P2Q2/PP3PP1/R1B1K2R b KQ - 2 15',
  'a8b8',
  'Rb8',
  FALSE,
  'g5e6',
  'Ne6+',
  'pin',
  'After Rb8, White plays Ne6+ forking your king and queen, then after Kg8 Nxc7 wins your queen.',
  1380,
  '003S3',
  '["g5e6", "f8g8", "e6c7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r5/pR5p/5p1k/4p3/4r3/B4nPP/PP3P2/1K2R3 w - - 0 27',
  'e1e4',
  'Rxe4',
  FALSE,
  'f3d2',
  'Nd2+',
  'fork',
  'After Rxe4, Black plays Nd2+ forking your king and rook, forcing Ka1 when Rc1# is checkmate.',
  1516,
  '003Tx',
  '["f3d2", "b1a1", "c8c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/r1b1q2k/2p3p1/2Pp4/1P2p1n1/2B1P3/NQ6/2K4R b - - 1 36',
  'h7g8',
  'Kg8',
  FALSE,
  'h1h8',
  'Rh8+',
  'skewer',
  'After Kg8 Rh8+ Kf7 Rh7+ Ke8 Rxe7+, your king gets skewered and you lose your queen on e7.',
  1156,
  '003eP',
  '["h1h8", "g8f7", "h8h7", "f7e8", "h7e7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn3rk1/p5pp/3N4/4np1q/5Q2/1P3K2/PB1P2P1/2R4R w - - 0 25',
  'f3f2',
  'Kf2',
  FALSE,
  'e5d3',
  'Nd3+',
  'fork',
  'After Kf2 Nd3+ forks your king and queen, forcing Ke3 Nxf4 where you lose your queen for just a knight.',
  1065,
  '003jH',
  '["e5d3", "f2e3", "d3f4", "h1h5", "f4h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3kb1r/p4ppp/b1p1p3/3q4/3Q4/4BN2/PPP2PPP/R3K2R b KQkq - 0 11',
  'c6c5',
  'c5',
  FALSE,
  'd4a4',
  'Qa4+',
  'fork',
  'After c5, White plays Qa4+ and your bishop must block with Bb5, then Qxb5+ wins your bishop.',
  1096,
  '003jb',
  '["d4a4", "a6b5", "a4b5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1R6/1p2k2p/p2n2p1/4K3/8/6P1/P6P/8 w - - 10 37',
  'b8h8',
  'Rh8',
  FALSE,
  'd6f7',
  'Nf7+',
  'fork',
  'After Rh8, Black plays Nf7+ forking your king and rook, forcing Ke4 then Nxh8 wins your rook.',
  1007,
  '003jv',
  '["d6f7", "e5e4", "f7h8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4k1r/1pp2p2/p2p3p/3N4/3P2q1/8/PPP5/1K2Q1NR b - - 1 23',
  'a8e8',
  'Re8',
  FALSE,
  'e1e8',
  'Qxe8+',
  'attraction',
  'Re8 walks into Qxe8+ Kxe8 Nf6+ Ke7 Nxg4, where your rook gets captured and attracts your king into a fatal knight fork winning your queen.',
  1331,
  '003mh',
  '["e1e8", "f8e8", "d5f6", "e8e7", "f6g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6rk/pp6/2n5/3ppn1p/3p4/2P2P1q/PP3QNB/R4R1K w - - 2 29',
  'f1g1',
  'Rg1',
  FALSE,
  'f5g3',
  'Ng3+',
  'pin',
  'After Rg1, Black plays Ng3+ forcing your queen to capture, then Rxg3 wins your queen for just a knight.',
  1287,
  '003nQ',
  '["f5g3", "f2g3", "g8g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bqk2r/pp1nbppp/3p4/1B1p4/3P1B2/8/PPP2PPP/R2QK1NR w KQkq - 2 9',
  'g1f3',
  'Nf3',
  FALSE,
  'd8a5',
  'Qa5+',
  'fork',
  'After Nf3, Black plays Qa5+ forcing your king to d2, then Qxb5 forks your king and bishop, winning the bishop.',
  1003,
  '003o0',
  '["d8a5", "d1d2", "a5b5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qr1k1/ppp2ppp/4b3/3P4/1nP2Q2/2N2N1P/PP3KP1/R4R2 w - - 1 15',
  'd5e6',
  'dxe6',
  FALSE,
  'b4d3',
  'Nd3+',
  'fork',
  'After dxe6, Black plays Nd3+ forcing Kg1, then Nxf4 forks your king and queen, winning your queen.',
  1107,
  '003r5',
  '["b4d3", "f2g1", "d3f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/7R/5p2/p7/7P/2p5/3k2r1/1K2N3 w - - 3 48',
  'e1g2',
  'Nxg2',
  FALSE,
  'c3c2',
  'c2+',
  'defensiveMove',
  'After Nxg2, Black plays c2+ Ka2 c1=Q and your king gets mated because the new queen controls escape squares.',
  1187,
  '004LZ',
  '["c3c2", "b1a2", "c2c1q", "h7d7", "d2e2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rr1k/pQpn2pp/3p1q2/8/8/2P5/PP3PPP/RN3RK1 w - - 1 16',
  'b7c7',
  'Qxc7',
  FALSE,
  'f6f2',
  'Qxf2+',
  'sacrifice',
  'Taking on c7 leaves your f2 square defenseless, allowing Qxf2+ Rxf2 Re1+ Rf1 Rexf1 checkmate.',
  1209,
  '004kB',
  '["f6f2", "f1f2", "e8e1", "f2f1", "e1f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5Q2/8/1b1kp1p1/5p2/3p4/5qPK/7P/8 b - - 1 51',
  'd6c6',
  'Kc6',
  FALSE,
  'f8a8',
  'Qa8+',
  'skewer',
  'After Kc6, White plays Qa8+ forcing your king to d6, then Qxf3 wins your queen via skewer.',
  1300,
  '004mT',
  '["f8a8", "c6d6", "a8f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3q2k1/2r5/pp3p1Q/2b1n3/P3N3/2P5/1P4PP/R6K b - - 0 24',
  'c7d7',
  'Rd7',
  FALSE,
  'e4f6',
  'Nxf6+',
  'fork',
  'Rd7 allows Nxf6+ Qxf6 Qxf6, forking your king and queen with the knight, losing your queen.',
  898,
  '004nd',
  '["e4f6", "d8f6", "h6f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/1p2p1rp/p2p4/2pPb2R/2P1P3/1P1BKP1R/8/8 b - - 4 30',
  'g7g3',
  'Rg3',
  FALSE,
  'h3g3',
  'Rxg3+',
  'fork',
  'After Rg3 Rxg3+ Bxg3 Rg5+ Kf7 Rxg3, the rook fork on g5 forces your king to move and wins your bishop.',
  1063,
  '0050w',
  '["h3g3", "e5g3", "h5g5", "g8f7", "g5g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rk2/p1q5/1p3Q1b/8/1p5N/2P1p3/P3P3/2K5 b - - 0 43',
  'c7f7',
  'Qf7',
  FALSE,
  'h4g6',
  'Ng6+',
  'pin',
  'After Qf7, White plays Ng6+ forcing your king to g8, then Qh8# is checkmate because your queen blocks the escape square.',
  1394,
  '005Bm',
  '["h4g6", "f8g8", "f6h8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7r/pp1k4/4p1b1/3pP1Np/3P1P1K/8/P7/2R5 b - - 7 42',
  'h8f8',
  'Rf8',
  FALSE,
  'c1c7',
  'Rc7+',
  'attraction',
  'Rf8 allows Rc7+ Kxc7 Nxe6+ Kb6 Nxf8, where the check forces your king to capture, exposing your rook to the knight fork.',
  1439,
  '005do',
  '["c1c7", "d7c7", "g5e6", "c7b6", "e6f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3rk2r/2qn1pp1/p1Q1R3/3n3p/8/8/PP4PP/5R1K b k - 0 23',
  'f7e6',
  'fxe6',
  FALSE,
  'c6e6',
  'Qxe6+',
  'fork',
  'After fxe6, White plays Qxe6+ forcing your knight to e7, then Qf7# is checkmate because your king is trapped.',
  1091,
  '005nD',
  '["c6e6", "d5e7", "e6f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3kb1r/ppqn1ppp/4pn2/1Q2Nb2/3P4/8/PP2PPPP/RNB1KB1R w KQkq - 4 9',
  'e5d7',
  'Nxd7',
  FALSE,
  'c7c1',
  'Qxc1#',
  'hangingPiece',
  'After Nxd7, your back rank is completely undefended and Black delivers checkmate immediately with Qxc1#.',
  1397,
  '005wJ',
  '["c7c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1q3k1/4bppp/pp2pn2/4B3/8/2N2Q2/PPPR1PPP/6K1 b - - 0 18',
  'f6d7',
  'Nd7',
  FALSE,
  'd2d7',
  'Rxd7',
  'deflection',
  'Playing Nd7 allows Rxd7 Qxd7 Qxa8+, deflecting your queen from defending the rook and winning material.',
  1401,
  '0068B',
  '["d2d7", "c8d7", "f3a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/R4pp1/1p5p/3Q4/1PPp2q1/3P2P1/5P2/4nK2 w - - 0 34',
  'f1e1',
  'Kxe1',
  FALSE,
  'f8e8',
  'Re8+',
  'deflection',
  'Taking the knight allows Re8+ Kf1 Qh3+ Qg2 Re1+ Kxe1 Qxg2, forcing a queen trade that loses your winning advantage.',
  1567,
  '006E1',
  '["f8e8", "e1f1", "g4h3", "d5g2", "e8e1", "f1e1", "h3g2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4r2/2q1NN2/4bQpk/2n4p/pp5P/8/1PP2PP1/2KR3R b - - 0 28',
  'e6f7',
  'Bxf7',
  FALSE,
  'e7f5',
  'Nf5+',
  'pin',
  'After Bxf7, White plays Nf5+ Kh7 Qg7# because your bishop move unpins the knight, allowing checkmate.',
  1513,
  '006pe',
  '["e7f5", "h6h7", "f6g7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r5/4ppkp/5bp1/1p6/1P6/P3B3/2r2PPP/1R1R2K1 b - - 2 22',
  'f6b2',
  'Bb2',
  FALSE,
  'b1b2',
  'Rxb2',
  'attraction',
  'After Bb2 Rxb2 Rxb2 Bd4+ f6 Bxb2, you lose your bishop because the rook sacrifice forces your king forward and wins material.',
  1428,
  '006wz',
  '["b1b2", "c2b2", "e3d4", "f7f6", "d4b2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6R1/8/Kpk1p3/1p1pP3/6P1/PPP1r3/8/8 b - - 3 40',
  'e3c3',
  'Rxc3',
  FALSE,
  'g8c8',
  'Rc8+',
  'skewer',
  'After Rxc3, White plays Rc8+ forcing your king to d7, then Rxc3 wins your rook back with the skewer.',
  819,
  '006yP',
  '["g8c8", "c6d7", "c8c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3N1r2/6R1/kp6/p2pPp1Q/2pP2P1/2q5/2P5/2K5 w - - 0 38',
  'g7a7',
  'Ra7+',
  FALSE,
  'a6a7',
  'Kxa7',
  'defensiveMove',
  'After Kxa7 Qh7+ Ka6, your rook gets captured for free and the king escapes to safety.',
  1103,
  '0071K',
  '["a6a7", "h5h7", "a7a6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/1b3pbR/p2P2P1/3p2N1/2p5/2P2N2/PP6/2K5 b - - 0 28',
  'f7g6',
  'fxg6',
  FALSE,
  'h7g7',
  'Rxg7+',
  'attraction',
  'After fxg6, White plays Rxg7+ Kxg7 Ne6+ Kg8 Nxd8, forcing your king to capture and losing your rook to the knight fork.',
  1552,
  '00761',
  '["h7g7", "g8g7", "g5e6", "g7g8", "e6d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr3r/p1p1bpp1/2p2n1p/8/8/1P6/P1P1RPPP/RNB3K1 w - - 1 16',
  'e2e7',
  'Rxe7',
  FALSE,
  'd8d1',
  'Rd1+',
  'fork',
  'After Rxe7, Black plays Rd1+ forcing Re1, then Rxe1# is checkmate since your rook blocks the escape square.',
  630,
  '007XE',
  '["d8d1", "e7e1", "d1e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k1nr/1pp2ppp/1pnp2q1/4p1B1/2B1P3/3P1Q1P/PPP2PP1/R4RK1 b kq - 0 11',
  'g6g5',
  'Qxg5',
  FALSE,
  'f3f7',
  'Qxf7+',
  'skewer',
  'Capturing the bishop allows Qxf7+ Kd8 Qf8+ Kd7 Qxa8, where the check skewers your king and rook.',
  1131,
  '007tv',
  '["f3f7", "e8d8", "f7f8", "d8d7", "f8a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7Q/2p5/1p2prp1/p4k1p/P4p1P/8/6RK/3q4 b - - 2 37',
  'd1a4',
  'Qxa4',
  FALSE,
  'g2g5',
  'Rg5+',
  'deflection',
  'After Qxa4, White plays Rg5+ Ke4 Qxf6, deflecting your king and winning your rook on f6.',
  1133,
  '0088O',
  '["g2g5", "f5e4", "h8f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bqk2r/pp3ppp/4p2n/3pP3/1b1P1P2/2N5/PP4PP/R1BQKB1R b KQkq - 2 9',
  'h6f5',
  'Nf5',
  FALSE,
  'd1a4',
  'Qa4+',
  'fork',
  'After Nf5, White plays Qa4+ forcing Bd7, then Qxb4 wins your bishop since the queen forks king and bishop.',
  1408,
  '008D5',
  '["d1a4", "c8d7", "a4b4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/4k3/1p1p4/rP2p1p1/P2nP1P1/3BK3/8/R7 w - - 0 35',
  'e3d2',
  'Kd2',
  FALSE,
  'd4b3',
  'Nb3+',
  'fork',
  'Kd2 allows Nb3+ forking your king and rook, forcing Kc3 and losing your rook to Nxa1.',
  715,
  '008P4',
  '["d4b3", "d2c3", "b3a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/1p1rqpp1/p3pnp1/2PN4/8/1Q5P/PP3PP1/3RR1K1 b - - 0 24',
  'e7c5',
  'Qxc5',
  FALSE,
  'd5f6',
  'Nxf6+',
  'discoveredAttack',
  'After Qxc5, White plays Nxf6+ gxf6 Rxd7, winning your rook on d7 through a discovered attack.',
  1065,
  '008Y3',
  '["d5f6", "g7f6", "d1d7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/6p1/4Q3/4B3/1p3P2/4PKP1/3q4/8 b - - 17 51',
  'g8h8',
  'Kh8',
  FALSE,
  'e6h6',
  'Qh6+',
  'pin',
  'After Kh8, White plays Qh6+ forcing Kg8, then Qxg7# is checkmate because your king can''t escape.',
  1493,
  '009BH',
  '["e6h6", "h8g8", "h6g7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1k1nr/ppp2pbp/3ppqp1/8/2BnP3/N2P2QP/PPP2PP1/R1B1K2R b KQkq - 4 9',
  'e6e5',
  'e5',
  FALSE,
  'c1g5',
  'Bg5',
  'trappedPiece',
  'After e5, Bg5 traps your queen since Qxg5 Qxg5 forces the trade, leaving you down material.',
  1385,
  '009FP',
  '["c1g5", "f6g5", "g3g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rqnr2k1/5ppp/p2p4/4Q3/8/1P5P/PBP2PP1/R2R2K1 b - - 2 23',
  'd6e5',
  'dxe5',
  FALSE,
  'd1d8',
  'Rxd8#',
  'hangingPiece',
  'After dxe5, your rook on d8 becomes undefended and White plays Rxd8# which is checkmate.',
  687,
  '009YT',
  '["d1d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/6pp/p1N2p2/1pP2bP1/5P2/8/PPP5/3K4 b - - 1 28',
  'f6g5',
  'fxg5',
  FALSE,
  'c6e7',
  'Ne7+',
  'fork',
  'After fxg5, Ne7+ forks your king and bishop, winning the bishop since you must move your king first.',
  664,
  '009tE',
  '["c6e7", "g8f7", "e7f5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/1p3p1p/p1p3p1/8/6bP/Q3b3/PP2B1P1/R3K2R w KQ - 2 20',
  'g2g3',
  'g3',
  FALSE,
  'g4e2',
  'Bxe2',
  'discoveredAttack',
  'Playing g3 allows Black''s bishop to capture your bishop with Bxe2, then after Kxe2 Bc5+ discovers an attack winning your queen.',
  1373,
  '009zS',
  '["g4e2", "e1e2", "e3c5", "e2f3", "c5a3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/7Q/3p1kp1/1p6/2b5/2P4P/5PPK/4q3 b - - 8 36',
  'e1c3',
  'Qxc3',
  FALSE,
  'h7h8',
  'Qh8+',
  'skewer',
  'After Qxc3, White plays Qh8+ forcing your king to move, then Qxc3 wins your queen with a skewer.',
  1164,
  '00AB1',
  '["h7h8", "f6e6", "h8c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/2q2ppp/p3bp2/2P2N1Q/Ppp5/8/1PP2PPP/R2R2K1 b - - 6 21',
  'c7c5',
  'Qxc5',
  FALSE,
  'f5h6',
  'Nh6+',
  'discoveredAttack',
  'After Qxc5, White plays Nh6+ forcing gxh6, then Qxc5 wins your queen through the discovered attack from the knight move.',
  1545,
  '00AFG',
  '["f5h6", "g7h6", "h5c5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1rk1/1p2q1pp/5p2/8/1P1n4/6Q1/PPbB1PPP/R2B1RK1 w - - 9 20',
  'd1c2',
  'Bxc2',
  FALSE,
  'd4e2',
  'Ne2+',
  'fork',
  'After Bxc2, Black plays Ne2+ forking your king and queen, forcing Kh1 Nxg3+ fxg3 Rxd2, losing your queen.',
  1033,
  '00Aas',
  '["d4e2", "g1h1", "e2g3", "f2g3", "d8d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/4kp1p/1PQ1p1p1/p3b3/1p2P2P/1P6/6PK/8 w - - 1 36',
  'h2h3',
  'Kh3',
  FALSE,
  'd8d3',
  'Rd3+',
  'discoveredAttack',
  'After Kh3, Black plays Rd3+ forcing g3, then Rxg3+ Kh2 Rc3+ wins your queen on c6.',
  1264,
  '00AdI',
  '["d8d3", "g2g3", "d3g3", "h3h2", "g3c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/2q2p1p/1p2pbp1/pP6/2P1Q3/P2B1N2/5PPP/3R1RK1 w - - 0 20',
  'e4a8',
  'Qxa8',
  FALSE,
  'c8b7',
  'Bb7',
  'trappedPiece',
  'After Qxa8 Bb7, your queen gets trapped on a8 with no escape squares and falls to Ra8 Qxa8+ Bxa8.',
  1275,
  '00AhO',
  '["c8b7", "a8a7", "f8a8", "a7a8", "b7a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1R6/p1pk4/6bp/1QP5/P7/KP6/3r2q1 b - - 2 44',
  'g1c5',
  'Qc5',
  FALSE,
  'b7d7',
  'Rd7+',
  'deflection',
  'After Qc5, White plays Rd7+ forcing your king to capture, then Qxc5 wins your queen since it''s no longer defended.',
  1035,
  '00AoZ',
  '["b7d7", "d6d7", "b4c5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k1r3/pppn1pp1/3b2b1/3p2Pp/2B2P2/3P3P/PPPR4/2K3NR w - - 0 18',
  'c4d5',
  'Bxd5',
  FALSE,
  'e8e1',
  'Re1+',
  'deflection',
  'After Bxd5, Black plays Re1+ forcing your rook to d1, then Bxf4+ Kb1 Rxd1# is checkmate.',
  1468,
  '00Aq4',
  '["e8e1", "d2d1", "d6f4", "c1b1", "e1d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/1Q2bppp/p1N1p3/1p6/2pP1n2/2P5/PP3PPP/R4RK1 b - - 1 18',
  'd8d5',
  'Qd5',
  FALSE,
  'c6e7',
  'Nxe7+',
  'fork',
  'Your queen on d5 gets forked after Nxe7+ Kh8 Nxd5, winning your queen for just a knight.',
  1135,
  '00BJm',
  '["c6e7", "g8h8", "e7d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/pp2bppp/2ppnn2/8/N1P1P3/q1P4P/P2N2PB/R2Q1R1K b - - 0 16',
  'a8d8',
  'Rad8',
  FALSE,
  'd2b1',
  'Nb1',
  'trappedPiece',
  'After Rad8, Nb1 traps your queen since Qxa4 allows Qxa4, and your queen has no escape squares.',
  1469,
  '00BM8',
  '["d2b1", "a3a4", "d1a4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1rr3k1/3bppbp/3p1np1/1B1N4/P2BP3/5P2/P2R2PP/R5K1 b - - 0 21',
  'd7b5',
  'Bxb5',
  FALSE,
  'd5e7',
  'Nxe7+',
  'fork',
  'After Bxb5, White plays Nxe7+ forking your king and rook, winning the rook after Kf8 Nxc8.',
  929,
  '00BNd',
  '["d5e7", "g8f8", "e7c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6r/pp2kb2/3p1p1Q/1N1Pp3/3bP3/P2B2P1/1P4PP/7K w - - 6 28',
  'h6d2',
  'Qd2',
  FALSE,
  'h8h2',
  'Rxh2+',
  'attraction',
  'Qd2 allows Rxh2+ Kxh2 Rh8+ Qh6 Rxh6# because your queen gets deflected from defending the back rank, enabling checkmate.',
  1382,
  '00BrZ',
  '["h8h2", "h1h2", "a8h8", "d2h6", "h8h6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnbqk2r/pp3ppp/5n2/3pN3/2B5/2P5/P1PPQPPP/R1B1K2R b KQkq - 1 8',
  'd5c4',
  'dxc4',
  FALSE,
  'e5c6',
  'Nc6+',
  'discoveredAttack',
  'After dxc4, Nc6+ discovers an attack on your queen while checking your king, and after Be6 Nxd8 wins your queen.',
  1284,
  '00Bul',
  '["e5c6", "c8e6", "c6d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3rk2r/p1p2pp1/1p6/2pQ1b2/2Pn1P2/8/PP1P1KBq/R1B1R3 b - - 3 25',
  'e8f8',
  'Kf8',
  FALSE,
  'd5d8',
  'Qxd8#',
  'hangingPiece',
  'Kf8 abandons the defense of your rook on d8, allowing Qxd8# which is checkmate.',
  800,
  '00CYP',
  '["d5d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r5r/5pk1/4p3/2Np2PP/p1nP4/n1P5/P3B3/K1R4R w - - 2 34',
  'c5a4',
  'Nxa4',
  FALSE,
  'b8b1',
  'Rb1+',
  'sacrifice',
  'After Nxa4, Black plays Rb1+ forcing Rxb1, then Nc2# is checkmate using the knight and rook.',
  1495,
  '00Cwz',
  '["b8b1", "c1b1", "a3c2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn2kbnr/pp6/2p2p2/4P3/4P1pq/2N3N1/PPPB2B1/R2Q1RK1 w kq - 1 17',
  'g1f2',
  'Kf2',
  FALSE,
  'f8c5',
  'Bc5+',
  'attraction',
  'After Kf2, Black plays Bc5+ Be3 Bxe3+ Kxe3 Qxg3+, winning your knight on g3 because your king gets dragged away.',
  1086,
  '00DBg',
  '["f8c5", "d2e3", "c5e3", "f2e3", "h4g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p5pk/1p3b1p/3r3P/6P1/3nBN2/P4PK1/4R3 w - - 3 30',
  'e1d1',
  'Rd1',
  FALSE,
  'd3f4',
  'Nf4+',
  'discoveredAttack',
  'After Rd1 Nf4+ Bxf4 Rxd1, you lose your rook because the knight fork forces your bishop to capture.',
  1091,
  '00DEc',
  '["d3f4", "e3f4", "d5d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/1B3p1p/6p1/3N4/3p2P1/6r1/5KP1/3R4 b - - 5 35',
  'g3g4',
  'Rxg4',
  FALSE,
  'd5f6',
  'Nf6+',
  'fork',
  'After Rxg4, White plays Nf6+ forcing your king to g7, then Nxg4 wins your rook with a royal fork.',
  962,
  '00DPI',
  '["d5f6", "g8g7", "f6g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/6pp/p1b3P1/2N2P1r/p7/8/1KP5/5R2 b - - 0 36',
  'h7h6',
  'h6',
  FALSE,
  'c5e6',
  'Ne6+',
  'deflection',
  'After h6, Ne6+ forces your king to e7, then Nxg7 wins your rook since it''s no longer defending g7.',
  1383,
  '00DcC',
  '["c5e6", "f8e7", "e6g7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1bnr/2p2ppp/2b5/R1k5/5P2/2N5/4N1PP/1R4K1 b - - 3 21',
  'c5d6',
  'Kd6',
  FALSE,
  'b1d1',
  'Rd1+',
  'deflection',
  'Moving your king to d6 allows Rd1+ Ke7 Re5+ Kf6 Rxd8, winning your rook through deflection tactics.',
  1575,
  '00DkJ',
  '["b1d1", "d6e7", "a5e5", "e7f6", "d1d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5bk1/2Q2p1p/5qp1/p7/P1Bp4/1Pr4P/5PP1/3R2K1 b - - 5 27',
  'c3c2',
  'Rc2',
  FALSE,
  'c4f7',
  'Bxf7+',
  'discoveredAttack',
  'After Rc2, White plays Bxf7+ discovering an attack on your rook, and after Kg7 Qxc2 wins your rook.',
  1501,
  '00Dke',
  '["c4f7", "g8g7", "c7c2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/p4p1p/4p1p1/5nq1/8/5QPP/5PK1/2RR4 w - - 6 35',
  'c1b1',
  'Rb1',
  FALSE,
  'f5h4',
  'Nh4+',
  'pin',
  'After Rb1, Black plays Nh4+ Kf1 Nxf3, winning your queen since it''s pinned to your king.',
  1204,
  '00Dt6',
  '["f5h4", "g2f1", "h4f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bq1rk1/4bppp/p1n5/3P4/Pp6/3B1N2/1B3PPP/R2Q1RK1 b - - 0 17',
  'd8d5',
  'Qxd5',
  FALSE,
  'd3h7',
  'Bxh7+',
  'discoveredAttack',
  'Taking the pawn allows Bxh7+ Kxh7 Qxd5, where the bishop sacrifice forces your king to h7 and then wins your queen.',
  956,
  '00E29',
  '["d3h7", "g8h7", "d1d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/p2Q1p1p/1p2p1p1/8/1P1P4/P3P3/1B2Nb1q/2KR1R2 w - - 0 19',
  'f1h1',
  'Rh1',
  FALSE,
  'f2e3',
  'Bxe3+',
  'discoveredAttack',
  'After Rh1, Black plays Bxe3+ forcing Kb1, then Qxe2 wins your rook since the bishop discovered an attack on it.',
  1551,
  '00EXS',
  '["f2e3", "c1b1", "h2e2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/p5k1/1p1qprnp/1Q1pN1p1/3P1pP1/1PP5/P5PP/4RRK1 b - - 3 29',
  'g6e5',
  'Nxe5',
  FALSE,
  'd4e5',
  'dxe5',
  'fork',
  'After dxe5 Qc5+ Qxc5 bxc5 exf6+, you lose your knight and face a devastating king fork that wins material.',
  1317,
  '00Ea3',
  '["d4e5", "d6c5", "b5c5", "b6c5", "e5f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1k3/ppr4p/5p2/5p2/8/2P3P1/P4PP1/4RK1R b q - 1 23',
  'e8f7',
  'Kf7',
  FALSE,
  'h1h7',
  'Rxh7+',
  'skewer',
  'After Kf7, White plays Rxh7+ forcing your king to g6, then Rxc7 wins your rook via skewer.',
  974,
  '00EoE',
  '["h1h7", "f7g6", "h7c7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/p1bN2pp/2p1pp2/3p3b/3P1q2/2N4P/PPPQ1PP1/R3R1K1 w kq - 0 16',
  'e1e6',
  'Rxe6+',
  FALSE,
  'e8d7',
  'Kxd7',
  'hangingPiece',
  'After Rxe6+ Kxd7, your queen is undefended and Black plays Qxf4 followed by Bxf4, winning your queen.',
  1315,
  '00Er4',
  '["e8d7", "d2f4", "c7f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/6k1/1p1pr1p1/p1p2p2/PnP1p1P1/1P6/3R1PBP/4R1K1 b - - 0 29',
  'b4d3',
  'Nd3',
  FALSE,
  'd2d3',
  'Rxd3',
  'defensiveMove',
  'After Nd3 Rxd3 exd3 Rxe6, your knight gets captured and then your rook on e6 falls too, losing material.',
  1402,
  '00Erm',
  '["d2d3", "e4d3", "e1e6", "d3d2", "g2f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5qk1/pQ3pp1/7p/b2N1b2/P3r3/5K2/7P/R4B2 b - - 1 24',
  'g7g5',
  'g5',
  FALSE,
  'd5f6',
  'Nf6+',
  'fork',
  'After g5, White plays Nf6+ forking your king and rook, winning the rook when you move to Kh8.',
  1060,
  '00Evs',
  '["d5f6", "g8h8", "f6e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2k1b3/5p2/RBpK1Pp1/Pp1p2P1/3P4/2r5/8 b - - 2 45',
  'b4b3',
  'b3',
  FALSE,
  'a5a7',
  'Ra7+',
  'skewer',
  'After b3, Ra7+ forces your king to b8, then Rxe7 wins your bishop because it''s skewered behind your king.',
  836,
  '00F1l',
  '["a5a7", "c7b8", "a7e7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rqrbk1/pp3ppp/4n3/3p1N2/3NnBQ1/2P4P/PP3PP1/R4RK1 b - - 14 22',
  'e6f4',
  'Nxf4',
  FALSE,
  'f5h6',
  'Nh6+',
  'deflection',
  'After Nxf4, White plays Nh6+ Kh8 Nxf7+ winning your queen since the knight forks king and queen.',
  1525,
  '00F5G',
  '["f5h6", "g8h8", "h6f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/5k2/p4Pp1/2pK2Pp/2R5/P7/8/8 w - - 7 51',
  'd5c5',
  'Kxc5',
  FALSE,
  'd8c8',
  'Rc8+',
  'defensiveMove',
  'After Kxc5, Black plays Rc8+ forcing your king to d4, then Rxc4+ wins your rook since you must move the king again.',
  1391,
  '00G81',
  '["d8c8", "c5d4", "c8c4", "d4c4", "h5h4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6k/pp2n1pp/2nN4/4p1Br/1PB5/2P4b/P3Nb1P/R2R3K b - - 1 22',
  'h5g5',
  'Rxg5',
  FALSE,
  'd6f7',
  'Nf7+',
  'discoveredAttack',
  'After Rxg5, White plays Nf7+ Kg8 Nxg5+ and your rook is trapped and lost to the knight fork.',
  887,
  '00GBX',
  '["d6f7", "h8g8", "f7g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2b2k2/6q1/pn4p1/1rp2p2/8/8/1P2Q1P1/1K2R2R b - - 3 32',
  'c8d7',
  'Bd7',
  FALSE,
  'h1h8',
  'Rh8+',
  'sacrifice',
  'After Bd7, White plays Rh8+ forcing Qxh8, then Qe7+ leads to checkmate with Qd8+ since your king has no escape.',
  1581,
  '00GVf',
  '["h1h8", "g7h8", "e2e7", "f8g8", "e7d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p1r2p2/4r3/2P1PK2/1P1R4/3R2pk/8/8 w - - 2 46',
  'd4g4',
  'Rg4',
  FALSE,
  'e6e5',
  'Rxe5+',
  'deflection',
  'Rg4 allows Rxe5+ Kxe5 Kxg4, where your rook gets trapped and captured after you''re forced to recapture the exchange.',
  1585,
  '00Gc5',
  '["e6e5", "f5e5", "h3g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'R7/4k3/5p2/3p2p1/4b2p/2K1P2P/5PP1/8 w - - 2 47',
  'f2f3',
  'f3',
  FALSE,
  'd5d4',
  'd4+',
  'discoveredAttack',
  'After f3, Black plays d4+ forcing your king to capture, then Bxa8 wins your rook via discovered attack.',
  1052,
  '00Gt0',
  '["d5d4", "c3d4", "e4a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1n5k/4r1p1/p2q1rPp/1ppB4/8/3P4/PPP1RPQ1/2K4R b - - 4 25',
  'e7e2',
  'Rxe2',
  FALSE,
  'h1h6',
  'Rxh6+',
  'sacrifice',
  'After Rxe2, White plays Rxh6+ gxh6 g7+ Kh7 g8=Q# and you''re checkmated because your king has no escape squares.',
  1165,
  '00GuD',
  '["h1h6", "g7h6", "g6g7", "h8h7", "g7g8q"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2kn1p2/8/3P4/R7/2P1N3/1r2K3/8 w - - 13 70',
  'e2d3',
  'Kd3',
  FALSE,
  'd7c5',
  'Nc5+',
  'fork',
  'After Kd3, Black plays Nc5+ forking your king and rook, then Kd4 Nxa4 wins your rook.',
  964,
  '00Gvp',
  '["d7c5", "d3d4", "c5a4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1b3pp1/1k4Pp/4K2P/4PP2/8/8/8 b - - 0 46',
  'f7f6',
  'f6+',
  FALSE,
  'e5e6',
  'Ke6',
  'defensiveMove',
  'After f6+ Ke6, your e4 pawn hangs undefended to Bxe4, and Kf7 traps your king allowing further material loss.',
  1134,
  '00Gvr',
  '["e5e6", "b7e4", "e6f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/pp2R3/6pp/8/3r4/P4BbP/1P4P1/6K1 b - - 3 38',
  'd4c4',
  'Rc4',
  FALSE,
  'f3d5',
  'Bd5+',
  'fork',
  'Your rook moves into a fork where Bd5+ checks your king, and after Kf8 Rf7+ Ke8 Bxc4 you lose the rook.',
  1506,
  '00HDS',
  '["f3d5", "g8f8", "e7f7", "f8e8", "d5c4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3R1rk1/pp3ppp/2p3b1/2n3P1/2B2q1P/5N2/PPP1QP2/4R1K1 b - - 0 23',
  'f8d8',
  'Rxd8',
  FALSE,
  'e2e8',
  'Qe8+',
  'sacrifice',
  'Capturing the rook allows Qe8+ Rxe8 Rxe8# because your back rank has no escape squares after the queen sacrifice.',
  795,
  '00HEh',
  '["e2e8", "d8e8", "e1e8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'b7/5pk1/R3pn1p/8/3NP3/5P2/6PP/2rB2K1 w - - 1 31',
  'a6a8',
  'Rxa8',
  FALSE,
  'c1d1',
  'Rxd1+',
  'fork',
  'After Rxa8, Black plays Rxd1+ Kf2 Rxd4, forking your king and knight, winning the knight.',
  926,
  '00HEx',
  '["c1d1", "g1f2", "d1d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/6pp/1p6/p1n5/4qp2/1P2PN2/P4PPP/3Q2K1 b - - 0 28',
  'f4e3',
  'fxe3',
  FALSE,
  'd1d8',
  'Qd8+',
  'fork',
  'After fxe3, Qd8+ Kf7 Ng5+ Kg6 Nxe4 forks your king and queen, winning your queen.',
  937,
  '00HZa',
  '["d1d8", "g8f7", "f3g5", "f7g6", "g5e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnbqk2r/1p3ppp/p4b2/2Pp4/8/2N2N2/PP2PPPP/R2QKB1R w KQkq - 0 9',
  'd1d5',
  'Qxd5',
  FALSE,
  'f6c3',
  'Bxc3+',
  'intermezzo',
  'After Qxd5, Black plays Bxc3+ bxc3 Qxd5, winning your knight on c3 through an in-between check before recapturing your queen.',
  961,
  '00Htd',
  '["f6c3", "b2c3", "d8d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k2rr1/1p1q3p/1p2p3/1NbpQ3/P1p2P2/6P1/6KP/R4R2 b - - 0 31',
  'f8f5',
  'Rf5',
  FALSE,
  'b5a7',
  'Na7+',
  'skewer',
  'After Rf5, White plays Na7+ Kd8 Qb8+ Ke7 Qxg8, using a skewer to win your rook on g8.',
  1345,
  '00ICz',
  '["b5a7", "c8d8", "e5b8", "d8e7", "b8g8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/6p1/R6p/3P1N2/8/3K4/2r2b2/8 b - - 5 57',
  'c2c8',
  'Rc8',
  FALSE,
  'f5e7',
  'Ne7+',
  'fork',
  'After Rc8, White plays Ne7+ forking your king and rook, winning the rook when you move your king.',
  905,
  '00IEW',
  '["f5e7", "g8f7", "e7c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k6/p1p5/P2p4/3P4/1PK2N1p/4P3/5r2/4B3 b - - 12 57',
  'f2f4',
  'Rxf4+',
  FALSE,
  'e3f4',
  'exf4',
  'defensiveMove',
  'After exf4 h3 Bg3, your rook gets captured for free and you only win a knight, losing material.',
  1267,
  '00IF1',
  '["e3f4", "h4h3", "e1g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r2/4bp1k/2ppq1p1/4p1Q1/4N2P/3P4/1P1R1P2/4K1R1 b - - 0 29',
  'e7g5',
  'Bxg5',
  FALSE,
  'e4g5',
  'Nxg5+',
  'fork',
  'After Bxg5, White plays Nxg5+ forking your king and queen, then captures your queen with Nxe6.',
  907,
  '00ISm',
  '["e4g5", "h7h6", "g5e6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r2r1k1/ppp1q1pp/4b3/4P3/1Q1p1P2/8/P5PP/R1BR2K1 w - - 6 19',
  'd1d4',
  'Rxd4',
  FALSE,
  'c7c5',
  'c5',
  'fork',
  'After c5, your queen gets forked by the pawn and you lose it when c5-Qa3-cxd4-Qxe7-Rxe7 forces the trade.',
  1426,
  '00IUT',
  '["c7c5", "b4a3", "c5d4", "a3e7", "e8e7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2p5/pp1p4/3PnN2/PPP1Pp2/5P1p/5K1k/8 b - - 3 46',
  'e5f3',
  'Nxf3',
  FALSE,
  'f2f3',
  'Kxf3',
  'defensiveMove',
  'After Nxf3 Kxf3 Kg1 Kxf4 h2 Ng3, your knight gets trapped and captured since it has no escape squares.',
  1478,
  '00InW',
  '["f2f3", "h2g1", "f3f4", "h3h2", "f5g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/pp3ppp/2p5/4pb2/2B2q2/P1P1nP2/1P1Q3P/3R1R1K b - - 1 22',
  'e3c4',
  'Nxc4',
  FALSE,
  'd2d8',
  'Qd8+',
  'sacrifice',
  'After Nxc4, White plays Qd8+ Rxd8 Rxd8# - you''re ignoring a forced checkmate in three moves.',
  1434,
  '00IqI',
  '["d2d8", "a8d8", "d1d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1q3r2/p5k1/1p2pbpp/2p2p2/2P1N3/2P2PQP/PP3P2/6RK b - - 2 29',
  'f5e4',
  'fxe4',
  FALSE,
  'g3g6',
  'Qxg6+',
  'deflection',
  'Taking on e4 removes your f-pawn''s defense of g6, allowing Qxg6+ Kh8 Qxh6# checkmate.',
  1161,
  '00J1Y',
  '["g3g6", "g7h8", "g6h6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5r2/6pk/7p/7P/5PK1/R7/8 b - - 2 58',
  'g6g5',
  'g5',
  FALSE,
  'a2a6',
  'Ra6+',
  'deflection',
  'After g5, Ra6+ forces your king to g7, then hxg5 wins your h-pawn because your king can''t defend it anymore.',
  1184,
  '00JAo',
  '["a2a6", "h6g7", "h4g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/8/2Pk4/pK4p1/3N4/5P2/3b4 b - - 7 59',
  'd1e2',
  'Be2',
  FALSE,
  'd3f4',
  'Nf4+',
  'fork',
  'After Be2, White plays Nf4+ forking your king and bishop, then captures your bishop with Nxe2 after you move the king.',
  777,
  '00K0G',
  '["d3f4", "d5c6", "f4e2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r3k2/1p1q1p2/p2p1np1/2pP2bp/2P1P1n1/1PQ3P1/P3N1K1/3N1R1R b - - 11 28',
  'f6e4',
  'Nxe4',
  FALSE,
  'c3h8',
  'Qh8+',
  'skewer',
  'After Nxe4, Qh8+ forces your king to e7, then Qxb8 skewers and wins your rook.',
  943,
  '00KMV',
  '["c3h8", "f8e7", "h8b8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/5ppp/1R6/3Qp3/2B1P3/2q3P1/3R1PKP/1r6 b - - 0 27',
  'b1b6',
  'Rxb6',
  FALSE,
  'd5f7',
  'Qxf7+',
  'pin',
  'Rxb6 allows Qxf7+ Rxf7 Rd8# because your rook on f8 is pinned and can''t defend the back rank.',
  1335,
  '00KhM',
  '["d5f7", "f8f7", "d2d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk3/5p1r/p1p1p3/1p1pP1p1/P1nP2Pn/2P2NB1/2P2P2/R1QR2K1 w q - 1 21',
  'f3g5',
  'Nxg5',
  FALSE,
  'd8g5',
  'Qxg5',
  'attraction',
  'After Nxg5 Qxg5, your bishop must recapture, but then Nf3+ forks your king and bishop, winning the bishop.',
  1419,
  '00Kq4',
  '["d8g5", "c1g5", "h4f3", "g1g2", "f3g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1r2/p3ppkp/3p2p1/1N2n2P/4P1P1/5P2/PPPQ4/R3K2R w KQ - 1 16',
  'h5g6',
  'hxg6',
  FALSE,
  'e5f3',
  'Nxf3+',
  'fork',
  'After hxg6, Black plays Nxf3+ forking your king and queen, then captures your queen with Nxd2 after you move the king.',
  905,
  '00Kxt',
  '["e5f3", "e1e2", "f3d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/5pp1/4p3/7R/2P5/2n2N2/5r2/2K4R b - - 2 37',
  'g7g6',
  'g6',
  FALSE,
  'h5h8',
  'Rh8+',
  'deflection',
  'After g6, White plays Rh8+ Kg7 R1h7+ Kf6 Rxf8, winning your rook since the king is driven away from defending it.',
  1147,
  '00L76',
  '["h5h8", "g8g7", "h1h7", "g7f6", "h8f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5r1p/4b1pQ/5q2/3B3P/2P5/6P1/4R1K1 w - - 7 36',
  'e1e2',
  'Re2',
  FALSE,
  'f5f1',
  'Qf1+',
  'fork',
  'After Re2, Black plays Qf1+ forcing your king to h2, then Qxe2 forks your king and rook, winning the rook.',
  1113,
  '00LG5',
  '["f5f1", "g1h2", "f1e2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/pp1n1ppp/4pn2/3p2B1/1b1P4/2N1QN1P/PPb1BPP1/R4RK1 w kq - 0 12',
  'c3d5',
  'Nxd5',
  FALSE,
  'f6d5',
  'Nxd5',
  'hangingPiece',
  'After Nxd5 Bxd8 Nxe3, you lose your queen for just a knight and bishop, a terrible trade.',
  1302,
  '00LI0',
  '["f6d5", "g5d8", "d5e3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'kr6/1pR4p/p4R2/n2r4/P3p3/4B3/6PP/6K1 b - - 0 38',
  'd5d3',
  'Rd3',
  FALSE,
  'f6a6',
  'Rxa6+',
  'sacrifice',
  'After Rd3, White plays Rxa6+ bxa6 Ra7# - the rook sacrifice forces checkmate because your king has no escape squares.',
  1118,
  '00LNB',
  '["f6a6", "b7a6", "c7a7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k2r3/pp2r2p/2pqbpp1/3n4/2BP1p2/5N1P/PPQB1PP1/1K1RR3 w - - 2 22',
  'c4b3',
  'Bb3',
  FALSE,
  'e6f5',
  'Bf5',
  'pin',
  'After Bb3, Black plays Bf5 attacking your queen, and when your queen captures with Qxf5, the pawn recaptures winning your queen.',
  1552,
  '00LNH',
  '["e6f5", "c2f5", "g6f5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/2r1q1p1/p3p1Q1/1p1p4/nP1P4/2P4R/P4PPP/2R3K1 b - - 0 30',
  'e7f6',
  'Qf6',
  FALSE,
  'g6h7',
  'Qh7+',
  'pin',
  'After Qf6, White plays Qh7+ Kf7 Rf3, and your queen is pinned to your king and gets captured for free.',
  1438,
  '00M1q',
  '["g6h7", "g8f7", "h3f3", "f6f3", "g2f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3q1r1k/p3r1pp/1p1b1p2/2p1n3/3pR2N/1QPP2P1/PP1B1P1P/R5K1 b - - 3 21',
  'e5d3',
  'Nxd3',
  FALSE,
  'h4g6',
  'Ng6+',
  'sacrifice',
  'After Nxd3, White plays Ng6+ and when you must capture with hxg6, White delivers checkmate with Rh4#.',
  1000,
  '00M92',
  '["h4g6", "h7g6", "e4h4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/4ppnp/pp2q1p1/2p5/4N3/3rP3/P2P1QPP/3R1RK1 b - - 1 28',
  'e6e4',
  'Qxe4',
  FALSE,
  'f2f7',
  'Qxf7+',
  'sacrifice',
  'Taking the knight allows Qxf7+ Kh8 Qf8+ Rxf8 Rxf8# - a forced checkmate in four moves.',
  1054,
  '00MDG',
  '["f2f7", "g8h8", "f7f8", "d8f8", "f1f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rqk2r/3n4/1p2p3/p3N2p/Q1PP2p1/P2BP3/3K1Pb1/R6R w k - 0 22',
  'h1h5',
  'Rxh5',
  FALSE,
  'h8h5',
  'Rxh5',
  'hangingPiece',
  'After Rxh5 Bg6+ Ke7 Qxd7+ Qxd7, your rook on h5 hangs undefended and Black captures it for free.',
  1338,
  '00MTn',
  '["h8h5", "d3g6", "e8e7", "a4d7", "d8d7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/2B5/4pK2/3k1pPp/5n1P/8/8 b - - 3 57',
  'f3g1',
  'Ng1',
  FALSE,
  'g4g5',
  'g5',
  'quietMove',
  'After Ng1, White plays g5 trapping your knight, and after Ne2 g6 your knight has no escape squares.',
  827,
  '00MWz',
  '["g4g5", "g1e2", "g5g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3q3/1ppknr2/p5pB/2pPn3/4P3/8/PPQ3BP/2K2R1R w - - 0 22',
  'c2c5',
  'Qxc5',
  FALSE,
  'e5d3',
  'Nd3+',
  'fork',
  'After Qxc5, Black plays Nd3+ forcing your king to c2, then Nxc5 forks king and queen, winning your queen.',
  923,
  '00MyT',
  '["e5d3", "c1c2", "d3c5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/1p3pp1/pB2qb1p/2P5/1P6/6QP/4r1P1/3R3K b - - 4 33',
  'f6e5',
  'Be5',
  FALSE,
  'd1d8',
  'Rd8+',
  'fork',
  'After Be5, White plays Rd8+ Kh7 Qd3+ Qg6 Qxe2, forking your king and bishop to win the bishop.',
  1037,
  '00Nej',
  '["d1d8", "g8h7", "g3d3", "e6g6", "d3e2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3qk2r/1p1bbppp/4pn2/1BPp1n2/3P4/4PN2/5PPP/BN1QK2R w Kk - 1 15',
  'd1e2',
  'Qe2',
  FALSE,
  'd8a5',
  'Qa5+',
  'fork',
  'After Qe2, Black plays Qa5+ forcing your bishop to c3, then Qxb5 wins your bishop with a royal fork.',
  1467,
  '00Ngg',
  '["d8a5", "a1c3", "a5b5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1q1r1k1/1p3pp1/n1p4p/p1bpp2P/P3P3/2P2P2/1P1QBP2/R1BK3R b - - 3 23',
  'c5f2',
  'Bxf2',
  FALSE,
  'e2a6',
  'Bxa6',
  'discoveredAttack',
  'After Bxf2, White plays Bxa6 bxa6 Qxf2, winning your bishop since the queen and bishop were both attacking f2.',
  1300,
  '00O37',
  '["e2a6", "b7a6", "d2f2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/R3Rp2/6p1/1p5p/1P5K/2nr4/7P/8 b - - 7 43',
  'd3d4',
  'Rd4+',
  FALSE,
  'h4g5',
  'Kg5',
  'defensiveMove',
  'After Rd4+ Kg5 Ne4+ Kh6, your knight on e4 gets trapped with no escape squares and White captures it.',
  1150,
  '00O3h',
  '["h4g5", "c3e4", "g5h6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/ppp2ppp/2nn1q2/8/3P4/P1P1P1P1/2Q3BP/R1B1KR2 b Q - 4 16',
  'f6e6',
  'Qe6',
  FALSE,
  'd4d5',
  'd5',
  'fork',
  'After Qe6, White plays d5 forking your queen and knight on c6, forcing Qe5 then dxc6 wins the knight.',
  1395,
  '00O8m',
  '["d4d5", "e6e5", "d5c6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k3r2/q5r1/2Qp3p/N2Bp3/4P1p1/P7/1PP2PPP/R5K1 w - - 12 35',
  'a5c4',
  'Nc4',
  FALSE,
  'a7f2',
  'Qxf2+',
  'sacrifice',
  'After Nc4, Black plays Qxf2+ Kh1 Qf1+ Rxf1 Rxf1# - you''re checkmated because your king has no escape squares.',
  985,
  '00O9a',
  '["a7f2", "g1h1", "f2f1", "a1f1", "f8f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1rr3k1/5p1p/p5pQ/4p3/4q3/B3P3/PPPR1PPP/2KR4 w - - 6 27',
  'c2c3',
  'c3',
  FALSE,
  'c8c3',
  'Rxc3+',
  'sacrifice',
  'After c3, Black plays Rxc3+ bxc3 Rb1# - your pawn move opens the b-file for a deadly back-rank mate.',
  1137,
  '00OCQ',
  '["c8c3", "b2c3", "b8b1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/5p1p/1p1P2p1/1B6/5P2/1P3KP1/n6P/8 w - - 0 38',
  'f3e4',
  'Ke4',
  FALSE,
  'a2c3',
  'Nc3+',
  'fork',
  'After Ke4, Black plays Nc3+ forking your king and bishop, forcing Kd4 Nxb5+ and you lose your bishop.',
  611,
  '00OPi',
  '["a2c3", "e4d4", "c3b5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r3rk1/q5pp/2R5/3P4/8/1p2NpPb/1P3P1P/2QR2K1 w - - 0 32',
  'c1c4',
  'Qc4',
  FALSE,
  'a7e3',
  'Qxe3',
  'sacrifice',
  'After Qc4, Black plays Qxe3 fxe3 f2+ and your king gets mated because the pawn promotes with check.',
  1213,
  '00Oim',
  '["a7e3", "f2e3", "f3f2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/1p3p2/p1n2P2/2P3P1/1P2p3/P2pP3/3B4/2R3K1 w - - 0 33',
  'c1c4',
  'Rc4',
  FALSE,
  'c6e5',
  'Ne5',
  'fork',
  'Moving your rook to c4 allows Ne5, and after Rxe4 Nf3+ Kf2 Nxd2, the knight forks your king and rook.',
  1153,
  '00OxK',
  '["c6e5", "c4e4", "e5f3", "g1f2", "f3d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1q1k/pppb2pp/2np4/6N1/5B2/1Q4P1/PP4PP/4R2K b - - 11 24',
  'b7b6',
  'b6',
  FALSE,
  'g5f7',
  'Nf7+',
  'fork',
  'After b6, Nf7+ forks your king and queen, and when your queen captures on f7, White recaptures with Qxf7.',
  1022,
  '00PGi',
  '["g5f7", "f8f7", "b3f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r3k/pp4bp/3Bn1p1/7n/8/8/PP3P1K/R4RN1 w - - 1 27',
  'a1d1',
  'Rad1',
  FALSE,
  'd8d6',
  'Rxd6',
  'attraction',
  'After Rad1 Rxd6 Rxd6 Be5+ Kh1 Bxd6, your bishop gets attracted to d6 where it''s captured by Black''s bishop.',
  1458,
  '00PUc',
  '["d8d6", "d1d6", "g7e5", "h2h1", "e5d6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7r/8/3b4/3p4/5PR1/2kN4/4KP2/8 w - - 1 67',
  'f4f5',
  'f5',
  FALSE,
  'h8e8',
  'Re8+',
  'deflection',
  'After f5, Black plays Re8+ forcing your king to f3, then Kxd3 captures your knight since it''s no longer defended.',
  1103,
  '00PZo',
  '["h8e8", "e2f3", "c3d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnb2r2/pp4k1/2p3pp/4Np2/2BP4/8/PP4PP/2KRR3 b - - 0 18',
  'b8d7',
  'Nd7',
  FALSE,
  'e5d7',
  'Nxd7',
  'fork',
  'After Nd7 Nxd7 Bxd7 Re7+ Kf6 Rxd7, the rook forks your king and bishop, winning the bishop.',
  1164,
  '00Pc8',
  '["e5d7", "c8d7", "e1e7", "g7f6", "e7d7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/p4ppp/2p5/6q1/2p3P1/3P1Q1P/PPP5/1K2RR2 b - - 0 17',
  'c4d3',
  'cxd3',
  FALSE,
  'f3f7',
  'Qxf7+',
  'sacrifice',
  'Taking on d3 allows Qxf7+ Rxf7 Re8+ Rf8 Rfxf8#, where White sacrifices the queen to deliver checkmate with the rooks.',
  1440,
  '00Pr6',
  '["f3f7", "f8f7", "e1e8", "f7f8", "f1f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/7R/P3k3/4p2p/3b2p1/3K4/8/5R2 b - - 7 55',
  'a8a6',
  'Rxa6',
  FALSE,
  'h7h6',
  'Rh6+',
  'skewer',
  'After Rxa6, White plays Rh6+ forcing your king to d5, then Rxa6 wins your rook with the skewer.',
  968,
  '00PrK',
  '["h7h6", "e6d5", "h6a6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2p1b3/q1Pp2k1/3Pp3/4Pr2/1Q3PK1/3N2P1/7R w - - 1 47',
  'h1e1',
  'Re1',
  FALSE,
  'e7h4',
  'Bh4+',
  'skewer',
  'After Re1, Black plays Bh4+ forcing your king to h2, then Bxe1 wins your rook via skewer.',
  1228,
  '00Q4v',
  '["e7h4", "g3h2", "h4e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k5r/n2r2pp/5p2/ppN5/5P2/8/2R3PP/1R4K1 b - - 3 28',
  'd7c7',
  'Rc7',
  FALSE,
  'c5a6',
  'Na6+',
  'fork',
  'After Rc7, White plays Na6+ forcing your king to b7, then Nxc7 wins your rook with a fork.',
  1430,
  '00QCe',
  '["c5a6", "b8b7", "a6c7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r1r2/pp4p1/6q1/2Qp4/5bP1/2P4p/PPN3NP/R4R1K w - - 0 30',
  'g2f4',
  'Nxf4',
  FALSE,
  'g6e4',
  'Qe4+',
  'fork',
  'After Nxf4, Black plays Qe4+ forcing Kg1, then Rxf4 wins your knight since it''s undefended.',
  1467,
  '00QnO',
  '["g6e4", "h1g1", "f8f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr1b1R/p5p1/8/3P1p2/8/4B3/PPPK1P2/8 w - - 1 25',
  'c2c4',
  'c4',
  FALSE,
  'f8b4',
  'Bb4+',
  'discoveredAttack',
  'After c4, Black plays Bb4+ forcing your king to d3, then Rxh8 captures your rook via discovered attack.',
  909,
  '00R2A',
  '["f8b4", "d2d3", "d8h8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b5/p4pkp/3p2p1/2pPr3/2P5/1P1B4/R4PPP/R5K1 w - - 0 24',
  'a2a7',
  'Rxa7',
  FALSE,
  'a8a7',
  'Rxa7',
  'defensiveMove',
  'After Rxa7 Rxa7 Re1+ Bf1 Bf5, your rook gets trapped on a7 with no escape squares.',
  1567,
  '00R4l',
  '["a8a7", "a1a7", "e5e1", "d3f1", "c8f5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3k4/ppp2p1r/4p2P/5n2/3Pp1N1/2P2K2/P1P3P1/7R w - - 0 30',
  'f3e4',
  'Kxe4',
  FALSE,
  'f5g3',
  'Ng3+',
  'fork',
  'After Kxe4, Black plays Ng3+ forking your king and rook, forcing Kf4 Nxh1 and you lose the rook.',
  863,
  '00Rcs',
  '["f5g3", "e4f4", "g3h1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rr2k1/5ppp/p7/1p1nP3/1B1P1PP1/PK5P/4R3/3R4 w - - 4 30',
  'e2c2',
  'Rc2',
  FALSE,
  'c8c2',
  'Rxc2',
  'attraction',
  'Rc2 allows Rxc2 Kxc2 Ne3+ Kd3 Nxd1, where the knight fork wins your rook on d1.',
  1542,
  '00Rmm',
  '["c8c2", "b3c2", "d5e3", "c2d3", "e3d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6k/6bp/p7/2Q5/8/5P2/4bKPP/8 b - - 2 37',
  'e2d3',
  'Bd3',
  FALSE,
  'c5d5',
  'Qd5',
  'fork',
  'After Bd3, White plays Qd5 forking your king and bishop, then after Rf8, Qxd3 wins your bishop.',
  1296,
  '00Rvy',
  '["c5d5", "a8f8", "d5d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k3nr/ppp2ppp/2n5/8/8/1Q2P3/q2r1PPP/1R2KB1R b K - 1 15',
  'd2f2',
  'Rxf2',
  FALSE,
  'b3b7',
  'Qxb7+',
  'fork',
  'After Rxf2, White plays Qxb7+ Kd7 Rd1+ forking your king and rook on d2, winning the rook.',
  1188,
  '00SIE',
  '["b3b7", "c8d7", "b1d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p7/1p4k1/2pN2p1/4Pp2/P1P4r/1P3KR1/8 w - - 6 50',
  'f2e2',
  'Ke2',
  FALSE,
  'f4f3',
  'f3+',
  'fork',
  'After Ke2 f3+ Kf2 fxg2, you lose your rook because the pawn forks your king and rook.',
  1182,
  '00Svg',
  '["f4f3", "e2f2", "f3g2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r4k/q2b1Q1p/2p2P2/1p2p3/4P3/p2P3R/4N1rK/R7 w - - 0 38',
  'h2g2',
  'Kxg2',
  FALSE,
  'd7h3',
  'Bxh3+',
  'discoveredAttack',
  'After Kxg2 Bxh3+ Kxh3 Qxf7, you lose your queen because the bishop check forces your king away from defending it.',
  1535,
  '00T4i',
  '["d7h3", "g2h3", "a7f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5pp1/p1N1b3/1n5p/1B4P1/P4P1P/2K5/8 b - - 2 42',
  'e6d5',
  'Bd5',
  FALSE,
  'c6e7',
  'Ne7+',
  'fork',
  'After Bd5, Ne7+ forks your king and bishop, winning the bishop when you move your king to h7.',
  709,
  '00TAb',
  '["c6e7", "g8h7", "e7d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1R6/8/p1P3k1/6pp/1P6/6PK/r6P/8 w - - 1 40',
  'c6c7',
  'c7',
  FALSE,
  'g5g4',
  'g4+',
  'deflection',
  'Your king gets mated after g4+ Kh4 Rxh2# because c7 removes your rook''s defense of the h2 square.',
  1047,
  '00TFd',
  '["g5g4", "h3h4", "a2h2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p3Q2p/6p1/4p1k1/5q2/8/Pr4PP/6K1 b - - 1 36',
  'f4f6',
  'Qf6',
  FALSE,
  'h2h4',
  'h4+',
  'deflection',
  'After h4+ Kf5 g4+ Kxg4 Qxf6, your queen gets captured because the pawn advances deflected your king from defending it.',
  1470,
  '00TLz',
  '["h2h4", "g5f5", "g2g4", "f5g4", "e7f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'b7/p1k1pp2/1pn2qp1/8/4B3/1PNR4/P1P2PP1/5K2 b - - 1 26',
  'a7a6',
  'a6',
  FALSE,
  'c3d5',
  'Nd5+',
  'fork',
  'After a6, Nd5+ forks your king and queen, forcing Kb8 then Nxf6 wins your queen.',
  802,
  '00TOX',
  '["c3d5", "c7b8", "d5f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r4/1p3Qp1/p2q3p/3N4/1b6/8/PP3PPP/2R3K1 w - - 4 22',
  'd5b4',
  'Nxb4',
  FALSE,
  'd6d1',
  'Qd1+',
  'sacrifice',
  'After Nxb4, Black plays Qd1+ forcing Rxd1, then Rxd1# is checkmate since your king has no escape squares.',
  625,
  '00TU2',
  '["d6d1", "c1d1", "d8d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4k3/1R6/6p1/4Np1p/7P/2r3PK/5b2/8 w - - 11 47',
  'e5g6',
  'Nxg6',
  FALSE,
  'c3g3',
  'Rxg3+',
  'fork',
  'After Nxg6, Black plays Rxg3+ forcing your king to h2, then Rxg6 wins your knight with a fork.',
  1178,
  '00Ta0',
  '["c3g3", "h3h2", "g3g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6r/4kppp/2pNpnq1/p1P1n3/8/B3P3/PP2QPPP/3R1RK1 w - - 7 20',
  'e2d2',
  'Qd2',
  FALSE,
  'e5f3',
  'Nf3+',
  'pin',
  'After Qd2, Black plays Nf3+ forcing your king to h1, then Nxd2 wins your queen.',
  1029,
  '00Tdk',
  '["e5f3", "g1h1", "f3d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1kp5/4n3/3pN3/r2P3R/2K4P/8/8 w - - 5 48',
  'e5f3',
  'Nf3',
  FALSE,
  'a4a3',
  'Ra3+',
  'skewer',
  'After Nf3 Ra3+ Kc2 Rxf3, the rook skewers your king and knight, winning the knight.',
  1136,
  '00TiV',
  '["a4a3", "c3c2", "a3f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r1k/1pp3p1/7p/pP1N4/P3P3/2PP3P/3BnbPK/R7 w - - 2 27',
  'd5c7',
  'Nxc7',
  FALSE,
  'f2g3',
  'Bg3+',
  'fork',
  'After Nxc7, Black plays Bg3+ forcing Kh1, then Bxc7 wins your knight since it''s undefended.',
  1521,
  '00Tll',
  '["f2g3", "h2h1", "g3c7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/6pp/1p1Bp3/p7/P1PP4/4nqP1/2QR3P/4R1K1 w - - 1 25',
  'c2a2',
  'Qa2',
  FALSE,
  'f3f1',
  'Qf1+',
  'sacrifice',
  'After Qa2, Black plays Qf1+ forcing your rook to capture, then Rxf1# is checkmate because your king has no escape squares.',
  1302,
  '00Tya',
  '["f3f1", "e1f1", "f8f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/3R3p/5kp1/8/2Bnp3/1P5P/P6r/4K3 b - - 1 40',
  'f6e5',
  'Ke5',
  FALSE,
  'd7d5',
  'Rd5+',
  'deflection',
  'After Ke5, White plays Rd5+ forcing your king to f4, then Rxd4 wins your bishop since it''s undefended.',
  1505,
  '00UEs',
  '["d7d5", "e5f4", "d5d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3n2k1/6p1/pp3p1p/8/2r1NR1P/6P1/1PP5/1K6 b - - 1 32',
  'd8e6',
  'Ne6',
  FALSE,
  'e4f6',
  'Nxf6+',
  'discoveredAttack',
  'After Ne6, White plays Nxf6+ gxf6 Rxc4, winning your rook through a discovered attack when the knight moves.',
  1071,
  '00UHZ',
  '["e4f6", "g7f6", "f4c4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r1q1rk1/1b4b1/4p1pp/3pP3/p2B2P1/3B3Q/PPP5/2KR3R w - - 0 23',
  'd3g6',
  'Bxg6',
  FALSE,
  'd8g5',
  'Qg5+',
  'fork',
  'After Bxg6, Black plays Qg5+ forcing your king to b1, then Qxg6 wins your bishop since it''s undefended.',
  919,
  '00UgJ',
  '["d8g5", "c1b1", "g5g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/5pp1/2p5/P1N4p/2Pp1n2/1P3P2/5P1P/3R2K1 w - - 1 26',
  'd1d4',
  'Rxd4',
  FALSE,
  'f4e2',
  'Ne2+',
  'fork',
  'After Rxd4 Ne2+ Kf1 Nxd4, the knight forks your king and rook, winning your rook for free.',
  712,
  '00Ui0',
  '["f4e2", "g1f1", "e2d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4Q3/5ppk/2p2b1p/1pq1pP2/2r1B3/5P1P/6P1/5R1K b - - 3 33',
  'c5e7',
  'Qe7',
  FALSE,
  'e8e7',
  'Qxe7',
  'discoveredAttack',
  'After Qxe7 Bxe7 f6+, your rook gets captured by my bishop while you''re in check, losing material.',
  1293,
  '00Uo9',
  '["e8e7", "f6e7", "f5f6", "c4e4", "f6e7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1rk1/p1p2pbp/1p4p1/7n/4P3/1P2BP1q/P1B3QP/3R1R1K b - - 6 23',
  'h3h4',
  'Qh4',
  FALSE,
  'e3g5',
  'Bg5',
  'fork',
  'After Qh4, White plays Bg5 attacking your queen, and when your knight forks with Ng3+, Qxg3 captures it losing material.',
  1553,
  '00Uwn',
  '["e3g5", "h5g3", "g2g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/3r2k1/p7/3p2p1/3R2Pp/1P2PK2/P2R4/8 w - - 0 38',
  'e3e4',
  'e4',
  FALSE,
  'd5e4',
  'dxe4+',
  'discoveredAttack',
  'After dxe4+ Ke3 Rxd4, you lose your rook because the discovered check forces your king to move first.',
  1524,
  '00VDN',
  '["d5e4", "f3e3", "d7d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/pp2qpp1/2b1pn2/6Np/2p4P/2N1RP2/PPPQ2P1/2KR4 b kq - 1 17',
  'a8d8',
  'Rd8',
  FALSE,
  'd2d8',
  'Qxd8+',
  'attraction',
  'Rd8 allows Qxd8+ Qxd8 Rxd8+ Kxd8 Nxf7+, winning your knight since it''s drawn into a deadly discovered check sequence.',
  1433,
  '00VDp',
  '["d2d8", "e7d8", "d1d8", "e8d8", "g5f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k3rr/ppp2p1p/2np1B2/8/4P3/2NB1b2/PPP2PPP/R4RK1 w - - 1 13',
  'f6h8',
  'Bxh8',
  FALSE,
  'g8g2',
  'Rxg2+',
  'discoveredAttack',
  'Capturing the rook removes your bishop''s defense of g2, allowing the black rook to deliver checkmate with Rxg2+ Kh1 Rg4#.',
  1456,
  '00Vdx',
  '["g8g2", "g1h1", "g2g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5ppp/4p3/p6k/6R1/4P2P/3q1PP1/2R3K1 w - - 2 33',
  'c1c7',
  'Rc7',
  FALSE,
  'd2d1',
  'Qd1+',
  'fork',
  'After Rc7, Black plays Qd1+ Kh2 Qd6+ g3 Qxc7, using checks to force your king forward then forking king and rook.',
  1588,
  '00Vqp',
  '["d2d1", "g1h2", "d1d6", "g2g3", "d6c7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r4k1/p5pp/5p2/2Rb4/1P4P1/P2r4/3P3P/3B1RK1 b - - 3 34',
  'd3d2',
  'Rxd2',
  FALSE,
  'c5d5',
  'Rxd5',
  'attraction',
  'After Rxd2 Rxd5 Rxd5 Bb3+ Kf8 Bxd5, your rook gets attracted to d5 where the bishop captures it.',
  1402,
  '00W5B',
  '["c5d5", "d2d5", "d1b3", "g8f8", "b3d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pk1r1Rp1/1p2p2p/4P1bP/3rN3/8/PP6/1K3R2 b - - 4 33',
  'd4d1',
  'Rd1+',
  FALSE,
  'f1d1',
  'Rxd1',
  'fork',
  'After Rd1+ Rxd1 Rxf7 Nd6+ Kc7 Nxf7, your knight forks my king and rook, winning the rook.',
  1044,
  '00WG3',
  '["f1d1", "d7f7", "e4d6", "b7c7", "d6f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k1nr/pp3ppp/1q2b3/8/1n1p4/6P1/PB1QPPBP/R3K1NR w KQkq - 0 13',
  'b2d4',
  'Bxd4',
  FALSE,
  'b6d4',
  'Qxd4',
  'attraction',
  'After Bxd4 Qxd4 Qxd4 Nc2+ Kf1 Nxd4, you lose your bishop because the knight forks your king and queen.',
  1527,
  '00WUu',
  '["b6d4", "d2d4", "b4c2", "e1f1", "c2d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1R2B3/5p2/1k2bP1p/p6r/5K2/8/8 b - - 7 45',
  'b5c4',
  'Kc4',
  FALSE,
  'b7b4',
  'Rb4+',
  'skewer',
  'After Kc4, Rb4+ forces your king to d5, then Rxh4 wins your rook since it''s skewered behind the king.',
  1225,
  '00WZO',
  '["b7b4", "c4d5", "b4h4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1Q6/5kpp/1p2p3/p1p1r3/2Pn4/6P1/P4P1P/6K1 w - - 0 32',
  'b8e5',
  'Qxe5',
  FALSE,
  'd4f3',
  'Nf3+',
  'fork',
  'After Qxe5, Black plays Nf3+ forking your king and queen, forcing Kf1 then Nxe5 wins your queen.',
  991,
  '00WiX',
  '["d4f3", "g1f1", "f3e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/2pn1p1n/pp1p2bp/3Pp1bB/PPP1P3/2N1B3/3N2PP/R2Q1RK1 w kq - 3 17',
  'h5g6',
  'Bxg6',
  FALSE,
  'g5e3',
  'Bxe3+',
  'hangingPiece',
  'After Bxg6, Black plays Bxe3+ Kh1 fxg6, winning your bishop on e3 which becomes undefended.',
  1483,
  '00WzS',
  '["g5e3", "g1h1", "f7g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr3r/ppp3pp/6q1/3Pnp2/1PP1p3/7P/P2QNPP1/R4RK1 w - - 1 17',
  'd2d4',
  'Qd4',
  FALSE,
  'e5f3',
  'Nf3+',
  'pin',
  'After Qd4 Nf3+ Kh1 Nxd4, you lose your queen because the knight forks your king and queen.',
  1054,
  '00XL2',
  '["e5f3", "g1h1", "f3d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'k4r2/pp6/2p3Q1/3p2P1/4r2P/8/PPP2q2/2KR3R w - - 1 30',
  'h1f1',
  'Rhf1',
  FALSE,
  'f2e3',
  'Qe3+',
  'discoveredAttack',
  'After Rhf1 Qe3+ Kb1 Rxf1, Black plays Qg8+ forcing Re8, and your queen on g6 is completely trapped with no escape squares.',
  1488,
  '00XQ8',
  '["f2e3", "c1b1", "f8f1", "g6g8", "e4e8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/5pp1/8/1p2N3/1P6/7P/3nR1P1/2r3K1 w - - 1 48',
  'g1h2',
  'Kh2',
  FALSE,
  'd2f1',
  'Nf1+',
  'discoveredAttack',
  'After Kh2, Black plays Nf1+ Kg1 Ng3+ Kf2 Nxe2, using discovered checks to win your rook on e2.',
  1222,
  '00Y6y',
  '["d2f1", "h2g1", "f1g3", "g1f2", "g3e2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'b6k/8/6p1/4q2p/1Q3r1P/P1N3R1/1PP3PK/8 w - - 3 35',
  'b4b6',
  'Qb6',
  FALSE,
  'f4h4',
  'Rxh4+',
  'pin',
  'After Qb6, Black plays Rxh4+ Kg1 Qe1# because your rook on g3 is pinned and cannot block on g1.',
  1346,
  '00YbZ',
  '["f4h4", "h2g1", "e5e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rr4/4kp2/p3p2q/1p3nNP/3PQP2/P1N5/1P3K2/6R1 b - - 0 34',
  'd8d4',
  'Rxd4',
  FALSE,
  'e4b7',
  'Qb7+',
  'fork',
  'After Rxd4, White plays Qb7+ forking your king and rook, then Qxc8 wins the exchange.',
  1192,
  '00Ybq',
  '["e4b7", "d4d7", "b7c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qr1k1/ppp2ppp/2nbp3/5b2/3P4/2P1BN2/P1PQBPPP/3R1RK1 b - - 7 11',
  'd8f6',
  'Qf6',
  FALSE,
  'e3g5',
  'Bg5',
  'trappedPiece',
  'After Qf6, White plays Bg5 attacking your queen, and when you retreat to g6, Nh4 traps it completely.',
  1394,
  '00YeV',
  '["e3g5", "f6g6", "f3h4", "h7h6", "h4g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/pp4kp/6p1/2P2q1n/1PBb1p2/P4P2/3B2PP/2Q1R1K1 w - - 1 28',
  'g1h1',
  'Kh1',
  FALSE,
  'h5g3',
  'Ng3+',
  'sacrifice',
  'Kh1 allows Ng3+ hxg3 Qh5# because the knight sacrifice forces your h-pawn to block your king''s escape square.',
  1025,
  '00Yy4',
  '["h5g3", "h2g3", "f5h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1pr2pk1/3R1np1/6p1/p5Pn/1B2P2P/P3qP2/3R2KQ w - - 0 41',
  'd6d2',
  'R6d2',
  FALSE,
  'h4f3',
  'Nf3+',
  'fork',
  'After R6d2, Black plays Nf3+ forking your king and queen, winning your queen after Qxf3 Qxf3.',
  969,
  '00ZR6',
  '["h4f3", "h1f3", "e2f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/6pp/pNnNpk2/1p6/3pR3/8/PPP2PPK/8 w - - 4 32',
  'e4f4',
  'Rf4+',
  FALSE,
  'f6e5',
  'Ke5',
  'defensiveMove',
  'After Rf4+ Ke5, your rook gets trapped and captured by Nf7+ Kxf4 Nxd8, losing material.',
  1065,
  '00ZSZ',
  '["f6e5", "d6f7", "e5f4", "f7d8", "c6d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2R5/5pk1/pb4p1/1p1q4/3P1P1p/P3r2P/1PQ3P1/3R2K1 w - - 6 45',
  'g1h1',
  'Kh1',
  FALSE,
  'e3h3',
  'Rxh3+',
  'pin',
  'After Kh1 Rxh3+ Kg1 Bxd4+ Rxd4 Qxd4+, your rook on d1 gets pinned and captured because it must block on d4.',
  1254,
  '00ZSd',
  '["e3h3", "h1g1", "b6d4", "d1d4", "d5d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2bnr/ppQp3p/2n2q1k/6pP/2B1P3/3P4/PPP2PP1/RNB1K2R w KQ - 1 11',
  'c2c3',
  'c3',
  FALSE,
  'f8d6',
  'Bd6',
  'trappedPiece',
  'After c3, Black plays Bd6 trapping your queen, and after Qxd6 Qxd6 you lose your powerful queen for just a bishop.',
  1382,
  '00ZWf',
  '["f8d6", "c7d6", "f6d6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1Q1k4/4r3/2q4p/2p1pp1P/2Bb4/1P6/P6K/4R3 b - - 4 43',
  'd8d7',
  'Kd7',
  FALSE,
  'c4b5',
  'Bb5',
  'pin',
  'After Kd7, White plays Bb5 pinning your queen to the king, then Qxb5+ forces you to recapture, losing your queen.',
  1392,
  '00ZeT',
  '["c4b5", "c6b5", "b8b5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3kb1r/ppp2pp1/3p4/1P2p3/2P3pn/2N1P2q/PB1P1P1N/R2Q1RK1 w kq - 0 15',
  'd1g4',
  'Qxg4',
  FALSE,
  'h4f3',
  'Nf3+',
  'deflection',
  'After Qxg4, Black plays Nf3+ forcing your knight to capture, then Qxg4# is checkmate since your queen abandoned the g4 square.',
  1170,
  '00Zit',
  '["h4f3", "h2f3", "h3g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2r2k1/pp3ppp/1qn2b2/3R4/4QB2/1P3N2/P4PPP/4R1K1 b - - 0 18',
  'd8d5',
  'Rxd5',
  FALSE,
  'e4e8',
  'Qe8+',
  'sacrifice',
  'After Rxd5, White plays Qe8+ forcing Rxe8, then Rxe8# is checkmate since your king has no escape squares.',
  896,
  '00aBq',
  '["e4e8", "a8e8", "e1e8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/pp2bpp1/2p1b2p/3nP3/3PN3/1P1Q3P/P4BP1/1BR2RK1 b - - 4 25',
  'd5f4',
  'Nf4',
  FALSE,
  'e4f6',
  'Nf6+',
  'sacrifice',
  'After Nf4, White plays Nf6+ forcing gxf6, then Qh7# is checkmate since your knight abandoned the defense of h6.',
  1250,
  '00aCb',
  '["e4f6", "g7f6", "d3h7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/1p3p2/2p1ppp1/3p4/2nP4/1QB2B1P/rPP2PP1/qNKR3R w - - 3 22',
  'f3e2',
  'Be2',
  FALSE,
  'a1b1',
  'Qxb1+',
  'attraction',
  'Be2 allows Qxb1+ Kxb1 Ra1# because you''re moving your bishop away from defending the back rank, letting Black''s queen sacrifice force checkmate.',
  1378,
  '00aDl',
  '["a1b1", "c1b1", "a2a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/pp5p/5pbQ/q2p4/6PP/1Br2P2/P1P5/4RRK1 w - - 0 24',
  'e1e7',
  'Re7',
  FALSE,
  'a5c5',
  'Qc5+',
  'fork',
  'After Re7, Black plays Qc5+ forcing your king to f2, then Qxe7 wins your rook with check.',
  1245,
  '00aOF',
  '["a5c5", "f1f2", "c5e7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1k2r/ppp2p2/2nppq1p/3P2p1/1bP3P1/2N2N2/PP2PPP1/2RQKB1R b Kkq - 0 11',
  'c6e5',
  'Ne5',
  FALSE,
  'd1a4',
  'Qa4+',
  'fork',
  'After Ne5, Qa4+ forces your king to f8, then Qxb4 forks your king and knight, winning the knight.',
  1398,
  '00abm',
  '["d1a4", "e8f8", "a4b4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/2p2Qpp/p7/4b3/8/8/1PP1KR2/2q5 b - - 0 24',
  'g8h8',
  'Kh8',
  FALSE,
  'f7f8',
  'Qf8+',
  'sacrifice',
  'After Kh8, White plays Qf8+ forcing Rxf8, then Rxf8# is checkmate since your king has no escape squares.',
  621,
  '00awK',
  '["f7f8", "a8f8", "f2f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r4k/6bP/8/3p4/pp1qn3/3N1Q2/PPP3R1/1K5R w - - 5 35',
  'g2g7',
  'Rxg7',
  FALSE,
  'e4d2',
  'Nd2+',
  'fork',
  'After Rxg7 Nd2+ Ka1 Nxf3, you lose your queen to a knight fork because the king must move first.',
  1101,
  '00bTs',
  '["e4d2", "b1a1", "d2f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/8/p1k5/1p1p1pn1/3R3p/2P1P2P/5P2/R5K1 w - - 0 31',
  'd4h4',
  'Rxh4',
  FALSE,
  'g5f3',
  'Nf3+',
  'fork',
  'After Rxh4, Black plays Nf3+ Kg2 Nxh4+ forking your king and rook, winning the rook.',
  812,
  '00baZ',
  '["g5f3", "g1g2", "f3h4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/2r1bppp/3ppn2/qp6/3BP3/1Q4P1/PP3PBP/1RR3K1 w - - 5 21',
  'd4e3',
  'Be3',
  FALSE,
  'c7c1',
  'Rxc1+',
  'fork',
  'Be3 abandons the defense of c1, allowing Rxc1+ Rxc1 Rxc1+ Bxc1 Qe1+ Bf1 Qxc1 where Black''s queen forks your king and bishop.',
  1094,
  '00byq',
  '["c7c1", "b1c1", "c8c1", "e3c1", "a5e1", "g2f1", "e1c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5p2/6p1/1p1N1k2/1PbK4/2P3P1/8/8 b - - 0 48',
  'c4f1',
  'Bf1',
  FALSE,
  'd5e3',
  'Ne3+',
  'fork',
  'After Bf1, White plays Ne3+ forking your king and bishop, then captures the bishop with Nxf1 after you move your king.',
  967,
  '00cud',
  '["d5e3", "f5e6", "e3f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rknb2/3q1pp1/p1pP3r/1pQ1P2p/5P2/1P4P1/PB4K1/3R4 b - - 0 27',
  'h5h4',
  'h4',
  FALSE,
  'c5b6',
  'Qb6+',
  'pin',
  'After h4, Qb6+ forces your king to c7, then dxc7+ pins and wins your knight.',
  1184,
  '00cy1',
  '["c5b6", "e8c7", "d6c7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r1q1r2/Q2k3p/2pp1npb/2p2P2/8/2N5/PP3PPP/4RRK1 b - - 0 19',
  'd8c7',
  'Qc7',
  FALSE,
  'e1e7',
  'Re7+',
  'attraction',
  'After Qc7, White plays Re7+ forcing Kxe7, then Qxc7+ wins your queen with check.',
  1111,
  '00d9q',
  '["e1e7", "d7e7", "a7c7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4k2r/1pb3pp/p4p2/2P1p2b/1PBn4/P3N1P1/3B1P1P/5RK1 w k - 3 23',
  'e3d5',
  'Nd5',
  FALSE,
  'd4f3',
  'Nf3+',
  'fork',
  'After Nd5, Black plays Nf3+ forking your king and bishop, winning the bishop when you move your king to g2.',
  1251,
  '00dUW',
  '["d4f3", "g1g2", "f3d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/1Q4p1/p1p4p/3pP3/P3bq2/2N4P/1P4PK/5B2 w - - 1 26',
  'h2h1',
  'Kh1',
  FALSE,
  'f4f1',
  'Qxf1+',
  'hangingPiece',
  'Kh1 hangs your bishop on f1 to Qxf1+ Kh2 Qxg2#, leading to checkmate in two moves.',
  976,
  '00dzT',
  '["f4f1", "h1h2", "f1g2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rb2/2p1q2k/p1Pp2p1/1p1Q3p/7P/2P2R2/PP4P1/1K6 b - - 1 34',
  'f8h6',
  'Bh6',
  FALSE,
  'f3f7',
  'Rf7+',
  'fork',
  'After Bh6, White plays Rf7+ forcing your bishop to g7, then Rxe7 forks your king and queen.',
  981,
  '00eB8',
  '["f3f7", "h6g7", "f7e7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/6p1/5p1p/R5kP/2b3P1/1r3PK1/8/8 b - - 4 61',
  'c4d5',
  'Bd5',
  FALSE,
  'a5d5',
  'Rxd5+',
  'hangingPiece',
  'After Bd5, your bishop hangs undefended to Rxd5+ f5 Rxf5# which is checkmate.',
  777,
  '00eCY',
  '["a5d5", "f6f5", "d5f5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r1r1k1/pb2qpbp/1p1p1np1/4P3/3B1P2/1P3BP1/PQ1N3P/1R2R1K1 b - - 0 21',
  'b7f3',
  'Bxf3',
  FALSE,
  'e5f6',
  'exf6',
  'fork',
  'After Bxf3 exf6, your queen gets forked with your bishop on g7, losing material when forced to move.',
  1437,
  '00eix',
  '["e5f6", "e7e1", "b1e1", "e8e1", "g1f2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r6/p2n1pkp/4p1p1/2Np4/1r6/1P1K1P1P/P3R1P1/2R5 b - - 5 36',
  'b8c8',
  'Rc8',
  FALSE,
  'c5e6',
  'Nxe6+',
  'discoveredAttack',
  'Rc8 allows Nxe6+ fxe6 Rxc8, where the knight sacrifice discovers an attack on your rook from White''s rook on c1.',
  1314,
  '00f1Y',
  '["c5e6", "f7e6", "c1c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1b1r2k1/4pp1p/p1N3p1/1p6/8/PP2BN1P/6P1/6K1 b - - 0 27',
  'd8c8',
  'Rc8',
  FALSE,
  'c6e7',
  'Nxe7+',
  'fork',
  'After Rc8, White plays Nxe7+ forking your king and rook, then captures the rook with Nxc8.',
  853,
  '00f9k',
  '["c6e7", "g8f8", "e7c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p7/2R3p1/4Nnk1/2P4p/7K/Pr6/8 b - - 3 50',
  'g5f4',
  'Kf4',
  FALSE,
  'e5d3',
  'Nd3+',
  'fork',
  'After Kf4, White plays Nd3+ forcing your king to g5, then Nxb2 wins your rook.',
  1264,
  '00ft3',
  '["e5d3", "f4g5", "d3b2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/p4pp1/1p5p/1Q6/8/5P2/qP4PP/3R2K1 b - - 3 30',
  'a2c4',
  'Qc4',
  FALSE,
  'd1d8',
  'Rd8+',
  'deflection',
  'After Qc4, White plays Rd8+ forcing Rxd8, then Qxc4 wins your queen since the rook was deflected from defending it.',
  1284,
  '00g5H',
  '["d1d8", "c8d8", "b5c4", "d8d1", "g1f2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/6pp/8/5Q2/2pP4/2Pq2P1/5RKP/8 b - - 2 35',
  'd3c3',
  'Qxc3',
  FALSE,
  'f5f7',
  'Qf7+',
  'sacrifice',
  'Taking on c3 allows Qf7+ Kh8 Qf8+ Rxf8 Rxf8#, where White sacrifices the queen to force checkmate with the rook.',
  1347,
  '00gH0',
  '["f5f7", "g8h8", "f7f8", "d8f8", "f2f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/5ppp/b3p3/3q4/3r4/p2PQP1P/3R1NPK/R7 w - - 0 35',
  'a1a3',
  'Rxa3',
  FALSE,
  'd5d6',
  'Qd6+',
  'fork',
  'After Rxa3, Black plays Qd6+ forcing your king to h1, then Qxa3 wins your rook with a fork.',
  1482,
  '00gcY',
  '["d5d6", "h2h1", "d6a3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/5pp1/3p3p/4p1N1/8/PR6/1p3PPP/6K1 w - - 0 33',
  'g5e4',
  'Ne4',
  FALSE,
  'f8c8',
  'Rc8',
  'quietMove',
  'After Ne4, Black plays Rc8 followed by g3 and Rc1+ which forces checkmate since your king has no escape squares.',
  1593,
  '00gyK',
  '["f8c8", "g2g3", "c8c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4Q3/p4r2/1pp1k1pR/5p2/4p1q1/8/PP3P2/5K2 b - - 3 46',
  'f7e7',
  'Re7',
  FALSE,
  'h6g6',
  'Rxg6+',
  'fork',
  'After Re7, White plays Rxg6+ Qxg6 Qxg6+ and your queen gets forked with your king, losing it immediately.',
  1282,
  '00h41',
  '["h6g6", "g4g6", "e8g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/pp3ppp/4p3/3p4/1Pn2q2/2P3P1/P3Qn1P/R2R3K w - - 1 30',
  'h1g2',
  'Kg2',
  FALSE,
  'c4e3',
  'Ne3+',
  'fork',
  'Kg2 allows Ne3+ forking your king and queen, and after Qxe3 Qxe3 you lose your queen.',
  1108,
  '00hNb',
  '["c4e3", "e2e3", "f4e3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pk1r1bR1/1p6/8/2P2N2/1P6/1K6/8 b - - 21 60',
  'f7e6',
  'Be6',
  FALSE,
  'f4e6',
  'Nxe6',
  'hangingPiece',
  'After Be6, White plays Nxe6 winning your bishop, then Rxg7 Nxg7 leaves you down a full piece.',
  994,
  '00hbV',
  '["f4e6", "d7g7", "e6g7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r2R2k/3P2p1/p4q1p/8/2P5/5P2/P4P1P/6K1 b - - 1 34',
  'f6f8',
  'Qf8',
  FALSE,
  'e8f8',
  'Rxf8+',
  'quietMove',
  'After Qf8, White plays Rxf8+ Rxf8 and then pushes c5-c6, promoting the d7 pawn to win material decisively.',
  1349,
  '00i6P',
  '["e8f8", "b8f8", "c4c5", "f8d8", "c5c6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r2k/p4r1p/2pp1Q2/2p5/3b1P2/3P2R1/PqPB2PP/4RK2 b - - 0 21',
  'd4f6',
  'Bxf6',
  FALSE,
  'e1e8',
  'Rxe8+',
  'hangingPiece',
  'After Bxf6, your rook on e8 hangs undefended, allowing Rxe8+ Rf8 Rxf8# - a forced checkmate in three moves.',
  927,
  '00i7t',
  '["e1e8", "f7f8", "e8f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7k/pQ4p1/2p4p/4r3/3r1p1n/6N1/PP2R1PP/6K1 b - - 0 30',
  'f4g3',
  'fxg3',
  FALSE,
  'b7b8',
  'Qb8+',
  'fork',
  'After fxg3, Qb8+ forces your king to h7, then Qxe5 wins your rook since the check prevents any defense.',
  1491,
  '00iAF',
  '["b7b8", "h8h7", "b8e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnbqkb1r/ppp3pp/5n2/3P1p2/4pB2/2N5/PP3PPP/R2QKBNR b KQkq - 0 7',
  'f8b4',
  'Bb4',
  FALSE,
  'd1a4',
  'Qa4+',
  'fork',
  'After Bb4, White plays Qa4+ forcing your king to move, then Qxb4 wins your bishop since it''s undefended.',
  1396,
  '00isY',
  '["d1a4", "c7c6", "a4b4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/R5p1/5q1p/8/3p4/1P4Q1/P3rPPP/5RK1 w - - 2 38',
  'g3g4',
  'Qg4',
  FALSE,
  'f6f2',
  'Qxf2+',
  'sacrifice',
  'Qg4 ignores Black''s forced mate: after Qxf2+ Rxf2 Re1+ Rf1 Rexf1# your king gets mated on the back rank.',
  1381,
  '00j3i',
  '["f6f2", "f1f2", "e2e1", "f2f1", "e1f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4r1k/ppp1b1pp/3qQn2/6B1/8/2N5/PPP2PPP/R4RK1 w - - 3 14',
  'e6b3',
  'Qb3',
  FALSE,
  'f6g4',
  'Ng4',
  'discoveredAttack',
  'After Qb3 Ng4, your queen is attacked and when you play g3, Black''s Bxg5 creates a discovered attack winning your queen.',
  1404,
  '00jCD',
  '["f6g4", "g2g3", "e7g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r3r/1b1p1p2/p3p3/1p2Pn2/3n2Np/P1Q5/1P3PPP/1B2NRK1 w - - 2 26',
  'b1f5',
  'Bxf5',
  FALSE,
  'd4e2',
  'Ne2+',
  'fork',
  'After Bxf5, Black plays Ne2+ forcing your king to h1, then Nxc3 wins your queen with a royal fork.',
  1379,
  '00jPH',
  '["d4e2", "g1h1", "e2c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/ppp2p2/1b5Q/3PP2n/2B3bq/2N5/PP4PP/R4R1K w - - 1 18',
  'f1f7',
  'Rxf7',
  FALSE,
  'h5g3',
  'Ng3#',
  'pin',
  'After Rxf7, Black plays Ng3# which is checkmate because your king on h1 is trapped by the knight fork.',
  1181,
  '00jPw',
  '["h5g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/2p1kp2/3p1np1/1p2p1N1/4P3/2PP2P1/1P2Q1PK/8 w - - 4 29',
  'e2f2',
  'Qf2',
  FALSE,
  'f6g4',
  'Ng4+',
  'fork',
  'After Qf2 Ng4+ Kg1 Nxf2, Black''s knight forks your king and queen, winning your queen.',
  864,
  '00jhH',
  '["f6g4", "h2g1", "g4f2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/p1p1bpp1/2p1bn1p/8/2Pp3B/1PNBPP2/P5PP/R2Q1RK1 w - - 0 14',
  'e3d4',
  'exd4',
  FALSE,
  'd8d4',
  'Qxd4+',
  'fork',
  'After exd4 Qxd4+ forces your bishop to f2, then Qxc3 wins your knight since it''s undefended.',
  1028,
  '00k6k',
  '["d8d4", "h4f2", "d4c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r1k1/1ppbrpp1/7p/p2P4/3q1P2/P2B1P2/1P1Q2PP/3RR2K w - - 5 26',
  'd3h7',
  'Bh7+',
  FALSE,
  'g8h7',
  'Kxh7',
  'hangingPiece',
  'After Bh7+ Kxh7, your bishop is captured for free and Black follows with Rxe7 Qxd2 Rxd2 Rxe7, winning material.',
  1512,
  '00kS9',
  '["g8h7", "e1e7", "d4d2", "d1d2", "e8e7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r3/1p1n2pk/2p1pq1p/2P5/1p2R3/P2Q1N1P/5PP1/R5K1 b - - 1 24',
  'f6a1',
  'Qxa1+',
  FALSE,
  'e4e1',
  'Re1+',
  'discoveredAttack',
  'After Qxa1+ Re1+ Kh8 Rxa1, you lose your queen for just a rook because the rook check forces your king away.',
  1308,
  '00kZF',
  '["e4e1", "h7h8", "e1a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1R3rk1/p2q1ppp/3bpn2/3p4/Q2P4/2N3P1/P3PP1P/2B2RK1 b - - 0 17',
  'd7a4',
  'Qxa4',
  FALSE,
  'b8f8',
  'Rxf8+',
  'intermezzo',
  'After Qxa4, White plays Rxf8+ Kxf8 Nxa4, winning your queen with a back-rank check before recapturing.',
  1398,
  '00km1',
  '["b8f8", "g8f8", "c3a4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3q4/1p6/p4N2/5QPk/4Pn2/2P4r/1P3K2/8 b - - 4 40',
  'h5h4',
  'Kh4',
  FALSE,
  'f5f4',
  'Qxf4#',
  'hangingPiece',
  'After Kh4, your knight on f4 becomes undefended, allowing White to play Qxf4# which is checkmate.',
  1277,
  '00l3p',
  '["f5f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2q2/p3p1bk/2p3p1/3pn2p/8/2NB3P/PPPBQ1P1/5RK1 b - - 1 17',
  'f8d8',
  'Qd8',
  FALSE,
  'e2h5',
  'Qxh5+',
  'deflection',
  'Qd8 abandons the defense of h5, allowing Qxh5+ Kg8 Bxg6 Nxg6 Qxg6 which wins your knight on e5.',
  1486,
  '00l7Y',
  '["e2h5", "h7g8", "d3g6", "e5g6", "h5g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/3R1pkp/2p1p1p1/3bB3/1r6/2R4P/5PP1/6K1 b - - 1 24',
  'g7f8',
  'Kf8',
  FALSE,
  'e5d6',
  'Bd6+',
  'fork',
  'After Kf8 Bd6+ forks your king and rook on b4, winning the rook when you move to g7.',
  1261,
  '00lPy',
  '["e5d6", "f8g7", "d6b4", "a8a1", "g1h2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/2k3P1/R7/P2p2rp/3K4/8/8 b - - 0 45',
  'g4g6',
  'Rxg6',
  FALSE,
  'a5a6',
  'Ra6+',
  'skewer',
  'After Rxg6, White plays Ra6+ and your king must move, allowing Rxg6 to win your rook via skewer.',
  948,
  '00lap',
  '["a5a6", "c6d7", "a6g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/3K4/2r5/6k1/6p1/6Pp/3R3P/8 b - - 2 54',
  'c6a6',
  'Ra6',
  FALSE,
  'd2d5',
  'Rd5+',
  'defensiveMove',
  'After Ra6, White plays Rd5+ forcing your king to move, then Rd6+ wins your rook with check since it''s trapped.',
  904,
  '00liA',
  '["d2d5", "g5g6", "d5d6", "a6d6", "d7d6", "g6f6", "d6d5", "f6f5", "d5d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/p4pp1/1p3q1p/2p1R3/2Q5/2P2N1P/P1P2PPK/2r5 w - - 4 24',
  'c4a6',
  'Qa6',
  FALSE,
  'f6f4',
  'Qf4+',
  'deflection',
  'Qa6 abandons the defense of your knight on f3, allowing Qf4+ g3 Qxf3 to win it after the forced sequence.',
  1445,
  '00lvP',
  '["f6f4", "g2g3", "f4f3", "e5e8", "g8h7", "a6d3", "f3d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1p5p/6p1/2P2k2/1P6/P3qp1Q/8/5K2 b - - 5 43',
  'f5e4',
  'Ke4',
  FALSE,
  'h3e6',
  'Qe6+',
  'quietMove',
  'After Ke4, White plays Qe6+ forcing your king to d4, then Qxe3+ wins your queen since it''s undefended.',
  1458,
  '00m5H',
  '["h3e6", "e4d4", "e6e3", "d4e3", "b4b5", "g6g5", "c5c6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/k6p/p4p1P/p1p1pP2/K1P1P3/1P6/8 w - - 1 49',
  'a3a4',
  'Kxa4',
  FALSE,
  'a6b6',
  'Kb6',
  'defensiveMove',
  'After Kxa4 Kb6, your king gets trapped since Ka3 Kb5 Ka2 Ka4 forces you into the corner where Black wins your pawns.',
  1373,
  '00m6L',
  '["a6b6", "a4a3", "b6b5", "a3a2", "b5a4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1k1R3/pppr1B2/5p1p/8/8/8/PPP2PPP/2K5 b - - 1 20',
  'd7d8',
  'Rd8',
  FALSE,
  'f7e6',
  'Be6+',
  'deflection',
  'Your rook move allows Be6+ Kb8 Rxd8#, where the bishop check forces your king away from defending the back rank.',
  1046,
  '00mJY',
  '["f7e6", "c8b8", "e8d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/p5pp/1p2b2r/3p4/2pQ1P1q/2P1P2P/P1P1B1P1/R5K1 b - - 0 25',
  'e6h3',
  'Bxh3',
  FALSE,
  'd4d5',
  'Qxd5+',
  'fork',
  'After Bxh3, White plays Qxd5+ and when your bishop blocks with Be6, Qxa8+ forks your king and rook, winning material.',
  1193,
  '00mLw',
  '["d4d5", "h3e6", "d5a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2k1r/pppp2pp/5q2/4n3/2Bp4/8/PPP2PPP/RN1QR1K1 w - - 2 13',
  'd1d4',
  'Qxd4',
  FALSE,
  'e5f3',
  'Nf3+',
  'discoveredAttack',
  'After Qxd4 Nf3+ forces gxf3, then Qxd4 wins your queen since the knight sacrifice creates a discovered attack from Black''s bishop.',
  1218,
  '00mvP',
  '["e5f3", "g2f3", "f6d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7r/ppp1Nk1p/2n5/8/8/2P2pP1/P6P/R1Br1BK1 b - - 0 20',
  'f7e7',
  'Kxe7',
  FALSE,
  'c1g5',
  'Bg5+',
  'discoveredAttack',
  'After Kxe7, White plays Bg5+ forcing your king to e6, then Rxd1 captures your rook with a discovered attack.',
  808,
  '00mvr',
  '["c1g5", "e7e6", "a1d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k4r1/7p/1p4r1/pPp1qp2/P1Pp1R2/3Q2NP/2P4K/5R2 w - - 4 32',
  'f1f3',
  'R1f3',
  FALSE,
  'g6g3',
  'Rxg3',
  'deflection',
  'After R1f3 Rxg3 Rxg3 Qxf4, your knight gets deflected and you lose your rook on f4.',
  1139,
  '00n3G',
  '["g6g3", "f3g3", "e5f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/p4pbp/1pp1p1p1/4n3/2PpN3/1P4P1/PB2PP1P/1R1Q1RK1 w - - 0 16',
  'd1d4',
  'Qxd4',
  FALSE,
  'e5f3',
  'Nf3+',
  'discoveredAttack',
  'After Qxd4 Nf3+ exf3 Bxd4, you lose your queen because the knight''s discovered check forces you to capture it.',
  1250,
  '00nHy',
  '["e5f3", "e2f3", "g7d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/8/4R1kp/4p3/4r2P/6PK/8 b - - 1 50',
  'g5h4',
  'Kh4',
  FALSE,
  'g2g3',
  'g3+',
  'deflection',
  'After Kh4, White plays g3+ forcing your king to capture, then Rxe4+ wins your rook since your king must move.',
  1578,
  '00nh0',
  '["g2g3", "e3g3", "e5e4", "h4g5", "h2g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6R1/1p4p1/p1k4p/3p4/PP2p1P1/2b1P3/6K1/8 b - - 2 37',
  'b7b5',
  'b5',
  FALSE,
  'g8c8',
  'Rc8+',
  'skewer',
  'After b5, Rc8+ forces your king to b7, then Rxc3 wins your bishop since it''s skewered behind the king.',
  820,
  '00nl3',
  '["g8c8", "c6b7", "c8c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r2r2/1b4pk/p4q1p/2p2p1Q/4pP2/2P1R2N/PP4PP/2R3K1 b - - 4 32',
  'f6g6',
  'Qg6',
  FALSE,
  'h3g5',
  'Ng5+',
  'pin',
  'After Ng5+ Qxg5 fxg5, your queen gets trapped and captured because it''s pinned to defending against checkmate.',
  1518,
  '00o3m',
  '["h3g5", "g6g5", "f4g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r3/2R3pk/1n2p2p/p6N/6PP/8/P7/6K1 b - - 0 40',
  'e8g8',
  'Rg8',
  FALSE,
  'h5f6',
  'Nf6+',
  'pin',
  'After Rg8, White plays Nf6+ forcing your king to h8, then Nxg8 wins your rook since it''s pinned to the king.',
  1252,
  '00o5f',
  '["h5f6", "h7h8", "f6g8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2r2/pp2bpkp/1qn1p2p/3pP3/3P4/5N2/PP1QBPPP/R3KN1R w KQ - 6 12',
  'f1g3',
  'Ng3',
  FALSE,
  'e7b4',
  'Bb4',
  'pin',
  'After Ng3, Black plays Bb4 pinning your queen to the king, then O-O-O Bxd2+ wins your queen.',
  1137,
  '00o9U',
  '["e7b4", "e1c1", "b4d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/1p4pp/p7/3R1N2/4rn2/6KP/PPR2PP1/8 w - - 1 34',
  'd5d4',
  'Rd4',
  FALSE,
  'f4e2',
  'Ne2+',
  'fork',
  'After Rd4 Ne2+ forks your king and rook, forcing Rxe2 Rxe2 where you lose the exchange.',
  1427,
  '00oQO',
  '["f4e2", "c2e2", "e4e2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p4ppp/1ppk4/5P2/1PR3PP/3K1n2/P7/8 w - - 1 38',
  'h4h5',
  'h5',
  FALSE,
  'f3e5',
  'Ne5+',
  'fork',
  'After h5, Ne5+ forks your king and rook, forcing Kc3 and then Nxc4 wins your rook.',
  861,
  '00ooZ',
  '["f3e5", "d3c3", "e5c4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r5/2r3k1/1p2pp1p/p2pQ1p1/3P4/4P1P1/PPq2P1R/KR6 w - - 0 30',
  'e5e6',
  'Qxe6',
  FALSE,
  'c2b1',
  'Qxb1+',
  'attraction',
  'Qxe6 abandons your king''s defense, allowing Qxb1+ Kxb1 Rc1# - Black''s queen sacrifices to deflect your king into checkmate.',
  1306,
  '00ouE',
  '["c2b1", "a1b1", "c7c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/5ppp/P2p4/3P3n/P3P3/b4P2/B3N1PP/1R4K1 w - - 2 27',
  'b1b6',
  'Rb6',
  FALSE,
  'a3c5',
  'Bc5+',
  'fork',
  'After Rb6, Black plays Bc5+ forcing your king to f1, then Bxb6 wins your rook.',
  908,
  '00ouR',
  '["a3c5", "g1f1", "c5b6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/4N1bp/p2p2p1/2p3N1/Pp4P1/1Q5P/1P1n1P2/5RK1 b - - 0 21',
  'g8h8',
  'Kh8',
  FALSE,
  'b3g8',
  'Qg8+',
  'sacrifice',
  'Kh8 walks into Qg8+ Rxg8 Nf7# because the queen sacrifice forces your rook to block, allowing checkmate.',
  1587,
  '00pER',
  '["b3g8", "f8g8", "g5f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/1p3p1p/p1pq2p1/3pNn2/3P2b1/1PPQ4/P1B2PPP/R3R1K1 b - - 3 27',
  'f5g7',
  'Ng7',
  FALSE,
  'e5g4',
  'Nxg4',
  'hangingPiece',
  'After Ng7, White plays Nxg4 winning your bishop on g4 since it has no defenders.',
  1337,
  '00pRN',
  '["e5g4", "e8e1", "a1e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1kbnN/ppp3pp/3p4/8/8/2NP4/PPP4P/R2QKBq1 b Qq - 3 15',
  'c8h3',
  'Bh3',
  FALSE,
  'd1h5',
  'Qh5+',
  'fork',
  'After Bh3, White plays Qh5+ forcing g6, then Qxh3 wins your bishop since it''s undefended.',
  1343,
  '00pVS',
  '["d1h5", "g7g6", "h5h3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/pp3pp1/2p2q1p/3pP3/P3bP2/2P1N1P1/1P1Q1K1P/R3R3 b - - 0 23',
  'e8e5',
  'Rxe5',
  FALSE,
  'e3g4',
  'Ng4',
  'fork',
  'After Rxe5, White plays Ng4 attacking your queen, and when your queen moves, Nxe5 wins your rook.',
  1124,
  '00piA',
  '["e3g4", "f6f5", "g4e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5p2/p3pkpn/N7/P4P2/3RP1K1/r4P1P/8 w - - 1 36',
  'd3d6',
  'Rd6',
  FALSE,
  'h6f5',
  'Nf5+',
  'fork',
  'After Rd6 Nf5+ forces your king to f3, then Nxd6 wins your rook with a knight fork.',
  847,
  '00qHr',
  '["h6f5", "g3f3", "f5d6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/p3b1pp/1qB1bp2/1p2p3/2p2P2/3PR1P1/PPPN3P/R1BQ2K1 w - - 1 16',
  'c6a8',
  'Bxa8',
  FALSE,
  'b6e3',
  'Qxe3+',
  'hangingPiece',
  'After Bxa8 Qxe3+ Kg2 Rxa8, you lose your rook on e3 because it''s undefended when Black gives check.',
  1569,
  '00qIK',
  '["b6e3", "g1g2", "f8a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/ppp2Bp1/2n5/2p1p2p/4P1n1/3P1N1q/PPP2P1N/R3QRK1 b kq - 0 14',
  'e8f7',
  'Kxf7',
  FALSE,
  'f3g5',
  'Ng5+',
  'fork',
  'After Kxf7, White plays Ng5+ forcing your king to g8, then Nxh3 wins your queen with a knight fork.',
  814,
  '00qqD',
  '["f3g5", "f7g8", "g5h3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4k1r/p3nppp/3Qp1b1/8/B7/P1q5/2P2PPP/3R1RK1 b - - 5 18',
  'g6c2',
  'Bxc2',
  FALSE,
  'd6d8',
  'Qd8+',
  'sacrifice',
  'After Bxc2, White plays Qd8+ Rxd8 Rxd8# - you walked into a back-rank checkmate by removing your rook''s defense.',
  1371,
  '00r1D',
  '["d6d8", "a8d8", "d1d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1q5r/p3kpp1/2Q1p2p/3pP2P/2n3P1/2N2P2/PrP5/K3R1NR w - - 0 26',
  'g1e2',
  'Nge2',
  FALSE,
  'b2a2',
  'Rxa2+',
  'sacrifice',
  'Nge2 allows Rxa2+ Nxa2 Qb2#, where Black sacrifices the rook to force checkmate with the queen.',
  1565,
  '00rNc',
  '["b2a2", "c3a2", "b8b2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/pp3ppp/4p3/2N5/7q/1Q3P2/PP1r2PP/3RR2K w - - 3 24',
  'd1d2',
  'Rxd2',
  FALSE,
  'h4e1',
  'Qxe1#',
  'hangingPiece',
  'After Rxd2, your rook on e1 becomes undefended and Black plays Qxe1# for checkmate.',
  977,
  '00rTX',
  '["h4e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p1p4p/6p1/2p2k2/2Pb4/1P3P1K/P2RN2P/6r1 b - - 9 35',
  'g1f1',
  'Rf1',
  FALSE,
  'e2g3',
  'Ng3+',
  'fork',
  'After Rf1, White plays Ng3+ forking your king and rook, then Kf4 Nxf1 wins your rook.',
  1104,
  '00rYo',
  '["e2g3", "f5f4", "g3f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/1p2pp1p/p2p2p1/3P4/3BP3/P4P2/P5PP/2n3K1 w - - 0 23',
  'd4c3',
  'Bc3',
  FALSE,
  'c1e2',
  'Ne2+',
  'fork',
  'After Bc3, Black plays Ne2+ forking your king and bishop, forcing Kf1 Nxc3 and you lose the bishop.',
  672,
  '00rcR',
  '["c1e2", "g1f1", "e2c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/2p5/r1PpQp2/1pN1p1b1/1P2P1p1/r5Pq/5P2/R2R2K1 w - - 2 37',
  'c5a6',
  'Nxa6',
  FALSE,
  'a3g3',
  'Rxg3+',
  'sacrifice',
  'Taking the rook allows Rxg3+ fxg3 Be3# - you get mated because the bishop delivers checkmate after the rook sacrifice.',
  1592,
  '00rwh',
  '["a3g3", "f2g3", "g5e3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3k2q1/pp3pN1/2b5/2pp2Q1/6n1/3P1N2/PbP2PPP/5K2 b - - 3 26',
  'b2f6',
  'Bf6',
  FALSE,
  'g7e6',
  'Ne6+',
  'discoveredAttack',
  'After Bf6, Ne6+ forces your king to e7, then Qxg8 captures your queen via discovered attack.',
  1326,
  '00rx9',
  '["g7e6", "d8e7", "g5g8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k3rr/1pp1n3/p2qp1Bp/3p3Q/8/2N1P2P/PPPP2Rb/R1B2K2 w - - 0 24',
  'g6f7',
  'Bf7',
  FALSE,
  'g8g2',
  'Rxg2',
  'attraction',
  'Bf7 removes your bishop from defending g2, allowing Rxg2 Kxg2 Qg3+ which forces mate.',
  1038,
  '00rzv',
  '["g8g2", "f1g2", "d6g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rBbqk2r/1p3ppp/p3pn2/8/1b1P4/2N2N1P/PP3PP1/R2QKB1R b KQkq - 0 10',
  'a8b8',
  'Rxb8',
  FALSE,
  'd1a4',
  'Qa4+',
  'fork',
  'After Rxb8, White plays Qa4+ and your king must move, then Qxb4 wins your bishop on b4.',
  1137,
  '00s16',
  '["d1a4", "b7b5", "a4b4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r4/pp3pp1/2p1p3/4b3/P3n1P1/8/KPP2PN1/3rBR1R b - - 2 31',
  'b8c7',
  'Kc7',
  FALSE,
  'e1a5',
  'Ba5+',
  'discoveredAttack',
  'After Kc7, Ba5+ forces b6, then Rxd1 captures your rook since the bishop discovered an attack on it.',
  901,
  '00sO1',
  '["e1a5", "b7b6", "f1d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/r4pp1/2k1p2p/8/p2PP3/2K2PP1/6P1/1R6 w - - 1 35',
  'c3b4',
  'Kb4',
  FALSE,
  'a7b7',
  'Rb7+',
  'skewer',
  'After Kb4, Black plays Rb7+ forcing your king to a4, then Rxb1 wins your rook via skewer.',
  1121,
  '00sXv',
  '["a7b7", "b4a4", "b7b1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r3r/1bq1b1p1/p2p4/2nBp1P1/4P3/4BP2/1PPQN3/2KR3R w - - 3 24',
  'd5b7',
  'Bxb7',
  FALSE,
  'c5b3',
  'Nb3+',
  'pin',
  'After Bxb7 Nb3+ Kb1 Nxd2+, the knight forks your king and queen, winning your queen.',
  1288,
  '00tB9',
  '["c5b3", "c1b1", "b3d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p6p/3b2pk/5p1n/2B4q/1P3P2/P5QP/5R1K w - - 10 35',
  'f1d1',
  'Rd1',
  FALSE,
  'h5g3',
  'Ng3+',
  'pin',
  'After Rd1 Ng3+ Qxg3 Bxg3, your queen gets pinned to your king and captured by the bishop.',
  1266,
  '00tTz',
  '["h5g3", "g2g3", "d6g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rq1k2/5ppp/p7/1p6/5Q2/2P5/P1P2PPP/4RK2 b - - 7 22',
  'c8c3',
  'Rxc3',
  FALSE,
  'f4b4',
  'Qb4+',
  'fork',
  'After Rxc3, White plays Qb4+ forcing your king to g8, then Qxc3 wins your rook with check.',
  1092,
  '00tsE',
  '["f4b4", "f8g8", "b4c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/1p2R1k1/7p/P4rpB/8/2n3P1/1q4PP/3R2K1 b - - 1 32',
  'g7g8',
  'Kg8',
  FALSE,
  'd1d8',
  'Rxd8+',
  'deflection',
  'Kg8 abandons your rook on d8, allowing Rxd8+ Rf8 Bf7+ Kh8 Rxf8# - checkmate in four moves.',
  1401,
  '00u0R',
  '["d1d8", "f5f8", "h5f7", "g8h8", "d8f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r5/3k1p2/5Pp1/PP1pP1P1/1K1B3P/5p2/8/8 w - - 1 45',
  'd4c5',
  'Bc5',
  FALSE,
  'c8c5',
  'Rxc5',
  'sacrifice',
  'After Bc5 Rxc5 Kxc5 f2, the black pawn promotes to a queen while your king is too far away to stop it.',
  1279,
  '00uDH',
  '["c8c5", "b4c5", "f3f2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/p4rp1/8/2p1Bq1p/2P1b3/2P3QP/P5P1/4R1K1 w - - 0 30',
  'g1h2',
  'Kh2',
  FALSE,
  'h5h4',
  'h4',
  'deflection',
  'After Kh2 h4, your queen must capture on h4, allowing Qxe5+ to win your bishop with check.',
  1548,
  '00uKb',
  '["h5h4", "g3h4", "f5e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr1bnr/2p2p1p/1pbq2pP/p3N3/P2P4/4B3/1PP2PP1/RN1QK2R b KQ - 0 16',
  'c6g2',
  'Bxg2',
  FALSE,
  'd1g4',
  'Qg4+',
  'fork',
  'After Bxg2, White plays Qg4+ forcing f5, then Qxg2 wins your bishop since it''s undefended.',
  1522,
  '00unD',
  '["d1g4", "f7f5", "g4g2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/5ppp/p3nb2/2Bq4/1Q6/P6P/2R2PP1/2R3K1 w - - 3 30',
  'c5e3',
  'Be3',
  FALSE,
  'c8c2',
  'Rxc2',
  'attraction',
  'After Be3, Black plays Rxc2 Rxc2 Qd1+ Kh2 Qxc2, winning your rook because the bishop move abandoned its defense.',
  1060,
  '00vjg',
  '["c8c2", "c1c2", "d5d1", "g1h2", "d1c2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r2/p1k2qpp/2n5/2N1p3/2b5/2P1B3/PP1Q2PP/4R1K1 w - - 5 24',
  'b2b3',
  'b3',
  FALSE,
  'f7f1',
  'Qf1+',
  'sacrifice',
  'After b3, Black plays Qf1+ forcing your rook to capture, then Rxf1# is checkmate since your king has no escape squares.',
  1066,
  '00vl5',
  '["f7f1", "e1f1", "f8f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/ppp2ppp/8/1B1pN3/3bn3/8/PPP2qPP/RNBQR2K w - - 0 12',
  'e5f3',
  'Nf3',
  FALSE,
  'f2g1',
  'Qg1+',
  'sacrifice',
  'After Nf3, Black plays Qg1+ forcing Nxg1, then Nf2# is checkmate using the knight and queen.',
  1413,
  '00wPZ',
  '["f2g1", "f3g1", "e4f2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3q2k1/r1p3p1/P1Pp3p/3Pp1b1/R3Qr2/5N1P/5PP1/R5K1 w - - 1 27',
  'e4e3',
  'Qe3',
  FALSE,
  'f4a4',
  'Rxa4',
  'discoveredAttack',
  'After Qe3, Black plays Rxa4 Rxa4 Bxe3, using a discovered attack to win your queen for only a rook and bishop.',
  1158,
  '00wYl',
  '["f4a4", "a1a4", "g5e3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/ppp2pp1/2npbn1p/3Np3/2B1P3/P2P1N1P/1PPQ1PP1/R3K2R b KQkq - 0 10',
  'f6d5',
  'Nxd5',
  FALSE,
  'e4d5',
  'exd5',
  'fork',
  'After exd5 Bxd5 Bxd5, your bishop on f6 hangs undefended and gets captured for free.',
  1126,
  '00x3K',
  '["e4d5", "e6d5", "c4d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/ppp1nppp/3b4/1B6/3QP3/2N2b2/PPP2PPP/R1B2RK1 w - - 0 10',
  'g2f3',
  'gxf3',
  FALSE,
  'd6h2',
  'Bxh2+',
  'discoveredAttack',
  'After gxf3, Black plays Bxh2+ Kxh2 Qxd4, using a discovered attack to win your queen.',
  994,
  '00xGN',
  '["d6h2", "g1h2", "d8d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3rr1k1/1R3ppp/8/2p5/q2p1B2/3Q2P1/P1R2P1P/6K1 w - - 3 28',
  'd3c4',
  'Qc4',
  FALSE,
  'e8e1',
  'Re1+',
  'fork',
  'Qc4 allows Re1+ Kg2 Qc6+ f3 Qxb7, where the rook on e1 forks your king and rook on c2.',
  1379,
  '00xIC',
  '["e8e1", "g1g2", "a4c6", "f2f3", "c6b7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r1k3/2p1rpp1/1p1p1b1p/p2P1P1P/P1P5/3KB3/5PR1/6R1 w - - 1 30',
  'e3h6',
  'Bxh6',
  FALSE,
  'g7h6',
  'gxh6',
  'hangingPiece',
  'After gxh6, your rook on g2 hangs undefended to Rg8+ Kd7 Rxc8+ Kxc8, losing material for nothing.',
  991,
  '00xa4',
  '["g7h6", "g2g8", "e8d7", "g8c8", "d7c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2B3k1/4p2p/2P3pQ/3P4/4p3/6PP/4qNK1 w - - 0 34',
  'h5e8',
  'Qe8',
  FALSE,
  'e1f2',
  'Qf2+',
  'deflection',
  'Your queen move abandons the knight''s defense, allowing Qf2+ Kh1 Qxf1# - the black queen deflects your king then captures the undefended knight with checkmate.',
  1124,
  '00xgR',
  '["e1f2", "g1h1", "f2f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6r/ppk3pp/2pN4/4P3/1b6/6PQ/PP3PKP/R1Bq4 b - - 2 24',
  'b4d6',
  'Bxd6',
  FALSE,
  'e5d6',
  'exd6+',
  'pin',
  'After Bxd6 exd6+ Qxd6 Bf4, your queen is pinned to your king and gets trapped, losing it for just a bishop.',
  1000,
  '00xmm',
  '["e5d6", "d1d6", "c1f4", "d6f4", "g3f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bqkb1r/1p1npp1p/p2p1np1/6B1/3N4/3BP3/PPP2PPP/RN1QK2R w KQkq - 0 8',
  'c2c4',
  'c4',
  FALSE,
  'd8a5',
  'Qa5+',
  'fork',
  'After c4, Black plays Qa5+ forking your king and bishop, forcing Nc3 but then Qxg5 wins your bishop.',
  1227,
  '00xsd',
  '["d8a5", "b1c3", "a5g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn1q1b1Q/pp1k3p/2p2n2/3p4/6pP/2N5/PPP1P1B1/2KR2NR w - - 2 14',
  'e2e4',
  'e4',
  FALSE,
  'f8h6',
  'Bh6+',
  'discoveredAttack',
  'After e4, Black plays Bh6+ forcing your king to b1, then Qxh8 wins your queen through a discovered attack.',
  1184,
  '00xvM',
  '["f8h6", "c1b1", "d8h8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/1pp2ppp/8/p2pn3/P2bN3/3BB2Q/1P3PPP/R4RK1 b - - 1 17',
  'd4e3',
  'Bxe3',
  FALSE,
  'e4f6',
  'Nf6+',
  'sacrifice',
  'After Bxe3, White plays Nf6+ forcing gxf6, then Qxh7# is checkmate since your king has no escape squares.',
  1380,
  '00y9H',
  '["e4f6", "g7f6", "h3h7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r3k/p5p1/5q1p/8/P1b5/4Q1RP/6BK/8 b - - 6 42',
  'd8d3',
  'Rd3',
  FALSE,
  'e3e8',
  'Qe8+',
  'deflection',
  'After Rd3 Qe8+ Bg8 Rxd3, your rook gets captured because the bishop was deflected from defending it.',
  1049,
  '00yIS',
  '["e3e8", "c4g8", "g3d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k1b3/pp6/2p1N1p1/2P2p2/3K4/P4r2/8/R7 b - - 1 31',
  'e8f7',
  'Bf7',
  FALSE,
  'e6g5',
  'Ng5',
  'fork',
  'After Bf7, my knight jumps to g5, then when your bishop retreats to d5, Nxf3 forks your king and bishop.',
  1303,
  '00yLn',
  '["e6g5", "f7d5", "g5f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r1r1k1/7p/1q2pp1Q/p2p3R/3P4/2P4P/P4PP1/6K1 b - - 0 27',
  'b6c7',
  'Qc7',
  FALSE,
  'h6f6',
  'Qxf6',
  'pin',
  'After Qc7, White plays Qxf6 and your queen on g7 is pinned to your king, losing it after Rg5.',
  1378,
  '00yP0',
  '["h6f6", "c7g7", "h5g5", "g7g5", "f6g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/p3pp2/7p/2Qp1P2/6B1/6q1/2K5/8 b - - 2 43',
  'g3g4',
  'Qxg4',
  FALSE,
  'c5c8',
  'Qc8+',
  'discoveredAttack',
  'After Qxg4, White plays Qc8+ Kg7 f6+ Kxf6 Qxg4, winning your queen through a discovered attack when the f-pawn moves.',
  1078,
  '00yPS',
  '["c5c8", "f8g7", "f5f6", "g7f6", "c8g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/p7/2p1r1bp/3p2p1/8/1PP3BP/P4P2/3R1K2 w - - 0 35',
  'd1e1',
  'Re1',
  FALSE,
  'g6d3',
  'Bd3+',
  'deflection',
  'Re1 allows Bd3+ Kg2 Rxe1, where the bishop check deflects your king and Black captures your rook.',
  961,
  '00ybx',
  '["g6d3", "f1g2", "e6e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/4ppbp/1p1p1np1/pN1P4/7P/1P2B1P1/P6K/5B2 w - - 2 35',
  'f1c4',
  'Bc4',
  FALSE,
  'f6g4',
  'Ng4+',
  'fork',
  'After Bc4, Black plays Ng4+ forcing Kg2, then Nxe3+ forks your king and bishop, winning the bishop.',
  743,
  '00ynd',
  '["f6g4", "h2g2", "g4e3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rrk1/pB4pp/2N2p2/2p5/6b1/1PN3P1/P1P2P1P/R3nK2 w - - 0 21',
  'a1e1',
  'Rxe1',
  FALSE,
  'g4h3',
  'Bh3+',
  'deflection',
  'After Rxe1, Black plays Bh3+ forcing your king to g1, then Rxe1 is checkmate since your rook is no longer defending.',
  1283,
  '00zQz',
  '["g4h3", "f1g1", "e8e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3rkbnr/1pp3pp/p4p2/4N3/4b3/8/PPP2PPP/RNB1R1K1 w k - 0 11',
  'e1e4',
  'Rxe4',
  FALSE,
  'd8d1',
  'Rd1+',
  'fork',
  'After Rxe4, Black plays Rd1+ forcing Re1, then Rxe1# is checkmate because your king has no escape squares.',
  682,
  '00zVd',
  '["d8d1", "e4e1", "d1e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn3k1r/pp2p2p/2p2np1/8/2B5/4q3/PQP3PP/RN3K1R b - - 3 14',
  'f6e4',
  'Ne4',
  FALSE,
  'b2h8',
  'Qxh8#',
  'hangingPiece',
  'Moving your knight allows Qxh8# because your rook on h8 becomes completely undefended and it''s checkmate.',
  636,
  '00zxV',
  '["b2h8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6r/ppp1k1pp/3pBn2/2b2Qq1/4P3/2N5/PPP3PP/R4K1R b - - 4 16',
  'g5e3',
  'Qe3',
  FALSE,
  'c3d5',
  'Nd5+',
  'fork',
  'After Qe3, White plays Nd5+ forking your king and queen, forcing Kd8 then Nxe3 wins your queen.',
  1538,
  '010wy',
  '["c3d5", "e7d8", "d5e3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5qk1/p1pb2p1/5p2/r2N1P1p/2Pp3Q/2n5/P5PP/R4RK1 w - - 0 25',
  'h4d4',
  'Qxd4',
  FALSE,
  'c3e2',
  'Ne2+',
  'fork',
  'After Qxd4, Black plays Ne2+ forcing your king to h1, then Nxd4 wins your queen for just a knight.',
  824,
  '01194',
  '["c3e2", "g1h1", "e2d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4R3/5ppk/7p/2p2q2/1n6/2Br2P1/5P1P/1Q4K1 w - - 0 35',
  'c3b4',
  'Bxb4',
  FALSE,
  'd3g3',
  'Rxg3+',
  'discoveredAttack',
  'After Bxb4, Black plays Rxg3+ fxg3 Qxb1+ and you lose your queen to the discovered attack from the rook.',
  1243,
  '011J1',
  '["d3g3", "f2g3", "f5b1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1r3k1/4pp1p/3p2p1/8/q2bPP2/1N1R4/1PP2QPP/1K3R2 w - - 0 26',
  'd3d4',
  'Rxd4',
  FALSE,
  'a4a2',
  'Qa2+',
  'pin',
  'After Rxd4 Qa2+ Kc1 Qxb3, your knight on b3 gets pinned to your king and captured for free.',
  1593,
  '011JG',
  '["a4a2", "b1c1", "a2b3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k5/1n3ppp/p7/3P4/4n3/8/P4PPP/1R3K2 w - - 0 30',
  'f1e2',
  'Ke2',
  FALSE,
  'e4c3',
  'Nc3+',
  'fork',
  'After Ke2, Black plays Nc3+ forking your king and rook, forcing Kd3 when Nxb1 wins your rook.',
  793,
  '011ON',
  '["e4c3", "e2d3", "c3b1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r5/1p4bk/p2q2p1/3p1bQn/3B4/P1NP1N1P/1P6/K3R3 b - - 0 33',
  'g7h6',
  'Bh6',
  FALSE,
  'e1e7',
  'Re7+',
  'deflection',
  'After Bh6, Re7+ forces your king to g8, then Qxh6 captures your bishop because it''s no longer defended.',
  1532,
  '011o8',
  '["e1e7", "h7g8", "g5h6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1r1k/5Qpp/1qp3n1/p3p1N1/P2B4/3P4/B1P2P2/R4K2 b - - 2 25',
  'b6d4',
  'Qxd4',
  FALSE,
  'f7g8',
  'Qg8+',
  'sacrifice',
  'Qxd4 allows Qg8+ Rxg8 Nf7# - you''re walking into a forced checkmate in three moves by capturing that bishop.',
  1333,
  '0123H',
  '["f7g8", "f8g8", "g5f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/pp1Qp1B1/8/3kb3/4q3/8/PP3PP1/5K2 b - - 4 34',
  'e5d6',
  'Bd6',
  FALSE,
  'd7b7',
  'Qxb7+',
  'deflection',
  'Bd6 deflects your bishop from defending b7, allowing Qxb7+ Ke6 Qxe4+ which wins your queen.',
  1437,
  '01243',
  '["d7b7", "d5e6", "b7e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rb4k1/2q3pp/P3pp2/3pN3/1Q1P4/4P3/2P2PPP/R5K1 w - - 2 26',
  'e5d3',
  'Nd3',
  FALSE,
  'c7h2',
  'Qxh2+',
  'skewer',
  'After Nd3 Qxh2+ Kf1 Qh1+ Ke2 Qxa1, your king gets skewered and you lose your rook on a1.',
  1090,
  '012ee',
  '["c7h2", "g1f1", "h2h1", "f1e2", "h1a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/pbpn1p2/1p1bpn1Q/8/8/1B1P1NN1/PPP2PPP/R3K2R b KQ - 0 12',
  'f6h7',
  'Nh7',
  FALSE,
  'g3h5',
  'Nh5',
  'quietMove',
  'After Nh7, White plays Nh5 attacking your queen, then Qf6 Nxf6+ forks your king and queen, winning material.',
  1433,
  '012wC',
  '["g3h5", "d8f6", "h5f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/3n1k2/p3p1p1/3p2P1/2pP2N1/PrP1KP2/1P4R1/8 w - - 4 41',
  'e3d2',
  'Kd2',
  FALSE,
  'b3b2',
  'Rxb2+',
  'skewer',
  'Kd2 walks into Rxb2+ Ke1 Rxg2, where the rook skewers your king and rook, winning material.',
  781,
  '0135c',
  '["b3b2", "d2e1", "b2g2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q2rk/pp3pbn/2p1b3/3p3P/3P1Q2/2NB1P2/PPP3P1/2KR3R b - - 2 21',
  'g7h6',
  'Bh6',
  FALSE,
  'f4h6',
  'Qxh6',
  'hangingPiece',
  'After Bh6, White plays Qxh6 and when you give check with Qg5+, White simply captures Qxg5, winning your queen.',
  804,
  '0139J',
  '["f4h6", "d8g5", "h6g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k5/bpp2B2/p1np4/4pR2/PP2P1q1/1NPP2P1/5RK1/8 b - - 6 30',
  'a7f2',
  'Bxf2',
  FALSE,
  'f7e6',
  'Be6+',
  'discoveredAttack',
  'After Bxf2, Be6+ forces your king to d8, then Rf8+ Ke7 Bxg4 wins your queen through a discovered attack.',
  1184,
  '013hi',
  '["f7e6", "c8d8", "f5f8", "d8e7", "e6g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2N3k1/1p5p/BP4p1/3n1p2/4p3/2n3P1/5P1P/6K1 b - - 5 37',
  'c3a4',
  'Na4',
  FALSE,
  'a6c4',
  'Bc4',
  'pin',
  'After Na4 Bc4+ Kg7 Bxd5, your knight on d5 gets pinned to your king and captured for free.',
  1538,
  '0147O',
  '["a6c4", "g8g7", "c4d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r4/p1p3pp/Pp3r2/3pR3/Q2N4/8/1PPq1PPP/4R1K1 w - - 3 25',
  'e5e8',
  'Re8',
  FALSE,
  'd2f2',
  'Qxf2+',
  'sacrifice',
  'After Re8, Black plays Qxf2+ Kh1 Qf1+ Rxf1 Rxf1# - you get mated because your rook blocks the king''s escape.',
  1296,
  '014It',
  '["d2f2", "g1h1", "f2f1", "e1f1", "f6f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/5ppp/p3b3/1p2P3/3n1PP1/N6P/PP6/R1B1R1K1 w - - 0 19',
  'c1e3',
  'Be3',
  FALSE,
  'd4f3',
  'Nf3+',
  'fork',
  'Be3 allows Nf3+ Kf2 Nxe1, where the knight forks your king and rook, winning the rook.',
  824,
  '014KA',
  '["d4f3", "g1f2", "f3e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r4k/qpr2p2/2nBpNpP/p2pP3/3n1Q2/5N2/5P1P/1R3RK1 w - - 0 31',
  'f6g4',
  'Ng4',
  FALSE,
  'd4e2',
  'Ne2+',
  'fork',
  'After Ng4, Black plays Ne2+ forking your king and queen, forcing Kh1 Nxf4 and you lose your queen.',
  1076,
  '014pk',
  '["d4e2", "g1h1", "e2f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4k3/pp3p1Q/1q2pP2/3p4/3P4/bP3NN1/r1n3PP/5RK1 w - - 1 25',
  'f3e5',
  'Ne5',
  FALSE,
  'b6d4',
  'Qxd4+',
  'fork',
  'After Ne5, Black plays Qxd4+ forcing Kh1, then Qxe5 forks your king and knight, winning the knight.',
  1194,
  '014vH',
  '["b6d4", "g1h1", "d4e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r1k1/pp2qp2/3p2pB/2nP4/P1P5/2P2R2/5QPP/4rRK1 w - - 7 24',
  'f3f7',
  'Rxf7',
  FALSE,
  'e1f1',
  'Rxf1+',
  'intermezzo',
  'After Rxf7, Black plays the in-between move Rxf1+ forcing Kxf1, then Qxf7 wins your queen since it''s undefended.',
  1449,
  '0155R',
  '["e1f1", "g1f1", "e7f7", "f2f7", "g8f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k4r/ppp1q1p1/3b2p1/3Q4/1P2NPn1/P1P3N1/6P1/R1B2RKr w - - 5 21',
  'g3h1',
  'Nxh1',
  FALSE,
  'h8h1',
  'Rxh1+',
  'attraction',
  'Taking the rook allows Rxh1+ Kxh1 Qh4+ Kg1 Qh2# - you''re walking into a forced checkmate in four moves.',
  1512,
  '0156a',
  '["h8h1", "g1h1", "e7h4", "h1g1", "h4h2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5pb1/p6p/1p4p1/7P/5BQ1/PP1q1PP1/6K1 w - - 1 36',
  'h4g5',
  'hxg5',
  FALSE,
  'd2e1',
  'Qe1+',
  'pin',
  'After hxg5, Black plays Qe1+ Kh2 Be5, pinning your queen to your king and winning it.',
  1171,
  '015hW',
  '["d2e1", "g1h2", "g7e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r1r1k1/1p3p1p/p3p1pQ/3b4/7R/1P1P1P2/2P3PP/q3NK1R b - - 4 24',
  'c8c2',
  'Rxc2',
  FALSE,
  'h6h7',
  'Qxh7+',
  'skewer',
  'After Rxc2, White plays Qxh7+ Kf8 Qh8+ and you''re forced to block with your queen, losing it to the rook skewer.',
  1079,
  '015jf',
  '["h6h7", "g8f8", "h7h8", "a1h8", "h4h8", "f8g7", "h8e8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/ppp5/1b6/5Npp/6p1/1P1p2P1/PB1Pn1KP/4R3 b - - 3 29',
  'd8d5',
  'Rd5',
  FALSE,
  'f5e7',
  'Ne7+',
  'fork',
  'Rd5 allows Ne7+ Kf7 Nxd5, where the knight forks your king and rook, winning your rook.',
  808,
  '016Im',
  '["f5e7", "g8f7", "e7d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5k2/7p/1R4p1/4P1K1/5P1P/1pr5/8 w - - 2 51',
  'g4f5',
  'Kf5',
  FALSE,
  'c2c5',
  'Rc5+',
  'deflection',
  'After Kf5, Black plays Rc5+ forcing your rook to capture, then b1=Q promotes to a queen winning material.',
  1169,
  '017AB',
  '["c2c5", "b5c5", "b2b1q"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r3r/pp3pp1/5k2/2pbq3/3N4/Q4PP1/PPP1N2p/R3R2K w - - 1 22',
  'a3c5',
  'Qxc5',
  FALSE,
  'd5f3',
  'Bxf3+',
  'discoveredAttack',
  'After Qxc5 Bxf3+, your knight must capture with Nxf3, then Qxc5 wins your queen by discovered attack from the rook.',
  1150,
  '017Ut',
  '["d5f3", "d4f3", "e5c5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5q1k/pr4pp/2p4B/8/3Q3P/2P5/P1PK4/4R3 w - - 5 30',
  'd4e5',
  'Qe5',
  FALSE,
  'b7d7',
  'Rd7+',
  'pin',
  'After Qe5 Rd7+ forces your king to e2, then Re7 pins your queen to your king and wins it.',
  1593,
  '017Vq',
  '["b7d7", "d2e2", "d7e7", "e5e7", "f8e7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/8/1p6/4k3/2p4P/rP2RK2/8 b - - 1 49',
  'e4d4',
  'Kd4',
  FALSE,
  'b2c3',
  'bxc3+',
  'discoveredAttack',
  'After Kd4, Black plays bxc3+ discovered check, forcing Kxc3 and then Rxa2 wins your rook.',
  1080,
  '017c1',
  '["b2c3", "d4c3", "e2a2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rqk/1p4p1/B1n3Qp/3p4/8/2P2P2/P6P/6RK b - - 0 29',
  'f8f6',
  'Rf6',
  FALSE,
  'g6f6',
  'Qxf6',
  'discoveredAttack',
  'Your Rf6 blocks your own queen''s escape square, allowing Qxf6 gxf6 Rxg8+ Kxg8 Bxb7 to win material through discovered attack.',
  1372,
  '017zX',
  '["g6f6", "g7f6", "g1g8", "h8g8", "a6b7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnb3k1/pp3pp1/2p2p1p/8/3P4/2PBrN2/PP4PP/R3R1K1 b - - 1 15',
  'e3d3',
  'Rxd3',
  FALSE,
  'e1e8',
  'Re8+',
  'fork',
  'After Rxd3, Re8+ forks your king and rook on c8, winning the rook since you must move your king first.',
  1202,
  '0181c',
  '["e1e8", "g8h7", "e8c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'n1r3k1/7p/q1bQ2p1/8/P2PP3/5P2/6PP/2R3K1 b - - 0 40',
  'a6a4',
  'Qxa4',
  FALSE,
  'd6e6',
  'Qe6+',
  'fork',
  'After Qxa4, White plays Qe6+ forcing your king to g7, then Qxc8 wins your rook.',
  1216,
  '018ZF',
  '["d6e6", "g8g7", "e6c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/1Q3ppp/2pB4/2Pp1b1n/3p3K/P4P2/4q1PP/R3R3 b - - 3 24',
  'e2g2',
  'Qxg2',
  FALSE,
  'b7c8',
  'Qxc8+',
  'sacrifice',
  'After Qxg2, White plays Qxc8+ Bxc8 Re8# - you walked into a back-rank mate because your king has no escape squares.',
  981,
  '0192c',
  '["b7c8", "f5c8", "e1e8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4r1k/1p2b1p1/4p1Qp/1qppP3/p4P2/2P1P1P1/PP4P1/1K1R3R b - - 0 20',
  'b5e8',
  'Qe8',
  FALSE,
  'h1h6',
  'Rxh6+',
  'defensiveMove',
  'Qe8 allows Rxh6+ gxh6 Qxh6+ Kg8 Rh1, leading to checkmate as your king has no escape squares.',
  1441,
  '0199s',
  '["h1h6", "g7h6", "g6h6", "h8g8", "d1h1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3q4/5kpp/p1p5/1p1n4/2p1Q1P1/P6P/1PPB4/1K6 w - - 0 33',
  'e4h7',
  'Qxh7',
  FALSE,
  'd5f6',
  'Nf6',
  'discoveredAttack',
  'After Qxh7 Nf6, your queen gets attacked while the knight discovers an attack on your bishop, winning material.',
  1565,
  '019Oa',
  '["d5f6", "h7f5", "d8d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3k4/p1pp3p/1p3K2/8/5P2/8/8/8 b - - 4 44',
  'd8e8',
  'Ke8',
  FALSE,
  'f6g7',
  'Kg7',
  'quietMove',
  'After Ke8 Kg7 traps your king, and the pawn march h5-f5-h4-f6 creates an unstoppable passed pawn that queens.',
  1213,
  '019Qi',
  '["f6g7", "h7h5", "f4f5", "h5h4", "f5f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r4k1/5p1p/4p1p1/p1p1P3/2Pn1P2/PPR1Q1P1/7q/1R3K2 w - - 4 30',
  'e3f2',
  'Qf2',
  FALSE,
  'h2h1',
  'Qh1+',
  'attraction',
  'Qf2 allows Qh1+ forcing your queen to g1, then after Qxg1+ Kxg1 Ne2+ forks king and rook, losing material.',
  1454,
  '019V8',
  '["h2h1", "f2g1", "h1g1", "f1g1", "d4e2", "g1h2", "e2c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5b1r/1Q3p2/p3pk1p/1p1p2p1/3q4/1P3PPP/P5P1/2RK1B1R w - - 0 22',
  'd1e2',
  'Ke2',
  FALSE,
  'd4b2',
  'Qb2+',
  'fork',
  'After Ke2, Black plays Qb2+ forcing Kd3, then Qxc1 forks your king and rook, winning the rook.',
  1399,
  '019cy',
  '["d4b2", "e2d3", "b2c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5pp1/7p/2n5/rnN1PP2/3PK2P/6B1/2R5 w - - 3 40',
  'e3d4',
  'Kd4',
  FALSE,
  'c5b3',
  'Nb3+',
  'fork',
  'After Kd4, Black plays Nb3+ forking your king and rook, forcing Kc3 then Nxc1 wins your rook.',
  1471,
  '019se',
  '["c5b3", "d4c3", "b3c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r3/pp5p/5k2/2p1r3/3p4/PP1P4/3KR2P/5R2 b - - 1 31',
  'f6e6',
  'Ke6',
  FALSE,
  'e2e5',
  'Rxe5+',
  'attraction',
  'After Ke6, White plays Rxe5+ Kxe5 Re1+ Kd6 Rxe8, winning your rook because the king was pulled away from defending it.',
  1010,
  '01A3W',
  '["e2e5", "e6e5", "f1e1", "e5d6", "e1e8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k2r1r/p2n1Q1p/1pqbp3/8/3P4/2P2N2/P2B1PPP/R4RK1 w - - 1 19',
  'f7e6',
  'Qxe6',
  FALSE,
  'd6h2',
  'Bxh2+',
  'discoveredAttack',
  'After Qxe6, Black plays Bxh2+ Nxh2 Qxe6, winning your queen through a discovered attack when the bishop moves.',
  990,
  '01Ag5',
  '["d6h2", "f3h2", "c6e6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bq1rk1/pp1p1ppp/2n1pn2/4P3/2B5/2B5/PPP2PPP/R2QK1NR b KQ - 0 9',
  'c6e5',
  'Nxe5',
  FALSE,
  'c3e5',
  'Bxe5',
  'hangingPiece',
  'Your knight on e5 hangs undefended after Bxe5, and when you check with Qa5+, White blocks with Bc3 keeping the extra piece.',
  1376,
  '01Az7',
  '["c3e5", "d8a5", "e5c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/1B2ppbp/p2p2p1/3P4/1P2P3/P3B3/4qPPP/1Q1b2K1 w - - 1 28',
  'g2g3',
  'g3',
  FALSE,
  'e2e1',
  'Qe1+',
  'discoveredAttack',
  'After g3, Black plays Qe1+ Kg2 Bf3+ Kxf3 Qxb1, using a discovered attack to win your queen.',
  1256,
  '01B6x',
  '["e2e1", "g1g2", "d1f3", "g2f3", "e1b1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/pp6/6p1/5pN1/b1r5/7P/3R2P1/7K b - - 1 37',
  'c4c7',
  'Rc7',
  FALSE,
  'd2d8',
  'Rd8+',
  'fork',
  'After Rc7, White plays Rd8+ Kg7 Ne6+ Kf6 Nxc7, forking your king and rook to win the rook.',
  1088,
  '01BDz',
  '["d2d8", "g8g7", "g5e6", "g7f6", "e6c7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p7/1p3Nnp/1B4p1/1P4P1/P3p1bP/2k1K3/8 b - - 1 42',
  'g3f4',
  'Bf4',
  FALSE,
  'b5d3',
  'Bd3+',
  'fork',
  'After Bf4, White plays Bd3+ forking your king and bishop, forcing Kb3 then Bxg6 wins your bishop.',
  1066,
  '01BRf',
  '["b5d3", "c2b3", "d3g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rqrk2/pb3ppB/1pn1pB1p/4N3/2PP1P2/8/P1Q3PP/2KR3R b - - 0 18',
  'd8f6',
  'Qxf6',
  FALSE,
  'e5d7',
  'Nd7+',
  'fork',
  'Capturing the bishop allows Nd7+ forking your king and queen, then after Ke7 you lose your queen to Nxf6.',
  966,
  '01BTS',
  '["e5d7", "f8e7", "d7f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/p7/6RN/6K1/1pq5/8/P7/8 b - - 12 54',
  'c4f1',
  'Qf1',
  FALSE,
  'g6f6',
  'Rf6+',
  'fork',
  'After Qf1, White plays Rf6+ and your queen must block on f6, allowing Kxf6 where White''s king forks your remaining pieces.',
  1563,
  '01BWS',
  '["g6f6", "f1f6", "g5f6", "a7a5", "h6f5", "b4b3", "a2b3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r1r1/pp1kRp1p/2n2p2/2pN3q/2P3bN/1P4P1/P2P1P1P/R3Q1K1 b - - 0 18',
  'c6e7',
  'Nxe7',
  FALSE,
  'd5f6',
  'Nxf6+',
  'fork',
  'After Nxe7, White plays Nxf6+ Kd8 Nxh5, forking your king and queen, winning your queen.',
  1211,
  '01Bcd',
  '["d5f6", "d7d8", "f6h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5Q1R/pr5p/6p1/5p1k/q6P/2P2PPK/8 w - - 6 39',
  'f7g7',
  'Qg7',
  FALSE,
  'a3g3',
  'Qg3+',
  'sacrifice',
  'Qg7 allows Black''s crushing queen sacrifice Qg3+, and after fxg3+ fxg3+ Kg1 Rb1# you''re checkmated on the back rank.',
  1588,
  '01BeL',
  '["a3g3", "f2g3", "f4g3", "h2g1", "b6b1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn1qk2r/ppp2ppp/5b2/3P4/4P3/5b1P/PPP1QPP1/RN2KB1R w KQkq - 0 10',
  'e2f3',
  'Qxf3',
  FALSE,
  'f6b2',
  'Bxb2',
  'trappedPiece',
  'After Qxf3, Black plays Bxb2 Qb3 Bxa1, trapping and winning your rook on a1.',
  1039,
  '01Bmi',
  '["f6b2", "f3b3", "b2a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r1k2r/1p2bppp/1q1p4/p2Pp1P1/5n1P/1N3P2/PPPQ4/2KR1B1R w k - 0 17',
  'a2a4',
  'a4',
  FALSE,
  'b6b3',
  'Qxb3',
  'defensiveMove',
  'After a4 Qxb3, your bishop check on b5 forces the king to f8, but you''ve already lost your knight.',
  1497,
  '01Btz',
  '["b6b3", "f1b5", "e8f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rq1rk1/1b3ppp/p2pp3/bp1n4/3PQ1N1/PP1B4/1BP2PPP/R4RK1 b - - 3 17',
  'd8h4',
  'Qh4',
  FALSE,
  'g4f6',
  'Nf6+',
  'discoveredAttack',
  'After Qh4, White plays Nf6+ creating a discovered attack that wins your queen since you must deal with check first.',
  1466,
  '01CKc',
  '["g4f6", "d5f6", "e4h4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1n3r1k/p5pp/8/7Q/4P3/2NP4/PPPB2qP/R2KRr2 w - - 3 21',
  'd2e3',
  'Be3',
  FALSE,
  'f1e1',
  'Rxe1+',
  'attraction',
  'Be3 allows Rxe1+ Kxe1 Rf1# because your bishop blocks the king''s escape to e2, creating a back-rank mate.',
  1459,
  '01CQ7',
  '["f1e1", "d1e1", "f8f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2r1k2/5p1p/p4p2/1pP1p3/3Nb3/P3P3/1P3PPP/2RR2K1 w - - 0 20',
  'd4b3',
  'Nb3',
  FALSE,
  'd8d1',
  'Rxd1+',
  'fork',
  'After Nb3 Rxd1+ Rxd1 Bc2, the bishop forks your rook and knight, winning the knight since you can''t save both pieces.',
  1167,
  '01Cq8',
  '["d8d1", "c1d1", "e4c2", "d1d6", "c2b3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3q1r1/1ppn3k/p2p3b/3Pp1Bp/1PP1N2P/5P1Q/P7/2K2RR1 w - - 9 27',
  'e4f6',
  'Nf6+',
  FALSE,
  'd7f6',
  'Nxf6',
  'pin',
  'After Nf6+ Nxf6 Bxh6 Kxh6, you''ve traded your knight and bishop for just Black''s knight, losing material.',
  1499,
  '01Cqi',
  '["d7f6", "g5h6", "h7h6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2b5/8/6p1/1R6/3kP3/5PPn/8/3K4 w - - 1 54',
  'd1e2',
  'Ke2',
  FALSE,
  'c8a6',
  'Ba6',
  'pin',
  'After Ke2 Ba6 Kd2 Bxb5, your rook gets pinned to your king and captured because it can''t move.',
  1232,
  '01CvZ',
  '["c8a6", "e2d2", "a6b5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4R3/6p1/5bk1/N6p/8/1P6/6PP/3r1K2 w - - 1 45',
  'e8e1',
  'Re1',
  FALSE,
  'd1e1',
  'Rxe1+',
  'attraction',
  'Re1 allows Rxe1+ Kxe1 Bc3+ Kd1 Bxa5, where your rook gets exchanged and then your knight falls to the bishop fork.',
  986,
  '01DJq',
  '["d1e1", "f1e1", "f6c3", "e1d1", "c3a5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pR6/8/P7/2Pb1rk1/1P1K4/8/8 b - - 0 39',
  'd4g1',
  'Bg1',
  FALSE,
  'b7g7',
  'Rg7+',
  'skewer',
  'After Bg1, White plays Rg7+ forcing your king to move, then Rxg1 wins your bishop via skewer.',
  819,
  '01DXj',
  '["b7g7", "g4f5", "g7g1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k4r1/3p1p2/1Bn4p/5q2/5P2/1Q4P1/P7/R5K1 w - - 2 29',
  'a1b1',
  'Rb1',
  FALSE,
  'g8g3',
  'Rxg3+',
  'deflection',
  'After Rb1 Rxg3+ Qxg3 Qxb1+ deflects your queen from defending g3, winning the exchange and your rook.',
  1257,
  '01Dcf',
  '["g8g3", "b3g3", "f5b1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r1k/2p3p1/7p/p4N2/Pb1B1n2/3B1b2/1PP4P/R5K1 b - - 0 23',
  'f4d3',
  'Nxd3',
  FALSE,
  'd4g7',
  'Bxg7+',
  'fork',
  'After Nxd3, White plays Bxg7+ Kh7 Bxf8 Bxf8 cxd3, winning your rook since the bishop fork forces your king to move.',
  1407,
  '01EEp',
  '["d4g7", "h8h7", "g7f8", "b4f8", "c2d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6k/4q1pp/1n1pBp2/2p1nP2/1p2R2Q/1P5P/r5P1/2B1R1K1 b - - 6 31',
  'b6d7',
  'Nbd7',
  FALSE,
  'h4h7',
  'Qxh7+',
  'attraction',
  'After Nbd7, White plays Qxh7+ forcing Kxh7, then Rh4# is checkmate because your king has no escape squares.',
  1329,
  '01EMd',
  '["h4h7", "h8h7", "e4h4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/pp1q2pp/3p1p2/2p1nP2/5Q2/2P4P/PP1N1PP1/4RRK1 b - - 3 17',
  'e5d3',
  'Nd3',
  FALSE,
  'f4c4',
  'Qc4+',
  'fork',
  'After Nd3, White plays Qc4+ forking your king and knight, then captures the knight with Qxd3 after you move your king.',
  1185,
  '01F1N',
  '["f4c4", "d6d5", "c4d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5n1k/6p1/7p/8/Qb1P2N1/2q1B2P/6P1/6K1 w - - 0 31',
  'a4e8',
  'Qe8',
  FALSE,
  'c3e1',
  'Qe1+',
  'deflection',
  'Qe8 abandons control of the first rank, allowing Qe1+ Kh2 Bd6+ Ne5 Qxe3, winning your bishop through deflection.',
  1273,
  '01FB6',
  '["c3e1", "g1h2", "b4d6", "g4e5", "e1e3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k2r2r/1Pp2pb1/1n1p3p/3Pq1p1/1Q1NP3/2P2P2/P4R1P/R3K3 b Q - 0 22',
  'g7f6',
  'Bf6',
  FALSE,
  'd4c6',
  'Nc6+',
  'fork',
  'After Bf6, White plays Nc6+ forking your king and rook, then Kxb7 Nxe5 wins your queen.',
  997,
  '01FCo',
  '["d4c6", "b8b7", "c6e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5p2/1kbB2p1/4Pp1p/p2P1P2/1pR3P1/1Kn4P/8 b - - 13 58',
  'c2d4',
  'Nxd4',
  FALSE,
  'd6c5',
  'Bc5+',
  'fork',
  'After Nxd4, White plays Bc5+ forcing your king to c7, then Bxd4 wins your knight because it''s undefended.',
  1038,
  '01GQI',
  '["d6c5", "b6c7", "c5d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r5/p2q1k1p/1p2p1p1/3b4/4n3/Q3PN2/5PPP/3R2K1 b - - 7 27',
  'e4c3',
  'Nc3',
  FALSE,
  'f3e5',
  'Ne5+',
  'fork',
  'After Nc3, White plays Ne5+ forcing your king to e8, then Nxd7 forks your king and rook, winning material.',
  1191,
  '01GT7',
  '["f3e5", "f7e8", "e5d7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/pR2bppp/4p3/3N4/8/8/P4PPP/4R1K1 b kq - 0 20',
  'e7f6',
  'Bf6',
  FALSE,
  'd5c7',
  'Nc7+',
  'fork',
  'After Bf6, white plays Nc7+ forking your king and rook, winning the rook with Kf8 Nxa8.',
  1125,
  '01GXf',
  '["d5c7", "e8f8", "c7a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6rk/1p3p2/1qb1pP1p/p2p2B1/P2P2Q1/2P5/7P/R4RK1 w - - 0 26',
  'g4h5',
  'Qh5',
  FALSE,
  'g8g5',
  'Rxg5+',
  'fork',
  'After Qh5, Black plays Rxg5+ forking your king and queen, then Qxg5 hxg5 wins your queen.',
  975,
  '01GiU',
  '["g8g5", "h5g5", "h6g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4Q3/6bk/6pp/pp6/8/3qBP1P/PP6/K1R5 w - - 0 37',
  'a2a3',
  'a3',
  FALSE,
  'd3a3',
  'Qxa3+',
  'pin',
  'After a3, Black plays Qxa3+ forcing Kb1, then Qxb2# is checkmate because your king has no escape squares.',
  1411,
  '01Gqt',
  '["d3a3", "a1b1", "a3b2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r3r/ppp4p/3np1p1/Pb1pQ2P/3P4/2P5/1P1K1PP1/R6R w - - 1 22',
  'h5g6',
  'hxg6',
  FALSE,
  'd6c4',
  'Nc4+',
  'fork',
  'After hxg6, Black plays Nc4+ forking your king and queen, then after Kc2 Nxe5 wins your queen.',
  1008,
  '01Gvc',
  '["d6c4", "d2c2", "c4e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r1b1r2/3P2pk/7p/4R3/P6P/4RpP1/5P2/6K1 b - - 3 44',
  'b8b7',
  'Rb7',
  FALSE,
  'e5e8',
  'Re8',
  'attraction',
  'After Rb7, White plays Re8 forcing your rook to g8, then sacrifices the exchange with Rxg8+ Kxg8 Re8+ winning your bishop on d8.',
  1174,
  '01GwB',
  '["e5e8", "f8g8", "e8g8", "h7g8", "e3e8", "g8f7", "e8d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/p2p1pp1/1p3q1p/3Np3/1P2P3/P4P2/4Q1PP/R4R1K b - - 1 19',
  'f6g6',
  'Qg6',
  FALSE,
  'd5e7',
  'Ne7+',
  'fork',
  'After Qg6, White plays Ne7+ forking your king and queen, winning the queen after Kh7 Nxg6.',
  828,
  '01H0Y',
  '["d5e7", "g8h7", "e7g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r3/6K1/8/5RP1/1PpP4/P1P3k1/8/4b3 w - - 5 52',
  'f5e5',
  'Re5',
  FALSE,
  'e8e5',
  'Rxe5',
  'pin',
  'Your rook gets captured by Rxe5, and after dxe5 Bxc3, Black''s bishop pins your e5 pawn, winning material decisively.',
  1583,
  '01H66',
  '["e8e5", "d4e5", "e1c3", "g7g6", "c3e5", "g6f5", "c4c3", "f5e5", "c3c2", "g5g6", "c2c1q"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/pppqbppp/2n1b3/3p2PQ/1P1Pp2P/2P1P3/P4PB1/RNB1K1NR w KQkq - 1 11',
  'a2a4',
  'a4',
  FALSE,
  'e6g4',
  'Bg4',
  'trappedPiece',
  'After a4, Black plays Bg4 attacking your queen, and when you retreat with Bh3, Bxh5 traps your bishop completely.',
  1531,
  '01HgH',
  '["e6g4", "g2h3", "g4h5", "h3d7", "e8d7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k5/p1p5/r6q/3b4/8/3P4/PPP2P1P/R1B2RK1 w - - 0 31',
  'c1h6',
  'Bxh6',
  FALSE,
  'a6g6',
  'Rg6+',
  'fork',
  'After Bxh6 Rg6+ forks your king and bishop, forcing Bg5 but then Rxg5# is checkmate.',
  1027,
  '01Hgu',
  '["a6g6", "h6g5", "g6g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k2n1r/prp3pp/8/Q1RP4/2N1Pq2/P7/1P3PPP/5RK1 w - - 3 28',
  'f1c1',
  'Rc1',
  FALSE,
  'f4c1',
  'Qxc1+',
  'hangingPiece',
  'You hang your rook on c1 undefended, allowing Qxc1+ Qe1 Qxe1# which forces checkmate in two moves.',
  691,
  '01I0q',
  '["f4c1", "a5e1", "c1e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/1pp2r2/p3n3/3pP1qp/2P2R1P/8/PP1Q2P1/5RK1 b - - 0 22',
  'g5h6',
  'Qh6',
  FALSE,
  'f4g4',
  'Rg4+',
  'discoveredAttack',
  'After Qh6, White plays Rg4+ hxg4 Qxh6 and your queen is lost because the rook move discovered an attack from White''s queen.',
  1302,
  '01I9O',
  '["f4g4", "h5g4", "d2h6", "f7f1", "g1f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/pp3pp1/3b3p/3Bn3/P2N1q2/2P4P/1P3PP1/RN1Q1RK1 w - - 1 17',
  'd4e2',
  'Ne2',
  FALSE,
  'e5f3',
  'Nf3+',
  'sacrifice',
  'After Ne2, Black plays Nf3+ forcing gxf3 Qh2# - the knight sacrifice removes your g-pawn defender, allowing checkmate.',
  974,
  '01IFU',
  '["e5f3", "g2f3", "f4h2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pp2qpk1/2p2N1p/1n1nPPpQ/1P3P2/PB5P/6K1/8 w - - 1 38',
  'f4g5',
  'fxg5',
  FALSE,
  'd5f4',
  'Nf4+',
  'fork',
  'After fxg5, Black plays Nf4+ forking your king and queen, then Kf1 Nxh5 wins your queen.',
  1232,
  '01IUe',
  '["d5f4", "g2f1", "f4h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k2r3/1p3ppp/3p4/2n5/1rPN4/1P3P2/P5PP/2KR1R2 w - - 1 23',
  'f1e1',
  'Rfe1',
  FALSE,
  'e8e1',
  'Rxe1',
  'attraction',
  'After Rfe1 Rxe1 Rxe1 Nd3+ Kd2 Nxe1, the knight forks your king and rook, winning the exchange.',
  1343,
  '01IX7',
  '["e8e1", "d1e1", "c5d3", "c1d2", "d3e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/3R3p/6pk/5p2/5PP1/1r5P/r2B1K2/8 b - - 0 46',
  'b3b2',
  'Rbb2',
  FALSE,
  'g4g5',
  'g5+',
  'deflection',
  'After Rbb2, White plays g5+ forcing your king to h5, then Rxh7# is checkmate since your rooks can''t defend.',
  889,
  '01Ie5',
  '["g4g5", "h6h5", "d7h7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/p6p/2K2p1P/P3k3/2P5/8/8 w - - 0 43',
  'c5d6',
  'Kd6',
  FALSE,
  'f5f4',
  'f4',
  'quietMove',
  'After Kd6 f4 c4 f3 c5 f2 c6 f1=Q, Black''s pawn promotes to a queen while your king can''t stop it.',
  907,
  '01ImN',
  '["f5f4", "c3c4", "f4f3", "c4c5", "f3f2", "c5c6", "f2f1q"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/ppq1ppb1/2p3nN/2Pp3p/3Pn2N/1P2P2P/PB3QP1/R4RK1 b - - 9 23',
  'g7h6',
  'Bxh6',
  FALSE,
  'f2f7',
  'Qxf7+',
  'fork',
  'After Bxh6, White plays Qxf7+ Kh8 Nxg6# - your bishop capture ignores the deadly fork and checkmate threat.',
  1248,
  '01J3q',
  '["f2f7", "g8h8", "h4g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2k5/8/1r2p2R/6p1/3K4/1p4PP/1N6 w - - 0 41',
  'h5g5',
  'Rg5',
  FALSE,
  'e5e4',
  'e4+',
  'discoveredAttack',
  'After Rg5 e4+ Kc2 Rxg5, the black rook captures your rook because the pawn''s discovered attack forces your king to move.',
  1397,
  '01JzG',
  '["e5e4", "d3c2", "b5g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/ppq2ppp/3bp3/3p1nP1/3P3P/2P1B3/PP2Q1P1/R4RK1 w - - 1 19',
  'h4h5',
  'h5',
  FALSE,
  'd6h2',
  'Bh2+',
  'discoveredAttack',
  'After h5, Black plays Bh2+ Kh1 Ng3+ Kxh2 Nxe2+ winning your queen through a discovered attack from the knight.',
  1373,
  '01KFo',
  '["d6h2", "g1h1", "f5g3", "h1h2", "g3e2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/KP2r1pk/5p2/7p/4b2P/3Q4/8/8 w - - 3 72',
  'd3e4',
  'Qxe4+',
  FALSE,
  'e7e4',
  'Rxe4',
  'skewer',
  'After Qxe4+ Rxe4 b8=Q Ra4+ Kb7 Rb4+, your king gets skewered and you lose the new queen on b8.',
  1157,
  '01Kjm',
  '["e7e4", "b7b8q", "e4a4", "a7b7", "a4b4", "b7c8", "b4b8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/6bp/1p2p1p1/1Pp5/2P4q/4NQ1P/5PP1/1R4K1 w - - 0 32',
  'f3c6',
  'Qc6',
  FALSE,
  'h4f2',
  'Qxf2+',
  'fork',
  'After Qc6, Black plays Qxf2+ Kh1 Qxe3, forking your king and knight to win the knight.',
  1082,
  '01KyF',
  '["h4f2", "g1h1", "f2e3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rr2/RQ4pk/2p2q1p/8/8/1P1P4/2P2PPP/5RK1 w - - 3 29',
  'a7a6',
  'Ra6',
  FALSE,
  'f6f2',
  'Qxf2+',
  'sacrifice',
  'Ra6 allows Black to sacrifice the queen with Qxf2+ Rxf2 Re1+ Rf1 Rexf1#, delivering checkmate through a back-rank attack.',
  1156,
  '01Kz0',
  '["f6f2", "f1f2", "e8e1", "f2f1", "e1f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6r/ppp1kBp1/2np4/4p3/4P1p1/P2P3q/1PPN1P2/R2Q1RK1 w - - 0 17',
  'd1g4',
  'Qxg4',
  FALSE,
  'h3g4',
  'Qxg4#',
  'hangingPiece',
  'If you capture the pawn with Qxg4, Black''s queen delivers checkmate immediately with Qxg4#.',
  727,
  '01LBw',
  '["h3g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2R5/p5pk/2p1r1q1/4p1pn/1P4Q1/P4P1P/6P1/2R4K w - - 7 37',
  'g4e4',
  'Qe4',
  FALSE,
  'h5g3',
  'Ng3+',
  'fork',
  'After Qe4, Black plays Ng3+ forcing your king to h2, then Nxe4 wins your queen with a royal fork.',
  943,
  '01LGS',
  '["h5g3", "h1h2", "g3e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/1pqb1p1p/4p1nQ/p1bp3N/3p4/P2B1P2/1PP2P1P/R3R1K1 b - - 0 17',
  'c5f8',
  'Bf8',
  FALSE,
  'h5f6',
  'Nf6+',
  'fork',
  'Bf8 allows Nf6+ forking your king and creating a mating attack with Qxh7# after Kh8.',
  1148,
  '01LO7',
  '["h5f6", "g8h8", "h6h7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p6k/2pr2p1/4Np1p/4n2P/2n1P1P1/P4PB1/2R3K1 w - - 4 37',
  'g2e4',
  'Bxe4',
  FALSE,
  'c3e2',
  'Ne2+',
  'fork',
  'After Bxe4 Ne2+ Kg2 Nxc1, the knight forks your king and rook, winning your rook on c1.',
  1059,
  '01LPz',
  '["c3e2", "g1g2", "e2c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r3/1R2bkpp/1Q1p4/B4p2/4nNP1/7P/2q2P2/1R4K1 w - - 1 36',
  'b6c7',
  'Qc7',
  FALSE,
  'c2f2',
  'Qxf2+',
  'fork',
  'Qc7 leaves your king defenseless, allowing Qxf2+ Kh1 Ng3# where the knight forks king and delivers checkmate.',
  1163,
  '01LVo',
  '["c2f2", "g1h1", "e4g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5ppp/rp1q1nb1/3p4/3P4/P3P2P/5PP1/R1Q2RK1 b - - 1 24',
  'h7h5',
  'h5',
  FALSE,
  'c1c8',
  'Qc8+',
  'fork',
  'After h5, White plays Qc8+ forcing your king to h7, then Qxa6 wins your rook with a royal fork.',
  889,
  '01LXW',
  '["c1c8", "g8h7", "c8a6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rrk1/ppp1qppp/8/6N1/4N1P1/b2Q3P/P4P2/1R4K1 b - - 0 24',
  'h7h6',
  'h6',
  FALSE,
  'e4f6',
  'Nf6+',
  'sacrifice',
  'After h6, White plays Nf6+ forcing gxf6, then Qh7# is checkmate since your king has no escape squares.',
  876,
  '01LlS',
  '["e4f6", "g7f6", "d3h7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qb2r/6k1/p2p1p2/1ppN1Pp1/4P1Q1/2PP3P/P5P1/3R1RK1 w - - 6 29',
  'g2g3',
  'g3',
  FALSE,
  'e8h5',
  'Bh5',
  'trappedPiece',
  'Your queen gets trapped after Bh5 Qxh5 Rxh5, winning it for just a bishop and rook.',
  1185,
  '01Lo7',
  '["e8h5", "g4h5", "h8h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/5kp1/1P2p1Rp/7P/1K4P1/P7/1r6 w - - 3 57',
  'b3a4',
  'Ka4',
  FALSE,
  'e5e4',
  'e4',
  'quietMove',
  'After Ka4 e4 Rc5 e3, your rook gets trapped and captured since it has no escape squares.',
  1054,
  '01LtT',
  '["e5e4", "g5c5", "e4e3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2p5/1p2B3/p7/5r2/P4pN1/1PP4k/1K4R1 w - - 1 59',
  'g3e2',
  'Ne2',
  FALSE,
  'f3e2',
  'fxe2',
  'hangingPiece',
  'Your knight hangs undefended on e2, allowing Black to capture it with fxe2, and after Re1 Rf1 Kc1 Rxe1+ you lose material.',
  1171,
  '01M89',
  '["f3e2", "g1e1", "f4f1", "b1c1", "f1e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/p2qppbp/1p1p1np1/2p5/2Pn4/P1NP2PP/1P2PP2/1RBQ1RK1 w - - 0 14',
  'e2e3',
  'e3',
  FALSE,
  'd7h3',
  'Qxh3',
  'sacrifice',
  'After e3, Black plays Qxh3 sacrificing the queen, then exd4 Ng4 Qxg4 Qxg4 wins your queen since it''s trapped.',
  1486,
  '01MRs',
  '["d7h3", "e3d4", "f6g4", "d1g4", "h3g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1q5k/p4pp1/8/3p3n/6B1/P7/2QB1PPb/5K2 b - - 0 29',
  'b8b5',
  'Qb5+',
  FALSE,
  'g4e2',
  'Be2',
  'defensiveMove',
  'After Be2 Ng3+ fxg3, you lose your knight because the check forces White''s pawn to capture it.',
  1061,
  '01MaH',
  '["g4e2", "h5g3", "f2g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1K3Npk/5n2/R6p/7r/p7/8/8 b - - 1 48',
  'h4h3',
  'Rh3',
  FALSE,
  'f7g5',
  'Ng5+',
  'fork',
  'After Rh3, White plays Ng5+ forking your king and rook, then Nxh3 wins your rook.',
  918,
  '01NVd',
  '["f7g5", "h7g6", "g5h3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/pkr5/4KB2/1P4P1/8/2P5/8 b - - 5 57',
  'b6b5',
  'Kb5',
  FALSE,
  'f5d7',
  'Bd7',
  'pin',
  'After Kb5, Bd7 pins your rook to the king, and when you play Kb6, Bxc6 wins the rook.',
  1251,
  '01NYs',
  '["f5d7", "b5b6", "d7c6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/3R2p1/2p2pkp/1bB5/pP1K2P1/P4P2/4r2P/8 w - - 7 39',
  'h2h4',
  'h4',
  FALSE,
  'e2d2',
  'Rd2+',
  'skewer',
  'After h4, Black plays Rd2+ forcing your king to c3, then Rxd7 skewers your king and rook, winning your rook.',
  776,
  '01Nco',
  '["e2d2", "d4c3", "d2d7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1r2/pp1k4/2p4Q/3pn3/8/2P3PP/PP1N4/2KR1R2 w - - 2 28',
  'f1e1',
  'Rfe1',
  FALSE,
  'e5d3',
  'Nd3+',
  'fork',
  'Rfe1 allows Nd3+ forking your king and rook, winning the rook after Kc2 Nxe1+.',
  1052,
  '01OKt',
  '["e5d3", "c1c2", "d3e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3Q4/p5k1/1p2p1pn/1P1p1p1R/3P1P2/qN2r3/P1r3PP/R5K1 w - - 2 40',
  'd8d7',
  'Qd7+',
  FALSE,
  'h6f7',
  'Nf7',
  'defensiveMove',
  'After Qd7+ Nf7, your rook on h5 gets trapped and captured by Rh7+ Kxh7, losing material.',
  1073,
  '01OYe',
  '["h6f7", "h5h7", "g7h7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r3r/4bk2/1RQ1p3/3pP2p/P2n4/5p1P/6P1/R5K1 w - - 0 31',
  'c6c3',
  'Qc3',
  FALSE,
  'd4e2',
  'Ne2+',
  'fork',
  'After Qc3, Black plays Ne2+ forking your king and queen, forcing Kh2 Nxc3 and you lose your queen.',
  708,
  '01P8L',
  '["d4e2", "g1h2", "e2c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r2/ppN1r1kp/2n1p1p1/3p1qNn/3P3P/5P2/PPPQ4/2K1R2R b - - 0 18',
  'e7c7',
  'Rxc7',
  FALSE,
  'g5e6',
  'Nxe6+',
  'fork',
  'After Rxc7 Nxe6+ forks your king and rook, winning the rook when you play Kg8 Nxc7.',
  1153,
  '01P93',
  '["g5e6", "g7g8", "e6c7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r2/2p2pbk/4p1p1/5n1p/1q3P1P/pP3Q2/P5P1/1BBR3K b - - 1 28',
  'f5h4',
  'Nxh4',
  FALSE,
  'f3h5',
  'Qxh5+',
  'pin',
  'After Nxh4, White plays Qxh5+ Kg8 Qxh4, winning your knight because it''s pinned by the queen check.',
  1324,
  '01PBg',
  '["f3h5", "h7g8", "h5h4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2bq1r2/r5bk/1p1P3p/pPpBppp1/P1P5/5PB1/6PP/R2Q1RK1 b - - 0 21',
  'd8d6',
  'Qxd6',
  FALSE,
  'd5g8',
  'Bg8+',
  'discoveredAttack',
  'After Qxd6, White plays Bg8+ forcing Rxg8, then Qxd6 wins your queen through a discovered attack.',
  1256,
  '01PTR',
  '["d5g8", "f8g8", "d1d6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1kr5/3n1b2/1p1Pp1p1/p3n3/2P2Q2/1P6/PK6/3R4 w - - 0 34',
  'd1h1',
  'Rh1',
  FALSE,
  'e5d3',
  'Nd3+',
  'fork',
  'Rh1 allows Nd3+ Ka1 Nxf4, where the knight forks your king and queen, winning your queen.',
  828,
  '01PhQ',
  '["e5d3", "b2a1", "d3f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6r1/8/p1p1k3/P1B3pr/1P2ppRP/2P5/7K/6R1 w - - 2 44',
  'g4g5',
  'Rxg5',
  FALSE,
  'h5h4',
  'Rxh4+',
  'intermezzo',
  'After Rxg5, Black plays Rxh4+ forcing Kg2, then Rxg5+ wins your rook back with check, leaving you down material.',
  1112,
  '01Qta',
  '["h5h4", "h2g2", "g8g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/p3Q1pp/2p5/3q4/4p1B1/6PP/4P1K1/8 b - - 3 31',
  'd5d1',
  'Qd1',
  FALSE,
  'g4e6',
  'Be6+',
  'deflection',
  'Qd1 allows Be6+ Kh8 Qxf8# because your queen abandons defense of the f8 square, letting White''s queen deliver checkmate.',
  990,
  '01Qwv',
  '["g4e6", "g8h8", "e7f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6k/6pp/p7/1p6/Q1b5/7P/Pq4P1/R3R2K w - - 0 28',
  'a4a5',
  'Qa5',
  FALSE,
  'c4d5',
  'Bd5',
  'deflection',
  'Qa5 allows Bd5, and after Rg1 Bxg2+ Rxg2 Qxa1+, your rook gets deflected from defending against the back-rank checkmate threat.',
  1590,
  '01R8j',
  '["c4d5", "e1g1", "d5g2", "g1g2", "b2a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/5qpp/p1p1p3/3pB3/6Q1/8/PPP2PPP/R3R1K1 w - - 4 18',
  'e1e3',
  'Re3',
  FALSE,
  'f7f2',
  'Qxf2+',
  'fork',
  'After Re3, Black plays Qxf2+ Kh1 Qf1+ Rxf1 Rxf1# because your rook blocks the king''s escape square.',
  988,
  '01S2P',
  '["f7f2", "g1h1", "f2f1", "a1f1", "f8f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3k4/5p2/3Pb3/4P1p1/N7/4K3/8/8 b - - 9 54',
  'd8d7',
  'Kd7',
  FALSE,
  'a4c5',
  'Nc5+',
  'deflection',
  'After Kd7, White plays Nc5+ forcing your king to c6, then Nxe6 wins your bishop.',
  1088,
  '01SLc',
  '["a4c5", "d7c6", "c5e6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r4k1/5pp1/2Bp3p/q2P4/8/1Pb5/P2Q2PP/1K1R4 w - - 0 27',
  'd2d3',
  'Qd3',
  FALSE,
  'b8b3',
  'Rxb3+',
  'sacrifice',
  'After Qd3, Black plays Rxb3+ axb3 Qa1+ Kc2 Qb2# - you get mated because your king has no escape squares.',
  1326,
  '01StK',
  '["b8b3", "a2b3", "a5a1", "b1c2", "a1b2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bqk1nr/pp3ppp/2nbp3/1Bp5/3pP3/5NN1/PPPP1PPP/R1BQK2R w KQkq - 4 7',
  'd2d3',
  'd3',
  FALSE,
  'd8a5',
  'Qa5+',
  'fork',
  'After d3, Black plays Qa5+ forcing Nd2, then Qxb5 wins your bishop since the knight can''t defend it.',
  1168,
  '01Suf',
  '["d8a5", "f3d2", "a5b5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4r1k/1p2q2p/1Qp5/p4p2/2b1p3/P1P1P2P/5P1N/1K1R2R1 b - - 0 27',
  'e7a3',
  'Qxa3',
  FALSE,
  'b6d4',
  'Qd4+',
  'fork',
  'Taking on a3 allows Qd4+ which forks your king and rook, and after Rf6 you get mated with Qxf6#.',
  1431,
  '01TLc',
  '["b6d4", "f8f6", "d4f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4k3/6R1/4B1K1/1r4p1/6P1/8/3b4/8 b - - 15 45',
  'd2c3',
  'Bc3',
  FALSE,
  'e6d7',
  'Bd7+',
  'fork',
  'Bc3 allows Bd7+ forking your king and rook, and after Kd8 Bxb5 Bxg7 Kxg7 you lose your rook.',
  1521,
  '01TRg',
  '["e6d7", "e8d8", "d7b5", "c3g7", "g6g7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1r1k/ppp2Pb1/7p/4pbNR/4n3/BPP2P2/P3K1P1/R7 w - - 0 23',
  'f3e4',
  'fxe4',
  FALSE,
  'f5g4',
  'Bg4+',
  'fork',
  'After fxe4 Bg4+ Ke3 Bxh5, you lose your rook on h5 because the bishop check forces your king to a square where it can''t defend it.',
  1066,
  '01TSj',
  '["f5g4", "e2e3", "g4h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/1p2bppp/pqnp4/3Np3/2B1PP2/PN6/1PP2nPP/R1BQ1R1K w - - 5 13',
  'h1g1',
  'Kg1',
  FALSE,
  'f2h3',
  'Nh3+',
  'sacrifice',
  'Moving to g1 allows Nh3+ Kh1 Qg1+ Rxg1 Nf2# - a forced checkmate sequence starting with the knight sacrifice.',
  1388,
  '01TmZ',
  '["f2h3", "g1h1", "b6g1", "f1g1", "h3f2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'k1r4r/1p6/p2Q3b/4p3/N7/7P/PPP2P2/1K5b b - - 0 29',
  'h8d8',
  'Rhd8',
  FALSE,
  'a4b6',
  'Nb6+',
  'fork',
  'After Rhd8, Nb6+ forks your king and rook, forcing Ka7 Nxc8+ Rxc8 Qxh6 where you lose material.',
  1172,
  '01U1t',
  '["a4b6", "a8a7", "b6c8", "d8c8", "d6h6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/ppp2ppp/n3b3/1N1p1q2/3P4/1BP5/PP4PP/R1BQ3K b kq - 0 14',
  'c7c6',
  'c6',
  FALSE,
  'b5d6',
  'Nd6+',
  'fork',
  'After c6 Nd6+ forks your king and queen, forcing Kd7 Nxf5 and you lose your queen.',
  1287,
  '01U4x',
  '["b5d6", "e8d7", "d6f5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/p4k2/2np3p/P4K1P/2P5/8/4B3 w - - 1 47',
  'e1f2',
  'Bf2',
  FALSE,
  'c5d3',
  'Nd3+',
  'fork',
  'After Bf2, Black plays Nd3+ forking your king and bishop, forcing Ke3 then Nxf2 wins the bishop.',
  752,
  '01U73',
  '["c5d3", "f4e3", "d3f2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1k2/1b3ppQ/p2q3p/1p2b3/8/P2p2P1/1P3P1P/1BR1R1K1 w - - 0 31',
  'c1d1',
  'Rcd1',
  FALSE,
  'd6d5',
  'Qd5',
  'quietMove',
  'After Rcd1 Qd5, your queen gets trapped and captured because Qh8+ Ke7 Rxe5+ Qxe5 Qxd8+ wins your queen for a rook.',
  1561,
  '01UPC',
  '["d6d5", "h7h8", "f8e7", "e1e5", "d5e5", "h8d8", "e7d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bqkb1r/pp4pp/2n1pn2/2p2p2/Q1P5/3P2P1/PP1P1PBP/R1BNK1NR b KQkq - 0 9',
  'd8d3',
  'Qxd3',
  FALSE,
  'g2c6',
  'Bxc6+',
  'fork',
  'After Qxd3, Bxc6+ bxc6 Qxc6+ Qd7 Qxa8 wins your rook because the queen forks king and rook.',
  1050,
  '01UXl',
  '["g2c6", "b7c6", "a4c6", "d3d7", "c6a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pB5p/6pk/5p2/1P3P1P/P3r1n1/3R3K/8 w - - 0 41',
  'a3a4',
  'a4',
  FALSE,
  'g3f1',
  'Nf1+',
  'fork',
  'After a4, Black plays Nf1+ forcing your king to g2, then Nxd2 forks king and rook, winning your rook.',
  1085,
  '01UpP',
  '["g3f1", "h2g2", "f1d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1rk1/p2nppbp/2p2np1/qpPp4/N2P1B2/PP1BP2P/5PP1/R2Q1RK1 b - - 0 15',
  'b5a4',
  'bxa4',
  FALSE,
  'b3b4',
  'b4',
  'trappedPiece',
  'After bxa4 b4 Qb5 Bxb5, your queen gets trapped on b5 with no escape squares and falls to the bishop.',
  1292,
  '01V4g',
  '["b3b4", "a5b5", "d3b5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2b1rr1k/3q2pB/p1p2b2/PpPp4/1P1P1Np1/8/2Q2P1P/R4RK1 b - - 2 21',
  'f6d4',
  'Bxd4',
  FALSE,
  'f4g6',
  'Ng6+',
  'fork',
  'After Bxd4, Ng6+ forks your king and rook, then Kxh7 Nxf8+ Kg8 Nxd7 wins your rook and queen.',
  1157,
  '01VBW',
  '["f4g6", "h8h7", "g6f8", "h7g8", "f8d7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/5p2/1k2p3/pp1BPp1p/5P1P/1P2K1P1/P2R4/8 b - - 2 32',
  'd8d5',
  'Rxd5',
  FALSE,
  'd2d5',
  'Rxd5',
  'defensiveMove',
  'After Rxd5 exd5 Kd4 Kc6 a3, your king gets trapped and White wins with the advancing pawns while you can''t stop them.',
  1578,
  '01VR8',
  '["d2d5", "e6d5", "e3d4", "b6c6", "a2a3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3rk2/pppqn1pQ/6P1/4p1P1/4Pp2/1PP5/P4P2/RNB1K3 b Q - 0 20',
  'd7g4',
  'Qg4',
  FALSE,
  'h7h8',
  'Qh8+',
  'attraction',
  'After Qg4, White plays Qh8+ forcing your knight to g8, then Ba3+ drives your rook to e7 where Bxe7+ wins it.',
  1573,
  '01VXI',
  '["h7h8", "e7g8", "c1a3", "e8e7", "a3e7", "f8e7", "h8g7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/4nk1p/1p1p1p2/p2K1P2/P1PB4/1P5P/8 w - - 1 41',
  'd4d5',
  'Kxd5',
  FALSE,
  'e6f4',
  'Nxf4+',
  'fork',
  'After Kxd5 Nxf4+ Kd4 Nxd3, the knight forks your king and bishop, winning your bishop for free.',
  899,
  '01VY5',
  '["e6f4", "d5d4", "f4d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/2r2p2/p5p1/q5Pp/1p3P1P/8/PPPRQ3/1K3R2 w - - 0 32',
  'e2e4',
  'Qe4',
  FALSE,
  'b4b3',
  'b3',
  'discoveredAttack',
  'After Qe4, Black plays b3 axb3 Qxd2, using a discovered attack to win your queen for just a pawn.',
  1244,
  '01VZi',
  '["b4b3", "a2b3", "a5d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r5/3Qnk1p/8/4B2b/Pp2p3/1P2P3/5PPP/3R2K1 w - - 3 32',
  'd1d6',
  'Rd6',
  FALSE,
  'c8c1',
  'Rc1+',
  'fork',
  'After Rd6 Rc1+ Rd1 Rxd1+ Qxd1 Bxd1, you lose your rook because the check forces a fatal exchange sequence.',
  718,
  '01Vbe',
  '["c8c1", "d6d1", "c1d1", "d7d1", "h5d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q3r/pp3pkp/5bp1/1N1p4/8/2P5/PP3PPP/R2QR1K1 b - - 0 15',
  'h8e8',
  'Re8',
  FALSE,
  'e1e8',
  'Rxe8',
  'fork',
  'After Rxe8 Qxe8 Nc7, your queen gets forked with the rook, and you lose the exchange after Qc6 Nxa8.',
  1390,
  '01Vfj',
  '["e1e8", "d8e8", "b5c7", "e8c6", "c7a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r2/4N3/4b3/p1p1k1pp/2P1p3/1P6/P5PP/3RK3 b - - 1 28',
  'a5a4',
  'a4',
  FALSE,
  'e7g6',
  'Ng6+',
  'fork',
  'After a4, Ng6+ forces your king to f6, then Nxf8 wins your rook since the knight forks king and rook.',
  1214,
  '01VmQ',
  '["e7g6", "e5f6", "g6f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k5/pp4pp/4pr2/2qpNn2/8/2P3P1/PP4PP/R2Q1R1K w - - 2 20',
  'e5d3',
  'Nd3',
  FALSE,
  'f5g3',
  'Nxg3+',
  'sacrifice',
  'Your knight move allows Nxg3+ hxg3 Rh6+ Qh5 Rxh5#, a forced checkmate in four moves.',
  1217,
  '01Vrb',
  '["f5g3", "h2g3", "f6h6", "d1h5", "h6h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/pp1b1Npp/3p2r1/8/PnN5/8/5RP1/5RK1 b - - 1 26',
  'd7a4',
  'Bxa4',
  FALSE,
  'f7h6',
  'Nh6+',
  'discoveredAttack',
  'After Bxa4, White plays Nh6+ gxh6 Rxf8+ Kg7 R1f7# - you get checkmated because your king has no escape squares.',
  1125,
  '01VvX',
  '["f7h6", "g7h6", "f2f8", "g8g7", "f1f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/ppp1npbp/3p2p1/4n3/2P1P3/2N2BB1/PP3PPP/R2QK2R b KQkq - 0 10',
  'e5c4',
  'Nxc4',
  FALSE,
  'd1a4',
  'Qa4+',
  'fork',
  'After Nxc4, White plays Qa4+ forcing your knight to c6, then Qxc4 wins your knight since it''s undefended.',
  1363,
  '01WLY',
  '["d1a4", "e7c6", "a4c4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2r2k1/5pp1/p3qb1p/1pp5/8/P1N1PQ2/1P1R1PPP/3R2K1 b - - 5 24',
  'd8d2',
  'Rxd2',
  FALSE,
  'f3a8',
  'Qxa8+',
  'hangingPiece',
  'After Rxd2, your back rank becomes fatally weak and White plays Qxa8+ Rd8 Rxd8# for checkmate.',
  1423,
  '01Wci',
  '["f3a8", "d2d8", "d1d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/1p4pp/p3r3/2b1r3/5N2/2P5/PP2n1PP/2B1RR1K w - - 4 26',
  'f4e6',
  'Nxe6',
  FALSE,
  'e2g3',
  'Ng3+',
  'sacrifice',
  'After Nxe6, Black plays Ng3+ hxg3 Rh5# - you''re forced to capture the knight, opening the h-file for checkmate.',
  1131,
  '01WoU',
  '["e2g3", "h2g3", "e5h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rrk1/pbp3pp/3q4/2P2p2/5b2/P1Q2N1P/6PN/R4R1K b - - 0 27',
  'd6c6',
  'Qc6',
  FALSE,
  'c3c4',
  'Qc4+',
  'fork',
  'After Qc6, White plays Qc4+ forking your king and rook, forcing Rf7 and then Qxf4 wins your bishop.',
  1496,
  '01Wpf',
  '["c3c4", "f8f7", "c4f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/pppb1pp1/2n4p/3nP3/8/B1P2N2/P3QPPP/R2R2K1 w - - 0 14',
  'a3f8',
  'Bxf8',
  FALSE,
  'd5c3',
  'Nxc3',
  'fork',
  'After Bxf8 Nxc3, your queen must move to c2, then Nxd1 forks your king and rook, winning material.',
  1476,
  '01X4v',
  '["d5c3", "e2c2", "c3d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1qknQ/6p1/6P1/p2p1pR1/3N1P2/1P2p3/P1P4P/4R2K w - - 0 32',
  'd4f5',
  'Nxf5',
  FALSE,
  'e8e4',
  'Qe4+',
  'intermezzo',
  'After Nxf5, Black plays the in-between check Qe4+ forcing Kg1, then Bxf5 wins your knight since it''s undefended.',
  1411,
  '01X6J',
  '["e8e4", "h1g1", "c8f5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r1k/p1p3p1/7p/4p1r1/2P1Nq2/1P5Q/P5PP/3R2K1 w - - 6 32',
  'e4g5',
  'Nxg5',
  FALSE,
  'f4f2',
  'Qf2+',
  'sacrifice',
  'After Nxg5, Black plays Qf2+ Kh1 Qf1+ Rxf1 Rxf1# - you get checkmated because your king has no escape squares.',
  1199,
  '01Xgf',
  '["f4f2", "g1h1", "f2f1", "d1f1", "f8f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/1p4p1/p1pqPnQR/4p3/P7/1P2P3/6PP/5RK1 w - - 1 27',
  'f1f6',
  'Rxf6',
  FALSE,
  'd6d1',
  'Qd1+',
  'intermezzo',
  'After Rxf6, Black plays Qd1+ forcing your king to f2, then Rxf6+ wins your rook with check.',
  1366,
  '01Xwq',
  '["d6d1", "g1f2", "f8f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/2Q2ppp/6n1/8/3Pq3/p3P3/P5PP/5RK1 b - - 1 37',
  'g6h4',
  'Nh4',
  FALSE,
  'c7f7',
  'Qxf7+',
  'sacrifice',
  'Your knight move allows Qxf7+ Kh8 Qf8+ Rxf8 Rxf8# - the queen sacrifices itself to deliver checkmate.',
  1125,
  '01XyB',
  '["c7f7", "g8h8", "f7f8", "a8f8", "f1f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5kpp/1B1p4/P2P4/6PP/5p2/5P1K/r7 b - - 0 41',
  'f7f6',
  'Kf6',
  FALSE,
  'b6d4',
  'Bd4+',
  'fork',
  'After Kf6, White plays Bd4+ forcing your king to e7, then Bxa1 wins your rook with check.',
  1372,
  '01Xyq',
  '["b6d4", "f6e7", "d4a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/1Rp1qpp1/7p/8/5Q2/1PP5/5PPP/3r1RK1 w - - 5 26',
  'b7c7',
  'Rxc7',
  FALSE,
  'd1f1',
  'Rxf1+',
  'attraction',
  'Rxc7 removes your rook from defending f1, allowing Rxf1+ Kxf1 Rd1# - a back-rank checkmate.',
  1194,
  '01Xzx',
  '["d1f1", "g1f1", "d8d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3kb1r/pp1q1ppp/4p3/4Pn2/3pN3/2P4P/PP3RP1/R1BQ2K1 w kq - 0 15',
  'f2f5',
  'Rxf5',
  FALSE,
  'e6f5',
  'exf5',
  'hangingPiece',
  'After Rxf5 exf5 Nd6+ Bxd6, you lose your knight for nothing since it has no escape squares from the check.',
  1236,
  '01Y2F',
  '["e6f5", "e4d6", "f8d6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/7p/6p1/1p6/p2pqb2/P2Nr3/1PP3PP/3QR1K1 w - - 8 35',
  'd3f4',
  'Nxf4',
  FALSE,
  'e3e1',
  'Rxe1+',
  'fork',
  'After Nxf4, Black plays Rxe1+ Qxe1 Qxe1# - the rook and queen fork your king and rook, leading to forced mate.',
  774,
  '01YE9',
  '["e3e1", "d1e1", "e4e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bq1rk1/p4pbp/5np1/4p1B1/3p4/2N5/PPPQBPPP/2R2RK1 w - - 0 14',
  'c3e4',
  'Ne4',
  FALSE,
  'f6e4',
  'Nxe4',
  'hangingPiece',
  'After Nxe4 Bxd8 Nxd2, your knight gets captured and then your queen is lost to the fork.',
  944,
  '01YXn',
  '["f6e4", "g5d8", "e4d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1q3r1k/2p3p1/3pBb1p/p7/8/2N1n1P1/P1PQPP1P/K2R3R w - - 0 19',
  'f2e3',
  'fxe3',
  FALSE,
  'b8b4',
  'Qb4',
  'pin',
  'After fxe3 Qb4 pins your queen to your king, and when you play Qd4 to block, Bxd4 wins your queen.',
  1545,
  '01YaK',
  '["b8b4", "d2d4", "f6d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pp5p/n5pk/3bR3/P6r/8/1PP5/1K1R4 w - - 0 30',
  'd1d5',
  'Rdxd5',
  FALSE,
  'h4h1',
  'Rh1+',
  'fork',
  'After Rdxd5 Rh1+ Ka2 Nb4+ forks your king and rook, winning the rook on d5.',
  816,
  '01YhI',
  '["h4h1", "b1a2", "a6b4", "a2b3", "b4d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/5ppp/p3p1n1/1p2N2Q/3P4/2P5/P1B2PbP/2R2RK1 w - - 0 18',
  'g1g2',
  'Kxg2',
  FALSE,
  'g6f4',
  'Nf4+',
  'fork',
  'After Kxg2 Nf4+ Kh1 Nxh5, the knight forks your king and queen, winning your queen.',
  899,
  '01Ykl',
  '["g6f4", "g2h1", "f4h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/5ppp/1p3n2/2q1p3/2BN4/5P2/PQ4PP/2R3K1 b - - 2 32',
  'c5d4',
  'Qxd4+',
  FALSE,
  'b2d4',
  'Qxd4',
  'discoveredAttack',
  'After Qxd4+ Qxd4 exd4 Bxf7+ Kxf7 Rxc8, you lose your rook because the discovered check forces your king to move.',
  1187,
  '01YpY',
  '["b2d4", "e5d4", "c4f7", "g8f7", "c1c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/2p2pk1/q4np1/3PQ3/4P3/5PPp/2R2NKP/8 w - - 0 34',
  'g2h3',
  'Kxh3',
  FALSE,
  'a6f1',
  'Qf1+',
  'skewer',
  'After Kxh3, Black plays Qf1+ Kh4 Rh8+ Kg5 Rh5+ Kf4 Rxe5, winning your queen through a series of checks.',
  1573,
  '01Z1w',
  '["a6f1", "h3h4", "a8h8", "h4g5", "h8h5", "g5f4", "h5e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2R5/2p2bk1/2Np4/4p3/P7/1Pn1K3/8 w - - 1 49',
  'c7c6',
  'Rxc6',
  FALSE,
  'c2d4',
  'Nd4+',
  'fork',
  'After Rxc6 Nd4+ forks your king and rook, forcing Ke3 Nxc6 and you lose the rook.',
  780,
  '01Z5o',
  '["c2d4", "e2e3", "d4c6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2r2k1/1b2qppp/pp6/2ppn3/P7/2PPN2P/BP1Q1PP1/R4RK1 b - - 1 18',
  'e7g5',
  'Qg5',
  FALSE,
  'f2f4',
  'f4',
  'fork',
  'After Qg5 f4, your knight gets forked and you lose it because Nf3+ Rxf3 forces the exchange.',
  1434,
  '01Z7Q',
  '["f2f4", "e5f3", "f1f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1p6/p3k3/6pp/5n2/P7/1P3K2/5R2 w - - 2 44',
  'f1c1',
  'Rc1',
  FALSE,
  'f4d3',
  'Nd3+',
  'fork',
  'After Rc1 Nd3+ forks your king and rook, winning the rook when you play Ke2 Nxc1+.',
  881,
  '01Z9a',
  '["f4d3", "f2e2", "d3c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r3k/1b3p1p/4n3/pp2N1Pp/8/3P2R1/PP4B1/6K1 b - - 4 34',
  'b7g2',
  'Bxg2',
  FALSE,
  'e5f7',
  'Nxf7+',
  'fork',
  'Taking the bishop hangs your knight because after Nxf7+ Kg7 Nxd8, White forks your king and rook, winning material.',
  953,
  '01Zrc',
  '["e5f7", "h8g7", "f7d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6rk/3Q2bp/p2p4/q4p2/P7/2p4P/2P5/K3R1R1 b - - 8 34',
  'a5b4',
  'Qb4',
  FALSE,
  'd7g7',
  'Qxg7+',
  'sacrifice',
  'Qb4 allows Qxg7+ Rxg7 Re8+ Rg8 Rgxg8# - your king gets mated because the queen sacrifice opens the back rank.',
  1458,
  '01aP5',
  '["d7g7", "g8g7", "e1e8", "g7g8", "g1g8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'b4rk1/p4p2/2q4p/2p5/2Pb2p1/PR3PP1/1PQ3KP/2B1R3 w - - 0 31',
  'c2e4',
  'Qe4',
  FALSE,
  'g4f3',
  'gxf3+',
  'pin',
  'After Qe4 gxf3+ Rxf3 Qxe4 Rxe4 Bxe4, you lose your queen for just a rook and bishop because of the discovered check.',
  1570,
  '01aXE',
  '["g4f3", "b3f3", "c6e4", "e1e4", "a8e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr4/ppp4p/6p1/5p2/1bPrp3/1P1P3P/P1B1KPP1/3R3R w - - 0 19',
  'd3e4',
  'dxe4',
  FALSE,
  'd4d2',
  'Rd2+',
  'fork',
  'After dxe4 Rd2+ forces rook trades, then Rxd2+ Kf3 Rxc2 forks your king and bishop, winning material.',
  1594,
  '01acW',
  '["d4d2", "d1d2", "d8d2", "e2f3", "d2c2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r3k/pQ2b1pp/8/8/2p2q1n/2B2p2/PP3P1P/1K4NN w - - 0 27',
  'b7e7',
  'Qxe7',
  FALSE,
  'd8d1',
  'Rd1+',
  'fork',
  'After Qxe7 Rd1+ forces your king to c2, then Qc1# is checkmate since the queen and rook work together.',
  1168,
  '01awh',
  '["d8d1", "b1c2", "f4c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1r1k/4b1p1/p3b2p/4B1pQ/2p1P3/1P1p3P/P2P1P2/2KR2R1 b - - 0 22',
  'c4b3',
  'cxb3',
  FALSE,
  'h5h6',
  'Qxh6+',
  'pin',
  'After cxb3, White plays Qxh6+ Kg8 Qxg7# because your bishop on e7 can''t block due to the pin from White''s bishop on e5.',
  1342,
  '01b3S',
  '["h5h6", "h8g8", "h6g7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4R3/8/2n3pp/pp6/1k6/1P1P3P/P3KP2/8 w - - 6 50',
  'e8e6',
  'Re6',
  FALSE,
  'c6d4',
  'Nd4+',
  'fork',
  'After Re6, Black plays Nd4+ forking your king and rook, forcing Ke3 Nxe6 and you lose the rook.',
  656,
  '01bbw',
  '["c6d4", "e2e3", "d4e6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/R1R2ppk/3qp1bp/pB6/P7/4P2P/5QPK/3r4 w - - 11 34',
  'f2g3',
  'Qg3',
  FALSE,
  'd1h1',
  'Rh1+',
  'deflection',
  'Qg3 allows Rh1+ Kxh1 Qxg3, where the rook sacrifice forces your king to capture and then Black''s queen captures your undefended queen.',
  1096,
  '01bhr',
  '["d1h1", "h2h1", "d6g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p1q3k1/6r1/3ppR2/7Q/7P/P5PK/8 w - - 6 54',
  'f5g5',
  'Rg5',
  FALSE,
  'e5e4',
  'e4+',
  'discoveredAttack',
  'After Rg5 e4+, your king must move allowing Qxg3+ which discovers an attack winning your queen.',
  1181,
  '01bkF',
  '["e5e4", "h4g3", "c7g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r1k/6p1/2BR3p/1Nn5/p7/P4PPn/1P2r2P/3R2K1 w - - 1 33',
  'g1h1',
  'Kh1',
  FALSE,
  'h3f2',
  'Nf2+',
  'fork',
  'After Kh1 Nf2+ Kg1 Nxd1, the knight forks your king and rook, winning your rook on d1.',
  904,
  '01bzW',
  '["h3f2", "h1g1", "f2d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr3r/Qpp3pp/6n1/nq1Pp1p1/4B1P1/BbP4P/1P6/2KRR3 b - - 2 24',
  'b3d1',
  'Bxd1',
  FALSE,
  'e4f5',
  'Bf5+',
  'pin',
  'After Bxd1, White plays Bf5+ forcing Rd7, then Qa8# is checkmate because your rook on d7 blocks your king''s escape.',
  1512,
  '01c20',
  '["e4f5", "d8d7", "a7a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1rk1/ppp1qp1p/6p1/8/4p1b1/3BP3/PPP2RPP/RN3QK1 w - - 0 17',
  'd3c4',
  'Bc4',
  FALSE,
  'd8d1',
  'Rd1',
  'pin',
  'After Bc4, Black plays Rd1 forcing Qxd1 Bxd1, and you lose your queen for only a rook and bishop.',
  1088,
  '01c3W',
  '["d8d1", "f1d1", "g4d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r2k/ppp5/6p1/3Bn1Np/3B1r2/3P4/PPP1K3/R7 w - - 0 29',
  'd4e5',
  'Bxe5+',
  FALSE,
  'e8e5',
  'Rxe5+',
  'fork',
  'After Bxe5+ Rxe5+ Be4 Rxg5, you lose your knight on g5 because the rook forks your king and knight.',
  1046,
  '01c49',
  '["e8e5", "d5e4", "e5g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/5p2/1p1p1k1p/p1pP3P/P1P2KP1/1P6/8 w - - 0 51',
  'f3e3',
  'Ke3',
  FALSE,
  'f5g4',
  'Kg4',
  'quietMove',
  'After Ke3 Kg4, you lose your kingside pawns because Black''s king infiltrates and forces f5-f4, winning material with gxf4 Kxf4.',
  1441,
  '01cVL',
  '["f5g4", "e3f2", "f6f5", "f2g2", "f5f4", "g3f4", "g4f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4kr2/p3n3/2p4Q/2PpP1N1/2pB1p2/q1P5/1r3PPP/1R4K1 w - - 0 29',
  'b1b2',
  'Rxb2',
  FALSE,
  'a3a1',
  'Qa1+',
  'fork',
  'After Rxb2, Black plays Qa1+ forcing your rook to b1, then Qxb1# is checkmate since your king has no escape.',
  742,
  '01czg',
  '["a3a1", "b2b1", "a1b1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/1p3p2/2p1bQP1/p3Pp2/2P5/1P6/3q1PK1/8 b - - 0 53',
  'd2h6',
  'Qh6',
  FALSE,
  'g6f7',
  'gxf7+',
  'discoveredAttack',
  'After Qh6, gxf7+ Bxf7 Qxh6 wins your queen through a discovered attack when the g6 pawn moves.',
  1493,
  '01dGR',
  '["g6f7", "e6f7", "f6h6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qr1k1/pbp2ppp/1pn2n2/8/3PN3/5NP1/PP2QPBP/R3R1K1 b - - 2 13',
  'c6d4',
  'Nxd4',
  FALSE,
  'e4f6',
  'Nxf6+',
  'discoveredAttack',
  'After Nxd4, White plays Nxf6+ discovering an attack on your rook, and after gxf6 Qxe8+ Qxe8 Rxe8+ Rxe8 you lose your knight.',
  1450,
  '01dLk',
  '["e4f6", "g7f6", "e2e8", "d8e8", "e1e8", "a8e8", "f3d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5p1p/Q3p3/1p3q2/3r3P/P5P1/5P2/4R1K1 b - - 0 37',
  'd4d2',
  'Rd2',
  FALSE,
  'a6c8',
  'Qc8+',
  'fork',
  'After Rd2, White plays Qc8+ Kg7 Qc3+ Qf6 Qxd2, forking your king and queen on move three.',
  1191,
  '01dU7',
  '["a6c8", "g8g7", "c8c3", "f5f6", "c3d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1R5R/5bk1/8/1Br4P/4r1PK/8/8 b - - 2 43',
  'c4b4',
  'Rxb4',
  FALSE,
  'h4h5',
  'h5+',
  'intermezzo',
  'Taking the rook immediately allows h5+ Kf5 Rxb4, where White uses an intermezzo check to win your rook for free.',
  1392,
  '01ddN',
  '["h4h5", "g6f5", "b7b4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/n2P3p/1p2p1pQ/pP3p2/q3p1N1/8/5PPP/5RK1 b - - 0 34',
  'f5g4',
  'fxg4',
  FALSE,
  'h6f8',
  'Qxf8+',
  'attraction',
  'After fxg4, Qxf8+ Kxf8 d8=Q+ forces mate because your king gets trapped by the new queen.',
  1135,
  '01do1',
  '["h6f8", "g8f8", "d7d8q"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2R2bk1/7p/6p1/3p1p2/1r1Bp3/4P1P1/5PKP/8 b - - 1 36',
  'g8f7',
  'Kf7',
  FALSE,
  'c8f8',
  'Rxf8+',
  'attraction',
  'Kf7 allows Rxf8+ Kxf8 Bc5+ Kf7 Bxb4, where the rook sacrifice forces your king forward and wins your rook.',
  1546,
  '01dsW',
  '["c8f8", "f7f8", "d4c5", "f8f7", "c5b4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'Q4rk1/5ppp/4p3/1R1p4/2q5/8/P5PP/1R5K b - - 0 23',
  'c4b5',
  'Qxb5',
  FALSE,
  'a8f8',
  'Qxf8+',
  'intermezzo',
  'After Qxb5, White plays the crushing Qxf8+ Kxf8 Rxb5, winning your queen since you must deal with checkmate first.',
  1297,
  '01e5j',
  '["a8f8", "g8f8", "b1b5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/7k/6p1/R6p/P2b4/1b3P1P/6P1/6K1 w - - 2 37',
  'g1f1',
  'Kf1',
  FALSE,
  'b3c4',
  'Bc4+',
  'fork',
  'Moving to f1 allows Bc4+ Ke1 Bc3+ Kf2 Bxa5, where the bishop forks your king and rook, winning your rook.',
  970,
  '01eK0',
  '["b3c4", "f1e1", "d4c3", "e1f2", "c3a5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p5qk/1pP5/5Q1p/8/P5P1/6KP/3r4 b - - 7 53',
  'h7h8',
  'Kh8',
  FALSE,
  'f5h5',
  'Qxh5+',
  'fork',
  'After Kh8, White plays Qxh5+ Kg8 Qxd1, forking your king and rook to win the rook.',
  1377,
  '01eLD',
  '["f5h5", "h8g8", "h5d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/8/p2k3p/P1p4P/2K2P2/8/8 b - - 0 39',
  'd5c5',
  'Kc5',
  FALSE,
  'f3f4',
  'f4',
  'quietMove',
  'After Kc5, White plays f4-f5 advancing the passed pawn, and you lose your c4 pawn while White captures on a5.',
  1293,
  '01eV6',
  '["f3f4", "c5d5", "f4f5", "d5e5", "c3c4", "e5f5", "c4b5", "f5e6", "b5a5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/1p3pp1/p1np4/3NpP2/4P1pb/1P1B4/1PP3PK/R1BQ1R2 w kq - 0 21',
  'd1g4',
  'Qxg4',
  FALSE,
  'h4f2',
  'Bf2+',
  'discoveredAttack',
  'After Qxg4, Black plays Bf2+ and your queen gets trapped - you''ll lose it after Qh3 Rxh3+ gxh3 Qh4 Rxf2 Qxf2+.',
  1549,
  '01efr',
  '["h4f2", "g4h3", "h8h3", "g2h3", "d8h4", "f1f2", "h4f2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr3r/1bpp1ppp/1b4q1/p3Pn2/PpN5/1BpP1P2/1P1BQ1PP/R4R1K w - - 0 18',
  'b2c3',
  'bxc3',
  FALSE,
  'f5g3',
  'Ng3+',
  'sacrifice',
  'After bxc3, Black plays Ng3+ hxg3 Qh5# - the knight sacrifice forces your h-pawn to open the h-file for checkmate.',
  1576,
  '01ehq',
  '["f5g3", "h2g3", "g6h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/5pp1/1Pk1p2p/2P5/3Pn3/P2RP3/6PP/5K2 w - - 3 33',
  'd3b3',
  'Rb3',
  FALSE,
  'e4d2',
  'Nd2+',
  'fork',
  'After Rb3, Black plays Nd2+ forking your king and rook, forcing Ke2 Nxb3 and you lose the rook.',
  684,
  '01eue',
  '["e4d2", "f1e2", "d2b3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/3pppb1/p5pp/1p1n4/3p3B/3P1Q2/PPP2PPP/R3RBK1 b kq - 1 14',
  'd5f6',
  'Nf6',
  FALSE,
  'h4f6',
  'Bxf6',
  'pin',
  'After Nf6, White plays Bxf6 Bxf6 Qxf6, winning your bishop since the g7 bishop is pinned to your king.',
  1230,
  '01eyQ',
  '["h4f6", "g7f6", "f3f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/ppp1qpp1/1nn1b2p/2b1p3/4N3/2PQ1N1P/PPB2PP1/R1B2RK1 b - - 7 14',
  'a8d8',
  'Rad8',
  FALSE,
  'e4f6',
  'Nf6+',
  'sacrifice',
  'Rad8 allows Nf6+ gxf6 Qh7# - the knight sacrifice forces your g-pawn to open the h-file for checkmate.',
  1120,
  '01f0q',
  '["e4f6", "g7f6", "d3h7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k2Q3/1qp5/1p3p1p/4p3/8/2P1n3/PP1R2rP/7K b - - 3 31',
  'b7c8',
  'Qc8',
  FALSE,
  'd2d8',
  'Rd8',
  'pin',
  'After Qc8, White plays Rd8 forcing your queen to capture with Qxd8, then Qxd8+ wins your queen for a rook.',
  1012,
  '01fG3',
  '["d2d8", "c8d8", "e8d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/pp3ppp/2p2q2/3p4/4n3/1P1BQN2/1K3PPP/3R3R w - - 2 18',
  'b2c2',
  'Kc2',
  FALSE,
  'f6c3',
  'Qc3+',
  'deflection',
  'Kc2 allows Qc3+ Kb1 Qxb3+, winning your b3 pawn with a devastating fork on the king.',
  1111,
  '01fHH',
  '["f6c3", "c2b1", "c3b3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1k2r/ppb1qp2/2p3p1/3P1p1p/2N1nN1P/PB2PQ2/1P3PP1/2KR3R b kq - 0 16',
  'e8g8',
  'O-O',
  FALSE,
  'd5d6',
  'd6',
  'fork',
  'After d6 Nxd6 Nxd6, your knight forks the king and queen, winning the queen since castling moves your king to g8.',
  1385,
  '01fav',
  '["d5d6", "e4d6", "c4d6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qkb1r/pp1Npppp/4b3/1Np5/Q1P5/8/PP1P1PPP/R1B1R1K1 b kq - 0 13',
  'e6d7',
  'Bxd7',
  FALSE,
  'b5d6',
  'Nd6#',
  'pin',
  'Capturing the knight allows Nd6# because your king is pinned by the queen and has no escape squares.',
  1359,
  '01fz7',
  '["b5d6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qr1k1/pp3ppp/2pb1nb1/3p4/3Pn1PN/2PBB2P/PPQN1P2/2KR3R b - - 2 14',
  'e4f2',
  'Nxf2',
  FALSE,
  'e3f2',
  'Bxf2',
  'hangingPiece',
  'After Nxf2 Bxf2 Bxd3 Qxd3, you lose your knight on f2 since it has no escape squares or defenders.',
  1418,
  '01g9q',
  '["e3f2", "g6d3", "c2d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr1nQ1/ppp2p2/2n1pq2/3p4/3P4/4P3/PPPN1PPP/R4RK1 w - - 5 15',
  'c2c4',
  'c4',
  FALSE,
  'f8g6',
  'Ng6',
  'quietMove',
  'After c4, Black plays Ng6 attacking your queen, then Qh7 Rh8 traps and wins your queen on h7.',
  1464,
  '01gA2',
  '["f8g6", "g8h7", "d8h8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r4k/pb4pp/1p6/3pP3/3Pn3/2PBq1NQ/PP5P/5R1K b - - 4 23',
  'e3d3',
  'Qxd3',
  FALSE,
  'h3c8',
  'Qxc8+',
  'sacrifice',
  'After Qxd3, White plays Qxc8+ Bxc8 Rf8# - you walk into a forced checkmate in two moves.',
  1375,
  '01gBD',
  '["h3c8", "b7c8", "f1f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/7p/3p1p2/2pP4/P3k3/1P1p4/6P1/4K3 b - - 3 37',
  'c5c4',
  'c4',
  FALSE,
  'b3c4',
  'bxc4',
  'quietMove',
  'After bxc4 Kd4 a5 Kxc4 a6 Kxd5 a7, White''s pawn promotes while your king can''t stop it.',
  1251,
  '01gGh',
  '["b3c4", "e4d4", "a4a5", "d4c4", "a5a6", "c4d5", "a6a7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr1b1r/pbp5/1pn1q1pp/3p1p2/3P4/P1P1BQ1B/1P3P1P/R3K1R1 b Q - 1 18',
  'g6g5',
  'g5',
  FALSE,
  'h3f5',
  'Bxf5',
  'pin',
  'After g5, your queen gets pinned by Bxf5 Qxf5 Qxf5+ and you lose your queen to my queen check.',
  908,
  '01gQ1',
  '["h3f5", "e6f5", "f3f5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r2rk1/pp3ppp/2n5/q2p4/3Pn3/P1P2B2/2QB1PPP/R1R3K1 b - - 0 16',
  'c6d4',
  'Nxd4',
  FALSE,
  'c3d4',
  'cxd4',
  'discoveredAttack',
  'After cxd4 Rxc2 Bxa5, you lose your queen because capturing the knight creates a discovered attack from the bishop on f3.',
  1335,
  '01gcG',
  '["c3d4", "c8c2", "d2a5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2bkr/ppp2Np1/3pPq1p/4n3/3Q4/8/PPP2PPP/RNB1K2R w KQ - 2 12',
  'f7h8',
  'Nxh8',
  FALSE,
  'e5f3',
  'Nf3+',
  'discoveredAttack',
  'After Nxh8, Black plays Nf3+ forcing gxf3, then Qxd4 wins your queen through a discovered attack.',
  1259,
  '01gkL',
  '["e5f3", "g2f3", "f6d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/ppp4p/3qpQp1/5n2/4R3/2P1P2P/P4PP1/5RK1 b kq - 9 22',
  'h8f8',
  'Rf8',
  FALSE,
  'e4e6',
  'Rxe6+',
  'fork',
  'After Rf8, White plays Rxe6+ forking your king and queen, and after Ne7 Rxd6 Rxf6 Rxf6, you lose your queen.',
  1466,
  '01gro',
  '["e4e6", "f5e7", "e6d6", "f8f6", "d6f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/R1b3r1/8/1pPk4/1P2p3/P3B3/8/5K2 w - - 4 42',
  'f1e1',
  'Ke1',
  FALSE,
  'c7g3',
  'Bg3+',
  'discoveredAttack',
  'After Ke1, Black plays Bg3+ forcing your king to f1, then captures your rook on a7 with check.',
  1155,
  '01gyY',
  '["c7g3", "e1f1", "g7a7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r2r/p1p2kp1/2p2p2/2Qb4/8/2B3Nq/PPP2R1P/R5K1 w - - 10 30',
  'a1f1',
  'Raf1',
  FALSE,
  'h3g3',
  'Qxg3+',
  'sacrifice',
  'After Raf1, Black plays Qxg3+ hxg3 Rh1# - the queen sacrifice removes your g3 knight and enables checkmate on h1.',
  1592,
  '01hEk',
  '["h3g3", "h2g3", "h8h1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r2b1r/pp3ppp/8/3Npk2/8/8/PPP2PPP/R3K2R b KQ - 2 15',
  'c8c2',
  'Rxc2',
  FALSE,
  'd5e3',
  'Ne3+',
  'fork',
  'After Rxc2, Ne3+ forks your king and rook, forcing Ke6 then Nxc2 wins your rook.',
  1038,
  '01hdS',
  '["d5e3", "f5e6", "e3c2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/8/p2b1q2/1p1p4/1P1P3p/P2Q2P1/5PK1/4R3 w - - 0 38',
  'd3f3',
  'Qf3',
  FALSE,
  'h4h3',
  'h3+',
  'deflection',
  'After Qf3 h3+ Kxh3 Qxf3, you lose your queen because the pawn sacrifice deflects your king from defending it.',
  1425,
  '01i0G',
  '["h4h3", "g2h3", "f6f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/pbp2ppp/1pnbpn2/3pN3/3P4/2P1P1B1/PP1NBPPP/R2QK2R b KQ - 3 9',
  'c6e5',
  'Nxe5',
  FALSE,
  'd4e5',
  'dxe5',
  'fork',
  'After dxe5 Be7 exf6, your bishop gets forked by the pawn and you lose material.',
  1241,
  '01i25',
  '["d4e5", "d6e7", "e5f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/2p2pp1/4p1np/1R6/3Pb3/2P2NB1/5PPP/r5K1 w - - 1 24',
  'f3e1',
  'Ne1',
  FALSE,
  'a1e1',
  'Rxe1#',
  'hangingPiece',
  'Ne1 blocks your king''s escape square, allowing Rxe1# as the rook delivers checkmate on the back rank.',
  679,
  '01i3C',
  '["a1e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5p1k/6qp/1p3Q2/2bpp3/6PP/2P2R1K/8 w - - 2 34',
  'f5e5',
  'Qe5',
  FALSE,
  'e4e3',
  'e3',
  'discoveredAttack',
  'After Qe5 e3, your rook must move from f2, allowing the discovered attack Qxc2+ that wins your queen.',
  1502,
  '01iWH',
  '["e4e3", "f2f4", "g6c2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6r/pp4pp/8/k2R4/PbR5/8/1PP2PPP/2K5 b - - 0 28',
  'a5a4',
  'Kxa4',
  FALSE,
  'b2b3',
  'b3+',
  'sacrifice',
  'After Kxa4, you walk into a forced checkmate: b3+ Ka3 Ra5+ Bxa5 Ra4# traps your king with no escape squares.',
  1597,
  '01irj',
  '["b2b3", "a4a3", "d5a5", "b4a5", "c4a4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4b3/2k5/2p1K3/2PpN3/3P4/8/8/8 w - - 15 56',
  'e5g4',
  'Ng4',
  FALSE,
  'e8d7',
  'Bd7+',
  'skewer',
  'After Ng4, Black plays Bd7+ forcing your king to move, then Bxg4 wins your undefended knight via skewer.',
  874,
  '01j3h',
  '["e8d7", "e6e5", "d7g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr3r/ppp2ppp/2nbp3/6B1/P2P2n1/2N2N1q/1PP1BP2/R2QR1K1 w - - 2 14',
  'e2f1',
  'Bf1',
  FALSE,
  'd6h2',
  'Bh2+',
  'deflection',
  'After Bf1, Black plays Bh2+ forcing Kh1, then Nxf2 is checkmate because your bishop abandoned the defense of f2.',
  1338,
  '01jao',
  '["d6h2", "g1h1", "g4f2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/pBp2ppp/7r/1P5q/2PPN1b1/P7/3Q1PP1/R5K1 w - - 7 25',
  'e4g3',
  'Ng3',
  FALSE,
  'h5h2',
  'Qh2+',
  'sacrifice',
  'After Ng3, Black plays Qh2+ Kf1 Qh1+ and your knight must capture, allowing Rxh1# checkmate.',
  1344,
  '01k7T',
  '["h5h2", "g1f1", "h2h1", "g3h1", "h6h1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/6k1/2bb2pp/4pp2/4P1P1/3BBPKP/8/8 w - - 0 38',
  'e4f5',
  'exf5',
  FALSE,
  'e5e4',
  'e4+',
  'discoveredAttack',
  'After exf5, Black plays e4+ discovering an attack on your bishop, forcing f4 then exd3 wins your bishop.',
  1081,
  '01kSp',
  '["e5e4", "f3f4", "e4d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6r1/Rb4r1/pPp1p3/2Pp1pk1/3P3p/4P1P1/5K1P/6R1 b - - 1 33',
  'h4g3',
  'hxg3+',
  FALSE,
  'g1g3',
  'Rxg3+',
  'deflection',
  'After hxg3+ Rxg3+ Kf6 Rxb7 Rxb7 Rxg8, your rook on b7 gets deflected from defending the back rank, losing your rook on g8.',
  1589,
  '01kWV',
  '["g1g3", "g5f6", "a7b7", "g7b7", "g3g8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k6/1q6/1p3Q1p/2r1p1p1/6P1/8/5PPK/1R6 b - - 0 38',
  'b7c6',
  'Qc6',
  FALSE,
  'b1b6',
  'Rxb6+',
  'fork',
  'After Qc6, White plays Rxb6+ forcing your king to c7, then Rxc6+ forks your king and queen, winning the queen.',
  1461,
  '01kWj',
  '["b1b6", "b8c7", "b6c6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/pp3pp1/1n4p1/2p5/6P1/1B3PKP/PP6/4R3 b - - 5 28',
  'd8d2',
  'Rd2',
  FALSE,
  'e1e8',
  'Re8+',
  'deflection',
  'After Rd2 Re8+ Kh7 Bxf7, your rook gets deflected from defending the back rank, allowing White to win your f7 pawn.',
  1051,
  '01kih',
  '["e1e8", "g8h7", "b3f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1r1k1/pp3p2/2p3pp/8/2P1BPN1/2P5/P5PP/R4RK1 b - - 0 17',
  'e8e4',
  'Rxe4',
  FALSE,
  'g4f6',
  'Nf6+',
  'fork',
  'After Rxe4, White plays Nf6+ forking your king and rook, winning the rook when you move your king to f8.',
  923,
  '01knl',
  '["g4f6", "g8f8", "f6e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5p2/Q4k1p/1p5q/3pp3/2r5/6R1/6K1 b - - 1 41',
  'f6e5',
  'Ke5',
  FALSE,
  'a6b5',
  'Qxb5+',
  'skewer',
  'After Ke5, Qxb5+ forces your king to d6, then Qxh5 wins your queen through a skewer.',
  1090,
  '01ktp',
  '["a6b5", "e5d6", "b5h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3q2k1/5p1p/p1b2PP1/4p1P1/2PbN1Q1/3Bp1K1/P7/8 b - - 0 40',
  'f7g6',
  'fxg6',
  FALSE,
  'g4e6',
  'Qe6+',
  'fork',
  'After fxg6, Qe6+ forces your king to f8, then Qxc6 forks your king and bishop, winning the bishop.',
  1141,
  '01kzW',
  '["g4e6", "g8f8", "e6c6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k5/1pp2pp1/4pnp1/7r/1p1q4/2r2PQP/B5P1/R2R3K b - - 3 28',
  'd4c5',
  'Qc5',
  FALSE,
  'a2e6',
  'Bxe6+',
  'sacrifice',
  'After Qc5, White plays Bxe6+ fxe6 Ra8# - you get mated because your king has no escape squares.',
  1028,
  '01l01',
  '["a2e6", "f7e6", "a1a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2rk/1pq2pp1/p2pbR1p/8/8/3B4/PPPQ1PPP/3R2K1 b - - 1 24',
  'c7e7',
  'Qe7',
  FALSE,
  'f6h6',
  'Rxh6+',
  'sacrifice',
  'Qe7 allows Rxh6+ gxh6 Qxh6# because your g7 pawn is pinned by the rook and can''t defend h6.',
  957,
  '01l8L',
  '["f6h6", "g7h6", "d2h6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1qkr3r/pp1b2p1/5p2/3Pn2p/2Pp1B2/P2B2P1/1Q3P1P/1R3RK1 w - - 2 21',
  'b2d4',
  'Qxd4',
  FALSE,
  'e5f3',
  'Nf3+',
  'fork',
  'After Qxd4 Nf3+ forks your king and queen, forcing Kg2 Nxd4 where you lose your queen for just a knight.',
  900,
  '01lB9',
  '["e5f3", "g1g2", "f3d4", "f4b8", "c8b8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3kb1r/ppqn1ppp/2p1p1b1/3p4/2PPn3/1PNBPN2/PB3PPP/R2Q1RK1 w kq - 3 10',
  'c3e4',
  'Nxe4',
  FALSE,
  'd5e4',
  'dxe4',
  'fork',
  'After Nxe4 dxe4 Bxe4, your bishop gets forked by Black''s pawn on d5, winning material.',
  1264,
  '01lBL',
  '["d5e4", "d3e4", "g6e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r1k1/pppq2b1/2bp2pp/5p2/2P1N2N/7P/PP1BQPP1/4R1K1 w - - 0 24',
  'e4f6',
  'Nf6+',
  FALSE,
  'g7f6',
  'Bxf6',
  'hangingPiece',
  'After Nf6+ Bxf6, you lose your knight because when you recapture with Qxe8+ Qxe8 Rxe8+ Bxe8, Black simply keeps your knight.',
  867,
  '01lNV',
  '["g7f6", "e2e8", "d7e8", "e1e8", "c6e8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b3Q1/p4R2/4p1p1/1p4kp/8/1KPB1n2/PP3q2/8 b - - 1 42',
  'a7a6',
  'a6',
  FALSE,
  'g8g6',
  'Qxg6+',
  'deflection',
  'Playing a6 allows Qxg6+ Kh4 Rf4+ Kh3 Qxh5+ checkmate because your king gets driven into a mating net.',
  1458,
  '01lp3',
  '["g8g6", "g5h4", "f7f4", "h4h3", "g6h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/p5pp/1bN2p2/3Rp3/2P3b1/1P6/PB4PP/5R1K b - - 0 19',
  'g8f7',
  'Kf7',
  FALSE,
  'c6e5',
  'Nxe5+',
  'pin',
  'After Kf7, White plays Nxe5+ forcing your king to g8, then Nxg4 wins your bishop on g4.',
  1429,
  '01lq2',
  '["c6e5", "f7g8", "e5g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k5/p7/8/4P2p/5Q2/1PPqP1PK/7P/8 w - - 3 44',
  'f4c4',
  'Qc4+',
  FALSE,
  'd3c4',
  'Qxc4',
  'quietMove',
  'After Qc4+ Qxc4 bxc4 a5, Black''s pawn will promote while your king can''t stop it in time.',
  1166,
  '01luH',
  '["d3c4", "b3c4", "a7a5", "h3h4", "a5a4", "h4h5", "a4a3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qkbr1/pp2pp1p/2n2p2/3p3b/3P4/2PB1P2/PP2N1PP/RN1QK1R1 b Qq - 3 10',
  'h5f3',
  'Bxf3',
  FALSE,
  'g2f3',
  'gxf3',
  'hangingPiece',
  'After gxf3 Rxg1+ Nxg1, you''ve traded your bishop and rook for just a pawn and knight, losing material.',
  1462,
  '01luV',
  '["g2f3", "g8g1", "e2g1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'k6r/1bRNp3/pB2P3/1p3p2/5q2/1P5p/6P1/R5K1 b - - 1 34',
  'h3g2',
  'hxg2',
  FALSE,
  'a1a6',
  'Rxa6+',
  'sacrifice',
  'After hxg2, White plays Rxa6+ Bxa6 Ra7# - you missed this forcing checkmate sequence that sacrifices the rook for mate.',
  1335,
  '01m0O',
  '["a1a6", "b7a6", "c7a7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r1k1/pp2rp1p/5Rp1/1q6/8/1P4Q1/P4PPP/5RK1 w - - 1 22',
  'a2a4',
  'a4',
  FALSE,
  'b5f1',
  'Qxf1+',
  'attraction',
  'After a4, Black plays Qxf1+ Kxf1 Re1# - your queen on g3 can''t defend f1 because it would leave your king defenseless.',
  1297,
  '01m5k',
  '["b5f1", "g1f1", "e7e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rbk1/3n3p/3p2p1/3Pp3/2p1P1P1/PqN1BP2/7Q/4K2R b K - 2 26',
  'b3c3',
  'Qxc3+',
  FALSE,
  'e3d2',
  'Bd2',
  'defensiveMove',
  'After Qxc3+ Bd2 Qa1+ Ke2 Qxh1, you lose your queen for just a rook because it gets trapped on h1.',
  1067,
  '01mMm',
  '["e3d2", "c3a1", "e1e2", "a1h1", "h2h1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rq1rk1/1b3ppp/p2p1Nn1/1p3N2/4P3/3Qp3/PPP3PP/R4R1K b - - 0 20',
  'd8f6',
  'Qxf6',
  FALSE,
  'f5h6',
  'Nh6+',
  'discoveredAttack',
  'Taking the knight with Qxf6 allows Nh6+ gxh6 Rxf6, winning your queen through a discovered attack.',
  1209,
  '01mgz',
  '["f5h6", "g7h6", "f1f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pp6/2q1r1kp/P4p2/2p2Q2/2P3P1/5P1K/3R4 b - - 5 35',
  'e6e4',
  'Re4',
  FALSE,
  'd1d6',
  'Rd6+',
  'fork',
  'After Re4, White plays Rd6+ forcing your queen to capture, then Qxd6+ forks your king and rook, winning material.',
  961,
  '01miF',
  '["d1d6", "c6d6", "f4d6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4B1k1/2p2p1p/1p1p1P1K/p2P2P1/2P5/1P6/8/2n5 b - - 4 39',
  'c1b3',
  'Nxb3',
  FALSE,
  'e8f7',
  'Bxf7+',
  'deflection',
  'Nxb3 abandons defense of f7, allowing Bxf7+ Kxf7 Kxh7 when your king gets mated after g6+ Kxf6 g7.',
  1523,
  '01mqD',
  '["e8f7", "g8f7", "h6h7", "b3d2", "g5g6", "f7f6", "g6g7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1k6/1P2p1p1/2KpP3/7P/8/8/8 w - - 1 48',
  'c5d6',
  'Kd6',
  FALSE,
  'd5d4',
  'd4',
  'quietMove',
  'After Kd6 d4 Kxe6 d3, Black''s pawn promotes to a queen while your king gets distracted chasing the e6 pawn.',
  1154,
  '01nyk',
  '["d5d4", "d6e6", "d4d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/BRp2pp1/3b3p/8/2P2P2/6P1/P6P/3R2K1 w - - 1 23',
  'c4c5',
  'c5',
  FALSE,
  'a8a7',
  'Rxa7',
  'attraction',
  'After c5, your rook gets attracted away with Rxa7 Rxa7 Bxc5+ Kf1 Bxa7, losing your bishop on a7.',
  1368,
  '01o3H',
  '["a8a7", "b7a7", "d6c5", "g1f1", "c5a7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r6/RP4k1/5bp1/2p1p1p1/Q1Pp2q1/3P1pP1/1P3P1K/7R w - - 3 36',
  'a4c6',
  'Qc6',
  FALSE,
  'b8h8',
  'Rh8+',
  'attraction',
  'After Qc6, Black plays Rh8+ forcing your king to g1, then Rxh1+ Kxh1 Qh3+ Kg1 Qg2# is checkmate.',
  1434,
  '01oPU',
  '["b8h8", "h2g1", "h8h1", "g1h1", "g4h3", "h1g1", "h3g2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1rk1/1pp2ppp/pb1p2N1/4p3/1P1n4/PB1P3P/1BP2PP1/R4R1K b - - 0 21',
  'd4b3',
  'Nxb3',
  FALSE,
  'g6e7',
  'Ne7+',
  'intermezzo',
  'After Nxb3, White plays Ne7+ forcing your king to h8, then cxb3 wins your knight since it has no escape squares.',
  1526,
  '01ojd',
  '["g6e7", "g8h8", "c2b3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7r/pp2Rp2/1n4pk/4Q3/3N2q1/8/PP3PPP/5bK1 w - - 4 29',
  'g1f1',
  'Kxf1',
  FALSE,
  'g4d1',
  'Qd1+',
  'deflection',
  'After Kxf1, Black plays Qd1+ forcing your queen to e1, then Qxd4 wins your knight since your queen gets traded off.',
  1240,
  '01osm',
  '["g4d1", "e5e1", "d1d4", "e1e3", "d4e3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r4k1/3b1p1p/3pp1p1/Pp5q/1N6/1Pr1PP2/4QP1P/1R3R1K b - - 4 25',
  'h5c5',
  'Qc5',
  FALSE,
  'b4a6',
  'Na6',
  'fork',
  'After Qc5, Na6 forks your queen and rook, and when your queen retreats with Qc8, Nxb8 captures your rook.',
  1332,
  '01pBQ',
  '["b4a6", "c5c8", "a6b8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/3r2p1/p1b5/1p1qPp2/5B2/Q7/1P4PP/6RK w - - 10 44',
  'a3a6',
  'Qxa6',
  FALSE,
  'd5g2',
  'Qxg2+',
  'pin',
  'After Qxa6, Black plays Qxg2+ Rxg2 Rd1# - your king gets checkmated because the rook on g2 blocks the escape square.',
  1442,
  '01pRy',
  '["d5g2", "g1g2", "d7d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r2/3b4/2p3k1/2p3r1/4p2p/PPP5/4RPNK/4R3 b - - 2 41',
  'f8f3',
  'Rf3',
  FALSE,
  'g2h4',
  'Nxh4+',
  'fork',
  'After Rf3, White plays Nxh4+ forking your king and rook, then captures your rook with Nxf3.',
  1057,
  '01pVN',
  '["g2h4", "g6f6", "h4f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r2rk1/p1p3p1/1q2Q2p/8/5P2/1BP3P1/PP5P/3R3K b - - 0 32',
  'b6e6',
  'Qxe6',
  FALSE,
  'b3e6',
  'Bxe6+',
  'fork',
  'Taking the queen with Qxe6 allows Bxe6+ Kh7 Bxc8, where the bishop forks your king and rook, winning material.',
  960,
  '01pZn',
  '["b3e6", "g8h7", "e6c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/2Pk2pp/1b6/1N1K4/7P/6P1/8 b - - 3 42',
  'b5c6',
  'Bxc6',
  FALSE,
  'b4c6',
  'Nxc6',
  'defensiveMove',
  'After Bxc6 Nxc6 Kxc6 Ke5, your king gets cut off and White''s king dominates the kingside pawns.',
  1196,
  '01pet',
  '["b4c6", "d6c6", "d4e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1R6/1N4pk/5p1p/8/6PK/r6P/8/8 w - - 1 40',
  'b7c5',
  'Nc5',
  FALSE,
  'g7g5',
  'g5+',
  'deflection',
  'After Nc5 g5+ Kh5, your king blocks the h3 square''s defense, allowing Rxh3# checkmate.',
  823,
  '01pgJ',
  '["g7g5", "h4h5", "a3h3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/R5pk/p1b4p/4pp2/7P/1B4P1/PP1r1P2/5K2 w - - 4 34',
  'a7a6',
  'Rxa6',
  FALSE,
  'c6b5',
  'Bb5+',
  'fork',
  'After Rxa6 Bb5+ forces your king to e1, then Re2+ Kd1 and Bxa6 wins your rook through the fork.',
  1493,
  '01pkQ',
  '["c6b5", "f1e1", "d2e2", "e1d1", "b5a6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/pR1N2p1/2p2p1k/4p2p/2B1Pn1N/1P6/P1P2PPP/3R2K1 w - - 4 31',
  'd7f6',
  'Nxf6',
  FALSE,
  'd8d1',
  'Rxd1+',
  'deflection',
  'When you capture on f6, your rook on d1 becomes undefended, allowing Rxd1+ Bf1 Ne2+ Kh1 Rxf1# checkmate.',
  1142,
  '01pl8',
  '["d8d1", "c4f1", "f4e2", "g1h1", "d1f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4qr2/1p1R4/p2Q2pk/4P2p/3P1n1P/8/PP5K/8 b - - 0 35',
  'e8e6',
  'Qe6',
  FALSE,
  'd6f8',
  'Qxf8#',
  'hangingPiece',
  'Qe6 hangs your queen to Qxf8#, which is checkmate because your king has no escape squares.',
  1014,
  '01pz8',
  '["d6f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnb2r2/ppp2B1k/3p3p/2b4Q/4P3/3P4/PP1NKPPP/q7 b - - 0 14',
  'a1b2',
  'Qxb2',
  FALSE,
  'h5g6',
  'Qg6+',
  'deflection',
  'Taking the b2 pawn allows Qg6+ Kh8 Qxh6#, deflecting your queen from defending against mate.',
  1159,
  '01q3y',
  '["h5g6", "h7h8", "g6h6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r3/pp3ppk/7p/1qpQ3b/5B2/8/PPP2PP1/2K1R3 w - - 3 24',
  'e1e8',
  'Rxe8',
  FALSE,
  'b5f1',
  'Qf1+',
  'skewer',
  'After Rxe8, Black plays Qf1+ Kd2 Qd1+ Kc3 Qxd5, using checks to skewer your king and queen, winning your queen.',
  1591,
  '01q52',
  '["b5f1", "c1d2", "f1d1", "d2c3", "d1d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/p4ppp/R1B1b3/2P5/4p3/2b1P3/4KPPP/7R w - - 6 26',
  'h1c1',
  'Rc1',
  FALSE,
  'e6c4',
  'Bc4+',
  'fork',
  'After Rc1 Bc4+ forks your king and rook, forcing Kd1 when Black captures your rook with Bxa6.',
  1202,
  '01q7V',
  '["e6c4", "e2d1", "c4a6", "c1c3", "c8c6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r6/1n4p1/1P1p1kp1/4p3/4P3/3K1P1P/5BP1/2R5 w - - 11 46',
  'd3c4',
  'Kc4',
  FALSE,
  'b8c8',
  'Rc8+',
  'skewer',
  'After Kc4, Black plays Rc8+ forcing your king to b5, then Rxc1 wins your rook via skewer.',
  1328,
  '01qI9',
  '["b8c8", "c4b5", "c8c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1n4k1/p6p/2p1q3/2Pp4/P2bP3/1QN2r1P/6P1/R3R2K w - - 3 30',
  'e4d5',
  'exd5',
  FALSE,
  'f3h3',
  'Rxh3+',
  'sacrifice',
  'After exd5, Black plays Rxh3+ gxh3 Qxh3# - the rook sacrifice forces checkmate because your king has no escape squares.',
  1453,
  '01qUO',
  '["f3h3", "g2h3", "e6h3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1k1r/pppN1p2/3pb2p/6p1/2nQ4/8/PPP2PPP/R4RK1 b - - 5 16',
  'd8d7',
  'Qxd7',
  FALSE,
  'd4h8',
  'Qxh8+',
  'hangingPiece',
  'After Qxd7, White plays Qxh8+ Ke7 Qxa8, winning your rook since the king must move to escape check.',
  870,
  '01qfU',
  '["d4h8", "f8e7", "h8a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bqr3/ppppk1pp/1b3n2/nP2p1NP/4P3/2PP4/P4PP1/RNBQK2R b KQ - 0 11',
  'd7d5',
  'd5',
  FALSE,
  'c1a3',
  'Ba3+',
  'trappedPiece',
  'After d5, Ba3+ forces your king to d7, then Nf7 traps your queen since Bxe7 removes its only escape square.',
  1575,
  '01rBE',
  '["c1a3", "e7d7", "g5f7", "d8e7", "a3e7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2b4k/1p4bp/3R2p1/3B4/2p2B2/3r2P1/n5KP/8 b - - 3 29',
  'h7h6',
  'h6',
  FALSE,
  'd6d8',
  'Rd8+',
  'fork',
  'After h6, White plays Rd8+ Kh7 Bg8+ forking your king and rook, winning the rook.',
  1444,
  '01rEy',
  '["d6d8", "h8h7", "d5g8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6B1/p2R4/5p1p/r5k1/4b3/6P1/P5PK/8 b - - 9 44',
  'a5c5',
  'Rc5',
  FALSE,
  'd7g7',
  'Rg7+',
  'deflection',
  'After Rc5, White plays Rg7+ Kf5 Bh7+ Ke6 Bxe4, winning your bishop through a deflection tactic.',
  1381,
  '01rGW',
  '["d7g7", "g5f5", "g8h7", "f5e6", "h7e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/pp1q1p2/2np2pP/2p2b2/2B1PB1b/5P1P/PPP3Q1/R3R1K1 b - - 0 20',
  'f5h3',
  'Bxh3',
  FALSE,
  'g2g6',
  'Qxg6+',
  'pin',
  'After Bxh3, White plays Qxg6+ Kh8 Qg7# because your king gets mated on the back rank.',
  1503,
  '01rH2',
  '["g2g6", "g8h8", "g6g7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/6k1/3p2p1/p2P3p/4P3/3B4/5K2/8 w - - 0 46',
  'f2g3',
  'Kg3',
  FALSE,
  'a5a4',
  'a4',
  'quietMove',
  'After Kg3 a4 Bc2 a3, your bishop gets trapped and Black wins it since it has no escape squares.',
  1309,
  '01rSr',
  '["a5a4", "d3c2", "a4a3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k3r2/pp2b2Q/3p2p1/5nB1/3q4/8/PP3PPP/2R3K1 b - - 1 23',
  'e7g5',
  'Bxg5',
  FALSE,
  'h7c7',
  'Qc7+',
  'sacrifice',
  'Taking the bishop allows Qc7+ Ka8 Qc8+ Rxc8 Rxc8#, where White sacrifices the queen to force checkmate.',
  925,
  '01ref',
  '["h7c7", "b8a8", "c7c8", "f8c8", "c1c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/3Q1ppp/pp6/8/5P2/1Pq5/2PR2PP/7K b - - 1 24',
  'f8c8',
  'Rc8',
  FALSE,
  'd7d8',
  'Qd8+',
  'sacrifice',
  'After Rc8, White plays Qd8+ forcing Rxd8, then Rxd8# delivers checkmate since your king has no escape squares.',
  959,
  '01rfL',
  '["d7d8", "c8d8", "d2d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn1qkbnr/pp2pppb/2p4p/7P/2P1N3/3B1N2/PP2QPP1/R1B1K2R b KQkq - 0 10',
  'b8d7',
  'Nd7',
  FALSE,
  'e4d6',
  'Nd6#',
  'pin',
  'Nd7 blocks your king''s escape square, allowing Nd6# which is checkmate because the bishop on h7 prevents Kg8.',
  1067,
  '01rgi',
  '["e4d6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p5k1/1r1b2bp/6p1/2B1r3/2P3P1/PP4PK/R1BR4 w - - 9 28',
  'c4d3',
  'Bd3',
  FALSE,
  'e4h4',
  'Rh4+',
  'pin',
  'After Bd3 Rh4+ Kg1 Bc5+, your bishop on d3 is pinned to your king and gets captured for free.',
  1478,
  '01ryb',
  '["e4h4", "h2g1", "d6c5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/p4ppk/2q4p/2NpPb2/1P1Q4/2P2P2/P6P/3R3K w - - 11 41',
  'c3c4',
  'c4',
  FALSE,
  'd5c4',
  'dxc4',
  'discoveredAttack',
  'After dxc4 Qxd8 Qxf3+, you lose your queen to a discovered attack when the d5 pawn captures and opens the c6-f3 diagonal.',
  1102,
  '01s5n',
  '["d5c4", "d4d8", "c6f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rr1k/pp4pp/2p1Bn2/2b1pP1q/8/2NP1R2/PPPB2QP/4K3 b - - 6 20',
  'f6d5',
  'Nd5',
  FALSE,
  'f3h3',
  'Rh3',
  'trappedPiece',
  'After Nd5 Rh3, your knight gets trapped because Bf2+ Kxf2 Qxh3 Qxh3 leaves it with no escape squares.',
  1597,
  '01sqg',
  '["f3h3", "c5f2", "e1f2", "h5h3", "g2h3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr2nr/ppp2ppp/2n5/8/2PPP3/4B2q/P1P1BP2/R2Q1RK1 b - - 0 13',
  'd8d6',
  'Rd6',
  FALSE,
  'e2g4',
  'Bg4+',
  'fork',
  'Rd6 walks into Bg4+ forking your king and queen, and after Qxg4+ Qxg4+ you lose your queen.',
  821,
  '01tIS',
  '["e2g4", "h3g4", "d1g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r2n1r1/2q2ppk/2pb1B2/1p2pN1p/4P3/4Q1RP/PP3PP1/R5K1 b - - 1 25',
  'e8f6',
  'Nxf6',
  FALSE,
  'g3g7',
  'Rxg7+',
  'attraction',
  'After Nxf6, White plays Rxg7+ Rxg7 Qh6+ Kg8 Qxg7# - your king gets mated because the knight removed your key defender.',
  1173,
  '01tZ5',
  '["g3g7", "g8g7", "e3h6", "h7g8", "h6g7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/p4pp1/2pB4/6P1/2p3np/P1N5/BPP5/5K2 w - - 0 26',
  'a2c4',
  'Bxc4',
  FALSE,
  'g4e3',
  'Ne3+',
  'fork',
  'After Bxc4, Black plays Ne3+ forking your king and bishop, then after Kf2 Nxc4 wins your bishop.',
  892,
  '01tZS',
  '["g4e3", "f1f2", "e3c4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pp1k4/3P2P1/2P2n2/P1K3N1/7p/8/8 w - - 3 44',
  'c4d5',
  'Kd5',
  FALSE,
  'f5e3',
  'Ne3+',
  'sacrifice',
  'After Kd5 Ne3+, your knight must capture on e3, allowing h2-h1=Q to promote the pawn with check.',
  987,
  '01tbt',
  '["f5e3", "g4e3", "h3h2", "d5d4", "h2h1q"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rr1k/2p3pp/p2P4/1p3p2/1P4n1/1BP1qP1R/P4QP1/R5K1 w - - 0 25',
  'f3g4',
  'fxg4',
  FALSE,
  'e3f2',
  'Qxf2+',
  'discoveredAttack',
  'Taking the knight allows Qxf2+ Kxf2 fxg4+ discovering an attack on your rook, winning it after Kg1 gxh3.',
  1427,
  '01tjv',
  '["e3f2", "g1f2", "f5g4", "f2g1", "g4h3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4R3/1p6/1Pp2k1K/5P2/P4r2/8/8/8 b - - 4 50',
  'f6f5',
  'Kxf5',
  FALSE,
  'e8f8',
  'Rf8+',
  'defensiveMove',
  'After Kxf5, White plays Rf8+ forcing your king to e4, then Rxf4+ wins your rook since it''s undefended.',
  1278,
  '01tnZ',
  '["e8f8", "f5e4", "f8f4", "e4f4", "a4a5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5p1k/3q2pp/1R6/pP6/P1Q3PP/5PK1/3r4 w - - 1 37',
  'b5b7',
  'Rb7',
  FALSE,
  'd6d5',
  'Qd5+',
  'deflection',
  'Rb7 abandons defense of your king, allowing Qd5+ Qf3 Rg1+ Kxg1 Qxf3 where your deflected queen gets captured.',
  1338,
  '01tr2',
  '["d6d5", "c3f3", "d1g1", "g2g1", "d5f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1qr3k1/1r3ppp/p2p4/b2P4/4PpPP/2P5/PP1QN3/K2R3R w - - 0 23',
  'e2f4',
  'Nxf4',
  FALSE,
  'b7b2',
  'Rxb2',
  'pin',
  'After Nxf4, Black plays Rxb2 Qxb2 Bxc3 Qxc3 Rxc3, winning your queen because it''s pinned to your king.',
  1569,
  '01u1v',
  '["b7b2", "d2b2", "a5c3", "b2c3", "c8c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1q2nr1k/5p1p/4NP2/p7/5p1Q/4R3/1PP3PP/1K6 b - - 0 32',
  'f4e3',
  'fxe3',
  FALSE,
  'e6f8',
  'Nxf8',
  'hangingPiece',
  'After fxe3, your knight on f8 hangs undefended to Nxf8, and after Nxf6+ Qxf6+ you''re mated.',
  1217,
  '01uDg',
  '["e6f8", "e8f6", "h4f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'q7/5pkp/1n2pnp1/2p1p3/1p6/1P1PNN1P/2PQ1PP1/6K1 w - - 0 24',
  'f3e5',
  'Nxe5',
  FALSE,
  'a8a1',
  'Qa1+',
  'fork',
  'After Nxe5 Qa1+ Nf1 Qxe5, the queen forks your king and the knight you just moved, winning the knight.',
  1187,
  '01uSL',
  '["a8a1", "e3f1", "a1e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r1k1/1p1r1pp1/p6p/3p2q1/PPnB4/4PQ2/2R2PPP/2R3K1 b - - 0 24',
  'e8e4',
  'Re4',
  FALSE,
  'c2c4',
  'Rxc4',
  'deflection',
  'After Re4, White plays Rxc4 dxc4 Qxe4, using your rook move to deflect it from defending the knight on c4.',
  1438,
  '01upx',
  '["c2c4", "d5c4", "f3e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2r1k/5pp1/p3p1B1/1p1p2p1/3q4/P7/1PQ2PK1/7R b - - 3 28',
  'h8g8',
  'Kg8',
  FALSE,
  'g6h7',
  'Bh7+',
  'discoveredAttack',
  'Kg8 walks into Bh7+ Kh8 Bg8+ Qh4 Rxh4+ gxh4 Qh7# - you get mated because the bishop''s discovered attack exposes your king.',
  1400,
  '01utE',
  '["g6h7", "g8h8", "h7g8", "d4h4", "h1h4", "g5h4", "c2h7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn2r1k1/ppp2ppp/3p4/8/3qP3/4BQP1/P1P4P/R4RK1 b - - 3 17',
  'd4e5',
  'Qe5',
  FALSE,
  'f3f7',
  'Qxf7+',
  'sacrifice',
  'After Qe5, White plays Qxf7+ Kh8 Qf8+ Rxf8 Rxf8#, delivering checkmate because your king gets trapped on h8.',
  991,
  '01vCu',
  '["f3f7", "g8h8", "f7f8", "e8f8", "f1f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/3r1kpp/p1N1qpb1/1pR5/1P2pQ2/7P/1P3PP1/R5K1 b - - 2 33',
  'e6b3',
  'Qb3',
  FALSE,
  'c6e5',
  'Ne5+',
  'pin',
  'After Qb3, White plays Ne5+ forcing your king to g8, then Nxd7 wins your rook on d7.',
  1010,
  '01vGt',
  '["c6e5", "f7g8", "e5d7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/4k3/4n3/8/2P3PP/P2Q4/6K1/r7 w - - 17 55',
  'g4g5',
  'g5',
  FALSE,
  'e6f4',
  'Nf4+',
  'fork',
  'After g5, Black plays Nf4+ forking your king and queen, forcing Kf3 Nxd3 and you lose your queen.',
  877,
  '01vPy',
  '["e6f4", "g2f3", "f4d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/1Pk2p2/4p2p/2K5/5P2/6P1/8 w - - 0 43',
  'g2g3',
  'g3',
  FALSE,
  'f6f5',
  'f5',
  'quietMove',
  'After g3 f5, your king gets cut off and Black''s f-pawn promotes while you''re too slow capturing on b7.',
  1571,
  '01vQy',
  '["f6f5", "b6b7", "c6b7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6r/p1p2pk1/1p1qpbB1/8/3P2R1/2P2P2/PPQ2P1P/2KR4 b - - 0 18',
  'f7g6',
  'fxg6',
  FALSE,
  'c2g6',
  'Qxg6+',
  'deflection',
  'After fxg6 Qxg6+ Kf8 Qxf6+, your king gets mated because the queen controls all escape squares.',
  1114,
  '01vYl',
  '["c2g6", "g7f8", "g6f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r2k1nr/N3pp1p/6p1/8/8/8/PbP2PPP/R1B1K2R w KQk - 0 14',
  'a1b1',
  'Rb1',
  FALSE,
  'b2c3',
  'Bc3+',
  'discoveredAttack',
  'After Rb1 Bc3+ forces your king to e2, then Rxb1 wins your rook through a discovered attack.',
  862,
  '01vlR',
  '["b2c3", "e1e2", "b8b1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6rk/1R3Qp1/6Pp/p6P/8/2PP1p2/K7/3q4 b - - 0 50',
  'd1d3',
  'Qxd3',
  FALSE,
  'f7g8',
  'Qxg8+',
  'attraction',
  'After Qxd3, White plays Qxg8+ Kxg8 Rb8+ Qd8 Rxd8# - your queen gets attracted to d8 where it blocks your escape.',
  1306,
  '01vxK',
  '["f7g8", "h8g8", "b7b8", "d3d8", "b8d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'b5rk/6p1/qNpQR2p/5p2/3P4/5P2/1P4PP/6K1 b - - 1 32',
  'a6b6',
  'Qxb6',
  FALSE,
  'e6h6',
  'Rxh6+',
  'sacrifice',
  'Taking the queen with Qxb6 allows Rxh6+ gxh6 Qxh6# - a rook sacrifice that forces checkmate in two moves.',
  808,
  '01wS5',
  '["e6h6", "g7h6", "d6h6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bqk2r/1pp2pp1/3p1n1p/p1b1p3/2BnP3/P1NPBN1P/1PP2PP1/R2QK2R w KQkq - 2 9',
  'f3d4',
  'Nxd4',
  FALSE,
  'e5d4',
  'exd4',
  'fork',
  'After Nxd4 exd4 Bd2 dxc3, the pawn forks your bishop and knight, winning material.',
  1169,
  '01xK4',
  '["e5d4", "e3d2", "d4c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2b2rk1/3pbppp/3r4/q7/2p5/6P1/PPQ1PPBP/R1B1K2R w KQ - 2 16',
  'c1d2',
  'Bd2',
  FALSE,
  'd6d2',
  'Rxd2',
  'pin',
  'Bd2 hangs your bishop because after Rxd2 Qxd2 Bb4, your queen is pinned and Black wins it with Qxb4+.',
  1351,
  '01xVK',
  '["d6d2", "c2d2", "e7b4", "d2b4", "a5b4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5p2/p3pkp1/1p1b4/1P1R2PP/P3KP2/8/8 w - - 1 48',
  'e3f4',
  'Kf4',
  FALSE,
  'e6e5',
  'e5+',
  'fork',
  'After Kf4 e5+ Ke3 exd4+, the pawn forks your king and rook, winning your rook.',
  888,
  '01xXd',
  '["e6e5", "f4e3", "e5d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qb2k/4b1p1/p3p2p/1p1pn1P1/3n3P/P1N5/1P3P2/RBBQK2R w KQ - 3 23',
  'd1d4',
  'Qxd4',
  FALSE,
  'e5f3',
  'Nf3+',
  'fork',
  'After Qxd4, Black plays Nf3+ forcing your king to f1, then Nxd4 wins your queen with a royal fork.',
  923,
  '01xjo',
  '["e5f3", "e1f1", "f3d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/pp1n1pp1/4p3/3pPnPp/2pP1Q1P/2B2N2/qPPK1P2/3R3R b kq - 5 19',
  'g7g6',
  'g6',
  FALSE,
  'd1a1',
  'Ra1',
  'trappedPiece',
  'After g6, Ra1 traps your queen on a2 because Qxa1 Rxa1 leaves it with no escape squares.',
  1077,
  '01xk5',
  '["d1a1", "a2a1", "h1a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/2R3pp/p7/4Pp2/1P3P2/4P3/1P3P1r/R4K2 w - - 1 28',
  'c7c6',
  'Rc6',
  FALSE,
  'h2h1',
  'Rh1+',
  'skewer',
  'After Rc6 Rh1+ Kg2 Rxa1, you lose your rook because the check forces your king to move, allowing Black to capture it.',
  769,
  '01xzs',
  '["h2h1", "f1g2", "h1a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/ppp2ppp/3p4/4q3/P7/3BP2P/1PPQ1PP1/1R2K2R b K - 1 14',
  'e5d5',
  'Qd5',
  FALSE,
  'd3h7',
  'Bxh7+',
  'discoveredAttack',
  'After Qd5, White plays Bxh7+ Kxh7 Qxd5, using a discovered attack to win your queen when the bishop moves.',
  822,
  '01y4w',
  '["d3h7", "g8h7", "d2d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r2rk1/pp2ppbp/3p2p1/5b2/2PP1B1N/1PnQ4/q3BPPP/2R2RK1 w - - 4 19',
  'h4f5',
  'Nxf5',
  FALSE,
  'c3e2',
  'Nxe2+',
  'fork',
  'After Nxf5, Black plays Nxe2+ forking your king and queen, then Qxe2 Qxe2 wins your queen.',
  948,
  '01yLY',
  '["c3e2", "d3e2", "a2e2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/5p2/4b1p1/2Q1P2p/4KP2/6P1/7P/8 w - - 3 65',
  'c5d4',
  'Qd4',
  FALSE,
  'c8c4',
  'Rc4',
  'pin',
  'After Qd4, your queen gets pinned to your king by Rc4, and when you capture with Qxc4, Bxc4 delivers checkmate.',
  1271,
  '01yds',
  '["c8c4", "d4c4", "e6c4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k5/5p2/p1B2p2/8/2P1N1K1/3p2P1/PP6/5r2 w - - 0 33',
  'c6a4',
  'Ba4',
  FALSE,
  'f6f5',
  'f5+',
  'fork',
  'After Ba4, f5+ forces your king to h3, then fxe4 forks your king and bishop, winning the bishop.',
  1193,
  '01yqP',
  '["f6f5", "g4h3", "f5e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b4r/1p2k3/p1p1Pb1p/2q5/2P2p2/3R4/P3QPPP/3R2K1 b - - 6 23',
  'c8e6',
  'Bxe6',
  FALSE,
  'd3d7',
  'Rd7+',
  'deflection',
  'After Bxe6 Rd7+ forces your king to f8, then Qxe6 Qe7 Rxe7 wins your queen.',
  1452,
  '01yqX',
  '["d3d7", "e7f8", "e2e6", "c5e7", "d7e7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr1b1r/pp1n1pp1/1qp1pnp1/8/2BP1BP1/2N2Q1P/PPP2P2/2K1R2R b - - 1 15',
  'b6d4',
  'Qxd4',
  FALSE,
  'f3c6',
  'Qxc6+',
  'sacrifice',
  'After Qxd4, White plays Qxc6+ bxc6 Ba6# delivering checkmate because your king has no escape squares.',
  1050,
  '01z9G',
  '["f3c6", "b7c6", "c4a6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/2p3p1/p1p4p/4N1b1/8/2P1p3/PP2K2P/8 b - - 1 35',
  'g5f4',
  'Bf4',
  FALSE,
  'e5g6',
  'Ng6+',
  'fork',
  'After Bf4, White plays Ng6+ forking your king and bishop, winning the bishop when you move your king to e8.',
  936,
  '01zIg',
  '["e5g6", "f8e8", "g6f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4k3/B7/2q1p2p/3pPr2/2p2p2/5P1P/2Q3PK/8 b - - 0 37',
  'f5e5',
  'Rxe5',
  FALSE,
  'c2g6',
  'Qg6+',
  'fork',
  'After Rxe5, White plays Qg6+ forcing your king to d7, then Qg7+ drives it to c8, and Qxe5 wins your rook.',
  1578,
  '01zQX',
  '["c2g6", "e8d7", "g6g7", "d7c8", "g7e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/3bnppp/p4n2/1pp5/8/1BNP1N2/PPP2PPP/6K1 w - - 0 19',
  'c3e4',
  'Ne4',
  FALSE,
  'f6e4',
  'Nxe4',
  'trappedPiece',
  'After Nxe4 dxe4 c4 Bxc4 bxc4, your knight gets trapped on e4 with no escape squares.',
  1275,
  '01zU8',
  '["f6e4", "d3e4", "c5c4", "b3c4", "b5c4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4k3/5R2/p1p2K2/r4Ppp/6P1/7P/8/8 w - - 0 51',
  'g4h5',
  'gxh5',
  FALSE,
  'a5f5',
  'Rxf5+',
  'deflection',
  'When you capture on h5, your rook becomes undefended and Black plays Rxf5+ Kxf5 Kxf7, winning your rook.',
  1356,
  '0206q',
  '["a5f5", "f6f5", "e8f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rk1r2/ppp3RR/4P3/8/b1P1p3/P3P3/4KP2/8 b - - 2 36',
  'f8e8',
  'Re8',
  FALSE,
  'g7d7',
  'Rd7+',
  'sacrifice',
  'After Re8, White sacrifices with Rd7+ forcing Bxd7, then Rxd7# is checkmate since your king has no escape squares.',
  1037,
  '020XG',
  '["g7d7", "a4d7", "h7d7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1k2r/pppp1ppp/6n1/3Pp3/1bP1P3/2N1BPP1/PPQ1B1P1/R4KNq b kq - 1 11',
  'd7d6',
  'd6',
  FALSE,
  'c2a4',
  'Qa4+',
  'fork',
  'After d6, White plays Qa4+ forcing your king to move, then Qxb4 wins your bishop since it''s undefended.',
  1007,
  '020Xh',
  '["c2a4", "c8d7", "a4b4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3qr1k1/3b1p2/2p1pPp1/2NpN1Pp/1P1P3n/8/3Q1P2/R5K1 w - - 0 25',
  'e5d7',
  'Nexd7',
  FALSE,
  'h4f3',
  'Nf3+',
  'fork',
  'After Nexd7 Nf3+ Kg2 Nxd2, Black''s knight forks your king and queen, winning your queen.',
  748,
  '020eQ',
  '["h4f3", "g1g2", "f3d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qr1k1/1pp1bpp1/p6p/3n4/2Bn1Q1B/2NP3P/PPP2P2/2KR3R w - - 0 17',
  'c3d5',
  'Nxd5',
  FALSE,
  'd4e2',
  'Ne2+',
  'fork',
  'After Nxd5 Ne2+ Kb1 Nxf4, you lose your queen on f4 to the knight fork attacking both king and queen.',
  1372,
  '0216j',
  '["d4e2", "c1b1", "e2f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/pbp2pbn/1p1pp1p1/n5P1/3BP3/P1NP3Q/BPP2PP1/R3K2R b KQ - 2 14',
  'h7g5',
  'Nxg5',
  FALSE,
  'h3h8',
  'Qh8+',
  'sacrifice',
  'Taking on g5 allows Qh8+ Bxh8 Rxh8# - your bishop must block on h8 and gets mated immediately.',
  1509,
  '021Dc',
  '["h3h8", "g7h8", "h1h8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6Q1/pp4p1/3R3p/7k/2P4n/4P2P/5qPK/8 w - - 6 37',
  'g8g7',
  'Qxg7',
  FALSE,
  'h4f3',
  'Nf3+',
  'pin',
  'After Qxg7, Black plays Nf3+ forcing your king to h1, then Qe1# is checkmate since your queen can''t defend.',
  1272,
  '021GH',
  '["h4f3", "h2h1", "f2e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/pp2bppp/2n5/3Bp3/6b1/2P2N2/P4PPP/R1BQ1RK1 w kq - 1 13',
  'd5f7',
  'Bxf7+',
  FALSE,
  'e8f7',
  'Kxf7',
  'hangingPiece',
  'After Bxf7+ Kxf7 Ng5+ Bxg5, you lose your knight for nothing since it gets captured by the bishop.',
  782,
  '021Lo',
  '["e8f7", "f3g5", "e7g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/bp6/4kNQ1/1b2Pp1p/p2R1P1N/P1q2K2/6PP/7R w - - 5 31',
  'f3f2',
  'Kf2',
  FALSE,
  'a7d4',
  'Bxd4#',
  'hangingPiece',
  'After Kf2, your rook on d4 becomes undefended and Black plays Bxd4# which is checkmate.',
  1491,
  '021U1',
  '["a7d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2kr2p1/5pP1/1p2pP2/pP1NPb2/P7/Q2p2Kr/3R4 w - - 1 42',
  'g2f3',
  'Kf3',
  FALSE,
  'd7d4',
  'Rxd4',
  'hangingPiece',
  'After Kf3, your knight on d4 hangs undefended, so Rxd4 Qf7+ Rd7 wins the knight for free.',
  1544,
  '021Ww',
  '["d7d4", "a2f7", "d4d7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r4r1/p1kq1p2/3pb3/p2Bp2p/2P3np/P1QPP1P1/5P2/1R2R1K1 b - - 4 23',
  'e6d5',
  'Bxd5',
  FALSE,
  'c4d5',
  'cxd5+',
  'discoveredAttack',
  'After cxd5+ Kd8 Rxb8+, you lose your rook on b8 because the discovered check forces your king to move.',
  1229,
  '021YZ',
  '["c4d5", "c7d8", "b1b8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7k/6pp/2R1p3/p4p2/Q2rq3/6P1/3K1P2/3R4 w - - 0 47',
  'a4d4',
  'Qxd4',
  FALSE,
  'e4d4',
  'Qxd4+',
  'hangingPiece',
  'After Qxd4+ Kc1 Qa1+, your king gets mated because it has no escape squares.',
  1498,
  '021aU',
  '["e4d4", "d2c1", "d4a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/2p1k1p1/p2pP3/P2K1PP1/8/8/8 w - - 0 39',
  'd4c5',
  'Kc5',
  FALSE,
  'g6g5',
  'g5',
  'deflection',
  'After Kc5, Black plays g5 fxg5 Kxe5, deflecting your king away from defending the e5 pawn which gets captured.',
  1395,
  '021cc',
  '["g6g5", "f4g5", "e6e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/ppp1qppp/2np4/2b1p3/2P1P1b1/3P1N2/PP2BPPP/R1BQK2R b KQkq - 2 8',
  'c6d4',
  'Nd4',
  FALSE,
  'f3d4',
  'Nxd4',
  'discoveredAttack',
  'After Nd4 Nxd4 Bxd4 Bxg4, you lose your bishop on g4 because the knight exchange removes your defender on d4.',
  1397,
  '022HT',
  '["f3d4", "c5d4", "e2g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/R5p1/5k1p/8/7K/1r5P/6P1/8 w - - 0 38',
  'g2g4',
  'g4',
  FALSE,
  'g7g5',
  'g5+',
  'deflection',
  'After g4, Black plays g5+ forcing your king to h5, then Rxh3# is checkmate because your king has no escape squares.',
  1170,
  '022Lj',
  '["g7g5", "h4h5", "b3h3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnbq1r2/pp2b2k/2p1p2p/3pN3/2PPp1Q1/1P2P1P1/P4PBP/R4RK1 b - - 2 13',
  'f8g8',
  'Rg8',
  FALSE,
  'g2e4',
  'Bxe4+',
  'fork',
  'After Rg8, White plays Bxe4+ dxe4 Qxe4+ forcing your king to h8, then Nf7+ forks your king and rook, winning material.',
  1499,
  '022Py',
  '["g2e4", "d5e4", "g4e4", "h7h8", "e5f7", "h8g7", "f7d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr4/2p2pp1/8/1R2PP1p/6n1/8/4Q1PP/3q2BK w - - 1 28',
  'e2b2',
  'Qb2',
  FALSE,
  'd1g1',
  'Qxg1+',
  'attraction',
  'Moving your queen allows Qxg1+ Kxg1 Rd1#, as the queen sacrifice forces your king onto the back rank for mate.',
  1589,
  '022ib',
  '["d1g1", "h1g1", "d8d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r3/5p2/1Q2k3/3p4/7K/P5PN/7q/8 b - - 11 49',
  'e6e5',
  'Ke5',
  FALSE,
  'b6e3',
  'Qe3+',
  'skewer',
  'After Ke5, White plays Qe3+ forcing your king to d6, then Qxe8 skewers your king to win the rook.',
  1295,
  '022ky',
  '["b6e3", "e5d6", "e3e8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3rk3/R4p2/p6p/1p4pB/8/1b2P3/1P2KPPP/3r3R w - - 8 26',
  'h1d1',
  'Rxd1',
  FALSE,
  'b3d1',
  'Bxd1+',
  'skewer',
  'After Rxd1 Bxd1+ Ke1 Bxh5, you lose your rook on h1 to a skewer since your king blocks its escape.',
  1383,
  '023NL',
  '["b3d1", "e2e1", "d1h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k3r1/ppp2p1p/4nb2/1Q2N3/PP1rPp2/2P5/4K1PP/R7 w - - 1 23',
  'c3d4',
  'cxd4',
  FALSE,
  'e6d4',
  'Nxd4+',
  'fork',
  'After cxd4 Nxd4+ Kf1 Nxb5, the knight forks your king and queen, winning your queen.',
  1166,
  '023UB',
  '["e6d4", "e2f1", "d4b5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7k/p6p/1p6/2b5/1P1pBPq1/3Q4/P6P/7K b - - 2 30',
  'c5d6',
  'Bd6',
  FALSE,
  'd3d4',
  'Qxd4+',
  'defensiveMove',
  'Bd6 hangs your bishop because after Qxd4+ Qg7 Qxd6, you''re forced to block the check and can''t recapture.',
  1174,
  '023eI',
  '["d3d4", "g4g7", "d4d6", "g7a1", "h1g2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/pp5p/2pN2p1/2P1n3/5Pq1/1P5b/P4RB1/Q5K1 b - - 2 24',
  'a8f8',
  'Rf8',
  FALSE,
  'a1e5',
  'Qxe5',
  'hangingPiece',
  'Moving your rook abandons the knight on e5, allowing Qxe5 Bxg2 Rxg2 where you simply lose the knight.',
  1099,
  '023oo',
  '["a1e5", "h3g2", "f2g2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r1k/p1p2qpp/6b1/1P1nP3/8/1Q2P1R1/PB4PP/3R2K1 w - - 2 26',
  'b3d5',
  'Qxd5',
  FALSE,
  'f7f2',
  'Qf2+',
  'fork',
  'Qxd5 allows Qf2+ Kh1 Qf1+ Rxf1 Rxf1# because your queen and king are forked, forcing mate in three moves.',
  1327,
  '023sA',
  '["f7f2", "g1h1", "f2f1", "d1f1", "f8f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3b4/3P1k2/2pB4/1p1b2p1/2pK2B1/2P5/P4P2/8 w - - 2 47',
  'd4e5',
  'Ke5',
  FALSE,
  'd8f6',
  'Bf6+',
  'deflection',
  'Ke5 walks into Bf6+ Kf5 Be6+ Ke4 Bxg4, where the bishop checks force your king away and then capture your undefended bishop.',
  1227,
  '0240A',
  '["d8f6", "e5f5", "d5e6", "f5e4", "e6g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/8/p2k1p2/2pP1P2/2K5/1P6/8 b - - 0 37',
  'd5e4',
  'Ke4',
  FALSE,
  'c3c4',
  'Kxc4',
  'defensiveMove',
  'After Ke4, I capture your undefended pawn with Kxc4, then win your f-pawn with Kxf4, and my passed d-pawn promotes first.',
  1187,
  '0248u',
  '["c3c4", "e4f4", "d4d5", "f4e5", "c4c5", "f5f4", "d5d6", "e5e6", "c5c6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/p3prb1/4Bnp1/3p3P/q1nP1B2/1p2PPN1/PRp4R/K3Q3 w - - 1 26',
  'h5g6',
  'hxg6',
  FALSE,
  'c4b2',
  'Nxb2',
  'sacrifice',
  'After hxg6, Black plays Nxb2 sacrificing the knight, then gxf7+ Kf8 Kxb2 Qxa2+ wins your rook with check.',
  1268,
  '024CA',
  '["c4b2", "g6f7", "g8f8", "a1b2", "a4a2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1q2rk1/2p3p1/pbp2n2/7P/7B/2N2Q1N/PP3P2/R2R2K1 w - - 0 24',
  'g1h2',
  'Kh2',
  FALSE,
  'f6g4',
  'Ng4+',
  'discoveredAttack',
  'After Kh2 Ng4+ Kg2 Rxf3, the knight forks your king and queen, winning your queen when the rook captures it.',
  1074,
  '024qM',
  '["f6g4", "h2g2", "f8f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r1b1r/npp2pp1/5n1p/1N6/8/1P1q1N2/1P2QPPP/R2R2K1 b - - 1 16',
  'd3e2',
  'Qxe2',
  FALSE,
  'd1d8',
  'Rxd8+',
  'attraction',
  'Taking the queen allows Rxd8+ Nc8 Ra8+ Kxa8 Rxc8# - your king gets mated because the rook attracts it forward.',
  1412,
  '024sp',
  '["d1d8", "a7c8", "a1a8", "b8a8", "d8c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5N2/4k3/p1P1pp2/1p6/1P6/P4r2/1PK5/8 b - - 0 37',
  'f3f4',
  'Rf4',
  FALSE,
  'f8g6',
  'Ng6+',
  'fork',
  'After Rf4, White plays Ng6+ forking your king and rook, winning the rook when you move your king to d6.',
  1006,
  '024y2',
  '["f8g6", "e7d6", "g6f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/pp3p2/6pR/6P1/8/P1P1r3/2P5/1KR5 b - - 1 34',
  'e3c3',
  'Rxc3',
  FALSE,
  'c1h1',
  'Rch1',
  'quietMove',
  'After Rxc3, your rook gets trapped by Rch1 Kf8 Rh8+ Ke7 Re1+ Kd7 Rd1+, winning your rook on c3.',
  1405,
  '02551',
  '["c1h1", "g8f8", "h6h8", "f8e7", "h1e1", "e7d7", "e1d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qnr1k/pppb2pp/2n2b1B/3NN3/8/P5QP/1PP1B1P1/R4RK1 b - - 0 18',
  'f6e5',
  'Bxe5',
  FALSE,
  'f1f8',
  'Rxf8#',
  'hangingPiece',
  'Taking the bishop with Bxe5 removes your f8 rook''s defender, allowing White to play Rxf8# for immediate checkmate.',
  1442,
  '0257T',
  '["f1f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/1Q3ppp/8/8/4B3/2q1P3/r3RPPP/4R1K1 w - - 0 24',
  'e2a2',
  'Rxa2',
  FALSE,
  'c3e1',
  'Qxe1#',
  'hangingPiece',
  'After Rxa2, your rook on e1 becomes undefended, allowing Black to play Qxe1# which is checkmate.',
  677,
  '025Et',
  '["c3e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/6pp/pqp1p3/4P3/2K5/2P3P1/PP2Q2P/3R4 w - - 3 28',
  'b2b4',
  'b4',
  FALSE,
  'b6b5',
  'Qb5+',
  'skewer',
  'After b4 Qb5+ forces your king to b3, then Qxe2 skewers your king and queen, losing your queen.',
  995,
  '025y9',
  '["b6b5", "c4b3", "b5e2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r3r1k/ppp2pp1/8/8/1nP5/1P5R/PbBq1PPP/1Q4K1 b - - 1 20',
  'h8g8',
  'Kg8',
  FALSE,
  'c2h7',
  'Bh7+',
  'discoveredAttack',
  'After Kg8, White plays Bh7+ Kh8 Bg8+ Qh6 Rxh6+ gxh6 Qh7# - you get mated because the bishop discovers an attack on your king.',
  1356,
  '0263h',
  '["c2h7", "g8h8", "h7g8", "d2h6", "h3h6", "g7h6", "b1h7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/8/1pR1p1b1/3pk3/P2bP1P1/1P1B1K1P/8 w - - 0 44',
  'h2h4',
  'h4',
  FALSE,
  'd4e3',
  'dxe3+',
  'fork',
  'After h4, Black plays dxe3+ Ke1 exd2+ forking your king and bishop, winning the bishop.',
  1438,
  '02647',
  '["d4e3", "f2e1", "e3d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/2p1r3/1p1p2p1/p2P1bN1/P1P3PQ/4q2P/5R1K/8 b - - 0 40',
  'f5d3',
  'Bd3',
  FALSE,
  'f2f8',
  'Rf8+',
  'attraction',
  'After Bd3, White plays Rf8+ forcing Kxf8, then Qh8# is checkmate because your king has no escape squares.',
  1481,
  '0265C',
  '["f2f8", "g8f8", "h4h8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r4k1/p4p2/8/1Np3p1/R1P3r1/P1K5/2B5/8 b - - 1 41',
  'b8b5',
  'Rxb5',
  FALSE,
  'c4b5',
  'cxb5',
  'hangingPiece',
  'After Rxb5 cxb5 Rxa4 Bxa4, you''ve traded both rooks for just a knight and pawn, losing significant material.',
  1229,
  '0266L',
  '["c4b5", "g4a4", "c2a4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/2p2pp1/3r3p/8/1P1N4/2P3P1/4KPP1/8 b - - 4 37',
  'f8e7',
  'Ke7',
  FALSE,
  'd4f5',
  'Nf5+',
  'fork',
  'After Ke7, White plays Nf5+ forking your king and rook, then captures your rook with Nxd6.',
  756,
  '026P1',
  '["d4f5", "e7e6", "f5d6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rq2k1/4r2p/1p4p1/p2PnpQ1/PPPp4/3B3P/5PP1/R4RK1 w - - 1 27',
  'f1e1',
  'Rfe1',
  FALSE,
  'e5f3',
  'Nf3+',
  'discoveredAttack',
  'After Rfe1, Black plays Nf3+ and when you capture with gxf3, the discovered attack Rxe1+ wins your queen on g5.',
  1281,
  '026RF',
  '["e5f3", "g2f3", "e7e1", "a1e1", "d8g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p4pp1/7p/4k3/1pppP1P1/1P3PP1/P1PK4/8 b - - 0 31',
  'c4c3',
  'c3+',
  FALSE,
  'd2d3',
  'Kd3',
  'defensiveMove',
  'After c3+ Kd3 g5 Kc4, your king gets trapped and White''s king dominates the queenside, winning easily.',
  1470,
  '026YW',
  '["d2d3", "g7g5", "d3c4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pb3k1p/1p3pp1/1N6/4nP2/6P1/P5BP/5K2 b - - 3 28',
  'a7a6',
  'a6',
  FALSE,
  'g2e4',
  'Bxe4',
  'fork',
  'After a6, I play Bxe4 Bxe4 Nd6+ forking your king and bishop, winning the bishop with Nxe4.',
  1392,
  '026Yj',
  '["g2e4", "b7e4", "b5d6", "f7e6", "d6e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1rbr2k1/ppN2ppp/3p4/4n2q/8/1B4Q1/PPP2PPP/3RR1K1 w - - 3 19',
  'e1e5',
  'Rxe5',
  FALSE,
  'h5d1',
  'Qxd1+',
  'hangingPiece',
  'Capturing the knight with your rook leaves your back rank undefended, allowing Qxd1+ Re1 Qxe1# checkmate.',
  821,
  '026wE',
  '["h5d1", "e5e1", "d1e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r1k1/2pb1p1p/3p1qp1/3P4/1pP5/1P1BQP2/6PP/4R1K1 w - - 11 38',
  'e3f2',
  'Qf2',
  FALSE,
  'e8e1',
  'Rxe1+',
  'fork',
  'After Qf2, Black plays Rxe1+ Qxe1 Qd4+ forking your king and queen, winning your queen.',
  1336,
  '0277M',
  '["e8e1", "f2e1", "f6d4", "g1h1", "d4d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2q2r2/1pp2rpk/p1npbn1p/3Np3/4P2N/P2QP1PP/1PP3BK/3R1R2 b - - 6 18',
  'e6d5',
  'Bxd5',
  FALSE,
  'e4d5',
  'exd5+',
  'discoveredAttack',
  'After Bxd5 exd5+ e4 Bxe4+, you lose your bishop because the pawn move creates a discovered check from the queen.',
  1177,
  '027Ar',
  '["e4d5", "e5e4", "g2e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7k/6p1/p1p4p/3q4/3n4/PP1Q2P1/5P1P/4B1K1 w - - 2 35',
  'h2h4',
  'h4',
  FALSE,
  'd4f3',
  'Nf3+',
  'fork',
  'After h4, Black plays Nf3+ forking your king and queen, and after Qxf3 Qxf3 you lose your queen.',
  1049,
  '027fm',
  '["d4f3", "d3f3", "d5f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7r/kpQ2p2/r2R3p/4pb2/2N1q3/8/PP3P1P/K1R5 b - - 3 27',
  'h8c8',
  'Rc8',
  FALSE,
  'd6a6',
  'Rxa6+',
  'attraction',
  'Rc8 allows Rxa6+ Kxa6 Qa5# because you''re forced to capture the rook, walking into checkmate on a5.',
  1322,
  '028B5',
  '["d6a6", "a7a6", "c7a5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2r1/2p2p1k/1pq3p1/p3R2p/2P5/1P2QP2/P5P1/4R1K1 b - - 6 36',
  'f7f6',
  'f6',
  FALSE,
  'e5e7',
  'Re7+',
  'attraction',
  'After f6, Re7+ forces your rook to g7, then Rxg7+ Kxg7 Qe7+ wins your rook on d8.',
  1134,
  '028P6',
  '["e5e7", "g8g7", "e7g7", "h7g7", "e3e7", "g7h6", "e7d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r1k2r/5pp1/p3p2p/7n/Bq3P2/2N2Q1P/1PP3P1/4R1K1 b k - 1 27',
  'e8e7',
  'Ke7',
  FALSE,
  'c3d5',
  'Nd5+',
  'pin',
  'After Ke7, White plays Nd5+ forking your king and queen, forcing Kf8 then Nxb4 wins your queen.',
  1592,
  '0291x',
  '["c3d5", "e7f8", "d5b4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1k1n1/p2p1p2/2p5/q5bQ/4P3/6B1/PPP3P1/RN2KB2 w Qq - 1 13',
  'c2c3',
  'c3',
  FALSE,
  'g5d2',
  'Bd2+',
  'discoveredAttack',
  'After c3, Black plays Bd2+ forcing your knight to capture, then Qxh5 wins your queen through a discovered attack.',
  1188,
  '0296l',
  '["g5d2", "b1d2", "a5h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3q2kr/1p1n2p1/p1p2r2/P1Pp3P/1P1PpQ1R/4P3/4B3/2K4R w - - 1 44',
  'f4g5',
  'Qg5',
  FALSE,
  'f6f1',
  'Rf1+',
  'discoveredAttack',
  'Moving your queen to g5 allows Rf1+ Bxf1 Qxg5, losing your queen to a discovered attack from the rook.',
  936,
  '029gU',
  '["f6f1", "e2f1", "d8g5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/pp1q2bk/3p2p1/2pN3p/2Pn1Q2/3P3P/PP4PN/R5K1 b - - 0 22',
  'g7e5',
  'Be5',
  FALSE,
  'f4e5',
  'Qxe5',
  'fork',
  'Your bishop walks into a free capture with Qxe5, and after dxe5 Nf6+ forks your king and wins the knight on d4.',
  1515,
  '029wQ',
  '["f4e5", "d6e5", "d5f6", "h7h6", "f6d7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/4k3/4p3/p2pP3/2pPb3/2K1P1RB/PP2r3/4N3 w - - 3 54',
  'g3g1',
  'Rg1',
  FALSE,
  'e2e3',
  'Rxe3+',
  'fork',
  'After Rg1 Rxe3+ Kd2 Rxh3, you lose your bishop because the rook forks your king and bishop.',
  1315,
  '02AeY',
  '["e2e3", "c3d2", "e3h3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p4bkp/4r3/2Q5/8/N4qbP/PPP1nP1K/3R1R2 w - - 0 27',
  'f2g3',
  'fxg3',
  FALSE,
  'f3g3',
  'Qxg3+',
  'deflection',
  'After fxg3, Black plays Qxg3+ forcing Kh1, then Qxh3# is checkmate since your king has no escape squares.',
  1006,
  '02BD5',
  '["f3g3", "h2h1", "g3h3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1kr5/pp6/4bq2/4p2p/1P2P1p1/5P2/P2QB1PP/2R3K1 b - - 4 27',
  'g4f3',
  'gxf3',
  FALSE,
  'd2d6',
  'Qd6+',
  'deflection',
  'After gxf3, Qd6+ forces your king to a8, then Rxc8+ deflects your bishop, allowing Qxf6 to win your queen.',
  1368,
  '02BOt',
  '["d2d6", "b8a8", "c1c8", "e6c8", "d6f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/pp3ppp/2bNp3/8/1QB2qn1/8/PP3PPP/R4RK1 b kq - 5 15',
  'e8d7',
  'Kd7',
  FALSE,
  'c4e6',
  'Bxe6+',
  'discoveredAttack',
  'Moving your king allows Bxe6+ fxe6 Qxf4, where the bishop sacrifice wins your queen through a discovered attack.',
  1440,
  '02BTw',
  '["c4e6", "f7e6", "b4f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k5/2p2B2/pp3Q1p/1K2p3/1B2P3/3r1Pr1/P1q5/R2R4 w - - 0 30',
  'b5a6',
  'Kxa6',
  FALSE,
  'c2a4',
  'Qa4+',
  'fork',
  'After Kxa6, Black plays Qa4+ forcing your bishop to a5, then Qxa5# is checkmate because your king has no escape squares.',
  1165,
  '02BZl',
  '["c2a4", "b4a5", "a4a5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/p4pp1/4p1p1/3p4/7Q/1NP1P3/PP1K1Pqn/R4R2 w - - 0 25',
  'h4g3',
  'Qg3',
  FALSE,
  'h2f1',
  'Nxf1+',
  'fork',
  'After Qg3, Black plays Nxf1+ forking your king and rook, then Rxf1 Qxf1 wins your rook.',
  1592,
  '02Bcd',
  '["h2f1", "a1f1", "g2f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/p2R4/6p1/5p2/4bP2/r1K5/P3R3/8 w - - 4 41',
  'c3d4',
  'Kd4',
  FALSE,
  'a3d3',
  'Rd3+',
  'skewer',
  'Kd4 walks into Rd3+, and after you''re forced to play Kc4, Black captures your rook with Rxd7, winning material.',
  1235,
  '02BgN',
  '["a3d3", "d4c4", "d3d7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/1q1n2pp/p2p4/3Pp1B1/2P2p2/3Q3P/P4PP1/5RK1 w - - 0 22',
  'g5e7',
  'Be7',
  FALSE,
  'd7c5',
  'Nc5',
  'discoveredAttack',
  'After Be7, Nc5 attacks your queen while discovering an attack on your bishop, winning the bishop with Qb1 Qxe7.',
  1379,
  '02BpP',
  '["d7c5", "d3b1", "b7e7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnb1k2r/pp1p1ppp/2p2n2/q2Pp1B1/2P5/2P5/P3PPPP/R2QKBNR w KQkq - 1 7',
  'g5f6',
  'Bxf6',
  FALSE,
  'a5c3',
  'Qxc3+',
  'deflection',
  'After Bxf6, Black plays Qxc3+ Qd2 Qxa1+ and you lose your rook because your queen gets deflected from defending a1.',
  1041,
  '02CA5',
  '["a5c3", "d1d2", "c3a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5ppp/p3p3/2r1N3/2P2P2/7P/PR4P1/1b4K1 b - - 1 26',
  'f7f6',
  'f6',
  FALSE,
  'b2b8',
  'Rb8+',
  'fork',
  'After f6, your rook moves to b8+ forcing your rook to c8, then Rxc8# is checkmate.',
  900,
  '02CAR',
  '["b2b8", "c5c8", "b8c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1k2r/1pp2p2/p3pnp1/4n1Bp/8/P1N5/1P2BPPP/R3K2R b KQkq - 3 18',
  'f6d5',
  'Nd5',
  FALSE,
  'c3d5',
  'Nxd5',
  'fork',
  'After Nxd5 exd5 Bf6, your rook is trapped on g8 and your knight on e5 gets forked by the bishop.',
  1539,
  '02CG7',
  '["c3d5", "e6d5", "g5f6", "h8g8", "f6e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5rk/4q2p/1np1Pp2/1p1p1N2/3P4/2P4R/5PPP/q1RQ2K1 b - - 1 35',
  'e7a3',
  'Qea3',
  FALSE,
  'h3h7',
  'Rxh7+',
  'attraction',
  'After Qea3, White plays Rxh7+ Kxh7 Qh5# - your queen move removes the defender of h7, allowing checkmate.',
  1364,
  '02CJx',
  '["h3h7", "h8h7", "d1h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5k2/1p4p1/1R4P1/r1K4P/8/8/8 w - - 11 58',
  'c4d5',
  'Kd5',
  FALSE,
  'a4a5',
  'Ra5',
  'pin',
  'After Kd5, Black plays Ra5 pinning your rook to your king, forcing Rxa5 bxa5 and losing your rook.',
  1124,
  '02CNX',
  '["a4a5", "b5a5", "b6a5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/1b4b1/2p1p2p/pp4pQ/8/P5BP/1Pq3PN/5R1K b - - 0 24',
  'c6c5',
  'c5',
  FALSE,
  'h5f7',
  'Qf7+',
  'fork',
  'After c5, White plays Qf7+ forcing your king to h8, then Qxb7 forks your rook and bishop, winning material.',
  1282,
  '02CQe',
  '["h5f7", "g8h8", "f7b7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/p3b1p1/1p6/7R/2P5/KP4B1/P3rPPP/8 w - - 1 29',
  'a3a4',
  'Ka4',
  FALSE,
  'e2a2',
  'Rxa2+',
  'skewer',
  'Ka4 allows Rxa2+ Kb5 Ra5+ Kc6 Rxh5, where the rook check skewers your king and rook, losing the rook.',
  1452,
  '02CX1',
  '["e2a2", "a4b5", "a2a5", "b5c6", "a5h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/7p/3b4/p5q1/P2Q1p2/1PN4P/1P4P1/5RK1 w - - 2 33',
  'd4d5',
  'Qd5+',
  FALSE,
  'g5d5',
  'Qxd5',
  'discoveredAttack',
  'After Qxd5 Nxd5 Bc5+, your knight is pinned to your king by the discovered bishop attack, losing the knight.',
  1112,
  '02DOR',
  '["g5d5", "c3d5", "d6c5", "g1h2", "d8d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r3r/4kp2/4p1p1/4P3/2Q2P2/4q3/P5PP/2R2RK1 w - - 1 27',
  'g1h1',
  'Kh1',
  FALSE,
  'h8h2',
  'Rxh2+',
  'attraction',
  'Kh1 allows Rxh2+ Kxh2 Rh8# because your king gets dragged to h2 where the rook delivers checkmate.',
  1278,
  '02DgT',
  '["h8h2", "h1h2", "d8h8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/p3ppbp/3p2p1/q5P1/2nPQ3/2N5/Pr2N2P/R1B2K1B w - - 0 20',
  'c1b2',
  'Bxb2',
  FALSE,
  'c4d2',
  'Nd2+',
  'fork',
  'After Bxb2 Nd2+ Kf2 Nxe4+, the knight forks your king and queen, winning your queen.',
  996,
  '02DlC',
  '["c4d2", "f1f2", "d2e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnbq1rk1/p3b1pp/4pP2/1Pp3B1/8/2p2N2/PP3PPP/R2QKB1R b KQ - 0 11',
  'c3b2',
  'cxb2',
  FALSE,
  'f6e7',
  'fxe7',
  'fork',
  'After cxb2, White plays fxe7 which forks your queen and rook, winning the exchange after Qxd1+ Rxd1.',
  1586,
  '02Dnf',
  '["f6e7", "d8d1", "a1d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k5r/1p1Q4/pP1p4/P1pP3p/3qP3/2N3p1/2P5/R2KR3 w - - 3 35',
  'd1c1',
  'Kc1',
  FALSE,
  'd4c3',
  'Qxc3',
  'fork',
  'Kc1 allows Qxc3, and after Qxd6+ Ka8 Rd1, your queen gets forked by Qxa1+, winning material.',
  1432,
  '02E3j',
  '["d4c3", "d7d6", "b8a8", "e1d1", "c3a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1r3R1k/p3p2p/3pN3/P1pPn1Q1/2P1P3/3q2P1/6K1 b - - 0 36',
  'b7f7',
  'Rxf7',
  FALSE,
  'g4g6',
  'Qg6+',
  'fork',
  'After Rxf7, White plays Qg6+ forcing your king to h8, then Nxf7 is checkmate using the knight fork.',
  1417,
  '02E6H',
  '["g4g6", "h7h8", "e5f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5r1k/p1qQp1pp/2p5/2P3P1/5nB1/1P3P1P/2R2K2 b - - 12 32',
  'f3h2',
  'Nxh2+',
  FALSE,
  'g3h2',
  'Bxh2',
  'hangingPiece',
  'After Nxh2+ Bxh2 Qh1+ Bg1, your queen gets trapped on h1 with no escape squares.',
  1258,
  '02EGv',
  '["g3h2", "c6h1", "h2g1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/1p3p1p/2p3p1/3q2PP/3r1P2/pP1bQ3/P7/K1R1R3 b - - 0 33',
  'd3f5',
  'Bf5',
  FALSE,
  'e3e8',
  'Qe8+',
  'sacrifice',
  'Bf5 allows Qe8+ Rxe8 Rxe8+ Kg7 h6#, where White sacrifices the queen to force checkmate with the h-pawn.',
  1113,
  '02EdZ',
  '["e3e8", "d8e8", "e1e8", "g8g7", "h5h6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3rk2r/pp3pp1/4p3/4P2p/q2nQ2P/P3B3/5PP1/R4RK1 w k - 0 20',
  'e4b7',
  'Qxb7',
  FALSE,
  'd4e2',
  'Ne2+',
  'discoveredAttack',
  'After Qxb7 Ne2+ Kh1 Qxh4#, the knight''s discovered attack exposes your king to a deadly checkmate from the queen.',
  1024,
  '02EhR',
  '["d4e2", "g1h1", "a4h4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/4n1k1/4P3/3p2PP/rp1P4/3K4/P3R3/8 w - - 0 47',
  'e2f2',
  'Rf2',
  FALSE,
  'a4a3',
  'Ra3+',
  'skewer',
  'Rf2 allows Ra3+ Kc2 Rxa2+ Kb3 Rxf2, where the skewer on a2 forces your king away and loses the rook.',
  1165,
  '02F4S',
  '["a4a3", "d3c2", "a3a2", "c2b3", "a2f2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/3n2pp/2pkp3/1p2p3/pP2P1P1/1P2KP2/2P1N2P/R7 b - - 0 24',
  'a4b3',
  'axb3',
  FALSE,
  'a1a8',
  'Rxa8',
  'hangingPiece',
  'After axb3, your rook on a8 hangs undefended, so Rxa8 b2 Nc3 wins your rook for nothing.',
  1325,
  '02FOC',
  '["a1a8", "b3b2", "e2c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r3/2p2r1k/3n4/6p1/4pqP1/6N1/2Q2PB1/4R1K1 b - - 6 42',
  'h7g7',
  'Kg7',
  FALSE,
  'g3h5',
  'Nh5+',
  'fork',
  'After Kg7, White plays Nh5+ forking your king and queen, then captures your queen with Nxf4 after you move the king.',
  1222,
  '02FQ8',
  '["g3h5", "g7f8", "h5f4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/1pp3p1/p1nbbn1p/3p1p2/3P4/PQN1PN1P/1PPB1P2/R3KB1R w KQkq - 0 13',
  'b3b7',
  'Qxb7',
  FALSE,
  'c6a5',
  'Na5',
  'trappedPiece',
  'After Qxb7 Na5, your queen gets trapped and lost because Qxa8 is forced, then Qxa8 recaptures.',
  1431,
  '02FSn',
  '["c6a5", "b7a8", "d8a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr2r1/p4p2/1p5p/2p1Pp1P/2Pp1P1Q/3P1q2/PP6/1K1R2R1 w - - 1 28',
  'g1g8',
  'Rxg8',
  FALSE,
  'f3d1',
  'Qxd1#',
  'hangingPiece',
  'After Rxg8, your rook on d1 becomes undefended and Black plays Qxd1# which is checkmate.',
  1191,
  '02FVj',
  '["f3d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/4Qp2/3p2p1/3P2Pp/2nB3P/1N6/qPP5/1K1R1R2 w - - 1 32',
  'b1c1',
  'Kc1',
  FALSE,
  'a2a1',
  'Qa1+',
  'sacrifice',
  'After Kc1, Black plays Qa1+ forcing your knight to capture Nxa1, then Rxa1# is checkmate since your king has no escape.',
  1526,
  '02FYq',
  '["a2a1", "b3a1", "a8a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3rr1k1/5ppp/8/R7/2QP4/P1P2qPP/1P3P2/3R2K1 w - - 1 28',
  'c4d3',
  'Qd3',
  FALSE,
  'e8e1',
  'Re1+',
  'deflection',
  'After Qd3, Black plays Re1+ Rxe1 Qxd3, deflecting your rook from defending and winning your queen.',
  1425,
  '02FdM',
  '["e8e1", "d1e1", "f3d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/pp1bbpp1/3p1n1p/2p5/2B1P2B/2NQ4/PPP2PPP/R4RK1 w - - 2 12',
  'c3d5',
  'Nd5',
  FALSE,
  'f6d5',
  'Nxd5',
  'discoveredAttack',
  'After Nxd5 Bxd5 Bxh4, you lose your bishop on h4 to a discovered attack when the knight moves.',
  1019,
  '02Fi0',
  '["f6d5", "c4d5", "e7h4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/5kp1/1p3p2/p1p2P1p/P1P1KP1P/1P6/8 b - - 4 46',
  'g6g5',
  'g5',
  FALSE,
  'f4g5',
  'fxg5+',
  'attraction',
  'Playing g5 allows fxg5+ Kxg5 f4+ Kg6 Kd4, where White''s king penetrates decisively to attack your queenside pawns.',
  1210,
  '02GOf',
  '["f4g5", "f6g5", "f3f4", "g5g6", "e3d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p5k1/5R2/3PP3/2P2N1p/1P2n3/3r4/7K w - - 0 42',
  'd5d6',
  'd6',
  FALSE,
  'd2d1',
  'Rd1+',
  'fork',
  'After d6 Rd1+ Kh2 Ng4+ Kh3 Nxf6, your knight gets forked and captured, losing material.',
  1325,
  '02GQ5',
  '["d2d1", "h1h2", "e3g4", "h2h3", "g4f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1pr5/3k2p1/3P1p1p/1KR1p2P/P5P1/5P2/8 b - - 0 44',
  'c7c4',
  'Rxc4+',
  FALSE,
  'b4c4',
  'Kxc4',
  'defensiveMove',
  'After Rxc4+ Kxc4 b6 a4, your rook gets captured and White''s passed a-pawn becomes unstoppable.',
  1512,
  '02GU0',
  '["b4c4", "b7b6", "a3a4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r2/8/1p3qkp/2n5/1PP3P1/4Q2P/8/4R1K1 b - - 0 36',
  'c5d7',
  'Nd7',
  FALSE,
  'e3d3',
  'Qd3+',
  'fork',
  'After Nd7, White plays Qd3+ forcing your king to g7, then Qxd7+ forks king and knight, winning the knight.',
  1558,
  '02GVg',
  '["e3d3", "g6g7", "d3d7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/p1p2ppp/1b6/3N4/3n2Q1/2q4P/P5P1/3R1R1K b - - 1 24',
  'c3c6',
  'Qc6',
  FALSE,
  'd5e7',
  'Ne7+',
  'fork',
  'After Qc6, White plays Ne7+ forking your king and queen, forcing Kh8 then Nxc6 wins your queen.',
  1056,
  '02Gk6',
  '["d5e7", "g8h8", "e7c6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r1qkb1r/1p3ppp/4b3/p2pP3/P7/1Q6/1P3PPP/RNB2RK1 w k - 3 15',
  'b1c3',
  'Nc3',
  FALSE,
  'd5d4',
  'd4',
  'defensiveMove',
  'After Nc3 d4 Qb5+ Bd7 Qd3 dxc3, Black''s pawn captures your knight because you moved it into the pawn''s attack path.',
  1190,
  '02GkM',
  '["d5d4", "b3b5", "e6d7", "b5d3", "d4c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rqk1nr/pbp2ppp/1pnb4/1B1p4/8/P3PN2/1P3PPP/RNBQ1RK1 w k - 0 10',
  'd1d5',
  'Qxd5',
  FALSE,
  'd6h2',
  'Bxh2+',
  'discoveredAttack',
  'After Qxd5, Black plays Bxh2+ Nxh2 Qxd5, using a discovered attack to win your queen for just a bishop.',
  1184,
  '02Goa',
  '["d6h2", "f3h2", "d8d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'Q6B/2r1kp2/2Pp4/p6p/P3n1pq/8/1P3PPP/R5K1 w - - 5 28',
  'a1e1',
  'Re1',
  FALSE,
  'h4f2',
  'Qxf2+',
  'fork',
  'Re1 allows Qxf2+ Kh1 Qxe1#, where the black queen forks your king and rook, delivering checkmate.',
  828,
  '02HAo',
  '["h4f2", "g1h1", "f2e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rr1/pk2q2p/2p1p3/4Qn2/1P6/8/P4PPP/2R2RK1 b - - 0 30',
  'g8g2',
  'Rxg2+',
  FALSE,
  'g1g2',
  'Kxg2',
  'defensiveMove',
  'After Rxg2+ Kxg2 Nh4+ Kh1, you''ve sacrificed your rook for just a pawn since the knight check doesn''t lead to mate.',
  1422,
  '02HG7',
  '["g1g2", "f5h4", "g2h1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5Bk1/8/3bq3/2p5/2P2Rp1/1P4P1/5R1K w - - 1 43',
  'f7d5',
  'Bxd5',
  FALSE,
  'e5h5',
  'Qh5+',
  'fork',
  'After Bxd5, Black plays Qh5+ forcing Kg1, then Qh2# is checkmate since your king has no escape squares.',
  1171,
  '02HLs',
  '["e5h5", "h1g1", "h5h2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5qr1/3R1Qbk/p5p1/1p5R/2p4P/P7/1PP3P1/7K b - - 0 38',
  'g6h5',
  'gxh5',
  FALSE,
  'f7h5',
  'Qxh5#',
  'pin',
  'Your king is trapped on h7, so after gxh5 Qxh5# is checkmate because the king has no escape squares.',
  1065,
  '02Hp8',
  '["f7h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/p6p/1p1q2p1/3P1p2/8/3Q2PP/P4P2/4R1K1 b - - 1 28',
  'd6d5',
  'Qxd5',
  FALSE,
  'e1e8',
  'Re8+',
  'deflection',
  'After Qxd5, Re8+ forces Rxe8, then Qxd5+ wins your rook since you must block the check.',
  1069,
  '02IJi',
  '["e1e8", "d8e8", "d3d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2R5/8/3k2p1/5p1p/4b2P/1K4P1/8/8 w - - 1 50',
  'c8g8',
  'Rg8',
  FALSE,
  'e4d5',
  'Bd5+',
  'fork',
  'After Rg8, Black plays Bd5+ forking your king and rook, forcing Kc3 Bxg8 and you lose the rook.',
  759,
  '02IX7',
  '["e4d5", "b3c3", "d5g8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r2k2/p4pp1/4p2p/8/8/2P3P1/qP1Q1P1P/3R1K2 b - - 2 30',
  'f8e7',
  'Ke7',
  FALSE,
  'd2d7',
  'Qd7+',
  'fork',
  'After Ke7, White plays Qd7+ forcing your king to f6, then Qxc8 wins your rook with check.',
  953,
  '02IbZ',
  '["d2d7", "e7f6", "d7c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3rkb1r/pb2pppp/5q2/3N4/8/3Q1P2/PPP3PP/2KR1B1R b k - 0 13',
  'b7d5',
  'Bxd5',
  FALSE,
  'd3b5',
  'Qb5+',
  'attraction',
  'After Bxd5 Qb5+ Bc6 Rxd8+ Kxd8 Qb8+, your bishop gets dragged to c6 where it blocks your king''s escape, allowing checkmate.',
  1589,
  '02Inh',
  '["d3b5", "d5c6", "d1d8", "e8d8", "b5b8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k5/8/8/3N1P1r/4K3/8/1p6/1Rb5 b - - 0 50',
  'c8d7',
  'Kd7',
  FALSE,
  'd5f6',
  'Nf6+',
  'fork',
  'After Kd7, White plays Nf6+ forking your king and rook, winning the rook when you move your king.',
  1013,
  '02IwU',
  '["d5f6", "d7c6", "f6h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/p1p1nNpp/1pb5/8/8/1B3P2/P5PP/3R2K1 b - - 0 20',
  'f8f7',
  'Rxf7',
  FALSE,
  'd1d8',
  'Rd8+',
  'pin',
  'After Rxf7, your king gets mated immediately by Rd8+ Be8 Rxe8# because the bishop blocks but gets captured with checkmate.',
  647,
  '02J2r',
  '["d1d8", "c6e8", "d8e8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3k4/R7/8/1P2K1p1/1r2B3/2p3PP/8/8 w - - 2 45',
  'a7b7',
  'Rb7',
  FALSE,
  'b4e4',
  'Rxe4+',
  'sacrifice',
  'After Rb7 Rxe4+ Kxe4 c2, you lose your bishop and Black''s pawn promotes to a queen.',
  1438,
  '02JVU',
  '["b4e4", "e5e4", "c3c2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/6kp/2pq1pp1/p7/Q2r4/1P5P/P4PP1/2R3K1 w - - 0 32',
  'a4c6',
  'Qxc6',
  FALSE,
  'd4d1',
  'Rd1+',
  'deflection',
  'After Qxc6, Black plays Rd1+ forcing Rxd1, then Qxc6 wins your queen since your rook was deflected from defending it.',
  1505,
  '02JZv',
  '["d4d1", "c1d1", "d6c6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/ppp3p1/3pR3/4b3/6Q1/3q2P1/P4PK1/8 w - - 0 37',
  'g4h5',
  'Qh5',
  FALSE,
  'd3d5',
  'Qd5+',
  'fork',
  'After Qh5, Black plays Qd5+ forcing your king to g1, then Qxe6 forks your king and captures your rook.',
  1401,
  '02Jb3',
  '["d3d5", "g2g1", "d5e6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1r2/ppp2ppk/8/8/8/P2R1P2/1PQ2P1P/2K4R b - - 0 17',
  'd8f6',
  'Qf6',
  FALSE,
  'd3d6',
  'Rd6+',
  'discoveredAttack',
  'After Qf6, White plays Rd6+ forcing your king to move, then Rxg6 captures your queen with check.',
  1097,
  '02JtO',
  '["d3d6", "f6g6", "d6g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r4k1/p2R2pp/1pN1p3/8/8/8/bP3PPP/6K1 b - - 0 26',
  'b8c8',
  'Rc8',
  FALSE,
  'c6e7',
  'Ne7+',
  'fork',
  'Rc8 walks into Ne7+ forking your king and rook, and after Kf8 Nxc8 you lose the rook.',
  929,
  '02Jv8',
  '["c6e7", "g8f8", "e7c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1kr4r/ppq1bp2/2b3pp/3pP3/2B2P2/P7/1B2Q1PP/1RR3K1 w - - 0 22',
  'c4d5',
  'Bxd5',
  FALSE,
  'c7b6',
  'Qb6+',
  'intermezzo',
  'After Bxd5, Black plays Qb6+ forcing your king to h1, then Bxd5 recaptures, winning your bishop for nothing.',
  1372,
  '02KDM',
  '["c7b6", "g1h1", "c6d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/5pk1/5q1n/1QPp4/pP1PpNp1/P3P1P1/5KP1/8 b - - 0 35',
  'h6f5',
  'Nf5',
  FALSE,
  'f4h5',
  'Nh5+',
  'fork',
  'After Nf5, White plays Nh5+ forcing your king to g6, then Nxf6 forks your king and queen.',
  765,
  '02KZc',
  '["f4h5", "g7g6", "h5f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/p1p1rp1p/1p3np1/8/1QBq4/P1N3PP/1P3P2/5K1R b - - 2 23',
  'a8e8',
  'Rae8',
  FALSE,
  'c4f7',
  'Bxf7+',
  'discoveredAttack',
  'After Rae8, White plays Bxf7+ Rxf7 Qxd4, using a discovered attack to win your queen on d4.',
  906,
  '02KdL',
  '["c4f7", "e7f7", "b4d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/Q4pk1/4pq1p/3p2p1/1R6/2P4P/Pr3PP1/4R1K1 w - - 3 26',
  'a7a8',
  'Qxa8',
  FALSE,
  'f6f2',
  'Qxf2+',
  'fork',
  'Taking the rook allows Qxf2+ Kh2 Qxg2#, where the queen forks your king and delivers checkmate.',
  1217,
  '02Kg8',
  '["f6f2", "g1h2", "f2g2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/6p1/8/1r6/4P1B1/5pKP/5P2/4R3 b - - 5 43',
  'b5b3',
  'Rb3',
  FALSE,
  'g4e6',
  'Be6+',
  'fork',
  'After Rb3, Be6+ forks your king and rook, forcing Kh7 and losing the rook to Bxb3.',
  755,
  '02Km7',
  '["g4e6", "g8h7", "e6b3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/4r1pR/3pNPP1/8/1pp1P3/p7/2P5/1K6 b - - 0 38',
  'e7e6',
  'Rxe6',
  FALSE,
  'f6f7',
  'f7+',
  'skewer',
  'After Rxe6 f7+ Kf8 Rh8+ Ke7 Rxa8, you lose your rook because the king and rook get skewered.',
  1477,
  '02KwH',
  '["f6f7", "g8f8", "h7h8", "f8e7", "h8a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/3q1p1p/6p1/3nN3/3Q4/P7/2RK1PPP/3r4 w - - 8 35',
  'd2d1',
  'Kxd1',
  FALSE,
  'd5c3',
  'Nc3+',
  'discoveredAttack',
  'After Kxd1 Nc3+ Rxc3 Qxd4+, the knight fork discovers an attack on your king while also attacking your rook.',
  1303,
  '02LLO',
  '["d5c3", "c2c3", "d7d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/R7/2P4k/3n3p/P5p1/4P1P1/r4PKP/8 w - - 2 39',
  'c6c7',
  'c7',
  FALSE,
  'd5e3',
  'Nxe3+',
  'pin',
  'After c7, your king gets forked by Nxe3+ and then mated by Ra1# when you move to h1.',
  1269,
  '02LST',
  '["d5e3", "g2h1", "a2a1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1p6/2p2k2/p4n1B/P1P4P/1P6/8/5K2 w - - 1 52',
  'h5g4',
  'Bg4',
  FALSE,
  'f5e3',
  'Ne3+',
  'fork',
  'After Bg4, Black plays Ne3+ forking your king and bishop, forcing Ke2 Nxg4 and you lose the bishop.',
  828,
  '02LnU',
  '["f5e3", "f1e2", "e3g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r3/p2k1ppp/bn6/3pr3/8/BP3P2/P2N1KPP/R3R3 w - - 2 22',
  'a3b2',
  'Bb2',
  FALSE,
  'e5e2',
  'Re2+',
  'fork',
  'After Bb2 Re2+ Rxe2 Rxe2+, the rook forks your king and knight, winning the knight.',
  1359,
  '02Lx4',
  '["e5e2", "e1e2", "e8e2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r4k1/p1p3p1/2p5/2Pp4/3P1N1q/3B1Prb/PP1R3Q/1R5K w - - 3 29',
  'f4g2',
  'Ng2',
  FALSE,
  'h3g2',
  'Bxg2+',
  'pin',
  'After Ng2, Black plays Bxg2+ Rxg2 Rh3 and your rook on g2 gets pinned and captured by Rxh2+.',
  1579,
  '02MA3',
  '["h3g2", "d2g2", "g3h3", "d3f5", "h3h2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6kr/pp3R2/7p/3P4/6nb/NQP5/PP4PP/4r1K1 w - - 1 28',
  'f7f1',
  'Rf1',
  FALSE,
  'h4f2',
  'Bf2+',
  'deflection',
  'Rf1 blocks your king''s escape square, allowing Bf2+ Kh1 Rxf1# - a forced checkmate in three moves.',
  1112,
  '02MTH',
  '["h4f2", "g1h1", "e1f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b4k/2qnNpbp/pp3np1/3p2B1/B1pP4/2P5/PP1N1PPP/R3Q1K1 w - - 0 17',
  'e7d5',
  'Nxd5',
  FALSE,
  'f6d5',
  'Nxd5',
  'hangingPiece',
  'After Nxd5, your knight hangs undefended and Black simply captures it with Nxd5, winning your piece for nothing.',
  1486,
  '02McK',
  '["f6d5", "e1e8", "d7f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/q5pp/4Qp2/8/1Ppb4/5PPP/7K/4BB2 b - - 0 39',
  'g8h8',
  'Kh8',
  FALSE,
  'e6c8',
  'Qxc8#',
  'hangingPiece',
  'After Kh8, you leave your rook on c8 completely undefended, allowing Qxc8# which is checkmate.',
  987,
  '02MgK',
  '["e6c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b5/1pp4p/p2p2pk/3Pr3/1PP5/4q1P1/PQ1N2P1/R4R1K w - - 1 23',
  'd2f3',
  'Nf3',
  FALSE,
  'e5h5',
  'Rh5+',
  'pin',
  'After Nf3 Rh5+ Nh4 Qxg3, your knight gets pinned to your king and your g3 pawn falls with checkmate threats.',
  1381,
  '02MlO',
  '["e5h5", "f3h4", "e3g3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/2p1qppp/p3p3/P1bpQ3/6N1/5P2/1P1B1P1P/R4RK1 w - - 3 25',
  'd2g5',
  'Bg5',
  FALSE,
  'f7f6',
  'f6',
  'fork',
  'After Bg5 f6, your bishop gets trapped because Bxf6 gxf6 forks your bishop and queen on the same diagonal.',
  1433,
  '02Mor',
  '["f7f6", "g5f6", "g7f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/R5pp/4N3/5p2/5P2/5RP1/P2r3n/5BK1 w - - 0 32',
  'e6g7',
  'Nxg7',
  FALSE,
  'h2f3',
  'Nxf3+',
  'hangingPiece',
  'After Nxg7, your rook on f3 hangs undefended, allowing Nxf3+ Kh1 Rh2# - a forced checkmate in two moves.',
  975,
  '02Mt2',
  '["h2f3", "g1h1", "d2h2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rnk1/pb2r1pp/1p1q1p2/5P2/2BppN2/7R/PP1Q2PP/4R1K1 b - - 1 24',
  'g8h8',
  'Kh8',
  FALSE,
  'f4g6',
  'Ng6+',
  'pin',
  'After Kh8, White plays Ng6+ forcing Nxg6 fxg6, and your rook on e8 gets pinned to your king.',
  1156,
  '02MwE',
  '["f4g6", "f8g6", "f5g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/bp1N3r/2p1k2p/3n1p2/7B/3B4/P4PPP/1N4K1 b - - 0 26',
  'e6d7',
  'Kxd7',
  FALSE,
  'd3f5',
  'Bxf5+',
  'fork',
  'After Kxd7, White plays Bxf5+ forcing your king to e8, then Bxh7 wins your rook.',
  816,
  '02MxE',
  '["d3f5", "d7e8", "f5h7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/1pp1bp1n/p1n4Q/3qp1P1/8/3P1P1N/PPP1B2P/R3K1R1 b Q - 0 18',
  'd5d6',
  'Qd6',
  FALSE,
  'g5g6',
  'g6',
  'fork',
  'After Qd6, White plays g6 fxg6 Rxg6+ Qxg6 Qxg6+ and your king gets mated because the queen forks king and rook.',
  1330,
  '02N0A',
  '["g5g6", "f7g6", "g1g6", "d6g6", "h6g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4N3/p7/3k1p2/2p1p3/4q3/P7/1P6/K5R1 b - - 3 47',
  'd6d7',
  'Kd7',
  FALSE,
  'e8f6',
  'Nxf6+',
  'fork',
  'After Kd7, White plays Nxf6+ forcing your king to e6, then Nxe4 wins your queen with a knight fork.',
  989,
  '02NG1',
  '["e8f6", "d7e6", "f6e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1k2r/ppp2pp1/4pq1p/3pP3/1bP5/2NBP1P1/PP3PP1/R2QK2R b KQkq - 0 11',
  'f6e5',
  'Qxe5',
  FALSE,
  'd1a4',
  'Qa4+',
  'fork',
  'After Qxe5, White plays Qa4+ forcing your king to move, then Qxb4 wins your bishop since it''s undefended.',
  1122,
  '02NKd',
  '["d1a4", "c8d7", "a4b4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnb1kbnr/pp1pq1pp/2p2p2/4N3/3PP3/8/PPP2PPP/RNBQKB1R w KQkq - 1 5',
  'd1h5',
  'Qh5+',
  FALSE,
  'g7g6',
  'g6',
  'defensiveMove',
  'After g6 Qh4 fxe5, your knight on e5 gets captured and you lose material since the queen had to retreat.',
  1401,
  '02NaQ',
  '["g7g6", "h5h4", "f6e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r2/1pQ3k1/3p3R/1P3pq1/Pn1P4/1r2P1P1/5PK1/8 b - - 1 42',
  'f8f7',
  'Rf7',
  FALSE,
  'h6h7',
  'Rh7+',
  'attraction',
  'Rf7 allows Rh7+ Kxh7 Qxf7+ Qg7 Qxb3, where your rook gets deflected and then your knight on b4 falls.',
  1491,
  '02NfB',
  '["h6h7", "g7h7", "c7f7", "g5g7", "f7b3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2krr3/ppq3pb/2p4p/4p2P/4N1P1/1P2Q3/P1P2P2/1K1R3R b - - 2 24',
  'd8d4',
  'Rd4',
  FALSE,
  'd1d4',
  'Rxd4',
  'discoveredAttack',
  'After Rxd4 exd4 Nd6+ Qxd6 Qxe8+, you lose your rook on d4 and face a deadly discovered attack winning your queen.',
  1464,
  '02NlV',
  '["d1d4", "e5d4", "e4d6", "c7d6", "e3e8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/pppp1ppn/7p/2q1P3/2B2P2/2Q5/P5PP/RN2R2K b - - 2 17',
  'b7b5',
  'b5',
  FALSE,
  'c4f7',
  'Bxf7+',
  'discoveredAttack',
  'After b5, White plays Bxf7+ Rxf7 Qxc5, winning your queen through a discovered attack when the bishop moves.',
  846,
  '02Nzh',
  '["c4f7", "f8f7", "c3c5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r2rk1/5pp1/p5np/b2p4/3P4/Pq1BPN2/1PR2QPP/3R2K1 w - - 6 26',
  'c2c8',
  'Rxc8',
  FALSE,
  'b3d1',
  'Qxd1+',
  'fork',
  'After Rxc8 Qxd1+ Qf1 Qxf1+ Kxf1 Rxc8, you lose your rook because the queen forks your king and rook on d1.',
  1196,
  '02O8w',
  '["b3d1", "f2f1", "d1f1", "g1f1", "f8c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2b2k2/2r5/1p1Np1Np/p4p2/P7/2P5/1P3PPP/6K1 b - - 2 35',
  'f8g7',
  'Kg7',
  FALSE,
  'd6e8',
  'Ne8+',
  'fork',
  'After Ne8+ Kxg6 Nxc7, you lose your rook on c7 because the knight forks your king and rook.',
  874,
  '02ODb',
  '["d6e8", "g7g6", "e8c7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pppk1B1p/5p2/n2P1n2/8/2P5/P1P4B/7K b - - 0 26',
  'a5c4',
  'Nc4',
  FALSE,
  'f7e6',
  'Be6+',
  'fork',
  'After Nc4, White plays Be6+ forking your king and knight, then after Kd8 Bxf5 wins the knight on f5.',
  948,
  '02OU1',
  '["f7e6", "d7d8", "e6f5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/Q5p1/4pk2/p2q4/P1pn4/8/5PPP/R5K1 w - - 2 29',
  'a1d1',
  'Rd1',
  FALSE,
  'd4e2',
  'Ne2+',
  'discoveredAttack',
  'Rd1 allows Ne2+ Kf1 Qxd1# - the knight forks your king and rook with checkmate.',
  1140,
  '02Oc8',
  '["d4e2", "g1f1", "d5d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bq2k1/pp1nbrpp/2p1pn1B/2Pp1pN1/3P4/2N4P/PPQ1PP2/R3KBR1 b Q - 4 12',
  'g7h6',
  'gxh6',
  FALSE,
  'g5e6',
  'Nxe6+',
  'discoveredAttack',
  'After gxh6, White plays Nxe6+ discovering an attack on your queen, then Nxd8 wins your queen after you move the king.',
  1348,
  '02Ojk',
  '["g5e6", "g8h8", "e6d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1q4k1/5pp1/R3p2p/p7/P3Q3/6PP/5P1K/2r5 b - - 0 33',
  'c1c5',
  'Rc5',
  FALSE,
  'a6a8',
  'Ra8',
  'pin',
  'After Rc5, your rook gets pinned by Ra8 because if you capture with Qxa8, then Qxa8+ checkmates you.',
  1004,
  '02OoP',
  '["a6a8", "b8a8", "e4a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2n2r1k/p1q4p/2P2bp1/2Q1N3/3P4/7P/P4PP1/5RK1 b - - 1 24',
  'f6e5',
  'Bxe5',
  FALSE,
  'c5f8',
  'Qxf8#',
  'hangingPiece',
  'After Bxe5, your king has no escape squares and White delivers checkmate immediately with Qxf8#.',
  687,
  '02Or9',
  '["c5f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r2/p4pk1/4q1p1/3p3Q/1P3P2/3P2RP/6PK/8 w - - 4 33',
  'h2g1',
  'Kg1',
  FALSE,
  'e6e1',
  'Qe1+',
  'fork',
  'After Kg1, Black plays Qe1+ forcing Kh2, then Qxg3+ wins your rook since the king must capture on g3.',
  1280,
  '02Ozh',
  '["e6e1", "g1h2", "e1g3", "h2g3", "g6h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/6pp/4k3/1R3n2/1Nn4P/5K2/8 w - - 2 46',
  'h3h4',
  'h4',
  FALSE,
  'f4d3',
  'Nd3+',
  'fork',
  'After h4, Black plays Nd3+ forking your king and rook, forcing Kf3 Nxb4 and losing your rook.',
  1191,
  '02PDC',
  '["f4d3", "f2f3", "d3b4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/1p2npp1/p4bqp/8/P7/4BN1P/1P3PP1/3Q2K1 b - - 0 26',
  'f6b2',
  'Bxb2',
  FALSE,
  'd1d8',
  'Qd8+',
  'defensiveMove',
  'Taking the b2 pawn allows Qd8+ Kh7 Qxe7, winning your knight since your queen gets deflected to b1+ Kh2.',
  1234,
  '02PPX',
  '["d1d8", "g8h7", "d8e7", "g6b1", "g1h2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/ppp3pp/4pn2/3pP3/1b3B2/2NQ3R/PPP1PP2/R3K3 b Qkq - 0 12',
  'f6e4',
  'Ne4',
  FALSE,
  'd3b5',
  'Qb5+',
  'fork',
  'After Ne4, White plays Qb5+ forking your king and bishop, then after Qd7 Qxb4 wins your bishop.',
  1078,
  '02PdH',
  '["d3b5", "d8d7", "b5b4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k3r1/p4prp/8/2p5/8/NPPp1P2/PB1P1K1P/4R3 w - - 6 23',
  'a3c4',
  'Nc4',
  FALSE,
  'g7g2',
  'Rg2+',
  'skewer',
  'After Nc4 Rg2+ Ke3 Re8+ Kxd3 Rxe1, the rook skewers your king and rook, winning your rook.',
  1160,
  '02Ps5',
  '["g7g2", "f2e3", "g8e8", "e3d3", "e8e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'Bn3k2/6p1/n1p1P2p/3p4/pr3p2/R4P1P/5BP1/6K1 b - - 5 39',
  'a6c7',
  'Nc7',
  FALSE,
  'f2c5',
  'Bc5+',
  'fork',
  'After Nc7, White plays Bc5+ forcing your king to g8, then Bxb4 wins your rook.',
  1092,
  '02PuU',
  '["f2c5", "f8g8", "c5b4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4nrk1/5p1p/1q4pQ/p4N2/1p2P3/5K1P/PPr1B3/6R1 b - - 0 33',
  'b6g1',
  'Qxg1',
  FALSE,
  'f5e7',
  'Ne7+',
  'deflection',
  'After Qxg1, Ne7+ forces your king to h8, then Qxf8 is checkmate because your queen can''t defend from g1.',
  1387,
  '02QDV',
  '["f5e7", "g8h8", "h6f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/pp3ppp/4p3/8/1b2B3/4R2Q/PP2nPPP/R1B3K1 w - - 2 16',
  'e3e2',
  'Rxe2',
  FALSE,
  'd8d1',
  'Qd1+',
  'fork',
  'After Rxe2, Black plays Qd1+ forcing Re1, then Qxe1# is checkmate since your rook blocks its own escape.',
  681,
  '02QHx',
  '["d8d1", "e2e1", "d1e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4k3/4bppp/pp6/4P3/P2PP3/6P1/5K1P/2B5 w - - 3 28',
  'f2e3',
  'Ke3',
  FALSE,
  'e7g5',
  'Bg5+',
  'skewer',
  'After Ke3, Black plays Bg5+ forcing your king to move, then Bxc1 wins your bishop via skewer.',
  874,
  '02QUU',
  '["e7g5", "e3e2", "g5c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/p5p1/6p1/b2r1p2/P4P2/1R1BP3/4K3/1R6 b - - 1 36',
  'c8d8',
  'Rcd8',
  FALSE,
  'd3c4',
  'Bc4',
  'pin',
  'After Rcd8, Bc4 pins your d5 rook to your king, and when you play Kf8, Bxd5 wins the rook.',
  1104,
  '02QrB',
  '["d3c4", "g8f8", "c4d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/Q4ppp/3p4/1N2p1b1/4P3/5q1P/PPP2P2/1K1R3R w - - 0 20',
  'd1d6',
  'Rxd6',
  FALSE,
  'f3h1',
  'Qxh1+',
  'hangingPiece',
  'After Rxd6, Black plays Qxh1+ Rd1 Qxd1# - your rook blocks the back rank but gets captured with checkmate.',
  947,
  '02R1e',
  '["f3h1", "d6d1", "h1d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/p7/1p6/8/P4pk1/2N2Np1/1P4P1/5K2 b - - 9 41',
  'd8d3',
  'Rd3',
  FALSE,
  'f3e5',
  'Ne5+',
  'fork',
  'After Rd3, White plays Ne5+ forking your king and rook, winning the rook with Nxd3.',
  859,
  '02R8D',
  '["f3e5", "g4f5", "e5d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1r3k1/p4ppp/8/4P3/3PQnq1/5N2/P4PPP/R4RK1 w - - 5 22',
  'g2g3',
  'g3',
  FALSE,
  'f4h3',
  'Nh3+',
  'discoveredAttack',
  'After g3, Black plays Nh3+ Kg2 Qxe4, using a discovered attack to win your queen.',
  1241,
  '02RSU',
  '["f4h3", "g1g2", "g4e4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/2R5/p2r3p/3p1bp1/3P4/1P3P2/P5PP/4R1K1 b - - 0 25',
  'f8c8',
  'Rc8',
  FALSE,
  'c7c8',
  'Rxc8+',
  'fork',
  'After Rc8 Rxc8+ Bxc8 Re8+ forces your king to move, then Rxc8 wins your bishop since it''s undefended.',
  978,
  '02Rqq',
  '["c7c8", "f5c8", "e1e8", "g8g7", "e8c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r3/7k/6pp/2P2b2/1p1Q4/1P3p1P/P5P1/4rBK1 w - - 0 37',
  'g2f3',
  'gxf3',
  FALSE,
  'f5h3',
  'Bxh3',
  'pin',
  'After gxf3, Black plays Bxh3+ Kh2 Bxf1, winning your bishop since it''s pinned and cannot move.',
  1477,
  '02SNn',
  '["f5h3", "g1h2", "h3f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/pp1p1ppp/1b3q2/3N4/1P2P3/P4P2/6PP/R2QKB1R b KQ - 1 15',
  'f6g6',
  'Qg6',
  FALSE,
  'd5e7',
  'Ne7+',
  'fork',
  'Qg6 allows Ne7+ forking your king and queen, then after Kh8, Nxg6+ wins your queen completely.',
  790,
  '02SY5',
  '["d5e7", "g8h8", "e7g6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r2rk1/pb1nqpp1/1p5p/3p1B2/3Pn3/2N2N2/PPQ2PPP/2R2RK1 w - - 0 16',
  'c3d5',
  'Nxd5',
  FALSE,
  'b7d5',
  'Bxd5',
  'defensiveMove',
  'After Nxd5 Bxd5 Qxc8 Rxc8 Rxc8+ Nf8, you lose your queen for only a rook and bishop.',
  1563,
  '02Smp',
  '["b7d5", "c2c8", "f8c8", "c1c8", "d7f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k1nr/pp1qppbp/2p3p1/4B3/3P4/2N2Q2/PPP3PP/R3R1K1 b kq - 4 14',
  'g8f6',
  'Nf6',
  FALSE,
  'e5f6',
  'Bxf6',
  'pin',
  'After Nf6, your knight gets captured by Bxf6, then Bxf6 Qxf6 wins your bishop since it''s pinned to your king.',
  1160,
  '02T47',
  '["e5f6", "g7f6", "f3f6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2k5/1b1p1p2/p1PQ1P2/1p1PP3/1P5q/6R1/5R1K w - - 8 39',
  'g2h2',
  'Rh2',
  FALSE,
  'h3f1',
  'Qxf1#',
  'hangingPiece',
  'Rh2 hangs your rook on f1 to the black queen, allowing the immediate checkmate Qxf1#.',
  711,
  '02T7b',
  '["h3f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p5p1/4p2p/3p1k2/1n3P2/1B3KP1/P6P/8 b - - 4 42',
  'b4d3',
  'Nd3',
  FALSE,
  'b3c2',
  'Bc2',
  'pin',
  'After Nd3, Bc2 pins your knight to your king on f5, and you lose the knight to Bxd3.',
  1367,
  '02TFJ',
  '["b3c2", "f5f6", "c2d3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3rrR1k/8/p4P1p/1p2BB1b/1P3P2/2PP4/p1NK4/8 b - - 1 36',
  'e8f8',
  'Rxf8',
  FALSE,
  'f6f7',
  'f7#',
  'discoveredAttack',
  'Taking the rook with Rxf8 allows f7# because your king has no escape squares after the pawn advances.',
  815,
  '02THe',
  '["f6f7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/5p2/1p5p/2k1Kp2/P5P1/7P/8 w - - 0 36',
  'g3f4',
  'gxf4',
  FALSE,
  'c4b3',
  'Kb3',
  'quietMove',
  'After gxf4, Black plays Kb3 attacking your a3 pawn, and your king can''t defend it while stopping Black''s dangerous b-pawn from promoting.',
  1190,
  '02TLp',
  '["c4b3", "e4f5", "b3a3", "f5f6", "b5b4", "f6e7", "b4b3", "f4f5", "b3b2", "f5f6", "b2b1q"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/4q1bp/b1p2ppn/p3p3/Pp2P2B/1P3N2/NPQ2PPP/R4RK1 b kq - 2 17',
  'a6f1',
  'Bxf1',
  FALSE,
  'c2c6',
  'Qxc6+',
  'fork',
  'After Bxf1, White plays Qxc6+ Qd7 Qxa8+ and your rook on a8 gets forked and captured.',
  1104,
  '02TNi',
  '["c2c6", "e7d7", "c6a8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5pp1/7p/2N5/2R1N3/5nPK/5P1P/6r1 w - - 9 39',
  'h3g4',
  'Kg4',
  FALSE,
  'f3e5',
  'Ne5+',
  'fork',
  'After Kg4, Black plays Ne5+ forking your king and rook, then Kf4 Nxc4 wins your rook.',
  1139,
  '02TQx',
  '["f3e5", "g4f4", "e5c4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/p4ppp/3r1n2/2b3B1/Q7/6P1/PPB1qP1P/R4RK1 w - - 7 24',
  'a1e1',
  'Rae1',
  FALSE,
  'c5f2',
  'Bxf2+',
  'deflection',
  'Rae1 allows Bxf2+ Rxf2 Qxe1+ where the bishop deflects your rook, letting Black''s queen capture your rook with check.',
  1124,
  '02U27',
  '["c5f2", "f1f2", "e2e1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1p1b3k/p3p3/3pP1Bp/1P1n2r1/P7/3R2BK/6R1 w - - 0 33',
  'g2h3',
  'Bh3',
  FALSE,
  'd4f3',
  'Nf3+',
  'fork',
  'After Bh3, Black plays Nf3+ forking your king and rook, then Kh1 Rxg1# is checkmate.',
  1228,
  '02U6g',
  '["d4f3", "h2h1", "g4g1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b3k1/pp3rpp/8/2ppp1B1/3n3P/P1qB2Q1/2P2PP1/1R1K3R b - - 1 18',
  'c5c4',
  'c4',
  FALSE,
  'd3h7',
  'Bxh7+',
  'discoveredAttack',
  'After c4, Bxh7+ Kxh7 Qxc3 wins your queen through a discovered attack when the bishop moves.',
  1179,
  '02UFP',
  '["d3h7", "g8h7", "g3c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7Q/2r1kbR1/p2p4/1p6/3BP3/5P2/PPPq4/1K6 w - - 6 36',
  'g7g1',
  'Rg1',
  FALSE,
  'd2c2',
  'Qxc2+',
  'sacrifice',
  'After Rg1, your opponent sacrifices the queen with Qxc2+ Ka1 Qc1+ Rxc1 Rxc1#, delivering checkmate through a back-rank attack.',
  961,
  '02Ub5',
  '["d2c2", "b1a1", "c2c1", "g1c1", "c7c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r2nk1/pb4pp/1p2p3/3pP1q1/3P4/1P3QP1/P2N2B1/5RK1 b - - 1 23',
  'b7a6',
  'Ba6',
  FALSE,
  'f3f7',
  'Qf7+',
  'deflection',
  'Ba6 removes the bishop defending f8, allowing Qf7+ Kh8 Qxf8+ Rxf8 Rxf8# - you get checkmated in four moves.',
  1223,
  '02Ub7',
  '["f3f7", "g8h8", "f7f8", "c8f8", "f1f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1p5p/p1p2kp1/2q2p2/1PPp4/4rPP1/P6P/2RQ1K2 b - - 0 31',
  'c5b4',
  'Qxb4',
  FALSE,
  'd1d4',
  'Qxd4+',
  'fork',
  'After Qxb4, White plays Qxd4+ forking your king and rook, winning the rook with Qxe3 after Kf7.',
  845,
  '02Ulp',
  '["d1d4", "f6f7", "d4e3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/p2q1pbp/1p4p1/3BPn2/8/1P5P/PB1Q2PK/3R4 b - - 0 29',
  'd7c7',
  'Qc7',
  FALSE,
  'd5f7',
  'Bxf7+',
  'discoveredAttack',
  'After Qc7, White plays Bxf7+ Kxf7 Qxd8, winning your rook through a discovered attack from the bishop on b2.',
  1580,
  '02VKl',
  '["d5f7", "g8f7", "d2d8", "g7e5", "b2e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r6/1p1k3p/pR4n1/2p5/6P1/2B4P/P4K2/8 b - - 2 35',
  'd7c7',
  'Kc7',
  FALSE,
  'b6g6',
  'Rxg6',
  'sacrifice',
  'After Kc7, White sacrifices the rook with Rxg6 hxg6 Be5+ Kd7 Bxb8, winning your rook for just a knight.',
  1576,
  '02VMR',
  '["b6g6", "h7g6", "c3e5", "c7d7", "e5b8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rqr5/5ppk/p3p2p/8/4N2P/2n1BB2/PP3PP1/R3K2R w KQ - 0 21',
  'e4c3',
  'Nxc3',
  FALSE,
  'b8b2',
  'Qxb2',
  'fork',
  'After Nxc3, Black plays Qxb2 threatening both your king and rook, forcing O-O Qxc3 where you lose your knight.',
  1069,
  '02Vgp',
  '["b8b2", "e1g1", "b2c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2r1bk1/1b5p/pq3Pp1/1p2N1P1/4P2Q/1PPp3P/6K1/R4R2 b - - 0 30',
  'b6e3',
  'Qe3',
  FALSE,
  'f6f7',
  'f7+',
  'pin',
  'Qe3 allows f7+ Kh8 Nxg6+ Kg7 Qh6# because your king gets mated after the pawn sacrifice opens deadly attacking lines.',
  1241,
  '02Vx1',
  '["f6f7", "g8h8", "e5g6", "h8g7", "h4h6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r2r1k1/1p3ppp/p4q2/2p1P3/2Q5/2P2R1P/PP4P1/5RK1 b - - 0 23',
  'f6e5',
  'Qxe5',
  FALSE,
  'c4f7',
  'Qxf7+',
  'sacrifice',
  'After Qxe5, White plays Qxf7+ Kh8 Qf8+ Rxf8 Rxf8+ Rxf8 Rxf8# - your queen capture allows a forcing queen sacrifice leading to checkmate.',
  1282,
  '02W3t',
  '["c4f7", "g8h8", "f7f8", "e8f8", "f3f8", "b8f8", "f1f8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/p4p1p/1p4p1/3p4/3P1PP1/4K2P/PP2R3/2r5 b - - 5 29',
  'f8e7',
  'Ke7',
  FALSE,
  'e3d2',
  'Kd2+',
  'discoveredAttack',
  'After Ke7, Black plays Kd2+ creating a discovered attack that wins your rook with Kd6 Kxc1.',
  1177,
  '02W4B',
  '["e3d2", "e7d6", "d2c1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7R/8/8/p7/PpK4p/1P6/5bk1/8 w - - 0 78',
  'h8h4',
  'Rxh4',
  FALSE,
  'f2h4',
  'Bxh4',
  'defensiveMove',
  'After Rxh4 Bxh4 Kb5 Bd8, the bishop escapes and you''ve traded your active rook for just a pawn.',
  1326,
  '02W8D',
  '["f2h4", "c4b5", "h4d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4r2/p2bRp1k/1pp2qpp/3p1p2/3P4/1NQ5/PPP2PPP/4R1K1 b - - 3 20',
  'd7e6',
  'Be6',
  FALSE,
  'e1e6',
  'R1xe6',
  'pin',
  'After Be6, White plays R1xe6 Qxe6 Rxe6, winning your queen since it''s pinned to your king on h7.',
  1394,
  '02WN6',
  '["e1e6", "f6e6", "e7e6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/p4pbp/1p4p1/3N4/8/7P/PP4P1/4R2K b - - 0 31',
  'g7b2',
  'Bxb2',
  FALSE,
  'd5e7',
  'Ne7+',
  'fork',
  'After Bxb2, Ne7+ forks your king and rook, forcing Kg7 Nxc8 where you lose the rook.',
  1155,
  '02WdN',
  '["d5e7", "g8g7", "e7c8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r1k/2r3p1/pp1N3p/2p4n/5p2/1B3P1P/PPP4B/R5K1 w - - 2 28',
  'd6e4',
  'Ne4',
  FALSE,
  'c5c4',
  'c4',
  'trappedPiece',
  'After Ne4, Black plays c4 trapping your bishop on b3, then Ba4 b5 Bxb5 axb5 wins the piece.',
  1497,
  '02Wga',
  '["c5c4", "b3a4", "b6b5", "a4b5", "a6b5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/1p3pbp/p1npbnp1/3Np3/4P3/2NB4/PPP2PPP/R1BQK2R b KQkq - 3 11',
  'f6d5',
  'Nxd5',
  FALSE,
  'e4d5',
  'exd5',
  'defensiveMove',
  'After exd5 Bxd5 Nxd5 Qa5+, your knight on d5 gets forked by the queen and you lose it.',
  1528,
  '02WmY',
  '["e4d5", "e6d5", "c3d5", "d8a5", "d5c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1r1k1/pppn1ppp/8/8/3qNPQ1/6P1/P5BP/R3RK2 b - - 3 18',
  'd7b6',
  'Nb6',
  FALSE,
  'e4f6',
  'Nf6+',
  'discoveredAttack',
  'After Nb6, White plays Nf6+ Kh8 Rxe8# - you''re moving the knight away from defending against this deadly checkmate pattern.',
  1307,
  '02Wym',
  '["e4f6", "g8h8", "e1e8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b4r/ppp1kBpp/2p5/2b4Q/4P2q/2P4P/PP1P1nP1/RNB2RK1 b - - 2 10',
  'f2e4',
  'Nxe4+',
  FALSE,
  'd2d4',
  'd4',
  'defensiveMove',
  'After Nxe4+ d4, your queen on h4 gets trapped and captured by Qxh5 Bxh5, losing your queen for just a knight.',
  1533,
  '02X2y',
  '["d2d4", "h4h5", "f7h5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/5ppp/rn6/2Q3P1/1p5P/qP6/P3R3/1K1R4 b - - 2 27',
  'a3a5',
  'Qa5',
  FALSE,
  'c5f8',
  'Qxf8+',
  'attraction',
  'Your queen move allows Qxf8+ Kxf8 Rd8# because the queen was defending against this back-rank mate threat.',
  1052,
  '02X70',
  '["c5f8", "g8f8", "d1d8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn2k2r/ppp2ppp/2q1bp2/1B1p4/1b1P4/1PN1PN2/P1PQ1PPP/R3K2R b KQkq - 4 9',
  'b4c3',
  'Bxc3',
  FALSE,
  'b5c6',
  'Bxc6+',
  'intermezzo',
  'After Bxc3, White plays the in-between move Bxc6+ forcing Nxc6, then Qxc3 wins your bishop since it''s undefended.',
  926,
  '02X7P',
  '["b5c6", "b8c6", "d2c3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1rnk1/2q4p/2p2Qp1/p1b5/1pP1p3/1P2PBP1/PB3P1P/3R1RK1 b - - 1 20',
  'e8e6',
  'Re6',
  FALSE,
  'f6h8',
  'Qh8+',
  'skewer',
  'After Re6, White plays Qh8+ Kf7 Qg7+ Ke8 Qxc7, using a skewer to win your queen on c7.',
  1351,
  '02XNl',
  '["f6h8", "g8f7", "h8g7", "f7e8", "g7c7"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/8/p4qp1/2p1N3/Pp1nP3/1P1P4/1KPQ1P1r/5R2 w - - 1 33',
  'e5c4',
  'Nc4',
  FALSE,
  'd4f3',
  'Nf3+',
  'discoveredAttack',
  'Your knight on c4 blocks the queen''s defense of d2, allowing Nf3+ followed by Nxd2 to win your queen.',
  1551,
  '02Xg7',
  '["d4f3", "e4e5", "f3d2", "e5f6", "d2f1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr3r/1pp2p2/2qp2p1/1N6/PP6/8/2P2QnP/R5K1 b - - 2 23',
  'h8h2',
  'Rxh2',
  FALSE,
  'b5a7',
  'Na7+',
  'fork',
  'After Rxh2, Na7+ forces your king to b8, then Nxc6+ forks king and rook, winning your rook.',
  1535,
  '02XhI',
  '["b5a7", "c8b8", "a7c6", "b7c6", "g1h2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/pp2bppp/2b1pn2/4N3/3PN3/3B4/PP3PPP/R2QR1K1 b - - 3 13',
  'd8d4',
  'Qxd4',
  FALSE,
  'e4f6',
  'Nxf6+',
  'discoveredAttack',
  'After Qxd4, White plays Nxf6+ Bxf6 Bxh7+ Kxh7 Qxd4, winning your queen through a discovered attack on the d4 square.',
  1318,
  '02XyH',
  '["e4f6", "e7f6", "d3h7", "g8h7", "d1d4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2p3pk/pq1nR2p/6pP/P2P2P1/rp2R3/2PQ1P2/1K6 w - - 0 37',
  'e3b3',
  'Rxb3',
  FALSE,
  'a3b3',
  'Rxb3+',
  'fork',
  'You walked into a discovered check where after Rxb3+ cxb3 Qxb3+ Kc1 Qxe6, Black''s queen forks your king and rook.',
  1315,
  '02YQP',
  '["a3b3", "c2b3", "b6b3", "b1c1", "b3e6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k5b/pp2n1q1/n1pN4/4Pb2/5B2/1BN2Q2/PPP3P1/3rK3 w - - 0 21',
  'e1d1',
  'Kxd1',
  FALSE,
  'f5g4',
  'Bg4',
  'pin',
  'After Kxd1 Bg4 pins your queen to your king, forcing Kc1 Bxf3 and you lose the queen.',
  1367,
  '02YTz',
  '["f5g4", "d1c1", "g4f3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/1p4bp/prn3p1/5p2/4p3/P3P1NP/4B1P1/2R3K1 b - - 1 27',
  'b6b3',
  'Rb3',
  FALSE,
  'e2c4',
  'Bc4+',
  'fork',
  'Rb3 allows Bc4+ Kh8 Bxb3, where the bishop forks your king and rook, winning the rook.',
  1004,
  '02YaB',
  '["e2c4", "g8h8", "c4b3"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r5/1p4pp/p3p1k1/n1N5/P7/4P3/1P2K1PP/2R5 w - - 7 26',
  'e2d2',
  'Kd2',
  FALSE,
  'c8c5',
  'Rxc5',
  'attraction',
  'After Kd2, Black plays Rxc5 Rxc5 Nb3+ forcing your king to c3, then Nxc5 wins your rook.',
  1431,
  '02Yfe',
  '["c8c5", "c1c5", "a5b3", "d2c3", "b3c5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r2rk1/p2q1pbn/bp1p4/2pPp1PQ/2P1P2p/N6P/PP2BP2/R3R1K1 b - - 2 25',
  'd7h3',
  'Qxh3',
  FALSE,
  'e2g4',
  'Bg4',
  'fork',
  'After Qxh3, White plays Bg4 forking your queen and king, forcing Qxg4+ Qxg4 where you lose your queen.',
  1559,
  '02YmM',
  '["e2g4", "h3g4", "h5g4"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6Q1/p7/8/1p6/1P3P2/P2kqK2/8/8 w - - 1 58',
  'f3g4',
  'Kg4',
  FALSE,
  'e3g1',
  'Qg1+',
  'skewer',
  'After Kg4, Black plays Qg1+ forcing your king to f5, then Qxg8 skewers your king to capture your queen.',
  992,
  '02Z4F',
  '["e3g1", "g4f5", "g1g8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr4/1bp1n1pp/pp4q1/3Pn3/4P3/2NB4/PP1Q1PPP/2R1R1K1 w - - 2 18',
  'f2f4',
  'f4',
  FALSE,
  'e5f3',
  'Nf3+',
  'pin',
  'After f4, Black plays Nf3+ forcing your king to h1, then Nxd2 wins your queen due to the fork.',
  1047,
  '02ZJA',
  '["e5f3", "g1h1", "f3d2"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4b1r/p1k1p1p1/2p5/2p1P2p/1q1nQB2/3P4/P5PP/R4RK1 b - - 1 21',
  'd4c2',
  'Nc2',
  FALSE,
  'e5e6',
  'e6+',
  'defensiveMove',
  'After Nc2, White plays e6+ forcing your king to d8, then Qxc6 captures your pawn with check, winning material.',
  1564,
  '02ZSx',
  '["e5e6", "c7d8", "e4c6", "b4d4", "g1h1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1k2r/pp1pnppp/4p1q1/4P3/2P5/P1Q5/1P3PPP/R1B1KB1R w KQkq - 1 11',
  'g2g3',
  'g3',
  FALSE,
  'g6e4',
  'Qe4+',
  'fork',
  'After g3, Black plays Qe4+ forking your king and rook, winning your rook on h1 after Be3 Qxh1.',
  950,
  '02Zkt',
  '["g6e4", "c1e3", "e4h1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3rk1nr/p1p2ppp/2p5/4p3/4P1b1/2P2N2/PPP3PP/R1B1K2R w KQk - 0 10',
  'f3e5',
  'Nxe5',
  FALSE,
  'd8d1',
  'Rd1+',
  'skewer',
  'After Nxe5 Rd1+ Kf2 Rxh1, you lose your rook because the skewer forces your king to move first.',
  790,
  '02a0j',
  '["d8d1", "e1f2", "d1h1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1R2b3/4P3/R7/3p1p1k/p2P1P2/r1K5/8/8 w - - 4 56',
  'c3b4',
  'Kb4',
  FALSE,
  'a3b3',
  'Rb3+',
  'skewer',
  'After Kb4, Black plays Rb3+ forcing your king to c5, then Rxb8 wins your rook via skewer.',
  1120,
  '02a3l',
  '["a3b3", "b4c5", "b3b8"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7k/1p1rp1bp/pB4p1/4rp2/P7/2P1Q2P/1P3PP1/4R1K1 w - - 0 34',
  'e3f4',
  'Qf4',
  FALSE,
  'e5e1',
  'Rxe1+',
  'hangingPiece',
  'After Qf4, Black plays Rxe1+ Kh2 Be5 and your queen is trapped, forcing Qxe5+ Rxe5 losing your queen for minor pieces.',
  1118,
  '02a9L',
  '["e5e1", "g1h2", "g7e5", "f4e5", "e1e5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3R1rk1/1b3pp1/4pb1p/p1r5/Ppp2B2/1Q2PN2/1P3PPP/R5K1 b - - 0 23',
  'c4b3',
  'cxb3',
  FALSE,
  'd8f8',
  'Rxf8+',
  'attraction',
  'After cxb3, Rxf8+ Kxf8 Bd6+ Be7 Bxc5 wins your rook because the bishop check forces your rook to block defensively.',
  1345,
  '02aU0',
  '["d8f8", "g8f8", "f4d6", "f6e7", "d6c5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/5ppp/p1q1p3/1p1r4/2pP2Q1/P1P4P/1P3PP1/1R2R1K1 w - - 4 23',
  'e1e4',
  'Re4',
  FALSE,
  'f7f5',
  'f5',
  'fork',
  'After Re4, Black plays f5 forking your queen and rook, then Rxe6 Qxe6 loses your rook.',
  1502,
  '02avF',
  '["f7f5", "e4e6", "c6e6"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/ppp5/2b2pN1/3q2p1/3PnBQ1/2P5/PP4P1/R3R1K1 b - - 1 20',
  'g5f4',
  'gxf4',
  FALSE,
  'g6e7',
  'Ne7+',
  'fork',
  'After gxf4, Ne7+ forks your king and queen on d5, forcing you to move the king and lose your queen.',
  1119,
  '02bLn',
  '["g6e7", "g8f7", "e7d5"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r1k1/3pqpp1/5r2/Q7/8/4BN2/PP3nPP/3R1K1R w - - 0 23',
  'e3f2',
  'Bxf2',
  FALSE,
  'e7e2',
  'Qe2+',
  'fork',
  'After Bxf2, Black plays Qe2+ forcing Kg1, then Qxd1+ forks your king and rook, winning the rook.',
  973,
  '02bRz',
  '["e7e2", "f1g1", "e2d1"]'
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5p1p/4p3/4q3/3nN3/2Q3P1/PP3P1P/6K1 w - - 2 37',
  'c3d3',
  'Qd3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your queen remains safe on d3 because the knight attacks are easily parried and your king has adequate escape squares from the checks.',
  1550,
  '000Pw_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r3r/pQNk1ppp/1qnb1n2/1B6/8/8/PPP3PP/3R1R1K w - - 5 19',
  'b5c6',
  'Bxc6+',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Capturing on c6 with check is structurally safe because your knight on c7 already attacks the black queen, forcing material exchange.',
  1437,
  '000lC_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3R4/8/K7/pB2b3/1p6/1P2k3/3p4/8 w - - 4 58',
  'd8d3',
  'Rd3+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The check forces the king to move but creates no immediate tactical threats since your rook remains safely positioned afterward.',
  1110,
  '000rO_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/pp2ppbp/1n1p2p1/3Pn3/2P5/2NBBP1P/PP3P2/R2QK2R b KQkq - 0 12',
  'e8g8',
  'O-O',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Castling is structurally safe because your king reaches a well-protected position while the opponent''s pieces lack coordination for any immediate threats.',
  1506,
  '0017R_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7r/6k1/2b1pp2/8/P1N3p1/5nP1/4RP2/Q4K2 w - - 2 38',
  'e2a2',
  'Ra2',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Your king has adequate escape squares on the second rank, so the opponent''s checks lack the forcing power needed for a decisive attack.',
  1459,
  '001m3_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1rb2rk1/q5P1/4p2p/3p3p/3P1P2/2P5/2QK3P/3R2R1 b - - 0 29',
  'f8f4',
  'Rxf4',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Capturing the f4 pawn is safe because your rook will be protected by the e6 pawn, and White''s counterplay lacks immediate forcing threats.',
  1039,
  '001w5_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/p3ppbp/Pp1q1np1/3PpbB1/2B5/2N5/1PPQ1PPP/3RR1K1 w - - 4 18',
  'c4b5',
  'Bb5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The bishop retreats to a safe square where it maintains pressure on Black''s kingside while avoiding all tactical threats.',
  959,
  '001wr_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/4R1k1/p5pp/3B4/5q2/8/5P1P/6K1 b - - 5 40',
  'g7f8',
  'Kf8',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Although the king moves closer to White''s pieces, none of the checking moves lead to forced mate or material loss.',
  1088,
  '001xl_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/5ppp/4p3/4N3/8/1Pn5/5PPP/5RK1 w - - 0 28',
  'e5d7',
  'Nd7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your knight retreats safely because the opponent''s counterplay with Ne2+ or Ne4 creates only temporary tactics without any lasting material or positional advantage.',
  654,
  '002GQ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3brk1/5pp1/p1nqpn1p/P2pN3/2pP4/2P1PN2/5PPP/RB1QK2R b KQ - 4 16',
  'd6c7',
  'Qc7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The queen is safely placed on c7 since all three of White''s knight jumps can be easily met without creating tactical problems.',
  1205,
  '002IE_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3kbnr/ppp1qppp/2n5/3pP3/5B2/4PQ2/PPP2PPP/RN2KB1R w KQkq - 1 7',
  'b1c3',
  'Nc3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Nc3 develops your knight to a natural square where it''s protected by the b-pawn and doesn''t create any new weaknesses in your position.',
  1564,
  '002Tf_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/7p/2b1k3/p2p1pPB/1n1P3P/N1p1P3/4K3/8 b - - 1 42',
  'c6a4',
  'Ba4',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Ba4 is structurally safe because the bishop retreats to a secure square where White''s threats lack forcing continuations against your well-placed king.',
  1113,
  '002bK_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r5r/p3kp2/4p2p/4P3/3R1Pp1/6P1/P1P4P/4K2R w K - 1 25',
  'e1d2',
  'Kd2',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'Your king centralizes safely because the opponent''s threats are all slow positional moves without any forcing tactical follow-up.',
  1087,
  '0039T_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5kp1/p3pb2/8/6Pp/1P4qP/P2RQ3/7K w - - 2 34',
  'd2d7',
  'Rd7+',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Your rook gives check from a safe square where it cannot be captured, and Black has no forcing counterplay to punish the move.',
  1096,
  '003IM_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/3bqr1p/2rpp1pR/p7/Pp1QP3/1B3P2/1PP3P1/2KR4 w - - 6 22',
  'd4d2',
  'Qd2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The queen retreats to a protected square where Black''s tactical threats lack forcing continuations since your king has adequate escape routes.',
  993,
  '003Jb_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4k1r/pNqnppb1/6pn/2p3Np/7P/2P2Q2/PP3PP1/R1B1K2R b KQ - 2 15',
  'g7f6',
  'Bf6',
  TRUE,
  NULL,
  NULL,
  'pin',
  'The bishop move to f6 is safe because none of the opponent''s responses create immediate forced threats against your exposed king.',
  1380,
  '003S3_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r5/pR5p/5p1k/4p3/4r3/B4nPP/PP3P2/1K2R3 w - - 0 27',
  'e1d1',
  'Rd1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'While the rook move allows checks, your king has adequate escape squares and the opponent''s checks lack forcing continuations to create serious threats.',
  1516,
  '003Tx_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/r1b1q2k/2p3p1/2Pp4/1P2p1n1/2B1P3/NQ6/2K4R b - - 1 36',
  'g4h6',
  'Nh6',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'The knight retreats to a safe square where it remains protected by the g6 pawn and cannot be immediately attacked.',
  1156,
  '003eP_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn3rk1/p5pp/3N4/4np1q/5Q2/1P3K2/PB1P2P1/2R4R w - - 0 25',
  'f3e3',
  'Ke3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'While the king appears to walk into danger, Black''s queen checks lack forcing continuations since you can simply retreat to safety.',
  1065,
  '003jH_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3kb1r/p4ppp/b1p1p3/3q4/3Q4/4BN2/PPP2PPP/R3K2R b KQkq - 0 11',
  'd5d4',
  'Qxd4',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Capturing the queen is structurally safe because you''re trading queens of equal value and none of the opponent''s recaptures create serious threats.',
  1096,
  '003jb_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1R6/1p2k2p/p2n2p1/4K3/8/6P1/P6P/8 w - - 10 37',
  'e5d5',
  'Kd5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your king centralizes safely because the opponent''s knight cannot create immediate threats from any of its available squares.',
  1007,
  '003jv_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4k1r/1pp2p2/p2p3p/3N4/3P2q1/8/PPP5/1K2Q1NR b - - 1 23',
  'g4d4',
  'Qxd4',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Capturing the pawn centralizes your queen on a strong square where it''s well-protected and the opponent lacks any forcing tactical follow-up.',
  1331,
  '003mh_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6rk/pp6/2n5/3ppn1p/3p4/2P2P1q/PP3QNB/R4R1K w - - 2 29',
  'a1d1',
  'Rad1',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Although Black threatens your g2 knight and h2 square, the attacks aren''t forcing since your king has escape squares available.',
  1287,
  '003nQ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bqk2r/pp1nbppp/3p4/1B1p4/3P1B2/8/PPP2PPP/R2QK1NR w KQkq - 2 9',
  'g1e2',
  'Ne2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Ne2 develops your knight safely since Black''s main responses like Qa5+ or f5 create no immediate threats that can''t be easily handled.',
  1003,
  '003o0_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qr1k1/ppp2ppp/4b3/3P4/1nP2Q2/2N2N1P/PP3KP1/R4R2 w - - 1 15',
  'a1d1',
  'Rad1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the rook move allows captures on d5, your king has adequate escape squares and the opponent lacks forcing continuations to exploit the position.',
  1107,
  '003r5_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/7R/5p2/p7/7P/2p5/3k2r1/1K2N3 w - - 3 48',
  'e1f3',
  'Nf3+',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'Your knight gives check from a square where it''s protected by your rook, and Black''s king must move without creating any immediate counterplay.',
  1187,
  '004LZ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rr1k/pQpn2pp/3p1q2/8/8/2P5/PP3PPP/RN3RK1 w - - 1 16',
  'b1d2',
  'Nd2',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Although the knight on d2 blocks your own pieces, your opponent''s threats lack forcing continuations and your king position remains adequately defended.',
  1209,
  '004kB_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5Q2/8/1b1kp1p1/5p2/3p4/5qPK/7P/8 b - - 1 51',
  'd6c7',
  'Kc7',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Although the king moves closer to White''s queen, the checks lack forcing continuation since your queen controls key escape routes.',
  1300,
  '004mT_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3q2k1/2r5/pp3p1Q/2b1n3/P3N3/2P5/1P4PP/R6K b - - 0 24',
  'c7f7',
  'Rf7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The rook move to f7 is safe because none of the opponent''s responses create immediate threats that cannot be handled.',
  898,
  '004nd_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/1p2p1rp/p2p4/2pPb2R/2P1P3/1P1BKP1R/8/8 b - - 4 30',
  'g7g2',
  'Rg2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the rook appears vulnerable on g2, White''s threats lack forcing continuations and your pieces can simply reposition if attacked.',
  1063,
  '0050w_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rk2/p1q5/1p3Q1b/8/1p5N/2P1p3/P3P3/2K5 b - - 0 43',
  'f8g8',
  'Kg8',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Your king reaches safety because White''s attack lacks forcing continuations and the threatening queen has no immediate checkmate pattern.',
  1394,
  '005Bm_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7r/pp1k4/4p1b1/3pP1Np/3P1P1K/8/P7/2R5 b - - 7 42',
  'h8g8',
  'Rg8',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Although the rook moves to an open file where it appears vulnerable, White''s threats lack forcing continuations and your king has adequate escape options.',
  1439,
  '005do_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3rk2r/2qn1pp1/p1Q1R3/3n3p/8/8/PP4PP/5R1K b k - 0 23',
  'e8f8',
  'Kf8',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the king appears to walk into danger, White''s threats are all captures that win material but don''t create immediate mate threats.',
  1091,
  '005nD_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3kb1r/ppqn1ppp/4pn2/1Q2Nb2/3P4/8/PP2PPPP/RNB1KB1R w KQkq - 4 9',
  'b1c3',
  'Nc3',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Although the knight on c3 appears vulnerable to checks and attacks, your king has adequate escape squares and Black''s threats lack forcing continuations.',
  1397,
  '005wJ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1q3k1/4bppp/pp2pn2/4B3/8/2N2Q2/PPPR1PPP/6K1 b - - 0 18',
  'a8a7',
  'Ra7',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Moving the rook to a7 is safe because White''s bishop on e5 has no forcing continuation and your king has adequate escape squares.',
  1401,
  '0068B_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/R4pp1/1p5p/3Q4/1PPp2q1/3P2P1/5P2/4nK2 w - - 0 34',
  'a7a8',
  'Ra8',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Ra8 is structurally safe because the rook remains protected by your queen, and Black''s counterplay lacks forcing continuations to create immediate threats.',
  1567,
  '006E1_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4r2/2q1NN2/4bQpk/2n4p/pp5P/8/1PP2PP1/2KR3R b - - 0 28',
  'f8f7',
  'Rxf7',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Capturing the knight trades material favorably since your rook attacks their queen, and none of their responses create immediate mate threats.',
  1513,
  '006pe_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r5/4ppkp/5bp1/1p6/1P6/P3B3/2r2PPP/1R1R2K1 b - - 2 22',
  'c2c3',
  'R2c3',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'The rook doubles safely because White''s bishop checks lack forcing continuations and your king has adequate escape squares on the second rank.',
  1428,
  '006wz_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6R1/8/Kpk1p3/1p1pP3/6P1/PPP1r3/8/8 b - - 3 40',
  'd5d4',
  'd4',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'The pawn advance creates no immediate tactical vulnerabilities since your king remains safe and the opponent''s counterplay lacks forcing continuation.',
  819,
  '006yP_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3N1r2/6R1/kp6/p2pPp1Q/2pP2P1/2q5/2P5/2K5 w - - 0 38',
  'd8e6',
  'Ne6',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'Ne6 centralizes your knight while maintaining strong pressure on Black''s position, and none of the opponent''s threats create immediate tactical problems.',
  1103,
  '0071K_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/1b3pbR/p2P2P1/3p2N1/2p5/2P2N2/PP6/2K5 b - - 0 28',
  'd8d6',
  'Rxd6',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Although White threatens multiple pieces after Rxd6, none of the attacks are forcing enough to create immediate tactical problems for your king position.',
  1552,
  '00761_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr3r/p1p1bpp1/2p2n1p/8/8/1P6/P1P1RPPP/RNB3K1 w - - 1 16',
  'b1c3',
  'Nc3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Developing the knight to c3 is structurally sound because Black''s rook moves along the d-file lack forcing continuations after the initial check.',
  630,
  '007XE_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k1nr/1pp2ppp/1pnp2q1/4p1B1/2B1P3/3P1Q1P/PPP2PP1/R4RK1 b kq - 0 11',
  'c6d4',
  'Nd4',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'The centralized knight is well-protected by your c-pawn, and White''s checking attempts only lead to equal trades without lasting advantage.',
  1131,
  '007tv_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7Q/2p5/1p2prp1/p4k1p/P4p1P/8/6RK/3q4 b - - 2 37',
  'd1d4',
  'Qd4',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Although White''s checks look dangerous, your king has adequate escape squares and the checks don''t lead to any forced winning continuation.',
  1133,
  '0088O_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bqk2r/pp3ppp/4p2n/3pP3/1b1P1P2/2N5/PP4PP/R1BQKB1R b KQkq - 2 9',
  'c8d7',
  'Bd7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The bishop reaches a safe square where it''s protected by the queen and the opponent''s most threatening responses lack forcing continuations.',
  1408,
  '008D5_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/4k3/1p1p4/rP2p1p1/P2nP1P1/3BK3/8/R7 w - - 0 35',
  'a1h1',
  'Rh1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the rook move allows captures on b5 and a4, both pawns are already under attack and the opponent gains no additional forcing threats.',
  715,
  '008P4_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/1p1rqpp1/p3pnp1/2PN4/8/1Q5P/PP3PP1/3RR1K1 b - - 0 24',
  'f6d5',
  'Nxd5',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'The knight exchange eliminates White''s strong centralized piece, and none of the recapture options create immediate tactical threats against your position.',
  1065,
  '008Y3_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/6p1/4Q3/4B3/1p3P2/4PKP1/3q4/8 b - - 17 51',
  'g8f8',
  'Kf8',
  TRUE,
  NULL,
  NULL,
  'pin',
  'The king move appears dangerous but White''s checks have no forcing continuation since the king can simply retreat safely afterward.',
  1493,
  '009BH_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1k1nr/ppp2pbp/3ppqp1/8/2BnP3/N2P2QP/PPP2PP1/R1B1K2R b KQkq - 4 9',
  'f6d8',
  'Qd8',
  TRUE,
  NULL,
  NULL,
  'trappedPiece',
  'Retreating the queen removes it from the central firing line where it was exposed to multiple threats, and White''s attacking pieces lack coordination for immediate tactics.',
  1385,
  '009FP_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rqnr2k1/5ppp/p2p4/4Q3/8/1P5P/PBP2PP1/R2R2K1 b - - 2 23',
  'f7f6',
  'f6',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Although f6 attacks your centralized queen, it lacks sufficient protection and allows your queen to simply retreat while maintaining a strong position.',
  687,
  '009YT_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/6pp/p1N2p2/1pP2bP1/5P2/8/PPP5/3K4 b - - 1 28',
  'g8f7',
  'Kf7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the king appears to walk into danger, White''s knight has no forcing continuation since all discovered checks allow the king to simply retreat safely.',
  664,
  '009tE_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/1p3p1p/p1p3p1/8/6bP/Q3b3/PP2B1P1/R3K2R w KQ - 2 20',
  'a3a4',
  'Qa4',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Although the queen moves away from defending e2, the opponent''s bishop attacks lack forcing continuations since your king has adequate escape squares.',
  1373,
  '009zS_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/7Q/3p1kp1/1p6/2b5/2P4P/5PPK/4q3 b - - 8 36',
  'e1f2',
  'Qxf2',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Although White''s checks look dangerous, your king has sufficient escape squares and White cannot create a forcing mating attack.',
  1164,
  '00AB1_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/2q2ppp/p3bp2/2P2N1Q/Ppp5/8/1PP2PPP/R2R2K1 b - - 6 21',
  'g7g6',
  'g6',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Although g6 allows checks, none of them lead to forced mate since your king has adequate escape squares and the attacking pieces lack sufficient support.',
  1545,
  '00AFG_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1rk1/1p2q1pp/5p2/8/1P1n4/6Q1/PPbB1PPP/R2B1RK1 w - - 9 20',
  'd2c3',
  'Bc3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Bc3 is structurally safe because your bishop will be protected by the a-pawn, and Black''s threats lack forcing continuations.',
  1033,
  '00Aas_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/4kp1p/1PQ1p1p1/p3b3/1p2P2P/1P6/6PK/8 w - - 1 36',
  'g2g3',
  'g3',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Although g3 allows checks, your king has adequate escape squares and the opponent cannot create a decisive attack or win material.',
  1264,
  '00AdI_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/2q2p1p/1p2pbp1/pP6/2P1Q3/P2B1N2/5PPP/3R1RK1 w - - 0 20',
  'c4c5',
  'c5',
  TRUE,
  NULL,
  NULL,
  'trappedPiece',
  'Although the pawn advance appears exposed, your opponent''s most dangerous responses either trade material equally or lack sufficient forcing power to create lasting problems.',
  1275,
  '00AhO_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1R6/p1pk4/6bp/1QP5/P7/KP6/3r2q1 b - - 2 44',
  'd6e6',
  'Ke6',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Although the king advances toward the center where it faces multiple checks, none of the opponent''s checking sequences lead to mate or significant material loss.',
  1035,
  '00AoZ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k1r3/pppn1pp1/3b2b1/3p2Pp/2B2P2/3P3P/PPPR4/2K3NR w - - 0 18',
  'd2e2',
  'Re2',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Re2 is structurally safe because your rook remains well-protected by the d2 rook, and the opponent''s counterplay lacks forcing continuations.',
  1468,
  '00Aq4_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/1Q2bppp/p1N1p3/1p6/2pP1n2/2P5/PP3PPP/R4RK1 b - - 1 18',
  'd8d6',
  'Qd6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Qd6 is structurally safe because the queen remains well-protected on the sixth rank and White''s threats lack forcing continuations.',
  1135,
  '00BJm_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/pp2bppp/2ppnn2/8/N1P1P3/q1P4P/P2N2PB/R2Q1R1K b - - 0 16',
  'b7b5',
  'b5',
  TRUE,
  NULL,
  NULL,
  'trappedPiece',
  'The pawn advance creates no weaknesses since your pieces remain well-coordinated and White''s responses lack forcing continuations to exploit the queenside expansion.',
  1469,
  '00BM8_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1rr3k1/3bppbp/3p1np1/1B1N4/P2BP3/5P2/P2R2PP/R5K1 b - - 0 21',
  'f6d5',
  'Nxd5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your knight captures safely because it''s protected by the pawn on e4, and White''s threats against your bishop and kingside aren''t forcing.',
  929,
  '00BNd_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6r/pp2kb2/3p1p1Q/1N1Pp3/3bP3/P2B2P1/1P4PP/7K w - - 6 28',
  'b5d4',
  'Nxd4',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'The knight is protected by your bishop on d3, and while Black has several responses, none create immediate forcing threats against your position.',
  1382,
  '00BrZ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnbqk2r/pp3ppp/5n2/3pN3/2B5/2P5/P1PPQPPP/R1B1K2R b KQkq - 1 8',
  'e8g8',
  'O-O',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Castling is structurally sound because White''s attacking pieces lack the coordination needed to create immediate mate threats against your castled king position.',
  1284,
  '00Bul_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3rk2r/p1p2pp1/1p6/2pQ1b2/2Pn1P2/8/PP1P1KBq/R1B1R3 b - - 3 25',
  'f5e6',
  'Be6',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'While the queen checks look scary, your king has adequate escape squares and White cannot create a forcing mating attack.',
  800,
  '00CYP_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r5r/5pk1/4p3/2Np2PP/p1nP4/n1P5/P3B3/K1R4R w - - 2 34',
  'h5h6',
  'h6+',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'The pawn push creates no weaknesses since your king remains safe and Black''s counterplay lacks any forcing continuation.',
  1495,
  '00Cwz_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn2kbnr/pp6/2p2p2/4P3/4P1pq/2N3N1/PPPB2B1/R2Q1RK1 w kq - 1 17',
  'g3f5',
  'Nf5',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Your knight lands on a strong outpost where it''s protected by the e4 pawn, and none of Black''s threats create immediate checkmate.',
  1086,
  '00DBg_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p5pk/1p3b1p/3r3P/6P1/3nBN2/P4PK1/4R3 w - - 3 30',
  'e1e2',
  'Re2',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Although the rook moves to an apparently exposed square, your opponent''s tactical shots lack forcing continuations since the threatened pieces can simply retreat.',
  1091,
  '00DEc_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/1B3p1p/6p1/3N4/3p2P1/6r1/5KP1/3R4 b - - 5 35',
  'g3b3',
  'Rb3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the knight can give check from e7 or f6, your king has adequate escape squares and the checks lead to no forcing continuation.',
  962,
  '00DPI_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/6pp/p1b3P1/2N2P1r/p7/8/1KP5/5R2 b - - 0 36',
  'f8e7',
  'Ke7',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Although the king moves closer to White''s pieces, the opponent''s most dangerous threats are just winning pawns rather than creating immediate checkmate patterns.',
  1383,
  '00DcC_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1bnr/2p2ppp/2b5/R1k5/5P2/2N5/4N1PP/1R4K1 b - - 3 21',
  'c5c4',
  'Kc4',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'The king centralizes safely because the opponent''s checks lack forcing continuations and you can simply move away from any immediate threats.',
  1575,
  '00DkJ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5bk1/2Q2p1p/5qp1/p7/P1Bp4/1Pr4P/5PP1/3R2K1 b - - 5 27',
  'f8b4',
  'Bb4',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Although the bishop move allows checks on f7, your king has adequate escape squares and the opponent cannot create a mating net.',
  1501,
  '00Dke_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/p4p1p/4p1p1/5nq1/8/5QPP/5PK1/2RR4 w - - 6 35',
  'c1c4',
  'Rc4',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Although Black''s threats look scary, your king has sufficient escape squares and the opponent''s pieces lack the coordination needed for a decisive attack.',
  1204,
  '00Dt6_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bq1rk1/4bppp/p1n5/3P4/Pp6/3B1N2/1B3PPP/R2Q1RK1 b - - 0 17',
  'c6a5',
  'Na5',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Na5 is structurally safe because the knight retreat eliminates White''s tactical threats while your king position remains secure against the bishop checks.',
  956,
  '00E29_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/p2Q1p1p/1p2p1p1/8/1P1P4/P3P3/1B2Nb1q/2KR1R2 w - - 0 19',
  'c1b1',
  'Kb1',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'While the king position looks exposed, your opponent''s threats lack forcing continuations and your pieces can simply reposition to defend.',
  1551,
  '00EXS_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/p5k1/1p1qprnp/1Q1pN1p1/3P1pP1/1PP5/P5PP/4RRK1 b - - 3 29',
  'd8c8',
  'Rc8',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Centralizing your rook is safe because none of White''s candidate responses create forcing threats that cannot be simply addressed.',
  1317,
  '00Ea3_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1k3/ppr4p/5p2/5p2/8/2P3P1/P4PP1/4RK1R b q - 1 23',
  'c7e7',
  'Re7',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Re7 is structurally safe because the rook is protected by the b7 rook, and Black''s king has adequate escape squares from any checks.',
  974,
  '00EoE_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/p1bN2pp/2p1pp2/3p3b/3P1q2/2N4P/PPPQ1PP1/R3R1K1 w kq - 0 16',
  'd2f4',
  'Qxf4',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Capturing the queen is structurally sound because your knight on d7 can simply retreat when attacked, maintaining material advantage.',
  1315,
  '00Er4_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/6k1/1p1pr1p1/p1p2p2/PnP1p1P1/1P6/3R1PBP/4R1K1 b - - 0 29',
  'e6e8',
  'Ree8',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'Doubling rooks on the e-file is structurally sound because your opponent lacks forcing continuations after the natural responses like Bxe4 or Rxe4.',
  1402,
  '00Erm_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5qk1/pQ3pp1/7p/b2N1b2/P3r3/5K2/7P/R4B2 b - - 1 24',
  'e4e5',
  'Re5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Re5 is structurally safe because your king has adequate escape squares and the opponent''s checks lack a forcing continuation to create mate.',
  1060,
  '00Evs_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2k1b3/5p2/RBpK1Pp1/Pp1p2P1/3P4/2r5/8 b - - 2 45',
  'c2e2',
  'Re2',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'The rook move to e2 is safe because White''s counterplay with Ra7+ and Bc4 lacks forcing continuations against your centralized king.',
  836,
  '00F1l_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rqrbk1/pp3ppp/4n3/3p1N2/3NnBQ1/2P4P/PP3PP1/R4RK1 b - - 14 22',
  'd8f6',
  'Qf6',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'The queen on f6 defends against all the knight forks while maintaining pressure, and White''s threats lack forcing continuations.',
  1525,
  '00F5G_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/5k2/p4Pp1/2pK2Pp/2R5/P7/8/8 w - - 7 51',
  'd5e5',
  'Ke5',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'Although the king faces checks from Re8+ and Rd5+, none of these checks are forcing since you have safe squares available after each one.',
  1391,
  '00G81_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6k/pp2n1pp/2nN4/4p1Br/1PB5/2P4b/P3Nb1P/R2R3K b - - 1 22',
  'h7h6',
  'h6',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Although h6 attacks White''s bishop and forces it to move, White has no immediate tactical follow-up that creates serious threats against your position.',
  887,
  '00GBX_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2b2k2/6q1/pn4p1/1rp2p2/8/8/1P2Q1P1/1K2R2R b - - 3 32',
  'c8e6',
  'Be6',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Be6 is structurally safe because the bishop remains well-protected by the knight on b6, and the opponent''s threats lack forcing continuations.',
  1581,
  '00GVf_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p1r2p2/4r3/2P1PK2/1P1R4/3R2pk/8/8 w - - 2 46',
  'f5f4',
  'Kf4',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Your king centralizes safely because the opponent''s rook checks lack forcing continuations and your active rook pair controls key squares.',
  1585,
  '00Gc5_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'R7/4k3/5p2/3p2p1/4b2p/2K1P2P/5PP1/8 w - - 2 47',
  'a8a7',
  'Ra7+',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'The check forces the king to move but creates no lasting weaknesses since your rook remains safe and the opponent gains no counterplay.',
  1052,
  '00Gt0_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1n5k/4r1p1/p2q1rPp/1ppB4/8/3P4/PPP1RPQ1/2K4R b - - 4 25',
  'f6g6',
  'Rxg6',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Capturing on g6 is safe because your rook exchange eliminates White''s dangerous attacking piece while your queen can easily retreat from any checks.',
  1165,
  '00GuD_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2kn1p2/8/3P4/R7/2P1N3/1r2K3/8 w - - 13 70',
  'e2f3',
  'Kf3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your king remains safe because the opponent''s checks lack forcing continuations and your pieces can easily reposition to maintain adequate defense.',
  964,
  '00Gvp_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1b3pp1/1k4Pp/4K2P/4PP2/8/8/8 b - - 0 46',
  'f7g6',
  'fxg6',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'Capturing the pawn opens the f-file but your king remains safe because White''s pieces lack coordination for any immediate threats.',
  1134,
  '00Gvr_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/pp2R3/6pp/8/3r4/P4BbP/1P4P1/6K1 b - - 3 38',
  'd4d2',
  'Rd2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your rook remains actively placed and the opponent''s threats lack forcing continuations since the back rank is already covered by your rook.',
  1506,
  '00HDS_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3R1rk1/pp3ppp/2p3b1/2n3P1/2B2q1P/5N2/PPP1QP2/4R1K1 b - - 0 23',
  'f4g4',
  'Qg4+',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Your queen gives check from a safe square where it cannot be captured, and the king''s escape moves don''t create any immediate counterplay.',
  795,
  '00HEh_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'b7/5pk1/R3pn1p/8/3NP3/5P2/6PP/2rB2K1 w - - 1 31',
  'g1f2',
  'Kf2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the king moves closer to Black''s pieces, none of the opponent''s threats are forcing and your pieces remain well-coordinated for defense.',
  926,
  '00HEx_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/6pp/1p6/p1n5/4qp2/1P2PN2/P4PPP/3Q2K1 b - - 0 28',
  'e4d3',
  'Qd3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The queen trade after Qxd3 leads to a roughly equal endgame, while Black''s other responses lack immediate threats.',
  937,
  '00HZa_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnbqk2r/1p3ppp/p4b2/2Pp4/8/2N2N2/PP2PPPP/R2QKB1R w KQkq - 0 9',
  'c3d5',
  'Nxd5',
  TRUE,
  NULL,
  NULL,
  'intermezzo',
  'Capturing on d5 is structurally sound because your knight remains well-protected by the pawn on e4 and Black lacks any forcing tactical follow-up.',
  961,
  '00Htd_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k2rr1/1p1q3p/1p2p3/1NbpQ3/P1p2P2/6P1/6KP/R4R2 b - - 0 31',
  'd5d4',
  'd4',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'The pawn advance is structurally sound because White''s queen and knight are well-coordinated but lack forcing continuations after the central breakthrough.',
  1345,
  '00ICz_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/6p1/R6p/3P1N2/8/3K4/2r2b2/8 b - - 5 57',
  'c2c5',
  'Rc5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The rook centralizes safely because White''s threats against the h6 pawn aren''t forcing and your king has adequate escape squares nearby.',
  905,
  '00IEW_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k6/p1p5/P2p4/3P4/1PK2N1p/4P3/5r2/4B3 b - - 12 57',
  'f2h2',
  'Rh2',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'The rook move to the second rank is safe because your opponent has no forcing continuation to exploit the rook''s position.',
  1267,
  '00IF1_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r2/4bp1k/2ppq1p1/4p1Q1/4N2P/3P4/1P1R1P2/4K1R1 b - - 0 29',
  'd6d5',
  'd5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'While the queen can capture on multiple squares, none of these captures create forcing continuations since your king has adequate escape routes.',
  907,
  '00ISm_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r2r1k1/ppp1q1pp/4b3/4P3/1Q1p1P2/8/P5PP/R1BR2K1 w - - 6 19',
  'b4e7',
  'Qxe7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'After capturing the queen, your opponent''s counterplay lacks forcing continuations since the bishop on e6 can simply retreat and the rook exchanges don''t create immediate threats.',
  1426,
  '00IUT_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2p5/pp1p4/3PnN2/PPP1Pp2/5P1p/5K1k/8 b - - 3 46',
  'e5d3',
  'Nd3+',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'Your knight gives check from a protected square and White''s king must simply move away without any counterplay or forcing continuation.',
  1478,
  '00InW_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/pp3ppp/2p5/4pb2/2B2q2/P1P1nP2/1P1Q3P/3R1R1K b - - 1 22',
  'g7g5',
  'g5',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'While White''s threats look scary, your knight on e3 is well defended and White''s attacking pieces lack coordination for a decisive breakthrough.',
  1434,
  '00IqI_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1q3r2/p5k1/1p2pbpp/2p2p2/2P1N3/2P2PQP/PP3P2/6RK b - - 2 29',
  'b8g3',
  'Qxg3',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Your queen is adequately protected by the f5 pawn, and White''s responses are all non-forcing exchanges that don''t create immediate threats.',
  1161,
  '00J1Y_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5r2/6pk/7p/7P/5PK1/R7/8 b - - 2 58',
  'f7f5',
  'Rf5',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Your rook remains active on the fifth rank while Black''s threats lack forcing continuations since your king has adequate escape squares.',
  1184,
  '00JAo_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/8/2Pk4/pK4p1/3N4/5P2/3b4 b - - 7 59',
  'd5d4',
  'Kd4',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your king centralizes safely because the opponent''s knight lacks forcing checks or threats that create immediate tactical problems.',
  777,
  '00K0G_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r3k2/1p1q1p2/p2p1np1/2pP2bp/2P1P1n1/1PQ3P1/P3N1K1/3N1R1R b - - 11 28',
  'd7e7',
  'Qe7',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'After Qe7, White''s threats lack forcing continuations because your pieces can simply retreat and the position remains materially balanced.',
  943,
  '00KMV_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/5ppp/1R6/3Qp3/2B1P3/2q3P1/3R1PKP/1r6 b - - 0 27',
  'c3d2',
  'Qxd2',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Although capturing the rook allows White to recapture with the queen, your king has adequate escape squares and White gains no forcing attack.',
  1335,
  '00KhM_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk3/5p1r/p1p1p3/1p1pP1p1/P1nP2Pn/2P2NB1/2P2P2/R1QR2K1 w q - 1 21',
  'g3h4',
  'Bxh4',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Capturing the knight eliminates Black''s most dangerous attacking piece, and none of the recaptures create immediate threats against your king.',
  1419,
  '00Kq4_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1r2/p3ppkp/3p2p1/1N2n2P/4P1P1/5P2/PPPQ4/R3K2R w KQ - 1 16',
  'b5d4',
  'Nd4',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your knight lands on a central square where it''s well-protected by the queen, and Black''s counterplay lacks forcing continuations.',
  905,
  '00Kxt_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/5pp1/4p3/7R/2P5/2n2N2/5r2/2K4R b - - 2 37',
  'c3e2',
  'Ne2+',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Your knight delivers check from a central square where it cannot be captured, and the opponent has no forcing continuation after moving the king.',
  1147,
  '00L76_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5r1p/4b1pQ/5q2/3B3P/2P5/6P1/4R1K1 w - - 7 36',
  'h6d2',
  'Qd2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your queen retreat to d2 is structurally safe because the opponent''s checks lack forcing continuation and your king has adequate escape squares.',
  1113,
  '00LG5_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/pp1n1ppp/4pn2/3p2B1/1b1P4/2N1QN1P/PPb1BPP1/R4RK1 w kq - 0 12',
  'a1c1',
  'Rac1',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Your rook on c1 attacks Black''s bishop on c2, and none of Black''s threatening responses create immediate tactical problems for your position.',
  1302,
  '00LI0_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'kr6/1pR4p/p4R2/n2r4/P3p3/4B3/6PP/6K1 b - - 0 38',
  'b8g8',
  'Rg8',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Moving the rook to g8 is safe because the opponent''s threats are all non-forcing captures that don''t create immediate tactical complications.',
  1118,
  '00LNB_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k2r3/pp2r2p/2pqbpp1/3n4/2BP1p2/5N1P/PPQB1PP1/1K1RR3 w - - 2 22',
  'd1c1',
  'Rc1',
  TRUE,
  NULL,
  NULL,
  'pin',
  'The rook move to c1 is safe because none of the opponent''s responses create immediate tactical threats that force material loss.',
  1552,
  '00LNH_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/2r1q1p1/p3p1Q1/1p1p4/nP1P4/2P4R/P4PPP/2R3K1 b - - 0 30',
  'e7e8',
  'Qe8',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Although the queen move invites checks, none of them are forcing since your king has adequate escape squares and the attacking queen lacks sufficient support.',
  1438,
  '00M1q_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3q1r1k/p3r1pp/1p1b1p2/2p1n3/3pR2N/1QPP2P1/PP1B1P1P/R5K1 b - - 3 21',
  'f6f5',
  'f5',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Although f5 looks like it weakens your kingside, none of White''s threatening responses create immediate mate threats or win material by force.',
  1000,
  '00M92_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/4ppnp/pp2q1p1/2p5/4N3/3rP3/P2P1QPP/3R1RK1 b - - 1 28',
  'g7f5',
  'Nf5',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Although the knight moves to an exposed square, your opponent lacks any forcing continuation since the queen can simply retreat if attacked.',
  1054,
  '00MDG_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rqk2r/3n4/1p2p3/p3N2p/Q1PP2p1/P2BP3/3K1Pb1/R6R w k - 0 22',
  'h1h2',
  'Rh2',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Your rook move to h2 is structurally sound because Black''s most threatening responses lack forcing continuations and don''t create immediate tactical threats.',
  1338,
  '00MTn_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/2B5/4pK2/3k1pPp/5n1P/8/8 b - - 3 57',
  'd4e3',
  'Ke3',
  TRUE,
  NULL,
  NULL,
  'quietMove',
  'Although the king moves closer to the bishop, White''s bishop has no forcing continuation since your knight controls key squares and limits White''s attacking options.',
  827,
  '00MWz_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3q3/1ppknr2/p5pB/2pPn3/4P3/8/PPQ3BP/2K2R1R w - - 0 22',
  'g2h3',
  'Bh3+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your bishop delivers check safely because it can easily retreat to safety after Black''s king moves, with no forcing follow-up available.',
  923,
  '00MyT_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/1p3pp1/pB2qb1p/2P5/1P6/6QP/4r1P1/3R3K b - - 4 33',
  'e2e3',
  'Re3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your rook remains well-protected on e3 since White''s queen attacks are all checks that allow your king to simply move away.',
  1037,
  '00Nej_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3qk2r/1p1bbppp/4pn2/1BPp1n2/3P4/4PN2/5PPP/BN1QK2R w Kk - 1 15',
  'b5d3',
  'Bd3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Moving the bishop to d3 is safe because after any of Black''s candidate moves, the piece simply retreats without losing material.',
  1467,
  '00Ngg_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1q1r1k1/1p3pp1/n1p4p/p1bpp2P/P3P3/2P2P2/1P1QBP2/R1BK3R b - - 3 23',
  'd5e4',
  'dxe4',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Your pawn capture is structurally sound because White''s attacking pieces lack forcing continuations and your king has adequate escape routes available.',
  1300,
  '00O37_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/R3Rp2/6p1/1p5p/1P5K/2nr4/7P/8 b - - 7 43',
  'd3f3',
  'Rf3',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'White''s checking attempts lack forcing continuations because your king has adequate escape squares and the rook remains protected by your knight.',
  1150,
  '00O3h_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/ppp2ppp/2nn1q2/8/3P4/P1P1P1P1/2Q3BP/R1B1KR2 b Q - 4 16',
  'f6e7',
  'Qe7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your queen retreats to safety while White''s threats lack forcing continuations since the back rank is adequately defended by your rooks.',
  1395,
  '00O8m_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k3r2/q5r1/2Qp3p/N2Bp3/4P1p1/P7/1PP2PPP/R5K1 w - - 12 35',
  'c6d6',
  'Qxd6+',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'The check forces Black''s king to move but creates no lasting threats since your queen can safely retreat afterward.',
  985,
  '00O9a_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1rr3k1/5p1p/p5pQ/4p3/4q3/B3P3/PPPR1PPP/2KR4 w - - 6 27',
  'h6g5',
  'Qg5',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Your queen moves to an active square where it remains protected by the bishop on a3, and the opponent''s counterplay lacks forcing continuation.',
  1137,
  '00OCQ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/5p1p/1p1P2p1/1B6/5P2/1P3KP1/n6P/8 w - - 0 38',
  'b5d7',
  'Bd7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The bishop retreat centralizes the piece while maintaining control of key squares, and Black''s counterplay lacks forcing continuations to create immediate threats.',
  611,
  '00OPi_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r3rk1/q5pp/2R5/3P4/8/1p2NpPb/1P3P1P/2QR2K1 w - - 0 32',
  'c6c7',
  'Rc7',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Your rook on c7 attacks the black queen, forcing it to move and disrupting Black''s coordination without creating any real threats against you.',
  1213,
  '00Oim_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/1p3p2/p1n2P2/2P3P1/1P2p3/P2pP3/3B4/2R3K1 w - - 0 33',
  'g1g2',
  'Kg2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your king improves its safety while Black''s most threatening responses only win minor material without creating immediate tactical threats.',
  1153,
  '00OxK_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1q1k/pppb2pp/2np4/6N1/5B2/1Q4P1/PP4PP/4R2K b - - 11 24',
  'd8e8',
  'Re8',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The rook move to e8 is safe because none of White''s threatening responses create immediate mate threats or win material by force.',
  1022,
  '00PGi_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r3k/pp4bp/3Bn1p1/7n/8/8/PP3P1K/R4RN1 w - - 1 27',
  'd6a3',
  'Ba3',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Ba3 is structurally safe because your bishop remains well-protected and the opponent''s counterplay lacks forcing moves to create immediate threats.',
  1458,
  '00PUc_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7r/8/3b4/3p4/5PR1/2kN4/4KP2/8 w - - 1 67',
  'g4g3',
  'Rg3',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Although the rook moves to an apparently exposed square, none of the opponent''s threats are forcing since your king has adequate escape routes.',
  1103,
  '00PZo_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnb2r2/pp4k1/2p3pp/4Np2/2BP4/8/PP4PP/2KRR3 b - - 0 18',
  'b7b5',
  'b5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the knight attacks look scary, your king has adequate escape squares and White''s pieces lack coordination for a decisive attack.',
  1164,
  '00Pc8_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/p4ppp/2p5/6q1/2p3P1/3P1Q1P/PPP5/1K2RR2 b - - 0 17',
  'c8e6',
  'Be6',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Be6 is structurally safe because the bishop finds a protected square and White''s threats lack forcing continuations after the exchanges.',
  1440,
  '00Pr6_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/7R/P3k3/4p2p/3b2p1/3K4/8/5R2 b - - 7 55',
  'e6d5',
  'Kd5',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Your king centralizes safely because White''s rook threats lack forcing continuations and you maintain adequate escape squares from the active position.',
  968,
  '00PrK_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2p1b3/q1Pp2k1/3Pp3/4Pr2/1Q3PK1/3N2P1/7R w - - 1 47',
  'b3b8',
  'Qb8',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Your queen reaches safety on b8 while the opponent''s counterplay lacks forcing continuations since your king has adequate escape squares.',
  1228,
  '00Q4v_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k5r/n2r2pp/5p2/ppN5/5P2/8/2R3PP/1R4K1 b - - 3 28',
  'd7d6',
  'Rd6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'While White''s knight checks look scary, your king has multiple escape squares and none of the checks lead to a forced mate or material loss.',
  1430,
  '00QCe_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r1r2/pp4p1/6q1/2Qp4/5bP1/2P4p/PPN3NP/R4R1K w - - 0 30',
  'c5g1',
  'Qg1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your queen retreat maintains adequate defense since Black''s threats lack forcing continuations and your pieces can reposition to handle the pressure.',
  1467,
  '00QnO_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr1b1R/p5p1/8/3P1p2/8/4B3/PPPK1P2/8 w - - 1 25',
  'd2e2',
  'Ke2',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Your king centralizes safely because the opponent''s pieces lack coordination to create immediate tactical threats against the exposed position.',
  909,
  '00R2A_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b5/p4pkp/3p2p1/2pPr3/2P5/1P1B4/R4PPP/R5K1 w - - 0 24',
  'd3e2',
  'Be2',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'Your bishop retreats safely because none of Black''s responses create immediate threats that cannot be easily handled on the next move.',
  1567,
  '00R4l_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3k4/ppp2p1r/4p2P/5n2/3Pp1N1/2P2K2/P1P3P1/7R w - - 0 30',
  'f3f4',
  'Kf4',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your king centralizes safely because the opponent''s threats are non-forcing tactical shots that don''t create immediate mate or material loss.',
  863,
  '00Rcs_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rr2k1/5ppp/p7/1p1nP3/1B1P1PP1/PK5P/4R3/3R4 w - - 4 30',
  'f4f5',
  'f5',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'The pawn advance creates no immediate weaknesses since your bishop can simply retreat if attacked and the opponent''s counterplay lacks forcing moves.',
  1542,
  '00Rmm_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6k/6bp/p7/2Q5/8/5P2/4bKPP/8 b - - 2 37',
  'e2b5',
  'Bb5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the bishop moves to an undefended square, none of White''s threatening responses are forcing since your king has adequate escape routes.',
  1296,
  '00Rvy_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k3nr/ppp2ppp/2n5/8/8/1Q2P3/q2r1PPP/1R2KB1R b K - 1 15',
  'a2a5',
  'Qa5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the queen appears to move into danger, the opponent''s checking attempts allow your king to simply escape and none of the threats are truly forcing.',
  1188,
  '00SIE_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p7/1p4k1/2pN2p1/4Pp2/P1P4r/1P3KR1/8 w - - 6 50',
  'd5f4',
  'Nxf4+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The knight captures with check and remains well-protected by your rook, while the opponent has no forcing follow-up after moving the king.',
  1182,
  '00Svg_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r4k/q2b1Q1p/2p2P2/1p2p3/4P3/p2P3R/4N1rK/R7 w - - 0 38',
  'h2h1',
  'Kh1',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'While the king appears vulnerable, Black''s threats lack forcing continuations since the rook on h3 adequately defends against the main tactical shots.',
  1535,
  '00T4i_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5pp1/p1N1b3/1n5p/1B4P1/P4P1P/2K5/8 b - - 2 42',
  'e6d7',
  'Bd7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The bishop retreats to a safe square where it remains protected while White''s knight has no immediate forcing continuation despite its active position.',
  709,
  '00TAb_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1R6/8/p1P3k1/6pp/1P6/6PK/r6P/8 w - - 1 40',
  'b8g8',
  'Rg8+',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'The check forces the king to move but creates no lasting weaknesses since your rook remains safe and the opponent gains no counterplay.',
  1047,
  '00TFd_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p3Q2p/6p1/4p1k1/5q2/8/Pr4PP/6K1 b - - 1 36',
  'g5h6',
  'Kh6',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Although the king moves closer to White''s queen, none of the opponent''s threats create immediate checkmate and your pieces remain coordinated for counterplay.',
  1470,
  '00TLz_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'b7/p1k1pp2/1pn2qp1/8/4B3/1PNR4/P1P2PP1/5K2 b - - 1 26',
  'f6g7',
  'Qg7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your queen reaches a strong central square where it''s well-protected by the king and controls key squares without facing immediate tactical threats.',
  802,
  '00TOX_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r4/1p3Qp1/p2q3p/3N4/1b6/8/PP3PPP/2R3K1 w - - 4 22',
  'c1d1',
  'Rd1',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Your rook move to d1 is safe because none of the opponent''s threatening responses create immediate mate threats that you cannot adequately defend.',
  625,
  '00TU2_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4k3/1R6/6p1/4Np1p/7P/2r3PK/5b2/8 w - - 11 47',
  'b7b8',
  'Rb8+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your rook remains safe on b8 because it can simply retreat when attacked, and Black has no forcing continuation after dealing with the check.',
  1178,
  '00Ta0_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1kp5/4n3/3pN3/r2P3R/2K4P/8/8 w - - 5 48',
  'c3d3',
  'Kd3',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Although the king moves into a more active position, none of Black''s tactical responses create lasting threats since the rook and knight coordination remains solid.',
  1136,
  '00TiV_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r1k/1pp3p1/7p/pP1N4/P3P3/2PP3P/3BnbPK/R7 w - - 2 27',
  'd5e3',
  'Ne3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Ne3 blocks the dangerous bishop pair while your knight remains well-protected by the pawn on d3, neutralizing Black''s immediate threats.',
  1521,
  '00Tll_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/6pp/1p1Bp3/p7/P1PP4/4nqP1/2QR3P/4R1K1 w - - 1 25',
  'c2d3',
  'Qd3',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Although the queen centralizes dangerously close to Black''s active pieces, your king has adequate escape squares and the tactical threats lack forcing continuations.',
  1302,
  '00Tya_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/3R3p/5kp1/8/2Bnp3/1P5P/P6r/4K3 b - - 1 40',
  'd4c2',
  'Nc2+',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Your knight on c2 gives check safely because the white king must move and has no way to trap or immediately attack your knight afterward.',
  1505,
  '00UEs_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3n2k1/6p1/pp3p1p/8/2r1NR1P/6P1/1PP5/1K6 b - - 1 32',
  'g8f8',
  'Kf8',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Although the king moves into the open, White''s pieces lack coordination to create any forcing attack and your pieces can easily regroup.',
  1071,
  '00UHZ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r1q1rk1/1b4b1/4p1pp/3pP3/p2B2P1/3B3Q/PPP5/2KR3R w - - 0 23',
  'g4g5',
  'g5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The pawn advance opens attacking lines toward Black''s king, and after any capture on g5, your queen and pieces create immediate counterplay that equalizes the position.',
  919,
  '00UgJ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/5pp1/2p5/P1N4p/2Pp1n2/1P3P2/5P1P/3R2K1 w - - 1 26',
  'b3b4',
  'b4',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the pawn advance appears to invite counterplay, none of Black''s responses create immediate mate threats or win material by force.',
  712,
  '00Ui0_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4Q3/5ppk/2p2b1p/1pq1pP2/2r1B3/5P1P/6P1/5R1K b - - 3 33',
  'c4e4',
  'Rxe4',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Although capturing the bishop allows White to recapture with the pawn, none of White''s subsequent threats are forcing enough to create immediate danger.',
  1293,
  '00Uo9_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1rk1/p1p2pbp/1p4p1/7n/4P3/1P2BP1q/P1B3QP/3R1R1K b - - 6 23',
  'h3e6',
  'Qe6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The queen on e6 remains well-protected by your pieces and White''s most threatening responses lack the forcing power to create immediate danger.',
  1553,
  '00Uwn_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/3r2k1/p7/3p2p1/3R2Pp/1P2PK2/P2R4/8 w - - 0 38',
  'f3g2',
  'Kg2',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'The king position remains secure because the opponent''s checks lack forcing continuations and your rooks provide adequate defensive coverage.',
  1524,
  '00VDN_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/pp2qpp1/2b1pn2/6Np/2p4P/2N1RP2/PPPQ2P1/2KR4 b kq - 1 17',
  'e8g8',
  'O-O',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Castling is structurally safe because White''s knights lack sufficient support to create lasting threats against your well-coordinated pieces.',
  1433,
  '00VDp_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k3rr/ppp2p1p/2np1B2/8/4P3/2NB1b2/PPP2PPP/R4RK1 w - - 1 13',
  'g2g3',
  'g3',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Although g3 allows the bishop to capture on e4, your pieces are well-coordinated enough to regain material and neutralize Black''s tactical threats.',
  1456,
  '00Vdx_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5ppp/4p3/p6k/6R1/4P2P/3q1PP1/2R3K1 w - - 2 33',
  'c1f1',
  'Rf1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Rf1 looks vulnerable but Black''s queen threats lack forcing continuations since your king has adequate escape squares and the rook defends key squares.',
  1588,
  '00Vqp_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r4k1/p5pp/5p2/2Rb4/1P4P1/P2r4/3P3P/3B1RK1 b - - 3 34',
  'b8d8',
  'Rd8',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Centralizing the rook on d8 is structurally sound because none of the opponent''s responses create immediate tactical threats or winning material.',
  1402,
  '00W5B_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pk1r1Rp1/1p2p2p/4P1bP/3rN3/8/PP6/1K3R2 b - - 4 33',
  'g5e3',
  'Be3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Despite White''s tactical threats, your king has adequate escape squares and the opponent lacks a forcing continuation to create immediate mate threats.',
  1044,
  '00WG3_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k1nr/pp3ppp/1q2b3/8/1n1p4/6P1/PB1QPPBP/R3K1NR w KQkq - 0 13',
  'g1f3',
  'Nf3',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Nf3 is structurally safe because your king can easily move to safety and Black''s knight checks lack any forcing continuation afterward.',
  1527,
  '00WUu_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1R2B3/5p2/1k2bP1p/p6r/5K2/8/8 b - - 7 45',
  'b5a6',
  'Ka6',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Your king remains safe on a6 because White''s checks lack forcing continuations and your pieces can easily defend against the threats.',
  1225,
  '00WZO_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1Q6/5kpp/1p2p3/p1p1r3/2Pn4/6P1/P4P1P/6K1 w - - 0 32',
  'g1g2',
  'Kg2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your king improves its safety since Black''s rook has no forcing checks or tactics, and the centralized position offers better escape routes.',
  991,
  '00WiX_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/2pn1p1n/pp1p2bp/3Pp1bB/PPP1P3/2N1B3/3N2PP/R2Q1RK1 w kq - 3 17',
  'e3g5',
  'Bxg5',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Capturing the bishop is safe because after any recapture on g5, your pieces remain well-coordinated and Black gains no forcing attacking chances.',
  1483,
  '00WzS_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr3r/ppp3pp/6q1/3Pnp2/1PP1p3/7P/P2QNPP1/R4RK1 w - - 1 17',
  'd2e3',
  'Qe3',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Although the queen move allows some tactical shots, none of Black''s responses create immediate mate threats since your king has adequate escape routes.',
  1054,
  '00XL2_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'k4r2/pp6/2p3Q1/3p2P1/4r2P/8/PPP2q2/2KR3R w - - 1 30',
  'g6h7',
  'Qh7',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Despite allowing Black to capture on h4 or h7, White''s king has adequate escape squares and Black cannot deliver checkmate or win significant material.',
  1488,
  '00XQ8_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/5pp1/8/1p2N3/1P6/7P/3nR1P1/2r3K1 w - - 1 48',
  'g1f2',
  'Kf2',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'While the king appears vulnerable to checks, your rook on e2 provides adequate back-rank protection and the opponent''s knight lacks truly forcing continuations.',
  1222,
  '00Y6y_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qr1k1/ppp2ppp/2nbp3/5b2/3P4/2P1BN2/P1PQBPPP/3R1RK1 b - - 7 11',
  'e6e5',
  'e5',
  TRUE,
  NULL,
  NULL,
  'trappedPiece',
  'The pawn advance creates a solid central structure and none of White''s responses create immediate tactical threats against your position.',
  1394,
  '00YeV_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/pp4kp/6p1/2P2q1n/1PBb1p2/P4P2/3B2PP/2Q1R1K1 w - - 1 28',
  'g1f1',
  'Kf1',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Although the king move looks exposed, Black''s attacking pieces lack coordination and have no forcing continuation to exploit the king''s new position.',
  1025,
  '00Yy4_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/6pp/pNnNpk2/1p6/3pR3/8/PPP2PPK/8 w - - 4 32',
  'd6b7',
  'Nb7',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'The knight on b7 can easily retreat to safety if attacked, and none of Black''s responses create immediate tactical threats.',
  1065,
  '00ZSZ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2R5/5pk1/pb4p1/1p1q4/3P1P1p/P3r2P/1PQ3P1/3R2K1 w - - 6 45',
  'c2f2',
  'Qf2',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Your queen on f2 is well-defended by the g2 pawn, and Black''s threats lack the forcing power to create immediate danger.',
  1254,
  '00ZSd_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2bnr/ppQp3p/2n2q1k/6pP/2B1P3/3P4/PPP2PP1/RNB1K2R w KQ - 1 11',
  'f2f4',
  'f4',
  TRUE,
  NULL,
  NULL,
  'trappedPiece',
  'Playing f4 is structurally safe because none of the opponent''s capturing responses create serious threats against your well-positioned pieces and centralized king.',
  1382,
  '00ZWf_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1Q1k4/4r3/2q4p/2p1pp1P/2Bb4/1P6/P6K/4R3 b - - 4 43',
  'c6c8',
  'Qc8',
  TRUE,
  NULL,
  NULL,
  'pin',
  'The queen trade is forced but harmless since your king safely reaches the back rank without any mating threats.',
  1392,
  '00ZeT_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3kb1r/ppp2pp1/3p4/1P2p3/2P3pn/2N1P2q/PB1P1P1N/R2Q1RK1 w kq - 0 15',
  'c3d5',
  'Nd5',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Although the knight advances into enemy territory, the opponent''s checks are non-forcing since your king has adequate escape squares available.',
  1170,
  '00Zit_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2r2k1/pp3ppp/1qn2b2/3R4/4QB2/1P3N2/P4PPP/4R1K1 b - - 0 18',
  'b6b4',
  'Qb4',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Your queen is safely protected by the bishop on f6, so White cannot simply capture it, and the king has adequate escape squares to avoid immediate mate threats.',
  896,
  '00aBq_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/pp2bpp1/2p1b2p/3nP3/3PN3/1P1Q3P/P4BP1/1BR2RK1 b - - 4 25',
  'e6f5',
  'Bf5',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Although the bishop moves to an active square, White''s threats like Rxc6 and knight forks lack forcing continuations since your pieces remain adequately defended.',
  1250,
  '00aCb_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/1p3p2/2p1ppp1/3p4/2nP4/1QB2B1P/rPP2PP1/qNKR3R w - - 3 22',
  'b3c4',
  'Qxc4',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Capturing the knight is safe because your queen remains well-protected by the bishop on f3, and Black''s counterplay lacks forcing continuations.',
  1378,
  '00aDl_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/pp5p/5pbQ/q2p4/6PP/1Br2P2/P1P5/4RRK1 w - - 0 24',
  'h4h5',
  'h5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although h5 appears to weaken your kingside, the opponent''s counterplay lacks forcing continuations and your pieces remain well-coordinated for defense.',
  1245,
  '00aOF_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1k2r/ppp2p2/2nppq1p/3P2p1/1bP3P1/2N2N2/PP2PPP1/2RQKB1R b Kkq - 0 11',
  'b4c3',
  'Bxc3+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Capturing the knight with check is safe because none of White''s recapture options create any immediate threats against your exposed king.',
  1398,
  '00abm_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r4k/6bP/8/3p4/pp1qn3/3N1Q2/PPP3R1/1K5R w - - 5 35',
  'f3f5',
  'Qf5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your queen remains safe on f5 because the opponent''s threats are all non-forcing and you maintain adequate piece coordination to handle them.',
  1101,
  '00bTs_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/8/p1k5/1p1p1pn1/3R3p/2P1P2P/5P2/R5K1 w - - 0 31',
  'g1g2',
  'Kg2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your king improves its position safely because Black''s knight threats lack forcing continuations and your pawns provide adequate shelter.',
  812,
  '00baZ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/2r1bppp/3ppn2/qp6/3BP3/1Q4P1/PP3PBP/1RR3K1 w - - 5 21',
  'c1c7',
  'Rxc7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The rook exchange is safe because after Black recaptures, your queen on b3 remains well-placed and Black gains no immediate tactical threats.',
  1094,
  '00byq_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5p2/6p1/1p1N1k2/1PbK4/2P3P1/8/8 b - - 0 48',
  'c4d5',
  'Bxd5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Capturing the knight eliminates White''s most active piece while your bishop remains well-protected by the king from potential recaptures.',
  967,
  '00cud_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rknb2/3q1pp1/p1pP3r/1pQ1P2p/5P2/1P4P1/PB4K1/3R4 b - - 0 27',
  'f8d6',
  'Bxd6',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Your bishop capture is structurally safe because all three of White''s recapture options are roughly equal in value, giving you no serious disadvantage.',
  1184,
  '00cy1_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r1q1r2/Q2k3p/2pp1npb/2p2P2/8/2N5/PP3PPP/4RRK1 b - - 0 19',
  'd7c8',
  'Kc8',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Your king centralizes safely because White''s queen threats lack forcing continuations and your pieces adequately cover the key squares.',
  1111,
  '00d9q_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4k2r/1pb3pp/p4p2/2P1p2b/1PBn4/P3N1P1/3B1P1P/5RK1 w k - 3 23',
  'd2c1',
  'Bc1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The knight forks look dangerous but lack forcing continuation since your king has adequate escape squares and the knight will be hanging.',
  1251,
  '00dUW_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/1Q4p1/p1p4p/3pP3/P3bq2/2N4P/1P4PK/5B2 w - - 1 26',
  'h2g1',
  'Kg1',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Your king position remains secure because the opponent''s threats lack forcing continuations and your pieces adequately defend the critical squares.',
  976,
  '00dzT_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rb2/2p1q2k/p1Pp2p1/1p1Q3p/7P/2P2R2/PP4P1/1K6 b - - 1 34',
  'e7e1',
  'Qe1+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your queen gives check from a safe square where it cannot be captured, and White''s king simply moves without creating any dangerous counterplay.',
  981,
  '00eB8_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/6p1/5p1p/R5kP/2b3P1/1r3PK1/8/8 b - - 4 61',
  'c4b5',
  'Bb5',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Although the bishop moves to an apparently exposed square, White''s rook attacks lack forcing continuations and your pieces remain coordinated for defense.',
  777,
  '00eCY_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r1r1k1/pb2qpbp/1p1p1np1/4P3/3B1P2/1P3BP1/PQ1N3P/1R2R1K1 b - - 0 21',
  'd6e5',
  'dxe5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Capturing the pawn is safe because the opponent''s bishop responses only win back material without creating any dangerous threats against your position.',
  1437,
  '00eix_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r6/p2n1pkp/4p1p1/2Np4/1r6/1P1K1P1P/P3R1P1/2R5 b - - 5 36',
  'd7c5',
  'Nxc5+',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Your knight is adequately protected by the pawn, and the check forces White''s king to move without creating any immediate tactical threats against you.',
  1314,
  '00f1Y_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1b1r2k1/4pp1p/p1N3p1/1p6/8/PP2BN1P/6P1/6K1 b - - 0 27',
  'd8d1',
  'Rd1+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your rook gives check safely because the white king has escape squares and cannot create any immediate counterplay against your exposed pieces.',
  853,
  '00f9k_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p7/2R3p1/4Nnk1/2P4p/7K/Pr6/8 b - - 3 50',
  'b2a2',
  'Rxa2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although White''s responses look threatening, none create immediate mate threats and your king has sufficient escape routes to avoid being trapped.',
  1264,
  '00ft3_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/p4pp1/1p5p/1Q6/8/5P2/qP4PP/3R2K1 b - - 3 30',
  'a2e6',
  'Qe6',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Although the queen moves to an active square, White''s threats lack forcing continuations since your king has adequate escape routes and the position remains dynamically balanced.',
  1284,
  '00g5H_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/6pp/8/5Q2/2pP4/2Pq2P1/5RKP/8 b - - 2 35',
  'd3f5',
  'Qxf5',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Capturing the queen is safe because none of White''s responses create immediate threats that you cannot handle with normal defensive moves.',
  1347,
  '00gH0_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/5ppp/b3p3/3q4/3r4/p2PQP1P/3R1NPK/R7 w - - 0 35',
  'd2a2',
  'Rda2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the rook appears vulnerable on a2, none of the opponent''s threatening responses create immediate checkmate threats that you cannot handle.',
  1482,
  '00gcY_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/5pp1/3p3p/4p1N1/8/PR6/1p3PPP/6K1 w - - 0 33',
  'h2h4',
  'h4',
  TRUE,
  NULL,
  NULL,
  'quietMove',
  'Although the move appears slow, your knight on g5 remains well-protected and Black''s pawn push lacks any forcing continuation to create immediate threats.',
  1593,
  '00gyK_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4Q3/p4r2/1pp1k1pR/5p2/4p1q1/8/PP3P2/5K2 b - - 3 46',
  'e6d6',
  'Kd6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the king moves closer to White''s pieces, none of the queen checks lead to immediate mate threats or significant material loss.',
  1282,
  '00h41_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/pp3ppp/4p3/3p4/1Pn2q2/2P3P1/P3Qn1P/R2R3K w - - 1 30',
  'h1g1',
  'Kg1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Moving the king removes it from immediate tactical threats while the opponent''s counterplay lacks forcing continuation since your queen controls key central squares.',
  1108,
  '00hNb_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pk1r1bR1/1p6/8/2P2N2/1P6/1K6/8 b - - 21 60',
  'd7d2',
  'Rd2+',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Your rook gives check from a safe square where it cannot be captured, and the opponent''s king simply moves without creating any threats.',
  994,
  '00hbV_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r2R2k/3P2p1/p4q1p/8/2P5/5P2/P4P1P/6K1 b - - 1 34',
  'h8h7',
  'Kh7',
  TRUE,
  NULL,
  NULL,
  'quietMove',
  'While the king appears to walk into danger, White''s most forcing continuations like Rh8+ allow simple escapes since the back rank is clear.',
  1349,
  '00i6P_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r2k/p4r1p/2pp1Q2/2p5/3b1P2/3P2R1/PqPB2PP/4RK2 b - - 0 21',
  'f7f6',
  'Rxf6',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Taking the queen with your rook is safe because White''s checking moves don''t lead to mate and your king has adequate escape squares.',
  927,
  '00i7t_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7k/pQ4p1/2p4p/4r3/3r1p1n/6N1/PP2R1PP/6K1 b - - 0 30',
  'd4d1',
  'Rd1+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your rook giving check from d1 is well protected by the rook on e2, so White cannot capture it.',
  1491,
  '00iAF_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnbqkb1r/ppp3pp/5n2/3P1p2/4pB2/2N5/PP3PPP/R2QKBNR b KQkq - 0 7',
  'f8d6',
  'Bd6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Bd6 is structurally safe because the bishop is well-protected by the c7 pawn and none of White''s responses create forcing threats.',
  1396,
  '00isY_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/R5p1/5q1p/8/3p4/1P4Q1/P3rPPP/5RK1 w - - 2 38',
  'g3d3',
  'Qd3',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Although Black threatens your pieces, none of the forcing continuations lead to immediate mate and your king has adequate escape routes.',
  1381,
  '00j3i_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4r1k/ppp1b1pp/3qQn2/6B1/8/2N5/PPP2PPP/R4RK1 w - - 3 14',
  'f1e1',
  'Rfe1',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Your rook move is safe because the opponent''s counterplay lacks forcing continuations - after capturing on e6 or checking, you maintain material balance without facing immediate mate threats.',
  1404,
  '00jCD_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r3r/1b1p1p2/p3p3/1p2Pn2/3n2Np/P1Q5/1P3PPP/1B2NRK1 w - - 2 26',
  'c3d2',
  'Qd2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although Black''s tactical threats look dangerous, none of them deliver checkmate and your king has sufficient escape squares to avoid being trapped.',
  1379,
  '00jPH_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/2p1kp2/3p1np1/1p2p1N1/4P3/2PP2P1/1P2Q1PK/8 w - - 4 29',
  'd3d4',
  'd4',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The pawn advance is structurally sound because none of Black''s responses create immediate threats that cannot be easily handled.',
  864,
  '00jhH_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/p1p1bpp1/2p1bn1p/8/2Pp3B/1PNBPP2/P5PP/R2Q1RK1 w - - 0 14',
  'c3a4',
  'Na4',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the knight moves to the rim where it appears vulnerable, none of Black''s threatening responses create immediate tactical problems you cannot handle.',
  1028,
  '00k6k_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r1k1/1ppbrpp1/7p/p2P4/3q1P2/P2B1P2/1P1Q2PP/3RR2K w - - 5 26',
  'e1e7',
  'Rxe7',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Your rook exchange eliminates Black''s most active piece while your queen and remaining rook provide adequate protection against the counterplay.',
  1512,
  '00kS9_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r3/1p1n2pk/2p1pq1p/2P5/1p2R3/P2Q1N1P/5PP1/R5K1 b - - 1 24',
  'd7c5',
  'Nxc5',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Capturing the pawn is safe because the opponent''s checks lack forcing continuations and your king has adequate escape squares available.',
  1308,
  '00kZF_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1R3rk1/p2q1ppp/3bpn2/3p4/Q2P4/2N3P1/P3PP1P/2B2RK1 b - - 0 17',
  'f8b8',
  'Rxb8',
  TRUE,
  NULL,
  NULL,
  'intermezzo',
  'Capturing the rook is safe because the opponent''s threats are all non-forcing and your pieces can easily relocate or defend.',
  1398,
  '00km1_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2q2/p3p1bk/2p3p1/3pn2p/8/2NB3P/PPPBQ1P1/5RK1 b - - 1 17',
  'f8e8',
  'Qe8',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'While the queen move allows several aggressive responses, none create immediate mate threats and your king has sufficient escape routes to avoid being trapped.',
  1486,
  '00l7Y_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/3R1pkp/2p1p1p1/3bB3/1r6/2R4P/5PP1/6K1 b - - 1 24',
  'g7g8',
  'Kg8',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your king reaches a safe square where White''s rooks lack forcing tactical shots and cannot create immediate mating threats.',
  1261,
  '00lPy_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/2k3P1/R7/P2p2rp/3K4/8/8 b - - 0 45',
  'c6d6',
  'Kd6',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Although the king advances into apparent danger, the opponent''s checks lack forcing continuations since you can simply retreat to safety.',
  948,
  '00lap_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/3K4/2r5/6k1/6p1/6Pp/3R3P/8 b - - 2 54',
  'c6c4',
  'Rc4',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'Your rook remains safe on c4 because the opponent''s responses lack forcing power and you can simply reposition if needed.',
  904,
  '00liA_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/p4pp1/1p3q1p/2p1R3/2Q5/2P2N1P/P1P2PPK/2r5 w - - 4 24',
  'c4d3',
  'Qd3',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Qd3 is structurally safe because your king has adequate escape squares and the opponent''s threats lack forcing continuations to create immediate mate.',
  1445,
  '00lvP_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1p5p/6p1/2P2k2/1P6/P3qp1Q/8/5K2 b - - 5 43',
  'f5g5',
  'Kg5',
  TRUE,
  NULL,
  NULL,
  'quietMove',
  'Although the king moves closer to White''s queen, the opponent lacks forcing continuations since the threatened pieces can simply retreat.',
  1458,
  '00m5H_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/k6p/p4p1P/p1p1pP2/K1P1P3/1P6/8 w - - 1 49',
  'a3a2',
  'Ka2',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'Your king remains safe because the opponent''s king cannot create immediate threats and you maintain adequate space to maneuver.',
  1373,
  '00m6L_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/p5pp/1p2b2r/3p4/2pQ1P1q/2P1P2P/P1P1B1P1/R5K1 b - - 0 25',
  'h4f6',
  'Qf6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Moving the queen to f6 is structurally safe because none of the opponent''s capturing responses create immediate threats that you cannot handle.',
  1193,
  '00mLw_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2k1r/pppp2pp/5q2/4n3/2Bp4/8/PPP2PPP/RN1QR1K1 w - - 2 13',
  'c4b3',
  'Bb3',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Retreating the bishop looks dangerous but the opponent''s tactical shots lack forcing continuations since your king has adequate escape squares.',
  1218,
  '00mvP_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '7r/ppp1Nk1p/2n5/8/8/2P2pP1/P6P/R1Br1BK1 b - - 0 20',
  'h8e8',
  'Re8',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'The rook move is safe because the knight on e7 has no forcing continuation after any of its jumps, leaving White without immediate threats.',
  808,
  '00mvr_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k4r1/7p/1p4r1/pPp1qp2/P1Pp1R2/3Q2NP/2P4K/5R2 w - - 4 32',
  'd3f5',
  'Qxf5',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Your queen captures safely because it''s protected by the rook on f4, and the opponent''s counterplay lacks forcing continuations.',
  1139,
  '00n3G_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/p4pbp/1pp1p1p1/4n3/2PpN3/1P4P1/PB2PP1P/1R1Q1RK1 w - - 0 16',
  'b2d4',
  'Bxd4',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Capturing the pawn is safe because your bishop exchanges for equal material and the opponent''s counterplay lacks forcing continuations.',
  1250,
  '00nHy_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/8/4R1kp/4p3/4r2P/6PK/8 b - - 1 50',
  'g5f4',
  'Kf4',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Although the king moves toward White''s rook, none of the opponent''s checks lead to immediate mate threats or significant material loss.',
  1578,
  '00nh0_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6R1/1p4p1/p1k4p/3p4/PP2p1P1/2b1P3/6K1/8 b - - 2 37',
  'c3b4',
  'Bxb4',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Capturing the pawn is safe because the opponent''s follow-up moves lack forcing power and your king has adequate escape routes.',
  820,
  '00nl3_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r2r2/1b4pk/p4q1p/2p2p1Q/4pP2/2P1R2N/PP4PP/2R3K1 b - - 4 32',
  'c8d8',
  'Rcd8',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Centralizing the rook creates no new weaknesses since White''s checking threats lack forcing continuations and your king has adequate escape squares.',
  1518,
  '00o3m_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r3/2R3pk/1n2p2p/p6N/6PP/8/P7/6K1 b - - 0 40',
  'b6d5',
  'Nd5',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Although White''s knight can give checks, your king has safe squares and the checks don''t lead to any forced mate or material gain.',
  1252,
  '00o5f_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2r2/pp2bpkp/1qn1p2p/3pP3/3P4/5N2/PP1QBPPP/R3KN1R w KQ - 6 12',
  'e1c1',
  'O-O-O',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Queenside castling is structurally safe because the opponent''s counterplay lacks forcing continuations and your central pieces remain well-coordinated for defense.',
  1137,
  '00o9U_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/1p4pp/p7/3R1N2/4rn2/6KP/PPR2PP1/8 w - - 1 34',
  'f2f3',
  'f3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The pawn advance kicks the knight away while your pieces remain well-coordinated, and none of the opponent''s responses create immediate threats.',
  1427,
  '00oQO_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p4ppp/1ppk4/5P2/1PR3PP/3K1n2/P7/8 w - - 1 38',
  'd3e3',
  'Ke3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your king centralizes safely because the opponent''s knight has no forcing checks or tactics, and the resulting positions remain balanced.',
  861,
  '00ooZ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/5ppp/P2p4/3P3n/P3P3/b4P2/B3N1PP/1R4K1 w - - 2 27',
  'b1b7',
  'Rb7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the rook moves to an active square, Black''s counterplay lacks forcing continuations and your king position remains structurally sound.',
  908,
  '00ouR_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/1p3p1p/p1pq2p1/3pNn2/3P2b1/1PPQ4/P1B2PPP/R3R1K1 b - - 3 27',
  'f5h6',
  'Nh6',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'The knight on h6 appears exposed but your opponent''s knight on e5 lacks any forcing continuation to create meaningful threats.',
  1337,
  '00pRN_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b1kbnN/ppp3pp/3p4/8/8/2NP4/PPP4P/R2QKBq1 b Qq - 3 15',
  'c8g4',
  'Bg4',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Bg4 is structurally safe because the bishop remains protected by the pawn on h5 and White''s threats lack forcing continuations.',
  1343,
  '00pVS_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/pp3pp1/2p2q1p/3pP3/P3bP2/2P1N1P1/1P1Q1K1P/R3R3 b - - 0 23',
  'f6g6',
  'Qg6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the queen moves to an active square, it remains well-protected by the pawn on h6 and Black''s pieces coordinate well defensively.',
  1124,
  '00piA_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5p2/p3pkpn/N7/P4P2/3RP1K1/r4P1P/8 w - - 1 36',
  'a5c6',
  'Nc6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The knight reaches a central outpost where it cannot be attacked by pawns, and none of Black''s threatening responses create immediate tactical wins.',
  847,
  '00qHr_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/p3b1pp/1qB1bp2/1p2p3/2p2P2/3PR1P1/PPPN3P/R1BQ2K1 w - - 1 16',
  'd1f3',
  'Qf3',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Centralizing your queen is safe because none of Black''s threatening responses create lasting threats - the checks can be blocked and material exchanges are roughly equal.',
  1569,
  '00qIK_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/ppp2Bp1/2n5/2p1p2p/4P1n1/3P1N1q/PPP2P1N/R3QRK1 b kq - 0 14',
  'e8e7',
  'Ke7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The king move is structurally safe because the opponent''s threats are all non-forcing tactical shots that don''t create immediate checkmate patterns.',
  814,
  '00qqD_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4k1r/p3nppp/3Qp1b1/8/B7/P1q5/2P2PPP/3R1RK1 b - - 5 18',
  'c3c8',
  'Qc8',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Although the queen moves to an exposed square, White''s threats lack forcing continuations since your king has adequate escape routes from the checks.',
  1371,
  '00r1D_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1q5r/p3kpp1/2Q1p2p/3pP2P/2n3P1/2N2P2/PrP5/K3R1NR w - - 0 26',
  'c6c5',
  'Qc5+',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Your queen can simply retreat after giving check since Black''s responses are non-forcing and don''t create any immediate tactical threats.',
  1565,
  '00rNc_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/pp3ppp/4p3/2N5/7q/1Q3P2/PP1r2PP/3RR2K w - - 3 24',
  'c5e4',
  'Ne4',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Ne4 centralizes your knight safely because it''s well-protected by the f3 pawn and Black''s counterplay lacks forcing continuations.',
  977,
  '00rTX_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p1p4p/6p1/2p2k2/2Pb4/1P3P1K/P2RN2P/6r1 b - - 9 35',
  'g1a1',
  'Ra1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the rook moves to an exposed square, White''s threats are all checks without forced mate continuations, allowing your king to simply step away safely.',
  1104,
  '00rYo_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/1p2pp1p/p2p2p1/3P4/3BP3/P4P2/P5PP/2n3K1 w - - 0 23',
  'd4e3',
  'Be3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Be3 is structurally safe because none of Black''s responses create immediate mate threats or win material by force.',
  672,
  '00rcR_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/2p5/r1PpQp2/1pN1p1b1/1P2P1p1/r5Pq/5P2/R2R2K1 w - - 2 37',
  'c5d7',
  'Nd7+',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Your knight on d7 will be safely protected by the pawn on c6, and Black has no forcing way to trap or win it after giving check.',
  1592,
  '00rwh_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3k2q1/pp3pN1/2b5/2pp2Q1/6n1/3P1N2/PbP2PPP/5K2 b - - 3 26',
  'd8c8',
  'Kc8',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Your king reaches relative safety because White''s threats lack forcing continuations and your pieces can adequately defend against the main attacking tries.',
  1326,
  '00rx9_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k3rr/1pp1n3/p2qp1Bp/3p3Q/8/2N1P2P/PPPP2Rb/R1B2K2 w - - 0 24',
  'b2b3',
  'b3',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Your king has adequate escape squares and the opponent''s counterplay lacks the forcing moves needed to create immediate mate threats.',
  1038,
  '00rzv_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rBbqk2r/1p3ppp/p3pn2/8/1b1P4/2N2N1P/PP3PP1/R2QKB1R b KQkq - 0 10',
  'b4c3',
  'Bxc3+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Capturing the knight with check is safe because your bishop can simply retreat after the king moves, and White has no way to trap it.',
  1137,
  '00s16_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r4/pp3pp1/2p1p3/4b3/P3n1P1/8/KPP2PN1/3rBR1R b - - 2 31',
  'd1d4',
  'R1d4',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'The rook centralizes safely because your opponent''s knight responses lack forcing continuations and your pieces can simply reposition if needed.',
  901,
  '00sO1_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/r4pp1/2k1p2p/8/p2PP3/2K2PP1/6P1/1R6 w - - 1 35',
  'b1c1',
  'Rc1',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Your rook remains safe on the back rank since Black''s pieces lack coordination to create immediate threats against your king position.',
  1121,
  '00sXv_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r3r/1bq1b1p1/p2p4/2nBp1P1/4P3/4BP2/1PPQN3/2KR3R w - - 3 24',
  'e2c3',
  'Nc3',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Your knight retreats to a square where it''s protected by the b-pawn, and the opponent''s threats lack forcing continuations to create real danger.',
  1288,
  '00tB9_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p6p/3b2pk/5p1n/2B4q/1P3P2/P5QP/5R1K w - - 10 35',
  'f3f4',
  'f4',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Although f4 appears to offer Black multiple captures, none of them create immediate checkmate threats and your pieces remain adequately coordinated for defense.',
  1266,
  '00tTz_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rq1k2/5ppp/p7/1p6/5Q2/2P5/P1P2PPP/4RK2 b - - 7 22',
  'd8d5',
  'Qd5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the queen centralizes on an active square, all three of White''s checking threats are non-forcing and your king has adequate escape routes.',
  1092,
  '00tsE_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r4/1p2R1k1/7p/P4rpB/8/2n3P1/1q4PP/3R2K1 b - - 1 32',
  'g7f8',
  'Kf8',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Although the king appears to walk into danger, White''s threats lack forcing continuations and your pieces can adequately respond to the checking attempts.',
  1401,
  '00u0R_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r5/3k1p2/5Pp1/PP1pP1P1/1K1B3P/5p2/8/8 w - - 1 45',
  'b4b3',
  'Kb3',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Although the king moves closer to Black''s rook, none of the checks lead to immediate tactical gains for your opponent.',
  1279,
  '00uDH_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/p4rp1/8/2p1Bq1p/2P1b3/2P3QP/P5P1/4R1K1 w - - 0 30',
  'g3h4',
  'Qh4',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Your queen move creates mutual threats since Black''s counterattacks either trade material equally or allow your pieces to escape safely.',
  1548,
  '00uKb_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2kr1bnr/2p2p1p/1pbq2pP/p3N3/P2P4/4B3/1PP2PP1/RN1QK2R b KQ - 0 16',
  'g8h6',
  'Nxh6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Capturing the pawn wins material since your knight is well protected by the pawn on g7, making all opponent counterattacks insufficient.',
  1522,
  '00unD_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/5ppp/p3nb2/2Bq4/1Q6/P6P/2R2PP1/2R3K1 w - - 3 30',
  'b4a4',
  'Qa4',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Your queen on a4 remains safe because all of Black''s responses involve capturing your bishop on c5, which doesn''t create any immediate threats against your position.',
  1060,
  '00vjg_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r2/p1k2qpp/2n5/2N1p3/2b5/2P1B3/PP1Q2PP/4R1K1 w - - 5 24',
  'd2c1',
  'Qc1',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'The queen move is structurally sound because your king has adequate escape squares and Black''s checks lack forcing continuations to create real threats.',
  1066,
  '00vl5_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3q2k1/r1p3p1/P1Pp3p/3Pp1b1/R3Qr2/5N1P/5PP1/R5K1 w - - 1 27',
  'e4d3',
  'Qd3',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Your queen on d3 remains well-protected by the knight on f3, and none of the opponent''s threats create immediate forcing tactics.',
  1158,
  '00wYl_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qk2r/ppp2pp1/2npbn1p/3Np3/2B1P3/P2P1N1P/1PPQ1PP1/R3K2R b KQkq - 0 10',
  'e6d5',
  'Bxd5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Capturing the knight with your bishop is safe because after any recapture, material remains equal and your king position stays secure.',
  1126,
  '00x3K_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/ppp1nppp/3b4/1B6/3QP3/2N2b2/PPP2PPP/R1B2RK1 w - - 0 10',
  'e4e5',
  'e5',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'The pawn advance is structurally sound because none of Black''s responses create immediate forcing threats against your well-coordinated pieces.',
  994,
  '00xGN_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r1k3/2p1rpp1/1p1p1b1p/p2P1P1P/P1P5/3KB3/5PR1/6R1 w - - 1 30',
  'g2g3',
  'Rg3',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Although the rook move allows checks, your king has safe squares and the opponent''s follow-ups lack the forcing power to create lasting threats.',
  991,
  '00xa4_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2B3k1/4p2p/2P3pQ/3P4/4p3/6PP/4qNK1 w - - 0 34',
  'c7e5',
  'Be5+',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Be5+ is structurally safe because the bishop gives check from a protected square and the opponent has no forcing continuation after moving the king.',
  1124,
  '00xgR_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6r/ppk3pp/2pN4/4P3/1b6/6PQ/PP3PKP/R1Bq4 b - - 2 24',
  'd1d5',
  'Qd5+',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Qd5+ is structurally safe because the check forces White''s king to move without creating any dangerous counterplay against your exposed pieces.',
  1000,
  '00xmm_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bqkb1r/1p1npp1p/p2p1np1/6B1/3N4/3BP3/PPP2PPP/RN1QK2R w KQkq - 0 8',
  'd1d2',
  'Qd2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Qd2 is structurally safe because the queen moves to a protected square and the opponent''s knight maneuvers lack forcing continuations.',
  1227,
  '00xsd_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn1q1b1Q/pp1k3p/2p2n2/3p4/6pP/2N5/PPP1P1B1/2KR2NR w - - 2 14',
  'c1b1',
  'Kb1',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Moving the king away from the center removes it from potential discovered attacks and the opponent''s tactical threats lack forcing continuations.',
  1184,
  '00xvM_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/1pp2ppp/8/p2pn3/P2bN3/3BB2Q/1P3PPP/R4RK1 b - - 1 17',
  'e5d3',
  'Nxd3',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Your knight on d3 will be well-protected by the c2 pawn, and White''s tactical threats lack forcing continuations to create real danger.',
  1380,
  '00y9H_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r3k/p5p1/5q1p/8/P1b5/4Q1RP/6BK/8 b - - 6 42',
  'c4d5',
  'Bd5',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Bd5 is structurally safe because the bishop remains well-protected and the opponent''s threats lack forcing continuations to create immediate danger.',
  1049,
  '00yIS_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k1b3/pp6/2p1N1p1/2P2p2/3K4/P4r2/8/R7 b - - 1 31',
  'f3f2',
  'Rf2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Moving the rook to f2 is structurally safe because it remains protected by your bishop and White has no forcing tactical continuation.',
  1303,
  '00yLn_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r1r1k1/7p/1q2pp1Q/p2p3R/3P4/2P4P/P4PP1/6K1 b - - 0 27',
  'b6b1',
  'Qb1+',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Your queen can easily retreat to safety after giving check since Black has no forcing continuation to trap it.',
  1378,
  '00yP0_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/p3pp2/7p/2Qp1P2/6B1/6q1/2K5/8 b - - 2 43',
  'g3e5',
  'Qe5',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Your queen centralizes safely because none of White''s threats create forcing continuations - the checks allow simple king moves and material trades are roughly equal.',
  1078,
  '00yPS_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/p7/2p1r1bp/3p2p1/8/1PP3BP/P4P2/3R1K2 w - - 0 35',
  'd1d4',
  'Rd4',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Although the checks look scary, your king has adequate escape squares and the opponent cannot create a lasting attack or win material.',
  961,
  '00ybx_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/4ppbp/1p1p1np1/pN1P4/7P/1P2B1P1/P6K/5B2 w - - 2 35',
  'e3b6',
  'Bxb6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the knight on b5 appears vulnerable after capturing, the opponent''s counterattacks lack forcing continuations and your king has adequate escape options.',
  743,
  '00ynd_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rrk1/pB4pp/2N2p2/2p5/6b1/1PN3P1/P1P2P1P/R3nK2 w - - 0 21',
  'c6a7',
  'Nxa7',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Capturing the pawn is safe because the opponent''s threats are all checks without mate, allowing your king to simply move away.',
  1283,
  '00zQz_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3rkbnr/1pp3pp/p4p2/4N3/4b3/8/PPP2PPP/RNB1R1K1 w k - 0 11',
  'e5d3',
  'Nd3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your knight reaches a strong central square where it''s protected by the c2 pawn and Black''s responses lack forcing continuations.',
  682,
  '00zVd_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn3k1r/pp2p2p/2p2np1/8/2B5/4q3/PQP3PP/RN3K1R b - - 3 14',
  'e3f4',
  'Qf4+',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'The check forces the king to move but creates no lasting attack since White''s king has multiple escape squares and your queen remains safe.',
  636,
  '00zxV_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6r/ppp1k1pp/3pBn2/2b2Qq1/4P3/2N5/PPP3PP/R4K1R b - - 4 16',
  'g5g6',
  'Qg6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the queen moves to an undefended square, White''s threats are all trades or checks without forcing continuations that win material.',
  1538,
  '010wy_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5qk1/p1pb2p1/5p2/r2N1P1p/2Pp3Q/2n5/P5PP/R4RK1 w - - 0 25',
  'h4h5',
  'Qxh5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Capturing the pawn is safe because your knight on d5 is well-protected and the opponent''s counterattacks lack forcing continuations.',
  824,
  '01194_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4R3/5ppk/7p/2p2q2/1n6/2Br2P1/5P1P/1Q4K1 w - - 0 35',
  'e8e3',
  'Re3',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Even though the rook can be captured, your opponent has no forcing continuation after the exchanges since your king remains safe and material stays roughly equal.',
  1243,
  '011J1_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1r3k1/4pp1p/3p2p1/8/q2bPP2/1N1R4/1PP2QPP/1K3R2 w - - 0 26',
  'f2d4',
  'Qxd4',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Your queen captures safely because after Black recaptures with the queen, you simply recapture with your rook, maintaining material equality.',
  1593,
  '011JG_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k5/1n3ppp/p7/3P4/4n3/8/P4PPP/1R3K2 w - - 0 30',
  'b1b4',
  'Rb4',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although Black''s knight can give checks from multiple squares, none of these checks are forcing since your king has adequate escape squares available.',
  793,
  '011ON_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r5/1p4bk/p2q2p1/3p1bQn/3B4/P1NP1N1P/1P6/K3R3 b - - 0 33',
  'c8c3',
  'Rxc3',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Capturing the knight is safe because your king has adequate escape squares and White''s queen check lacks a forcing continuation to create serious threats.',
  1532,
  '011o8_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r7/pp1Qp1B1/8/3kb3/4q3/8/PP3PP1/5K2 b - - 4 34',
  'd5c5',
  'Kc5',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Your king centralizes safely because White''s pieces lack coordination to create immediate threats, and the enemy queen on d7 is too far away to deliver checkmate.',
  1437,
  '01243_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rb4k1/2q3pp/P3pp2/3pN3/1Q1P4/4P3/2P2PPP/R5K1 w - - 2 26',
  'e5f3',
  'Nf3',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'While the knight retreats from its active post, none of Black''s threatening responses create immediate tactical wins since your king has adequate escape squares.',
  1090,
  '012ee_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1rk1/pbpn1p2/1p1bpn1Q/8/8/1B1P1NN1/PPP2PPP/R3K2R b KQ - 0 12',
  'f6g4',
  'Ng4',
  TRUE,
  NULL,
  NULL,
  'quietMove',
  'While the knight on g4 appears vulnerable to White''s attacking pieces, none of the threatened responses create immediate mate threats that cannot be parried.',
  1433,
  '012wC_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/3n1k2/p3p1p1/3p2P1/2pP2N1/PrP1KP2/1P4R1/8 w - - 4 41',
  'g4e5',
  'Ne5+',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'The knight check creates immediate threats while remaining protected by your pawn on d4, making any knight capture unprofitable for Black.',
  781,
  '0135c_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q2rk/pp3pbn/2p1b3/3p3P/3P1Q2/2NB1P2/PPP3P1/2KR3R b - - 2 21',
  'd8f6',
  'Qf6',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Although the queen appears exposed on f6, it''s well protected by the bishop on e6 and the opponent lacks forcing tactical continuations.',
  804,
  '0139J_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k5/bpp2B2/p1np4/4pR2/PP2P1q1/1NPP2P1/5RK1/8 b - - 6 30',
  'c6d8',
  'Nd8',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'The knight retreats to a safe square where it remains protected by the c7 pawn and White''s threats lack forcing continuations.',
  1184,
  '013hi_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2N3k1/1p5p/BP4p1/3n1p2/4p3/2n3P1/5P1P/6K1 b - - 5 37',
  'd5b6',
  'Nxb6',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Capturing the bishop is safe because your knight on c3 is already well-protected and the opponent has no forcing continuation afterward.',
  1538,
  '0147O_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r4/p1p3pp/Pp3r2/3pR3/Q2N4/8/1PPq1PPP/4R1K1 w - - 3 25',
  'd4c6',
  'Nc6+',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'The knight on c6 can simply retreat after giving check since Black has no forcing continuation to exploit its temporary advanced position.',
  1296,
  '014It_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/5ppp/p3b3/1p2P3/3n1PP1/N6P/PP6/R1B1R1K1 w - - 0 19',
  'e1d1',
  'Rd1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The rook move is structurally sound because Black''s most threatening responses either trade material equally or lack sufficient follow-up to create lasting danger.',
  824,
  '014KA_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r4k/qpr2p2/2nBpNpP/p2pP3/3n1Q2/5N2/5P1P/1R3RK1 w - - 0 31',
  'g1h1',
  'Kh1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Moving the king away from potential tactical threats is safe because the opponent''s pieces lack coordination for any immediate forcing attack on your position.',
  1076,
  '014pk_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4k3/pp3p1Q/1q2pP2/3p4/3P4/bP3NN1/r1n3PP/5RK1 w - - 1 25',
  'h7g8',
  'Qg8+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your queen remains safe on g8 because it''s protected by the knight on g3, and Black has no forcing way to trap or attack it further.',
  1194,
  '014vH_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r1k1/pp2qp2/3p2pB/2nP4/P1P5/2P2R2/5QPP/4rRK1 w - - 7 24',
  'f2d4',
  'Qd4',
  TRUE,
  NULL,
  NULL,
  'intermezzo',
  'While the opponent has several checks available, none create a forced winning sequence and your king has adequate escape routes.',
  1449,
  '0155R_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5pb1/p6p/1p4p1/7P/5BQ1/PP1q1PP1/6K1 w - - 1 36',
  'g3b8',
  'Qb8+',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Qb8+ is structurally safe because the check forces Black''s response but creates no lasting weaknesses since your queen can easily retreat afterward.',
  1171,
  '015hW_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r1r1k1/1p3p1p/p3p1pQ/3b4/7R/1P1P1P2/2P3PP/q3NK1R b - - 4 24',
  'a1h8',
  'Qh8',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'While the queen on h8 appears trapped, White''s checks are not forcing since your king has adequate escape squares and the attack lacks a decisive follow-up.',
  1079,
  '015jf_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r2k1/ppp5/1b6/5Npp/6p1/1P1p2P1/PB1Pn1KP/4R3 b - - 3 29',
  'd8f8',
  'Rf8',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The rook move activates your piece while the opponent''s knight checks lack forcing continuations since your king has adequate escape squares.',
  808,
  '016Im_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5k2/7p/1R4p1/4P1K1/5P1P/1pr5/8 w - - 2 51',
  'g4h5',
  'Kh5',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Your king advances safely because the opponent''s rook has no checks or forcing moves to exploit the more active position.',
  1169,
  '017AB_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r3r/pp3pp1/5k2/2pbq3/3N4/Q4PP1/PPP1N2p/R3R2K w - - 1 22',
  'e2f4',
  'Nf4',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Although the knight on f4 appears vulnerable to capture, your pieces can recapture and the opponent''s queen has no forcing follow-up afterward.',
  1150,
  '017Ut_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5q1k/pr4pp/2p4B/8/3Q3P/2P5/P1PK4/4R3 w - - 5 30',
  'e1e4',
  'Re4',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Although the opponent''s checks look dangerous, your king has adequate escape squares and the checks aren''t part of a forcing mating attack.',
  1593,
  '017Vq_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/8/1p6/4k3/2p4P/rP2RK2/8 b - - 1 49',
  'e4d3',
  'Kd3',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Your king advances safely because the opponent''s rook lacks forcing checks and your rook on e2 controls the critical squares.',
  1080,
  '017c1_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rqk/1p4p1/B1n3Qp/3p4/8/2P2P2/P6P/6RK b - - 0 29',
  'c6e7',
  'Ne7',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Although White''s checks look scary, your king has adequate escape squares and the opponent cannot create a mating net after the forcing sequence ends.',
  1372,
  '017zX_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rnb3k1/pp3pp1/2p2p1p/8/3P4/2PBrN2/PP4PP/R3R1K1 b - - 1 15',
  'e3e1',
  'Rxe1+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Trading your rook for White''s rook eliminates material equally while your king remains safe from any immediate tactical threats.',
  1202,
  '0181c_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'n1r3k1/7p/q1bQ2p1/8/P2PP3/5P2/6PP/2R3K1 b - - 0 40',
  'a6b7',
  'Qb7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although White can capture your bishop or rook, those pieces can simply retreat and White''s queen has no forcing continuation afterward.',
  1216,
  '018ZF_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r3k1/1Q3ppp/2pB4/2Pp1b1n/3p3K/P4P2/4q1PP/R3R3 b - - 3 24',
  'g7g5',
  'g5+',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'The check forces White''s king to capture material, but your remaining pieces maintain sufficient defensive coordination to avoid immediate tactical disasters.',
  981,
  '0192c_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4r1k/1p2b1p1/4p1Qp/1qppP3/p4P2/2P1P1P1/PP4P1/1K1R3R b - - 0 20',
  'f8c8',
  'Rfc8',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'Although White''s queen threatens multiple checks, none lead to mate because your king has adequate escape squares and the checks aren''t forcing.',
  1441,
  '0199s_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3q4/5kpp/p1p5/1p1n4/2p1Q1P1/P6P/1PPB4/1K6 w - - 0 33',
  'e4f5',
  'Qf5+',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'The check forces Black''s king to move but creates no lasting attack since your queen remains safe and Black''s pieces cannot coordinate for an immediate counterattack.',
  1565,
  '019Oa_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3k4/p1pp3p/1p3K2/8/5P2/8/8/8 b - - 4 44',
  'a7a5',
  'a5',
  TRUE,
  NULL,
  NULL,
  'quietMove',
  'Although this advance looks slow, your king has sufficient mobility to avoid being trapped by White''s advancing pawns and king centralization attempts.',
  1213,
  '019Qi_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r4k1/5p1p/4p1p1/p1p1P3/2Pn1P2/PPR1Q1P1/7q/1R3K2 w - - 4 30',
  'c3d3',
  'Rd3',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Rd3 appears vulnerable but none of Black''s responses create immediate mate threats, giving you time to consolidate your position safely.',
  1454,
  '019V8_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5b1r/1Q3p2/p3pk1p/1p1p2p1/3q4/1P3PPP/P5P1/2RK1B1R w - - 0 22',
  'd1c2',
  'Kc2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the king faces several checks, none of them are forcing since you can simply block or move away without losing material.',
  1399,
  '019cy_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5pp1/7p/2n5/rnN1PP2/3PK2P/6B1/2R5 w - - 3 40',
  'c4e5',
  'Ne5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Ne5 centralizes your knight while remaining protected by the f4 pawn, and Black''s counterplay lacks forcing continuations against your solid position.',
  1471,
  '019se_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r3/pp5p/5k2/2p1r3/3p4/PP1P4/3KR2P/5R2 b - - 1 31',
  'f6g5',
  'Kg5',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Although the king moves into the center where it faces checks, none of the opponent''s forcing moves lead to immediate mate threats.',
  1010,
  '01A3W_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k2r1r/p2n1Q1p/1pqbp3/8/3P4/2P2N2/P2B1PPP/R4RK1 w - - 1 19',
  'f7h5',
  'Qh5',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Although the queen moves to an exposed square, White''s king has adequate escape routes and the opponent''s tactical threats lack sufficient forcing power.',
  990,
  '01Ag5_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bq1rk1/pp1p1ppp/2n1pn2/4P3/2B5/2B5/PPP2PPP/R2QK1NR b KQ - 0 9',
  'f6e4',
  'Ne4',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'The knight jumps to a central square where it''s well-protected by your pawn and creates tactical threats without exposing your position.',
  1376,
  '01Az7_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/1B2ppbp/p2p2p1/3P4/1P2P3/P3B3/4qPPP/1Q1b2K1 w - - 1 28',
  'b7a6',
  'Bxa6',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Capturing on a6 is safe because the opponent''s counterattacks are all non-forcing and your king has adequate escape squares available.',
  1256,
  '01B6x_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/pp6/6p1/5pN1/b1r5/7P/3R2P1/7K b - - 1 37',
  'a4c6',
  'Bc6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the bishop moves to an active square, none of White''s threatening responses create immediate mate threats or win material by force.',
  1088,
  '01BDz_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p7/1p3Nnp/1B4p1/1P4P1/P3p1bP/2k1K3/8 b - - 1 42',
  'c2b2',
  'Kb2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your king retreat to b2 is safe because White''s pieces lack coordination to create immediate threats and you maintain good piece activity.',
  1066,
  '01BRf_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rqrk2/pb3ppB/1pn1pB1p/4N3/2PP1P2/8/P1Q3PP/2KR3R b - - 0 18',
  'g7f6',
  'gxf6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Capturing the bishop removes a key attacking piece from White''s position, and the resulting knight forks lack sufficient follow-up to create serious threats.',
  966,
  '01BTS_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5k2/p7/6RN/6K1/1pq5/8/P7/8 b - - 12 54',
  'c4a2',
  'Qxa2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although White has several checks available, your king has sufficient escape squares and the checks lack forcing continuation to create serious threats.',
  1563,
  '01BWS_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r1r1/pp1kRp1p/2n2p2/2pN3q/2P3bN/1P4P1/P2P1P1P/R3Q1K1 b - - 0 18',
  'e8e7',
  'Rxe7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Capturing the rook is safe because none of the opponent''s three responses create immediate mate threats or win material by force.',
  1211,
  '01Bcd_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5Q1R/pr5p/6p1/5p1k/q6P/2P2PPK/8 w - - 6 39',
  'f7f5',
  'Qf5',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Although Black''s queen can give checks, your king has adequate escape squares and the checks aren''t part of a forcing mating attack.',
  1588,
  '01BeL_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'rn1qk2r/ppp2ppp/5b2/3P4/4P3/5b1P/PPP1QPP1/RN2KB1R w KQkq - 0 10',
  'g2f3',
  'gxf3',
  TRUE,
  NULL,
  NULL,
  'trappedPiece',
  'Capturing the bishop eliminates a dangerous attacking piece, and while your king position opens slightly, the opponent lacks forcing continuations to exploit it.',
  1039,
  '01Bmi_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r1k2r/1p2bppp/1q1p4/p2Pp1P1/5n1P/1N3P2/PPPQ4/2KR1B1R w k - 0 17',
  'd2a5',
  'Qxa5',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'The queen capture is safe because after Black recaptures with the queen, you''re simply trading queens without any tactical complications for either side.',
  1497,
  '01Btz_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2rq1rk1/1b3ppp/p2pp3/bp1n4/3PQ1N1/PP1B4/1BP2PPP/R4RK1 b - - 3 17',
  'f7f5',
  'f5',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'The pawn advance is structurally sound because White''s queen has no forcing continuation after capturing, and your king position remains secure.',
  1466,
  '01CKc_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1n3r1k/p5pp/8/7Q/4P3/2NP4/PPPB2qP/R2KRr2 w - - 3 21',
  'c3d5',
  'Nd5',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Your knight on d5 becomes well-protected by the bishop on d2, and Black''s counterplay lacks the forcing continuation needed to create serious threats.',
  1459,
  '01CQ7_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2r1k2/5p1p/p4p2/1pP1p3/3Nb3/P3P3/1P3PPP/2RR2K1 w - - 0 20',
  'd4e2',
  'Ne2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although retreating the knight allows Black''s rook to give check, your king has safe squares and Black gains no material or positional advantage.',
  1167,
  '01Cq8_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3q1r1/1ppn3k/p2p3b/3Pp1Bp/1PP1N2P/5P1Q/P7/2K2RR1 w - - 9 27',
  'h3f5',
  'Qf5+',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Your queen delivers check from a safe square because it''s well protected by your knight on e4 and the opponent has no forcing continuation after the king moves.',
  1499,
  '01Cqi_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2b5/8/6p1/1R6/3kP3/5PPn/8/3K4 w - - 1 54',
  'd1d2',
  'Kd2',
  TRUE,
  NULL,
  NULL,
  'pin',
  'The king centralizes safely because Black''s pieces lack coordination to create immediate threats and the position offers sufficient maneuvering space.',
  1232,
  '01CvZ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4R3/6p1/5bk1/N6p/8/1P6/6PP/3r1K2 w - - 1 45',
  'f1f2',
  'Kf2',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'While the king faces several checks after Kf2, none of them lead to forced mate or significant material loss.',
  986,
  '01DJq_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pR6/8/P7/2Pb1rk1/1P1K4/8/8 b - - 0 39',
  'g4f5',
  'Kf5',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Kf5 activates your king safely because White''s rook lacks forcing checks and your king remains centralized without walking into immediate tactical threats.',
  819,
  '01DXj_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k4r1/3p1p2/1Bn4p/5q2/5P2/1Q4P1/P7/R5K1 w - - 2 29',
  'a1e1',
  'Re1',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Re1 is structurally safe because the opponent''s threats lack forcing continuations and your king has adequate escape squares from the checks.',
  1257,
  '01Dcf_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r1k/2p3p1/7p/p4N2/Pb1B1n2/3B1b2/1PP4P/R5K1 b - - 0 23',
  'h8g8',
  'Kg8',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although White''s knight can capture on g7 or h6 with check, these moves don''t create any forcing tactical sequences that win material.',
  1407,
  '01EEp_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6k/4q1pp/1n1pBp2/2p1nP2/1p2R2Q/1P5P/r5P1/2B1R1K1 b - - 6 31',
  'g7g5',
  'g5',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Although g5 weakens your kingside, White''s attack lacks forcing continuations since the queen and rook cannot create immediate mate threats.',
  1329,
  '01EMd_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/pp1q2pp/3p1p2/2p1nP2/5Q2/2P4P/PP1N1PP1/4RRK1 b - - 3 17',
  'd6d5',
  'd5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The knight on e5 is adequately protected by your pieces, and White''s threats lack the forcing continuation needed to create serious problems.',
  1185,
  '01F1N_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5n1k/6p1/7p/8/Qb1P2N1/2q1B2P/6P1/6K1 w - - 0 31',
  'g1h1',
  'Kh1',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Moving the king away from potential discoveries removes it from the immediate tactical zone while your opponent''s threats lack forcing continuations.',
  1273,
  '01FB6_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k2r2r/1Pp2pb1/1n1p3p/3Pq1p1/1Q1NP3/2P2P2/P4R1P/R3K3 b Q - 0 22',
  'e5d5',
  'Qxd5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Taking the pawn with your queen is safe because none of White''s candidate responses create immediate forced threats against your exposed king.',
  997,
  '01FCo_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/5p2/1kbB2p1/4Pp1p/p2P1P2/1pR3P1/1Kn4P/8 b - - 13 58',
  'c6d5',
  'Bd5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Bd5 centralizes your bishop safely because the opponent''s threats are all non-forcing and your knight on c2 adequately defends your position.',
  1038,
  '01GQI_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2r5/p2q1k1p/1p2p1p1/3b4/4n3/Q3PN2/5PPP/3R2K1 b - - 7 27',
  'd7c7',
  'Qc7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Qc7 centralizes your queen safely because none of the opponent''s tactical threats create immediate mate or win material by force.',
  1191,
  '01GT7_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/pR2bppp/4p3/3N4/8/8/P4PPP/4R1K1 b kq - 0 20',
  'e7d6',
  'Bd6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Bd6 blocks the dangerous diagonal and centralizes your bishop while the opponent''s tactical threats lack the forcing power to create immediate mate.',
  1125,
  '01GXf_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6rk/1p3p2/1qb1pP1p/p2p2B1/P2P2Q1/2P5/7P/R4RK1 w - - 0 26',
  'g1h1',
  'Kh1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Moving the king away from the center removes it from potential back-rank tactics while your pieces remain well-coordinated for the attack.',
  975,
  '01GiU_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4Q3/6bk/6pp/pp6/8/3qBP1P/PP6/K1R5 w - - 0 37',
  'c1c7',
  'Rc7',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Your rook attacks the bishop while your king has sufficient escape squares, and Black''s checks lack forcing continuations to create real threats.',
  1411,
  '01Gqt_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k1r3r/ppp4p/3np1p1/Pb1pQ2P/3P4/2P5/1P1K1PP1/R6R w - - 1 22',
  'd2c2',
  'Kc2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The king centralizes safely because the opponent''s bishop checks lack forcing continuations and your pieces adequately cover the key squares.',
  1008,
  '01Gvc_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r1b1r2/3P2pk/7p/4R3/P6P/4RpP1/5P2/6K1 b - - 3 44',
  'd8b6',
  'Bb6',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Although the bishop moves to an active square, your rook on f8 and bishop work together to maintain adequate defense against White''s tactical threats.',
  1174,
  '01GwB_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/p2p1pp1/1p3q1p/3Np3/1P2P3/P4P2/4Q1PP/R4R1K b - - 1 19',
  'f6d8',
  'Qd8',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although White''s knight forks look scary, your queen retreats to safety while the knight has no forcing follow-up after the initial checks.',
  828,
  '01H0Y_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r3/6K1/8/5RP1/1PpP4/P1P3k1/8/4b3 w - - 5 52',
  'g7f7',
  'Kf7',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Your king remains safe because the opponent''s checks lack forcing continuations and your rook controls key escape routes.',
  1583,
  '01H66_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3k2r/pppqbppp/2n1b3/3p2PQ/1P1Pp2P/2P1P3/P4PB1/RNB1K1NR w KQkq - 1 11',
  'h5e2',
  'Qe2',
  TRUE,
  NULL,
  NULL,
  'trappedPiece',
  'The queen retreat to e2 is structurally sound because none of the opponent''s tactical responses create forcing threats against your well-defended position.',
  1531,
  '01HgH_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2k2n1r/prp3pp/8/Q1RP4/2N1Pq2/P7/1P3PPP/5RK1 w - - 3 28',
  'a5a6',
  'Qa6',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Your king has sufficient escape squares and the opponent''s checks lack forcing continuations to create a meaningful attack.',
  691,
  '01I0q_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/1pp2r2/p3n3/3pP1qp/2P2R1P/8/PP1Q2P1/5RK1 b - - 0 22',
  'g5f4',
  'Qxf4',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Capturing the rook is safe because after the queen exchange your material advantage is decisive, and no forcing tactics exist.',
  1302,
  '01I9O_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/pp3pp1/3b3p/3Bn3/P2N1q2/2P4P/1P3PP1/RN1Q1RK1 w - - 1 17',
  'b1d2',
  'Nd2',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'The knight retreats to safety while the opponent''s tactical threats lack sufficient force to create immediate danger against your well-coordinated pieces.',
  974,
  '01IFU_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/pp2qpk1/2p2N1p/1n1nPPpQ/1P3P2/PB5P/6K1/8 w - - 1 38',
  'b3d5',
  'Bxd5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Capturing on d5 removes a dangerous centralized knight and your bishop remains well-protected by the queen on h5.',
  1232,
  '01IUe_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1k2r3/1p3ppp/3p4/2n5/1rPN4/1P3P2/P5PP/2KR1R2 w - - 1 23',
  'd4b5',
  'Nb5',
  TRUE,
  NULL,
  NULL,
  'attraction',
  'Although the knight appears vulnerable on b5, none of Black''s responses create immediate forced threats against your king position.',
  1343,
  '01IX7_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/3R3p/6pk/5p2/5PP1/1r5P/r2B1K2/8 b - - 0 46',
  'b3h3',
  'Rxh3',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Capturing the pawn is safe because White''s counterplay lacks forcing continuations and your king has adequate escape squares from any checks.',
  889,
  '01Ie5_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/p6p/2K2p1P/P3k3/2P5/8/8 w - - 0 43',
  'c3c4',
  'c4',
  TRUE,
  NULL,
  NULL,
  'quietMove',
  'Pushing the pawn forward is structurally safe because your king maintains good centralization and the opponent cannot create any immediate forcing threats.',
  907,
  '01ImN_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/ppq1ppb1/2p3nN/2Pp3p/3Pn2N/1P2P2P/PB3QP1/R4RK1 b - - 9 23',
  'g8h7',
  'Kh7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although White threatens multiple knight forks, none create immediate forced wins since your pieces can retreat and the attacking knights themselves become vulnerable.',
  1248,
  '01J3q_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2k5/8/1r2p2R/6p1/3K4/1p4PP/1N6 w - - 0 41',
  'd3c4',
  'Kc4',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'While the king faces checks from Rc5+ and Rb4+, these are not forcing since you can simply move away without losing material or position.',
  1397,
  '01JzG_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/ppq2ppp/3bp3/3p1nP1/3P3P/2P1B3/PP2Q1P1/R4RK1 w - - 1 19',
  'e3f2',
  'Bf2',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'Retreating the bishop to safety is sound because none of the opponent''s responses create forcing threats that can''t be handled with simple defensive moves.',
  1373,
  '01KFo_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/KP2r1pk/5p2/7p/4b2P/3Q4/8/8 w - - 3 72',
  'd3d4',
  'Qd4',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Although the queen moves closer to Black''s pieces, none of the opponent''s responses create immediate checkmate threats against your king.',
  1157,
  '01Kjm_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/6bp/1p2p1p1/1Pp5/2P4q/4NQ1P/5PP1/1R4K1 w - - 0 32',
  'f3e2',
  'Qe2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your queen retreats to safety while the opponent''s threats lack forcing continuations since your king has adequate escape squares and defensive resources.',
  1082,
  '01KyF_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rr2/RQ4pk/2p2q1p/8/8/1P1P4/2P2PPP/5RK1 w - - 3 29',
  'b7b4',
  'Qb4',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Moving your queen to b4 appears safe because Black''s tactical shots like Qxf2+ lack sufficient follow-up to create serious threats against your well-placed king.',
  1156,
  '01Kz0_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6r/ppp1kBp1/2np4/4p3/4P1p1/P2P3q/1PPN1P2/R2Q1RK1 w - - 0 17',
  'f7d5',
  'Bd5',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Although Black''s queen creates immediate threats, your king has adequate escape squares and the opponent lacks forcing continuations to convert the attack.',
  727,
  '01LBw_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2R5/p5pk/2p1r1q1/4p1pn/1P4Q1/P4P1P/6P1/2R4K w - - 7 37',
  'c1d1',
  'Rd1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your rook retreats safely because Black''s tactical threats lack forcing continuations and your king has sufficient escape squares from the checks.',
  943,
  '01LGS_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r3r1k1/1pqb1p1p/4p1nQ/p1bp3N/3p4/P2B1P2/1PP2P1P/R3R1K1 b - - 0 17',
  'c7e5',
  'Qe5',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your queen on e5 is well-protected by the bishop on d5, and White''s threats lack forcing continuations to create real danger.',
  1148,
  '01LO7_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/p6k/2pr2p1/4Np1p/4n2P/2n1P1P1/P4PB1/2R3K1 w - - 4 37',
  'c1c2',
  'Rc2',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although Black can capture knights on g3 or f2, these pieces can simply move away since the threats aren''t forcing.',
  1059,
  '01LPz_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4r3/1R2bkpp/1Q1p4/B4p2/4nNP1/7P/2q2P2/1R4K1 w - - 1 36',
  'b6d4',
  'Qd4',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The queen centralizes safely because Black''s counterplay lacks forcing continuations and your king has adequate escape squares from the checks.',
  1163,
  '01LVo_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6k1/5ppp/rp1q1nb1/3p4/3P4/P3P2P/5PP1/R1Q2RK1 b - - 1 24',
  'd6d7',
  'Qd7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Placing the queen on d7 is structurally sound because it maintains central control while staying protected, and White''s responses lack forcing continuations.',
  889,
  '01LXW_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4rrk1/ppp1qppp/8/6N1/4N1P1/b2Q3P/P4P2/1R4K1 b - - 0 24',
  'f7f6',
  'f6',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Although f6 kicks the knight and weakens your kingside, White''s pieces lack coordination to create any immediate mating threats against your king.',
  876,
  '01LlS_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2qb2r/6k1/p2p1p2/1ppN1Pp1/4P1Q1/2PP3P/P5P1/3R1RK1 w - - 6 29',
  'd5f4',
  'Nf4',
  TRUE,
  NULL,
  NULL,
  'trappedPiece',
  'Nf4 centralizes the knight safely since it''s protected by the g5 pawn and none of the opponent''s responses create immediate tactical threats.',
  1185,
  '01Lo7_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/5kp1/1P2p1Rp/7P/1K4P1/P7/1r6 w - - 3 57',
  'b3c4',
  'Kc4',
  TRUE,
  NULL,
  NULL,
  'quietMove',
  'Your king centralizes safely because the opponent''s rook checks lack forcing continuations and cannot create immediate mating threats.',
  1054,
  '01LtT_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/2p5/1p2B3/p7/5r2/P4pN1/1PP4k/1K4R1 w - - 1 59',
  'g3h5',
  'Nh5',
  TRUE,
  NULL,
  NULL,
  'hangingPiece',
  'Your knight retreats to a safe square where it remains protected by your pawn and maintains useful defensive coverage.',
  1171,
  '01M89_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r5k1/p2qppbp/1p1p1np1/2p5/2Pn4/P1NP2PP/1P2PP2/1RBQ1RK1 w - - 0 14',
  'g1h2',
  'Kh2',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Although the king move allows several checks, none of them lead to forced mate and your king can safely navigate to security.',
  1486,
  '01MRs_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1q5k/p4pp1/8/3p3n/6B1/P7/2QB1PPb/5K2 b - - 0 29',
  'h5f6',
  'Nf6',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'The knight retreats to a safe square where it remains protected while the opponent''s checks lack any forcing continuation to create real threats.',
  1061,
  '01MaH_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/1K3Npk/5n2/R6p/7r/p7/8/8 b - - 1 48',
  'h4b4',
  'Rb4+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your rook remains safe on b4 because White''s king cannot approach it and the opponent lacks any forcing way to trap or win the rook.',
  918,
  '01NVd_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/8/pkr5/4KB2/1P4P1/8/2P5/8 b - - 5 57',
  'c6c7',
  'Rc7',
  TRUE,
  NULL,
  NULL,
  'pin',
  'Placing the rook on c7 is structurally safe because it remains well-protected by the king and White lacks forcing tactics to exploit its position.',
  1251,
  '01NYs_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '8/3R2p1/2p2pkp/1bB5/pP1K2P1/P4P2/4r2P/8 w - - 7 39',
  'd7c7',
  'Rc7',
  TRUE,
  NULL,
  NULL,
  'skewer',
  'Your rook repositions safely because the opponent''s counterplay lacks forcing continuations and your king has adequate escape squares from any checks.',
  776,
  '01Nco_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r2q1r2/pp1k4/2p4Q/3pn3/8/2P3PP/PP1N4/2KR1R2 w - - 2 28',
  'c1b1',
  'Kb1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Moving the king away from the center removes it from potential discovered attacks and your rooks adequately defend the back rank.',
  1052,
  '01OKt_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3Q4/p5k1/1p2p1pn/1P1p1p1R/3P1P2/qN2r3/P1r3PP/R5K1 w - - 2 40',
  'h5h6',
  'Rxh6',
  TRUE,
  NULL,
  NULL,
  'defensiveMove',
  'Although you''re sacrificing the rook, Black''s most dangerous pieces get traded off and their attack loses all momentum without forcing continuations.',
  1073,
  '01OYe_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r3r/4bk2/1RQ1p3/3pP2p/P2n4/5p1P/6P1/R5K1 w - - 0 31',
  'c6b7',
  'Qb7',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The queen remains safe on b7 because White''s king has adequate escape squares and Black''s tactical threats lack the forcing power to create immediate mate.',
  708,
  '01P8L_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r2/ppN1r1kp/2n1p1p1/3p1qNn/3P3P/5P2/PPPQ4/2K1R2R b - - 0 18',
  'h5f4',
  'Nf4',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although the knight on f4 appears vulnerable to capture, it''s well protected by your queen on f5, making the exchange favorable for you.',
  1153,
  '01P93_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5r2/2p2pbk/4p1p1/5n1p/1q3P1P/pP3Q2/P5P1/1BBR3K b - - 1 28',
  'f8d8',
  'Rd8',
  TRUE,
  NULL,
  NULL,
  'pin',
  'The rook move to d8 is structurally sound because none of the opponent''s responses create immediate forcing threats against your exposed king.',
  1324,
  '01PBg_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '2bq1r2/r5bk/1p1P3p/pPpBppp1/P1P5/5PB1/6PP/R2Q1RK1 b - - 0 21',
  'e5e4',
  'e4',
  TRUE,
  NULL,
  NULL,
  'discoveredAttack',
  'The pawn advance is structurally sound because your pieces adequately defend the e4 square and White lacks forcing tactical continuations.',
  1256,
  '01PTR_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1kr5/3n1b2/1p1Pp1p1/p3n3/2P2Q2/1P6/PK6/3R4 w - - 0 34',
  'b2a1',
  'Ka1',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The king retreat removes it from central dangers while the opponent''s main responses only win a pawn without creating immediate tactical threats.',
  828,
  '01PhQ_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '6r1/8/p1p1k3/P1B3pr/1P2ppRP/2P5/7K/6R1 w - - 2 44',
  'g4f4',
  'Rxf4',
  TRUE,
  NULL,
  NULL,
  'intermezzo',
  'Capturing the pawn is safe because after the natural recapture, your rook escapes easily and the opponent gains no meaningful attacking tempo.',
  1112,
  '01Qta_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '5rk1/p3Q1pp/2p5/3q4/4p1B1/6PP/4P1K1/8 b - - 3 31',
  'e4e3',
  'e3+',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'The check forces White''s king to move but creates no lasting weaknesses since your pawn will be well-placed and White lacks forcing continuations.',
  990,
  '01Qwv_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r6k/6pp/p7/1p6/Q1b5/7P/Pq4P1/R3R2K w - - 0 28',
  'a4d1',
  'Qd1',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'Your queen retreat maintains material balance since after any capture you can recapture, and Black''s threats lack the forcing continuation needed for a decisive attack.',
  1590,
  '01R8j_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4rk1/5qpp/p1p1p3/3pB3/6Q1/8/PPP2PPP/R3R1K1 w - - 4 18',
  'g4g3',
  'Qg3',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Qg3 is structurally safe because the queen remains protected by the f2 pawn and Black''s counterplay lacks forcing continuations.',
  988,
  '01S2P_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3k4/5p2/3Pb3/4P1p1/N7/4K3/8/8 b - - 9 54',
  'e6d7',
  'Bd7',
  TRUE,
  NULL,
  NULL,
  'deflection',
  'The bishop retreats to a safe square where it remains protected and White''s knight has no immediate forcing tactical shots.',
  1088,
  '01SLc_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '1r4k1/5pp1/2Bp3p/q2P4/8/1Pb5/P2Q2PP/1K1R4 w - - 0 27',
  'd2c2',
  'Qc2',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Your queen move to c2 is structurally safe because the opponent''s threats are all non-forcing checks that allow your king to simply escape.',
  1326,
  '01StK_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1bqk1nr/pp3ppp/2nbp3/1Bp5/3pP3/5NN1/PPPP1PPP/R1BQK2R w KQkq - 4 7',
  'b5c6',
  'Bxc6+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The bishop capture is safe because you''re simply trading your bishop for Black''s knight while giving check, with no tactical complications arising.',
  1168,
  '01Suf_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r4r1k/1p2q2p/1Qp5/p4p2/2b1p3/P1P1P2P/5P1N/1K1R2R1 b - - 0 27',
  'c4d3',
  'Bd3+',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Your bishop on d3 is well protected by the c4 square retreat, and White''s king position offers no forcing counterplay after the check.',
  1431,
  '01TLc_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '4k3/6R1/4B1K1/1r4p1/6P1/8/3b4/8 b - - 15 45',
  'b5b6',
  'Rb6',
  TRUE,
  NULL,
  NULL,
  'fork',
  'The rook moves to a safe square where White''s checks lack forcing continuations since your king has adequate escape routes.',
  1521,
  '01TRg_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  '3r1r1k/ppp2Pb1/7p/4pbNR/4n3/BPP2P2/P3K1P1/R7 w - - 0 23',
  'g5e4',
  'Nxe4',
  TRUE,
  NULL,
  NULL,
  'fork',
  'Although capturing on e4 exposes your king to checks, the opponent''s threats lack forcing continuations and your pieces remain well-coordinated defensively.',
  1066,
  '01TSj_safe',
  NULL
);
INSERT INTO safe_or_blunder_drills
  (fen, proposed_move_uci, proposed_move_san, is_safe,
   refutation_move_uci, refutation_move_san, pattern_tag,
   explanation, difficulty, source_puzzle_id, continuation_moves_uci)
VALUES (
  'r1b2rk1/1p2bppp/pqnp4/3Np3/2B1PP2/PN6/1PP2nPP/R1BQ1R1K w - - 5 13',
  'f1f2',
  'Rxf2',
  TRUE,
  NULL,
  NULL,
  'sacrifice',
  'Capturing the knight eliminates a key attacking piece, and while the opponent can recapture, none of their responses create immediate tactical threats.',
  1388,
  '01TmZ_safe',
  NULL
);
