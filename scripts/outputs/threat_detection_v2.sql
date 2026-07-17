-- Threat Detection v2 — 872 drills

CREATE TABLE IF NOT EXISTS threat_detection_drills (
  id                    SERIAL PRIMARY KEY,
  fen                   TEXT NOT NULL,
  opponent_move_san     TEXT NOT NULL,
  opponent_move_uci     TEXT NOT NULL,
  has_threat            BOOLEAN NOT NULL,
  threat_type           TEXT,
  correct_threat_piece  TEXT,
  correct_threat_square TEXT,
  correct_option_text   TEXT NOT NULL,
  wrong_option_1        TEXT NOT NULL,
  wrong_option_2        TEXT NOT NULL,
  no_threat_is_correct  BOOLEAN NOT NULL DEFAULT FALSE,
  difficulty            INTEGER NOT NULL,
  source_puzzle_id      TEXT,
  created_at            TIMESTAMP DEFAULT NOW()
);

TRUNCATE TABLE threat_detection_drills RESTART IDENTITY;

INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r6k/pp2r2p/4Rp1Q/3p4/8/1N1P2R1/PqP2bPP/7K b - - 0 24',
  'Bxg3',
  'f2g3',
  TRUE,
  'hanging',
  'rook',
  'e6',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1810,
  '00008'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/6k1/2b1pp2/8/P1N3p1/5nP1/4RP2/Q4K2 w - - 2 38',
  'Rxe6',
  'e2e6',
  TRUE,
  'hanging',
  'bishop',
  'c6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1459,
  '001m3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'k1r1b3/p1r1nppp/1p1qpn2/2Np4/1P1P4/PQRBPN2/5PPP/2R3K1 w - - 0 19',
  'Ba6',
  'd3a6',
  TRUE,
  'hanging',
  'rook',
  'c8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1875,
  '001xO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4R1k1/p5pp/3B4/5q2/8/5P1P/6K1 b - - 5 40',
  'Kf6',
  'g7f6',
  TRUE,
  'hanging',
  'rook',
  'e7',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1081,
  '001xl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kb1r/p4ppp/b1p1p3/3q4/3Q4/4BN2/PPP2PPP/R3K2R b KQkq - 0 11',
  'c5',
  'c6c5',
  TRUE,
  'hanging',
  'queen',
  'd4',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1046,
  '003jb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1R6/1p2k2p/p2n2p1/4K3/8/6P1/P6P/8 w - - 10 37',
  'Rh8',
  'b8h8',
  TRUE,
  'hanging',
  'knight',
  'd6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1007,
  '003jv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rr1k/pQpn2pp/3p1q2/8/8/2P5/PP3PPP/RN3RK1 w - - 1 16',
  'Qxc7',
  'b7c7',
  TRUE,
  'hanging',
  'knight',
  'd7',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1209,
  '004kB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rk2/p1q5/1p3Q1b/8/1p5N/2P1p3/P3P3/2K5 b - - 0 43',
  'Qf7',
  'c7f7',
  TRUE,
  'hanging',
  'queen',
  'f6',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1204,
  '005Bm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rk2r/2qn1pp1/p1Q1R3/3n3p/8/8/PP4PP/5R1K b k - 0 23',
  'fxe6',
  'f7e6',
  TRUE,
  'hanging',
  'queen',
  'c6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1142,
  '005nD'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1q3k1/4bppp/pp2pn2/4B3/8/2N2Q2/PPPR1PPP/6K1 b - - 0 18',
  'Nd7',
  'f6d7',
  TRUE,
  'hanging',
  'bishop',
  'e5',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1401,
  '0068B'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b4r/pp1k2pp/2nb2q1/1B1p2B1/3p3Q/8/PPP2PPP/3RR1K1 b - - 5 17',
  'h6',
  'h7h6',
  TRUE,
  'hanging',
  'bishop',
  'g5',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1858,
  '006fF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/1p1rqpp1/p3pnp1/2PN4/8/1Q5P/PP3PP1/3RR1K1 b - - 0 24',
  'Qxc5',
  'e7c5',
  TRUE,
  'hanging',
  'knight',
  'd5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1055,
  '008Y3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/pp1r2kp/q2P1ppb/4p3/2N1P3/1Q5P/PPR2PP1/6K1 w - - 3 32',
  'Nxe5',
  'c4e5',
  TRUE,
  'hanging',
  'rook',
  'd7',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1885,
  '0095W'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1qk2r/pp3ppp/3bp1b1/3p4/3Pn2N/3BB3/PPP2PPP/RN1Q1RK1 w kq - 4 10',
  'Nxg6',
  'h4g6',
  TRUE,
  'hanging',
  'rook',
  'h8',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1960,
  '009XT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1R6/6pk/2p4p/3bP2r/5B1P/2P2qP1/P4P1Q/4R1K1 w - - 2 40',
  'Re3',
  'e1e3',
  TRUE,
  'hanging',
  'queen',
  'f3',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  917,
  '009lk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/1p3p1p/p1p3p1/8/6bP/Q3b3/PP2B1P1/R3K2R w KQ - 2 20',
  'g3',
  'g2g3',
  TRUE,
  'hanging',
  'bishop',
  'g4',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1378,
  '009zS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/2q2ppp/p3bp2/2P2N1Q/Ppp5/8/1PP2PPP/R2R2K1 b - - 6 21',
  'Qxc5',
  'c7c5',
  TRUE,
  'hanging',
  'knight',
  'f5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1491,
  '00AFG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/1q3ppp/p2rp3/Qp1B4/7P/P4P2/1PP3P1/1K1R3R b - - 0 21',
  'Rxd5',
  'd6d5',
  TRUE,
  'hanging',
  'rook',
  'd1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1373,
  '00Bg4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3k2q1/pb1p3p/1p1P4/2p5/2P2Q1K/8/P7/5R2 b - - 2 36',
  'Bg2',
  'b7g2',
  TRUE,
  'hanging',
  'rook',
  'f1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1649,
  '00EEp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/p2Q1p1p/1p2p1p1/8/1P1P4/P3P3/1B2Nb1q/2KR1R2 w - - 0 19',
  'Rh1',
  'f1h1',
  TRUE,
  'hanging',
  'queen',
  'h2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1551,
  '00EXS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/6k1/1p1pr1p1/p1p2p2/PnP1p1P1/1P6/3R1PBP/4R1K1 b - - 0 29',
  'Nd3',
  'b4d3',
  TRUE,
  'hanging',
  'rook',
  'e1',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1402,
  '00Erm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/4qpp1/3p3p/8/2BP4/1Pn5/2Qn1PPP/6K1 w - - 0 29',
  'Qxc3',
  'c2c3',
  TRUE,
  'hanging',
  'knight',
  'd2',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  978,
  '00F2o'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4R1k1/p4r1p/1pp2rp1/8/5B1q/4QP1P/P1P2PK1/8 b - - 2 28',
  'Rf8',
  'f7f8',
  TRUE,
  'hanging',
  'bishop',
  'f4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1989,
  '00Feu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p1r2p2/4r3/2P1PK2/1P1R4/3R2pk/8/8 w - - 2 46',
  'Rg4',
  'd4g4',
  TRUE,
  'hanging',
  'rook',
  'e6',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1587,
  '00Gc5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'R7/4k3/5p2/3p2p1/4b2p/2K1P2P/5PP1/8 w - - 2 47',
  'f3',
  'f2f3',
  TRUE,
  'hanging',
  'bishop',
  'e4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1052,
  '00Gt0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5bk1/2R4p/6p1/8/2b1NP1P/4P1K1/r7/8 b - - 2 45',
  'Bd3',
  'c4d3',
  TRUE,
  'hanging',
  'knight',
  'e4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  804,
  '00H8a'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k2rr1/1p1q3p/1p2p3/1NbpQ3/P1p2P2/6P1/6KP/R4R2 b - - 0 31',
  'Rf5',
  'f8f5',
  TRUE,
  'hanging',
  'queen',
  'e5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1184,
  '00ICz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4R3/1k6/8/p7/1p1N2P1/5KP1/r7 w - - 0 55',
  'Re1',
  'e7e1',
  TRUE,
  'hanging',
  'rook',
  'a1',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1682,
  '00IHi'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/4bp1k/2ppq1p1/4p1Q1/4N2P/3P4/1P1R1P2/4K1R1 b - - 0 29',
  'Bxg5',
  'e7g5',
  TRUE,
  'hanging',
  'rook',
  'd2',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  907,
  '00ISm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/Q1p1r1kp/5pp1/3P3r/4P3/2N2bPq/PPP2R1P/5RK1 w - - 3 23',
  'Qe3',
  'a7e3',
  TRUE,
  'hanging',
  'bishop',
  'f3',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1784,
  '00IUW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2r2/pp2npp1/1qn1p1k1/3pP1N1/3P3P/P7/1P1Q1PP1/RN2K2R b KQ - 0 13',
  'f6',
  'f7f6',
  TRUE,
  'hanging',
  'knight',
  'g5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1860,
  '00IYg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2rk1/pp2R3/5p2/3p1q2/3P4/4QPPp/PP3R1P/6K1 w - - 2 30',
  'g4',
  'g3g4',
  TRUE,
  'hanging',
  'queen',
  'f5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1913,
  '00JqT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k1nr/pp1np2p/2q1Npp1/2P1p3/2B5/2N3B1/PPPR1PPP/2K4R b kq - 2 14',
  'Nxc5',
  'd7c5',
  TRUE,
  'hanging',
  'knight',
  'e6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1996,
  '00JsQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/8/2Pk4/pK4p1/3N4/5P2/3b4 b - - 7 59',
  'Be2',
  'd1e2',
  TRUE,
  'hanging',
  'knight',
  'd3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  777,
  '00K0G'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r3k2/1p1q1p2/p2p1np1/2pP2bp/2P1P1n1/1PQ3P1/P3N1K1/3N1R1R b - - 11 28',
  'Nxe4',
  'f6e4',
  TRUE,
  'hanging',
  'queen',
  'c3',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  943,
  '00KMV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/p1p4p/3b4/4p1qN/8/1P1b1Q2/P2P1PP1/B5KR b - - 2 22',
  'e4',
  'e5e4',
  TRUE,
  'hanging',
  'queen',
  'f3',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1997,
  '00KNK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk3/5p1r/p1p1p3/1p1pP1p1/P1nP2Pn/2P2NB1/2P2P2/R1QR2K1 w q - 1 21',
  'Nxg5',
  'f3g5',
  TRUE,
  'hanging',
  'rook',
  'h7',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1419,
  '00Kq4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5pp1/7p/2p5/2P5/2rp2PP/PR3P2/5K2 w - - 0 37',
  'Rb3',
  'b2b3',
  TRUE,
  'hanging',
  'rook',
  'c3',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1107,
  '00L84'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk2r/pp1n1ppp/4pn2/3p2B1/1b1P4/2N1QN1P/PPb1BPP1/R4RK1 w kq - 0 12',
  'Nxd5',
  'c3d5',
  TRUE,
  'hanging',
  'bishop',
  'b4',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1290,
  '00LI0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'kr6/1pR4p/p4R2/n2r4/P3p3/4B3/6PP/6K1 b - - 0 38',
  'Rd3',
  'd5d3',
  TRUE,
  'hanging',
  'bishop',
  'e3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1127,
  '00LNB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/2r1q1p1/p3p1Q1/1p1p4/nP1P4/2P4R/P4PPP/2R3K1 b - - 0 30',
  'Qf6',
  'e7f6',
  TRUE,
  'hanging',
  'queen',
  'g6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1438,
  '00M1q'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/1p3pp1/pB2qb1p/2P5/1P6/6QP/4r1P1/3R3K b - - 4 33',
  'Be5',
  'f6e5',
  TRUE,
  'hanging',
  'queen',
  'g3',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1037,
  '00Nej'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/3P1pp1/4p3/p7/Q3R3/3q1PP1/1P3PK1/2r5 w - - 0 37',
  'Qd4',
  'a4d4',
  TRUE,
  'hanging',
  'queen',
  'd3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  996,
  '00O14'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'R7/P4p2/5k1p/q5n1/5R2/7P/5PK1/8 b - - 2 46',
  'Ke5',
  'f6e5',
  TRUE,
  'hanging',
  'rook',
  'f4',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1404,
  '00PHg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2p1b3/q1Pp2k1/3Pp3/4Pr2/1Q3PK1/3N2P1/7R w - - 1 47',
  'Re1',
  'h1e1',
  TRUE,
  'hanging',
  'rook',
  'f4',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1228,
  '00Q4v'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r1r2/pp4p1/6q1/2Qp4/5bP1/2P4p/PPN3NP/R4R1K w - - 0 30',
  'Nxf4',
  'g2f4',
  TRUE,
  'hanging',
  'queen',
  'g6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1472,
  '00QnO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b5/p4pkp/3p2p1/2pPr3/2P5/1P1B4/R4PPP/R5K1 w - - 0 24',
  'Rxa7',
  'a2a7',
  TRUE,
  'hanging',
  'rook',
  'a8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1567,
  '00R4l'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3k4/ppp2p1r/4p2P/5n2/3Pp1N1/2P2K2/P1P3P1/7R w - - 0 30',
  'Kxe4',
  'f3e4',
  TRUE,
  'hanging',
  'knight',
  'f5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  863,
  '00Rcs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1p2rppk/5q1p/Q4R2/2P5/PP5P/5PP1/5rK1 w - - 0 32',
  'Kxf1',
  'g1f1',
  TRUE,
  'hanging',
  'queen',
  'f6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  822,
  '00Rk3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4k2/ppp3p1/3p3r/2q5/2NnP3/2Q2PBp/PP3R1P/5RK1 w - - 4 25',
  'b4',
  'b2b4',
  TRUE,
  'hanging',
  'queen',
  'c5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1948,
  '00RtC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1r2/p5kp/1p4pP/2p5/2PbBQ2/2q5/P1P1K3/5R2 b - - 0 34',
  'Kh8',
  'g7h8',
  TRUE,
  'hanging',
  'queen',
  'f4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  974,
  '00Ru6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6R1/p4p1p/2p1pp1k/8/2N5/4b1R1/4K1PP/2q5 b - - 1 29',
  'Bg5',
  'e3g5',
  TRUE,
  'hanging',
  'knight',
  'c4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1152,
  '00SsI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/p4ppp/4p3/p5n1/4P3/1P1N1PPq/QB3b1P/R5K1 w - - 0 30',
  'Nxf2',
  'd3f2',
  TRUE,
  'hanging',
  'queen',
  'h3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1011,
  '00Sz9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5pp1/p1N1b3/1n5p/1B4P1/P4P1P/2K5/8 b - - 2 42',
  'Bd5',
  'e6d5',
  TRUE,
  'hanging',
  'knight',
  'c6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  707,
  '00TAb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/p1R1n2p/4N3/5rK1/8/6PP/P3R3/8 w - - 3 46',
  'Kg4',
  'g5g4',
  TRUE,
  'hanging',
  'rook',
  'f5',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1196,
  '00TQf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/6pp/1p1Bp3/p7/P1PP4/4nqP1/2QR3P/4R1K1 w - - 1 25',
  'Qa2',
  'c2a2',
  TRUE,
  'hanging',
  'rook',
  'f8',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1263,
  '00Tya'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3n2k1/6p1/pp3p1p/8/2r1NR1P/6P1/1PP5/1K6 b - - 1 32',
  'Ne6',
  'd8e6',
  TRUE,
  'hanging',
  'rook',
  'f4',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1071,
  '00UHZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/pp4b1/n1pqp1Q1/4p3/2P2PP1/P2B4/1P6/R1B1K2R b KQ - 1 19',
  'Rf6',
  'f8f6',
  TRUE,
  'hanging',
  'queen',
  'g6',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1738,
  '00Ueq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/5pp1/2p5/P1N4p/2Pp1n2/1P3P2/5P1P/3R2K1 w - - 1 26',
  'Rxd4',
  'd1d4',
  TRUE,
  'hanging',
  'knight',
  'f4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  716,
  '00Ui0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4Q3/5ppk/2p2b1p/1pq1pP2/2r1B3/5P1P/6P1/5R1K b - - 3 33',
  'Qe7',
  'c5e7',
  TRUE,
  'hanging',
  'queen',
  'e8',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1144,
  '00Uo9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/pp2qpp1/2b1pn2/6Np/2p4P/2N1RP2/PPPQ2P1/2KR4 b kq - 1 17',
  'Rd8',
  'a8d8',
  TRUE,
  'hanging',
  'queen',
  'd2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1433,
  '00VDp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k3rr/ppp2p1p/2np1B2/8/4P3/2NB1b2/PPP2PPP/R4RK1 w - - 1 13',
  'Bxh8',
  'f6h8',
  TRUE,
  'hanging',
  'bishop',
  'f3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1456,
  '00Vdx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r2kb1r/p4ppp/Q1n5/2qpP1Bb/8/5N1P/P2N1PP1/R4RK1 b k - 2 16',
  'Rb6',
  'b8b6',
  TRUE,
  'hanging',
  'queen',
  'a6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1162,
  '00WDP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k1nr/pp3ppp/1q2b3/8/1n1p4/6P1/PB1QPPBP/R3K1NR w KQkq - 0 13',
  'Bxd4',
  'b2d4',
  TRUE,
  'hanging',
  'queen',
  'b6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1527,
  '00WUu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k4r/ppp2ppr/2n5/3b1N2/3p1bP1/5NP1/PPP1QP2/R3R1K1 w - - 1 20',
  'Kg2',
  'g1g2',
  TRUE,
  'hanging',
  'bishop',
  'f4',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1856,
  '00XGg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/ppp3pp/6q1/3Pnp2/1PP1p3/7P/P2QNPP1/R4RK1 w - - 1 17',
  'Qd4',
  'd2d4',
  TRUE,
  'hanging',
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  984,
  '00XL2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'k4r2/pp6/2p3Q1/3p2P1/4r2P/8/PPP2q2/2KR3R w - - 1 30',
  'Rhf1',
  'h1f1',
  TRUE,
  'hanging',
  'queen',
  'f2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1487,
  '00XQ8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/5pp1/8/1p2N3/1P6/7P/3nR1P1/2r3K1 w - - 1 48',
  'Kh2',
  'g1h2',
  TRUE,
  'hanging',
  'knight',
  'd2',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1193,
  '00Y6y'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/ppp3p1/2nb1kB1/3r3R/4Q3/4PPq1/PP3K2/R1B5 w - - 3 24',
  'Kf1',
  'f2f1',
  TRUE,
  'hanging',
  'rook',
  'd5',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1076,
  '00YJz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rr4/4kp2/p3p2q/1p3nNP/3PQP2/P1N5/1P3K2/6R1 b - - 0 34',
  'Rxd4',
  'd8d4',
  TRUE,
  'hanging',
  'queen',
  'e4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1192,
  '00Ybq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5p1p/B2bp2q/5p2/6rP/1P4P1/1Q3P2/5R1K w - - 3 34',
  'Rd1',
  'f1d1',
  TRUE,
  'hanging',
  'bishop',
  'd6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1979,
  '00Yjy'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/pp4k1/2p3p1/3nRr2/3P1Pp1/2P3K1/PP6/5R2 w - - 3 36',
  'Kxg4',
  'g3g4',
  TRUE,
  'hanging',
  'rook',
  'f5',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1788,
  '00ZDZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1pr2pk1/3R1np1/6p1/p5Pn/1B2P2P/P3qP2/3R2KQ w - - 0 41',
  'R6d2',
  'd6d2',
  TRUE,
  'hanging',
  'queen',
  'e2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  969,
  '00ZR6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rr1k1Q/1q2p1b1/p1b1P1p1/np3pP1/3P1B2/1P1B1N2/P2N4/2R1K2R b K - 0 27',
  'Bxh8',
  'g7h8',
  TRUE,
  'hanging',
  'knight',
  'f3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1198,
  '00ZcN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/pp2bpp1/2p1b2p/3nP3/3PN3/1P1Q3P/P4BP1/1BR2RK1 b - - 4 25',
  'Nf4',
  'd5f4',
  TRUE,
  'hanging',
  'queen',
  'd3',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1031,
  '00aCb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/1p3p2/2p1ppp1/3p4/2nP4/1QB2B1P/rPP2PP1/qNKR3R w - - 3 22',
  'Be2',
  'f3e2',
  TRUE,
  'hanging',
  'knight',
  'c4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1438,
  '00aDl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/1q3ppp/3B1n2/p2P4/8/Pp3Q1P/5PPN/1R4K1 w - - 0 27',
  'Qxb3',
  'f3b3',
  TRUE,
  'hanging',
  'queen',
  'b7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1767,
  '00bFH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k1nr/pppp1ppp/3b4/3N2B1/3p4/8/PP1KBPPP/4R2R b kq - 3 11',
  'f6',
  'f7f6',
  TRUE,
  'hanging',
  'bishop',
  'g5',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1429,
  '00bou'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/5ppp/8/8/1P2p3/3bQpP1/1q1P1K1P/R1R5 b - - 1 30',
  'Rxc1',
  'c8c1',
  TRUE,
  'hanging',
  'rook',
  'a1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  998,
  '00cJo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4rkb1/R5R1/5P1p/P6P/4p1P1/1r6/4K3 b - - 0 44',
  'e2',
  'e3e2',
  TRUE,
  'hanging',
  'rook',
  'g6',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1723,
  '00cRN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk2r/1p2bpp1/p2pp3/8/4b2P/4B3/PPPQB3/2K3RR b kq - 1 17',
  'g6',
  'g7g6',
  TRUE,
  'hanging',
  'rook',
  'h1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1856,
  '00cxg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r1q1r2/Q2k3p/2pp1npb/2p2P2/8/2N5/PP3PPP/4RRK1 b - - 0 19',
  'Qc7',
  'd8c7',
  TRUE,
  'hanging',
  'queen',
  'a7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1116,
  '00d9q'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4k2r/1pb3pp/p4p2/2P1p2b/1PBn4/P3N1P1/3B1P1P/5RK1 w k - 3 23',
  'Nd5',
  'e3d5',
  TRUE,
  'hanging',
  'bishop',
  'c7',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1251,
  '00dUW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r1k/pp4pp/1qpp1b2/4p3/N3P3/3Q4/PPP2PPP/3RR1K1 b - - 3 16',
  'Qd4',
  'b6d4',
  TRUE,
  'hanging',
  'knight',
  'a4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1742,
  '00e63'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3kr/1pq1b1p1/p1n1p1P1/3p1pB1/3P3p/P3Q3/1PP1N3/1K4RR b - - 4 26',
  'Bxg5',
  'e7g5',
  TRUE,
  'hanging',
  'queen',
  'e3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1861,
  '00eae'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/5pp1/5n1p/P5r1/7q/1QP1p1PP/1P3P2/R3RBK1 w - - 0 27',
  'Kh2',
  'g1h2',
  TRUE,
  'hanging',
  'queen',
  'h4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1932,
  '00eak'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/p2n1pkp/4p1p1/2Np4/1r6/1P1K1P1P/P3R1P1/2R5 b - - 5 36',
  'Rc8',
  'b8c8',
  TRUE,
  'hanging',
  'knight',
  'c5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1310,
  '00f1Y'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1b1r2k1/4pp1p/p1N3p1/1p6/8/PP2BN1P/6P1/6K1 b - - 0 27',
  'Rc8',
  'd8c8',
  TRUE,
  'hanging',
  'knight',
  'c6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  853,
  '00f9k'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p7/2R3p1/4Nnk1/2P4p/7K/Pr6/8 b - - 3 50',
  'Kf4',
  'g5f4',
  TRUE,
  'hanging',
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1264,
  '00ft3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'Qn1qk2r/p4ppp/2p5/2bn4/4pPb1/2N5/PPPP2PP/R1B1KBNR w KQk - 1 9',
  'h3',
  'h2h3',
  TRUE,
  'hanging',
  'bishop',
  'g4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1183,
  '00fwM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/p4pp1/1p5p/1Q6/8/5P2/qP4PP/3R2K1 b - - 3 30',
  'Qc4',
  'a2c4',
  TRUE,
  'hanging',
  'queen',
  'b5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1367,
  '00g5H'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/5ppp/b3p3/3q4/3r4/p2PQP1P/3R1NPK/R7 w - - 0 35',
  'Rxa3',
  'a1a3',
  TRUE,
  'hanging',
  'bishop',
  'a6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1482,
  '00gcY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/1pq2pp1/p1pbb3/7p/Q2P2n1/5N2/PP1B1PPP/2R1RBK1 w - - 1 20',
  'Ba5',
  'd2a5',
  TRUE,
  'hanging',
  'queen',
  'c7',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1148,
  '00gnK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4Q3/p4r2/1pp1k1pR/5p2/4p1q1/8/PP3P2/5K2 b - - 3 46',
  'Re7',
  'f7e7',
  TRUE,
  'hanging',
  'queen',
  'e8',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1282,
  '00h41'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/Q1p3p1/5p1p/3q4/3Pr3/4P3/P4P1P/1R4K1 w - - 2 26',
  'Qc5',
  'a7c5',
  TRUE,
  'hanging',
  'queen',
  'd5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1721,
  '00h95'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2R5/4b1pk/1r5p/2pPN3/1p2P3/3P4/4K1PP/8 w - - 1 39',
  'Nd7',
  'e5d7',
  TRUE,
  'hanging',
  'rook',
  'b6',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1702,
  '00hSW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pp3ppp/4p3/3pB1qB/Q1p5/2PbP3/PP1N1P1P/R3K2R w KQ - 0 15',
  'Bxg7',
  'e5g7',
  TRUE,
  'hanging',
  'rook',
  'f8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1739,
  '00hxr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/pQ4p1/2p4p/4r3/3r1p1n/6N1/PP2R1PP/6K1 b - - 0 30',
  'fxg3',
  'f4g3',
  TRUE,
  'hanging',
  'rook',
  'e2',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1491,
  '00iAF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/R5p1/5q1p/8/3p4/1P4Q1/P3rPPP/5RK1 w - - 2 38',
  'Qg4',
  'g3g4',
  TRUE,
  'hanging',
  'rook',
  'e2',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1378,
  '00j3i'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r3r/1b1p1p2/p3p3/1p2Pn2/3n2Np/P1Q5/1P3PPP/1B2NRK1 w - - 2 26',
  'Bxf5',
  'b1f5',
  TRUE,
  'hanging',
  'knight',
  'd4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1379,
  '00jPH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bq3k/pppnp2r/5nQb/3p4/8/3B1N2/PPPP1PPP/RNB1K2R w KQ - 2 11',
  'Ng5',
  'f3g5',
  TRUE,
  'hanging',
  'rook',
  'h7',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1912,
  '00kSx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1R3rk1/p2q1ppp/3bpn2/3p4/Q2P4/2N3P1/P3PP1P/2B2RK1 b - - 0 17',
  'Qxa4',
  'd7a4',
  TRUE,
  'hanging',
  'rook',
  'b8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1398,
  '00km1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2b5/2p2p2/k7/1qQ1P3/1p6/1N3P2/1PP5/2K5 w - - 3 38',
  'Qxc7',
  'c5c7',
  TRUE,
  'hanging',
  'bishop',
  'c8',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1654,
  '00l0K'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/ppp3Np/3p2pB/2b1p3/2B1P3/2NP3q/PPP2P2/R2R2K1 b - - 3 17',
  'Kd8',
  'e8d8',
  TRUE,
  'hanging',
  'bishop',
  'h6',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1641,
  '00lA1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1r2/pp3pk1/2p1pRp1/6Qp/2P5/P7/1q4PP/5R1K b - - 1 31',
  'Rd2',
  'd8d2',
  TRUE,
  'hanging',
  'rook',
  'f6',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1725,
  '00ldC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/2q1r3/2p4Q/p5P1/1p1Pp1P1/2P1N2P/PP6/4bRK1 b - - 0 28',
  'Rh7',
  'e7h7',
  TRUE,
  'hanging',
  'queen',
  'h6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1275,
  '00mFI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2Q2kpp/1p1p2r1/1PnN4/2P1n3/6P1/1r3PK1/8 b - - 6 41',
  'Ke6',
  'f7e6',
  TRUE,
  'hanging',
  'knight',
  'd5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1866,
  '00mRr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2k1r/pppp2pp/5q2/4n3/2Bp4/8/PPP2PPP/RN1QR1K1 w - - 2 13',
  'Qxd4',
  'd1d4',
  TRUE,
  'hanging',
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1190,
  '00mvP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r1k1/pp1p1p1Q/2n2Bp1/2p1qp2/2B1P3/3P1R2/PPP3PP/R5K1 b - - 0 16',
  'Kxh7',
  'g8h7',
  TRUE,
  'hanging',
  'bishop',
  'f6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  984,
  '00nZE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2r2/1b4pk/p4q1p/2p2p1Q/4pP2/2P1R2N/PP4PP/2R3K1 b - - 4 32',
  'Qg6',
  'f6g6',
  TRUE,
  'hanging',
  'queen',
  'h5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1518,
  '00o3m'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1rk1/1p3p1p/p1q1b1p1/4P2P/2p2P2/P5R1/2Q1B1P1/3R2K1 b - - 1 25',
  'Bf5',
  'e6f5',
  TRUE,
  'hanging',
  'queen',
  'c2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1598,
  '00oXF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r1b1r/n1p3p1/p5p1/1pn1P3/P2B2Pq/2P2Q1P/1PB1K3/R6R b - - 0 24',
  'Ne6',
  'c5e6',
  TRUE,
  'hanging',
  'bishop',
  'd4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1996,
  '00p93'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/1p3pq1/p1n1b2p/2b3p1/Q7/P2BPNB1/1P3PPP/R2R2K1 w - - 0 20',
  'b4',
  'b2b4',
  TRUE,
  'hanging',
  'bishop',
  'c5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1743,
  '00rAM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1q5r/p3kpp1/2Q1p2p/3pP2P/2n3P1/2N2P2/PrP5/K3R1NR w - - 0 26',
  'Nge2',
  'g1e2',
  TRUE,
  'hanging',
  'rook',
  'b2',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1621,
  '00rNc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/2p5/r1PpQp2/1pN1p1b1/1P2P1p1/r5Pq/5P2/R2R2K1 w - - 2 37',
  'Nxa6',
  'c5a6',
  TRUE,
  'hanging',
  'rook',
  'a3',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1590,
  '00rwh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17',
  'Kd7',
  'e8d7',
  TRUE,
  'hanging',
  'bishop',
  'a3',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1525,
  '00sHx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/pR4bp/q2p4/3Ppn1p/4Q3/4B2P/5PP1/5RK1 w - - 1 24',
  'Rxa7',
  'b7a7',
  TRUE,
  'hanging',
  'queen',
  'a6',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1615,
  '00sKo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/q3pp1p/p1p3p1/2P3N1/8/5P2/Q5PP/4n2K b - - 0 37',
  'Qxc5',
  'a7c5',
  TRUE,
  'hanging',
  'knight',
  'g5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1035,
  '00tKA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p6p/3b2pk/5p1n/2B4q/1P3P2/P5QP/5R1K w - - 10 35',
  'Rd1',
  'f1d1',
  TRUE,
  'hanging',
  'bishop',
  'd6',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1266,
  '00tTz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/1p2R1k1/7p/P4rpB/8/2n3P1/1q4PP/3R2K1 b - - 1 32',
  'Kg8',
  'g7g8',
  TRUE,
  'hanging',
  'rook',
  'd1',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1401,
  '00u0R'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rk2/pbp2pp1/1p1b4/3P1q2/QPBPN3/1KP2P2/P5r1/R3R3 w - - 0 25',
  'Nxd6',
  'e4d6',
  TRUE,
  'fork',
  'queen',
  'f5',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1374,
  '00NUS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r5/8/8/pNp1r2p/3kNppP/1P1P4/2R2K2/8 b - - 2 42',
  'Kxd3',
  'd4d3',
  TRUE,
  'fork',
  'rook',
  'c2',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1829,
  '00Wyh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/R4ppp/8/4P3/4Q3/1qn3B1/5PPP/2R3K1 w - - 0 30',
  'Rxc3',
  'c1c3',
  TRUE,
  'fork',
  'queen',
  'b3',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1460,
  '00asK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qkb1r/pp2pppp/3p1nb1/4n3/4P1PN/2PB3P/PP3P2/RNBQK2R b KQkq - 0 11',
  'Bxe4',
  'g6e4',
  TRUE,
  'fork',
  'rook',
  'h1',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1754,
  '00gym'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4k1r/p3nppp/3Qp1b1/8/B7/P1q5/2P2PPP/3R1RK1 b - - 5 18',
  'Bxc2',
  'g6c2',
  TRUE,
  'fork',
  'rook',
  'd1',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1371,
  '00r1D'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3k2q1/pp3pN1/2b5/2pp2Q1/6n1/3P1N2/PbP2PPP/5K2 b - - 3 26',
  'Bf6',
  'b2f6',
  TRUE,
  'fork',
  'queen',
  'g5',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1306,
  '00rx9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/pp3pp1/7p/b7/2b3Q1/P2qPN1P/3N1PP1/3RK2R w K - 0 30',
  'Ne5',
  'f3e5',
  TRUE,
  'fork',
  'queen',
  'd3',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1549,
  '00wft'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3q1r1/1ppn3k/p2p3b/3Pp1Bp/1PP1N2P/5P1Q/P7/2K2RR1 w - - 9 27',
  'Nf6+',
  'e4f6',
  TRUE,
  'fork',
  'queen',
  'e8',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1499,
  '01Cqi'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pp1q2pp/3p1p2/2p1nP2/5Q2/2P4P/PP1N1PP1/4RRK1 b - - 3 17',
  'Nd3',
  'e5d3',
  TRUE,
  'fork',
  'queen',
  'f4',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1185,
  '01F1N'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6r1/8/p1p1k3/P1B3pr/1P2ppRP/2P5/7K/6R1 w - - 2 44',
  'Rxg5',
  'g4g5',
  TRUE,
  'fork',
  'rook',
  'h5',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1111,
  '01Qta'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/5ppp/1p3n2/2q1p3/2BN4/5P2/PQ4PP/2R3K1 b - - 2 32',
  'Qxd4+',
  'c5d4',
  TRUE,
  'fork',
  'queen',
  'b2',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1196,
  '01YpY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'k1r4r/3bbppp/1Qn1qn2/1N6/5B2/5N2/PPP2PPP/R4RK1 b - - 4 17',
  'Nd5',
  'f6d5',
  TRUE,
  'fork',
  'queen',
  'b6',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1503,
  '01cKS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qr1k1/pp3ppp/2pb1nb1/3p4/3Pn1PN/2PBB2P/PPQN1P2/2KR3R b - - 2 14',
  'Nxf2',
  'e4f2',
  TRUE,
  'fork',
  'rook',
  'd1',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1418,
  '01g9q'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/ppp2Rpk/2n1Q2p/3p4/4P3/P2Pq2P/2P3PK/8 b - - 1 21',
  'Nd8',
  'c6d8',
  TRUE,
  'fork',
  'queen',
  'e6',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1001,
  '01i1R'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/pppq2b1/2bp2pp/5p2/2P1N2N/7P/PP1BQPP1/4R1K1 w - - 0 24',
  'Nf6+',
  'e4f6',
  TRUE,
  'fork',
  'queen',
  'd7',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  898,
  '01lNV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1p5p/p2Ppq2/4n1p1/1P1QP3/P6P/5PpN/3R2K1 w - - 0 33',
  'Ng4',
  'h2g4',
  TRUE,
  'fork',
  'queen',
  'f6',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1964,
  '01w6U'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r5N/1p1kR1bp/p7/2pN3B/2Pn1P2/8/b5PP/6K1 b - - 1 25',
  'Kd6',
  'd7d6',
  TRUE,
  'fork',
  'rook',
  'e7',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1382,
  '023E4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r1b1r/npp2pp1/5n1p/1N6/8/1P1q1N2/1P2QPPP/R2R2K1 b - - 1 16',
  'Qxe2',
  'd3e2',
  TRUE,
  'fork',
  'rook',
  'd1',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1412,
  '024sp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/pp3pp1/8/8/4bqnR/PB6/2P3PP/5Q1K w - - 0 31',
  'Qxf4',
  'f1f4',
  TRUE,
  'fork',
  'bishop',
  'e4',
  'Your bishop is part of a fork',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  706,
  '02Cjp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1k2/p1p3pp/1p3p2/8/2B1n1PP/P7/1PP5/2K2R2 b - - 0 25',
  'Nd2',
  'e4d2',
  TRUE,
  'fork',
  'rook',
  'f1',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1985,
  '02H6N'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/5pp1/r6p/P1Q5/7P/8/3q1PP1/R2R2K1 b - - 2 26',
  'Rxa5',
  'a6a5',
  TRUE,
  'fork',
  'queen',
  'c5',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1625,
  '02LQB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/1p4b1/pN1p4/2pPq3/2P1PpQ1/8/PP3P2/R3KB2 b Qkq - 0 20',
  'Qxb2',
  'e5b2',
  TRUE,
  'fork',
  'rook',
  'a1',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1817,
  '02Tdb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn2k2r/ppp2ppp/2q1bp2/1B1p4/1b1P4/1PN1PN2/P1PQ1PPP/R3K2R b KQkq - 4 9',
  'Bxc3',
  'b4c3',
  TRUE,
  'fork',
  'queen',
  'd2',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  925,
  '02X7P'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/pp2bppp/2b1pn2/4N3/3PN3/3B4/PP3PPP/R2QR1K1 b - - 3 13',
  'Qxd4',
  'd8d4',
  TRUE,
  'fork',
  'knight',
  'e4',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1306,
  '02XyH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2p3pk/pq1nR2p/6pP/P2P2P1/rp2R3/2PQ1P2/1K6 w - - 0 37',
  'Rxb3',
  'e3b3',
  TRUE,
  'fork',
  'queen',
  'b6',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1315,
  '02YQP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qkb1r/pQ2pppp/3p4/8/3n4/6PP/PP3P2/RN2R1K1 b kq - 0 14',
  'Nc2',
  'd4c2',
  TRUE,
  'fork',
  'rook',
  'a1',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1916,
  '02YjH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1q1kb1r/5pp1/3p3p/3Ppb2/2N4P/1nP2N2/1P2QPP1/R1B1K2R w KQkq - 3 20',
  'Nb6',
  'c4b6',
  TRUE,
  'fork',
  'queen',
  'c8',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1633,
  '02cv1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/3n2pp/1qp1n3/pp2p1Q1/4P3/N1PP2RP/P1B3P1/7K w - - 3 25',
  'Qe7',
  'g5e7',
  TRUE,
  'fork',
  'knight',
  'e6',
  'Your knight is part of a fork',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  935,
  '02g8I'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/6kp/pp1bp3/2p2r2/2P1Q3/1P3P2/P3KP2/7R w - - 1 29',
  'Qxe6',
  'e4e6',
  TRUE,
  'fork',
  'rook',
  'f5',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  724,
  '02qPC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rk1r/pQN2ppp/4p3/3pN3/4n3/1P4P1/P4q1P/R6K b - - 1 22',
  'Qd4',
  'f2d4',
  TRUE,
  'fork',
  'rook',
  'a1',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1748,
  '02yTE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/pb1qppb1/npp3p1/4P1Np/2PP4/4B3/PP1Q2PP/1K1R1B1R w - - 5 15',
  'Nxf7',
  'g5f7',
  TRUE,
  'fork',
  'rook',
  'd8',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  970,
  '036j9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/5ppp/brn1p3/2Q5/8/Rp1q1NB1/3N1PPP/1R4K1 w - - 1 25',
  'Qxb6',
  'c5b6',
  TRUE,
  'fork',
  'bishop',
  'a6',
  'Your bishop is part of a fork',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1155,
  '038TX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn3rk1/pp2qpp1/7p/8/2pP1bb1/2PQ1NN1/PP2P1PP/1K1R1B1R w - - 0 15',
  'Qe4',
  'd3e4',
  TRUE,
  'fork',
  'queen',
  'e7',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1523,
  '03Dim'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r3/1p6/p2k1n2/2pN4/3p2bP/1N4R1/PPP5/2K5 w - - 2 26',
  'Nxf6',
  'd5f6',
  TRUE,
  'fork',
  'rook',
  'e8',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1431,
  '03FvM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/p4pp1/2p5/5n1p/5Pbb/1BN5/PPPrNqPQ/R4R1K b - - 5 27',
  'Ng3+',
  'f5g3',
  TRUE,
  'fork',
  'rook',
  'f1',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1399,
  '03HzC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/1pp1b1pn/p2q4/4ppBp/3n4/3P1B1P/PPP1NPP1/R2QR1K1 w - - 4 20',
  'Bxe7',
  'g5e7',
  TRUE,
  'fork',
  'queen',
  'd6',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1591,
  '03NZY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3b4/5kp1/4q2p/1B6/3BNp2/5P2/PP4PP/1K6 b - - 0 31',
  'Qd5',
  'e6d5',
  TRUE,
  'fork',
  'bishop',
  'd4',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1518,
  '03Pon'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/5ppp/1Q1B1b2/1p6/2p5/8/1Pq2PPP/4R1K1 b - - 1 22',
  'Qd2',
  'c2d2',
  TRUE,
  'fork',
  'rook',
  'e1',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1017,
  '03R4H'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/r2n1p1p/p2pb1p1/1p6/3qP1N1/P2B1Q2/1P4PP/R4R1K b - - 5 21',
  'Ne5',
  'd7e5',
  TRUE,
  'fork',
  'queen',
  'f3',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1135,
  '03U7I'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/6pp/2Q5/p1p5/2P5/P2pqP2/1P1R2PP/K2R4 w - - 1 30',
  'Rxd3',
  'd2d3',
  TRUE,
  'fork',
  'queen',
  'e3',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1936,
  '03aCz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r1k1/1pp1bppp/p1n2n2/3N4/8/P2P3P/BPP2PP1/R1B1K1NR w KQ - 1 12',
  'Nxc7',
  'd5c7',
  TRUE,
  'fork',
  'rook',
  'a8',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1634,
  '03av2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r1k/pb1nq1pp/1p6/2pBPp2/3n1N2/B1P3P1/P1Q2PK1/R4R2 b - - 1 22',
  'Nxc2',
  'd4c2',
  TRUE,
  'fork',
  'rook',
  'a1',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1511,
  '03qvn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/pbp1nr1p/1p4pQ/4P3/3Pq3/6R1/PP1KNPn1/7R b - - 5 27',
  'Nf5',
  'e7f5',
  TRUE,
  'fork',
  'queen',
  'h6',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1662,
  '03tiQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r1k/2q3pp/p1p5/1p2b3/3NP2n/PQ3p1P/1P3PP1/2BR1RK1 w - - 0 23',
  'Ne6',
  'd4e6',
  TRUE,
  'fork',
  'queen',
  'c7',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1193,
  '041KE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k3r2/pp5p/2B1pN2/8/3n2P1/7Q/PPPR3P/2K1q3 w - - 1 27',
  'Rd1',
  'd2d1',
  TRUE,
  'fork',
  'queen',
  'e1',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1064,
  '043dJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/pp3pbp/2p3p1/q3nb2/1PB1QB2/2N1P2P/P1P2PP1/R3K2R b KQkq - 0 13',
  'Qxb4',
  'a5b4',
  TRUE,
  'fork',
  'knight',
  'c3',
  'Your knight is part of a fork',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1458,
  '044hT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2rk1/1q2bp1p/p2p1p2/2p1p2N/Qn5P/PP4P1/1B1P1P2/2R2RK1 b - - 0 22',
  'Nd3',
  'b4d3',
  TRUE,
  'fork',
  'rook',
  'c1',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1193,
  '049wn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr2nr/1bp1bppp/p1p5/4N3/3q1B2/2N2Q2/PPP3PP/R3RK2 w - - 1 15',
  'Nxf7',
  'e5f7',
  TRUE,
  'fork',
  'rook',
  'd8',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1333,
  '04BPh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/8/p2pP1p1/1p2b2p/4Bn1r/2P2R1P/PP5K/5R2 w - - 1 34',
  'Kg3',
  'h2g3',
  TRUE,
  'fork',
  'rook',
  'h4',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1879,
  '04GZF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k1R3/2p5/p1N5/1p6/8/P4q2/KPP5/8 b - - 0 38',
  'Kd7',
  'c8d7',
  TRUE,
  'fork',
  'rook',
  'e8',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1085,
  '04SOR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2p3k1/1p1p2pp/p2P4/P1P1b3/1Pq2N1P/6P1/3Q3K w - - 7 33',
  'Qd4+',
  'd1d4',
  TRUE,
  'fork',
  'queen',
  'c3',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1615,
  '04U6R'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1r1k/1b2bppp/p3p1n1/1p1n3Q/3NN3/2P2R2/PPB3PP/R1B3K1 b - - 3 17',
  'Nf6',
  'd5f6',
  TRUE,
  'fork',
  'queen',
  'h5',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1953,
  '04WvR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/p3bppp/2p5/n2npb2/B3N3/q1NP1P2/P1PB2PP/R2Q1R1K w - - 2 16',
  'Bxc6',
  'a4c6',
  TRUE,
  'fork',
  'rook',
  'a8',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1819,
  '04X8V'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r1q1r2/p1k2pR1/3p3p/2pQ4/2P2N1P/5P2/PP3P2/2K5 b - - 4 26',
  'Qf6',
  'd8f6',
  TRUE,
  'fork',
  'rook',
  'g7',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1818,
  '04Yy8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/5BRR/npp3b1/6k1/p2q4/5P2/P5K1/8 b - - 22 51',
  'Qxg7',
  'd4g7',
  TRUE,
  'fork',
  'rook',
  'h7',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1199,
  '04hgd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rqr3k1/3n1ppp/N7/2R1Q3/3P4/P7/1P3PPP/4R1K1 b - - 8 27',
  'Qxe5',
  'b8e5',
  TRUE,
  'fork',
  'rook',
  'e1',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1670,
  '04tM3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kb1r/pp3ppp/1q2p1b1/1Nnp4/5B2/3BPP2/PPP3PP/1R1Q1RK1 b kq - 2 14',
  'Bxd3',
  'g6d3',
  TRUE,
  'fork',
  'rook',
  'f1',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1467,
  '04wsf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/4Qp1k/6pp/8/3b4/Pb1q1NP1/5PBP/5RK1 w - - 0 30',
  'Qd6',
  'e7d6',
  TRUE,
  'fork',
  'rook',
  'b8',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1299,
  '051P5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/1pp2p2/p1n1Bp1B/8/Pb1N4/1Q6/5PPP/R5K1 b - - 2 20',
  'Nxd4',
  'c6d4',
  TRUE,
  'fork',
  'queen',
  'b3',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1530,
  '05FzB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/pp3ppb/2pB3p/3p4/3PnQ1N/2q1P2P/P4PP1/5RK1 b kq - 3 19',
  'g5',
  'g7g5',
  TRUE,
  'fork',
  'queen',
  'f4',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1087,
  '05Jmt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r1b1r/5ppp/2p1pn2/1B1P3q/Q5b1/4BN2/PP3PPP/4K2R b K - 0 15',
  'Qxd5',
  'h5d5',
  TRUE,
  'fork',
  'knight',
  'f3',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1436,
  '05O4F'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rk2/pp2rpp1/2p4p/3p4/3PnN2/6PP/PPP1R1PK/5R2 b - - 6 23',
  'Nxg3',
  'e4g3',
  TRUE,
  'fork',
  'rook',
  'f1',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1670,
  '05b0P'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q3r/p3n1k1/bp1bp1p1/3pP3/3P3B/2PN2QP/PP2B1P1/5RK1 b - - 0 24',
  'Nf5',
  'e7f5',
  TRUE,
  'fork',
  'queen',
  'g3',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1928,
  '05hkG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn3rk1/pb2bppp/q1p1pn2/1N2N3/3B4/1Q1P2P1/P3PPBP/R3K2R w KQ - 3 13',
  'Nc7',
  'b5c7',
  TRUE,
  'fork',
  'queen',
  'a6',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1285,
  '05oMw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r3r/pbpPqp2/6pp/1B6/3N1P2/6P1/PP1N1K2/R2Q4 w - - 1 19',
  'Nc6+',
  'd4c6',
  TRUE,
  'fork',
  'queen',
  'e7',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1028,
  '062v8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2Q2/1p1k4/p1pB1b1p/P3Nqp1/3P4/2P5/5PPP/6K1 b - - 2 24',
  'Ke6',
  'd7e6',
  TRUE,
  'fork',
  'knight',
  'e5',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1967,
  '064Uf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/1b2npbp/2p3pB/ppp3N1/4p2Q/P1NP4/1PP3PP/R4RK1 b - - 1 14',
  'Nf5',
  'e7f5',
  TRUE,
  'fork',
  'queen',
  'h4',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1759,
  '06Bop'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2rk1/p2N1p1p/6pQ/8/3n4/4RP2/q4PKP/8 b - - 1 31',
  'Nf5',
  'd4f5',
  TRUE,
  'fork',
  'queen',
  'h6',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1106,
  '06EwS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2rk4/p5Q1/1p1q2b1/3P4/6P1/PPP4P/1K2R3 w - - 3 35',
  'Re5',
  'e1e5',
  TRUE,
  'fork',
  'queen',
  'd5',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1075,
  '06KDC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3kr/3Qnp1p/1p1N1bpB/2p2p2/2q5/8/PP4BP/4R2K b - - 3 24',
  'Qh4',
  'c4h4',
  TRUE,
  'fork',
  'rook',
  'e1',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1705,
  '06NBa'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rnb1k2r/ppp2ppp/7n/2b1N2Q/2BqpP2/8/PPPP2PP/RNB1K2R w KQkq - 5 7',
  'Nxf7',
  'e5f7',
  TRUE,
  'fork',
  'rook',
  'h8',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1187,
  '06UPO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/pb5q/2p3pB/2Pp3B/1P1np3/P5Q1/6P1/5RK1 w - - 2 31',
  'Bxg6',
  'h5g6',
  TRUE,
  'fork',
  'queen',
  'h7',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1172,
  '06V1F'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1Qbk1r/ppBq1ppp/5N2/8/8/P7/2P3PP/R3R2K b - - 0 19',
  'Qxd8',
  'd7d8',
  TRUE,
  'fork',
  'knight',
  'f6',
  'Your knight is part of a fork',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1985,
  '06h3O'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/1p3pp1/3r3p/8/1P2nPB1/7P/P1rpR1PK/3R4 b - - 2 39',
  'Nc3',
  'e4c3',
  TRUE,
  'fork',
  'rook',
  'd1',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1183,
  '06kZ4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/1b1p2kp/5p2/4pQp1/r3P3/6PP/2R2P2/6K1 b - - 0 38',
  'Bxe4',
  'b7e4',
  TRUE,
  'fork',
  'queen',
  'f5',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1283,
  '06oOa'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/1pp1kp1p/rbq1p1p1/PN1p4/Q2P4/4P1P1/2P2PP1/R4RK1 b - - 6 20',
  'Rxa5',
  'a6a5',
  TRUE,
  'fork',
  'queen',
  'a4',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1185,
  '06sCu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1r3k1/1b3Rp1/1p1N3p/4P3/pPp3nq/P1QB3P/6P1/4R1K1 w - - 0 34',
  'Bf5',
  'd3f5',
  TRUE,
  'fork',
  'rook',
  'c8',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1234,
  '06scz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q3r/1p1n2pk/p1n3p1/4P3/3P4/1Q2NR2/PP4PP/R5K1 b - - 2 20',
  'Nxd4',
  'c6d4',
  TRUE,
  'fork',
  'queen',
  'b3',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  872,
  '06wOT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4bkr/6p1/p1q1P1np/2pN1Q2/8/8/PPP3PP/R1B4K b - - 0 20',
  'Ne7',
  'g6e7',
  TRUE,
  'fork',
  'queen',
  'f5',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1576,
  '076PM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/1pp2rpp/8/p1P5/4Q3/R7/5PPP/3r1nK1 w - - 1 24',
  'Qe2',
  'e4e2',
  TRUE,
  'fork',
  'rook',
  'd1',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1620,
  '07AP3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r5k/RbpQ1p1p/1p1p3q/1P2r3/2PN4/4P1P1/5P1P/5RK1 w - - 4 26',
  'Qxc7',
  'd7c7',
  TRUE,
  'fork',
  'rook',
  'b8',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1529,
  '07RrK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/pR3pb1/3p2pp/1P6/3p1qPn/Q7/1B3P1P/2R3KB w - - 3 27',
  'Qg3',
  'a3g3',
  TRUE,
  'fork',
  'queen',
  'f4',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1486,
  '07Sfz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2k1r/pQp2ppp/3q4/3P4/4R1b1/3P2P1/PPP2b1P/2K2B1R b - - 2 18',
  'Bf3',
  'g4f3',
  TRUE,
  'fork',
  'rook',
  'h1',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  845,
  '07Sk0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/ppq2pp1/7p/2bQN3/6P1/2B4P/PPb2P2/4R1K1 w - - 0 24',
  'Nd7',
  'e5d7',
  TRUE,
  'fork',
  'rook',
  'f8',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1850,
  '07dzz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/4qp1p/6p1/p4bP1/1pRN1P1P/1P1pP3/P2Q4/1K6 b - - 2 38',
  'Qxe3',
  'e7e3',
  TRUE,
  'fork',
  'queen',
  'd2',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1695,
  '07h4W'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/pp1bbppp/2p2P2/8/3B4/P1Np4/1PQ2PPP/R3K2R w KQ - 0 14',
  'fxe7',
  'f6e7',
  TRUE,
  'fork',
  'queen',
  'd8',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1517,
  '07kJI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6rk/pp2pR2/3p4/4b1q1/2p1Q3/6P1/PPP4P/7K b - - 2 35',
  'Qg6',
  'g5g6',
  TRUE,
  'fork',
  'queen',
  'e4',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1124,
  '07mXQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/p4pp1/1p5p/2pbn1q1/4R3/2P5/PP3PPP/R2Q2K1 w - - 0 24',
  'Qxd5',
  'd1d5',
  TRUE,
  'fork',
  'rook',
  'a8',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1091,
  '07nsG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/1pR3Rr/p5Qp/6q1/6b1/8/PP3P1P/6K1 b - - 0 29',
  'Rxg7',
  'h7g7',
  TRUE,
  'fork',
  'queen',
  'g6',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1316,
  '07tpU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4bpk1/p2B1npp/1p1n4/1P6/P5Q1/4BPP1/q4NK1 b - - 0 43',
  'Ne4',
  'f6e4',
  TRUE,
  'fork',
  'queen',
  'g3',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1679,
  '08Anm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/3R1p1p/2q1p1p1/2r5/p1PQ1P2/P1R3PP/2P4K/8 b - - 7 35',
  'Rxc4',
  'c5c4',
  TRUE,
  'fork',
  'queen',
  'd4',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1698,
  '08CzB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1rbk1/p2p1p1p/4p1p1/3pq2N/5BQ1/8/P1P2PPP/R4RK1 b - - 1 17',
  'Qf5',
  'e5f5',
  TRUE,
  'fork',
  'queen',
  'g4',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1376,
  '08QnU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1b5k/1p6/p1p3r1/P3p2p/1PR1P2P/3n1PP1/7K/3R4 b - - 1 46',
  'Nb2',
  'd3b2',
  TRUE,
  'fork',
  'rook',
  'd1',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1394,
  '08WkO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/3b1pkp/8/1R1p3r/3P3P/1B4P1/PP4K1/8 w - - 1 37',
  'Rxd5',
  'b5d5',
  TRUE,
  'fork',
  'rook',
  'h5',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1210,
  '08Z2t'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/pbp1bp1p/np1q3p/3PN3/3P4/2NQ4/PP3PPP/2KR1B1R w - - 3 12',
  'Nxf7',
  'e5f7',
  TRUE,
  'fork',
  'queen',
  'd6',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1054,
  '08h3j'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4kb1r/p1Brnpp1/2p4p/3p1P1n/7q/2N1Q2B/P1P4P/1R3K2 b k - 1 23',
  'd4',
  'd5d4',
  TRUE,
  'fork',
  'queen',
  'e3',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1568,
  '08ixO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/p5k1/3Q3p/6p1/2pP2P1/4r1nP/PP6/R5K1 w - - 2 28',
  'Kf2',
  'g1f2',
  TRUE,
  'fork',
  'rook',
  'e3',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1394,
  '08rjs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/1q3p2/p3p1np/1pr1P1p1/5n2/1P3NPP/P2Q1P1K/1B1R4 w - - 1 32',
  'Qe3',
  'd2e3',
  TRUE,
  'fork',
  'rook',
  'c5',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1736,
  '08uvO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/pp1b2pp/4qn2/3p3r/3P4/BP2P2P/2B3P1/R2Q1R1K w - - 3 22',
  'Rxf6',
  'f1f6',
  TRUE,
  'fork',
  'queen',
  'e6',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1417,
  '091fv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/ppp2p1p/qn4p1/2P5/3Pp3/B3P3/PQ3PPP/1RR3K1 b - - 0 20',
  'Nc4',
  'b6c4',
  TRUE,
  'fork',
  'queen',
  'b2',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1289,
  '092Z7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4kr2/pbp2PQ1/1p6/5N2/PP6/2P5/3q2PP/5K2 b - - 0 32',
  'Rxf7',
  'f8f7',
  TRUE,
  'fork',
  'queen',
  'g7',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1190,
  '097Z4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/p3Qp1p/1p2p1p1/4P3/q4P2/6P1/PP5P/1K1R4 w - - 8 30',
  'Qd7',
  'e7d7',
  TRUE,
  'fork',
  'queen',
  'a4',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1647,
  '097wk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r6r/ppp3pk/2nq3n/7Q/1P2N2P/P3P3/3P1P2/R3K1R1 b Q - 0 21',
  'Qe5',
  'd6e5',
  TRUE,
  'fork',
  'queen',
  'h5',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1997,
  '09ALw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/pp3pp1/7p/2pN4/3pP1b1/PB1P1q2/1PPQ1P2/R3K1R1 w Q - 1 19',
  'Nc7',
  'd5c7',
  TRUE,
  'fork',
  'rook',
  'a8',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1367,
  '09Bs6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k6/1pN1rq2/pPbQ4/b1p5/2P5/4B2P/6P1/7K b - - 0 37',
  'Rd7',
  'e7d7',
  TRUE,
  'fork',
  'queen',
  'd6',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your rook is part of a fork',
  FALSE,
  1106,
  '09JUw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/p1q2rpk/2p4p/2P5/2Q2Nb1/2P5/P5PP/R4RK1 w - - 1 23',
  'Ne6',
  'f4e6',
  TRUE,
  'fork',
  'queen',
  'c7',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1412,
  '09PP9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/3q2rp/p5R1/1pR2Q2/8/P4P2/1P4PP/5K2 b - - 0 37',
  'Qxf5',
  'd7f5',
  TRUE,
  'fork',
  'rook',
  'c5',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1422,
  '09Q1j'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1rbq2k1/p2pp1bp/2p1n1p1/4Nr2/2P5/BPN5/P4PPP/R2QR1K1 w - - 1 16',
  'Nxc6',
  'e5c6',
  TRUE,
  'fork',
  'queen',
  'd8',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1409,
  '09Sr1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/ppp1qp1p/3b4/5P2/3n2Qn/6P1/PPP1B2P/RNB1K2R w KQkq - 0 13',
  'Qxd4',
  'g4d4',
  TRUE,
  'fork',
  'rook',
  'h8',
  'Your rook is part of a fork',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1528,
  '09fGB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5b1k/p1p4p/1p2B1p1/3P4/7Q/1P2q3/P1P3PP/6K1 w - - 1 26',
  'Qf2',
  'h4f2',
  TRUE,
  'fork',
  'queen',
  'e3',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1308,
  '09fzv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r2/4ppk1/pp4pp/3Pq3/2B1n1n1/2N1Q3/PPP2P2/R3R1K1 w - - 0 22',
  'Qxe4',
  'e3e4',
  TRUE,
  'fork',
  'queen',
  'e5',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1038,
  '09kSM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/bp3rpp/8/p1pQ4/3P4/P3R1NP/1q4P1/5R1K b - - 1 34',
  'Qxd4',
  'b2d4',
  TRUE,
  'fork',
  'queen',
  'd5',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1451,
  '09tN6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/1p3n1p/2b1N1p1/8/p2R3q/1P6/P1P5/1K3R2 b - - 1 36',
  'Qh3',
  'h4h3',
  TRUE,
  'fork',
  'rook',
  'f1',
  'Your rook is part of a fork',
  'Your bishop is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  817,
  '0A4J8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/pp3p2/3q2p1/b2p4/8/P3PQPp/1P3P1P/3R1K1R w - - 2 25',
  'Qxd5',
  'f3d5',
  TRUE,
  'fork',
  'queen',
  'd6',
  'Your queen is part of a fork',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1875,
  '0ATXI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/pp1n1pbp/3p2p1/2pP4/2q1N3/2B2P2/PPQ3PP/2KR3R w - - 0 18',
  'Nxd6',
  'e4d6',
  TRUE,
  'fork',
  'queen',
  'c4',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1404,
  '0AlFV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k3/pppp1N1p/2n5/8/2B1npp1/1R6/P1P3PP/2K4R b q - 1 18',
  'Na5',
  'c6a5',
  TRUE,
  'fork',
  'rook',
  'b3',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  1809,
  '0AnM7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4Rbk1/pp1n2pq/2p5/8/2P3Q1/1P6/P4P2/6K1 b - - 0 29',
  'Nf6',
  'd7f6',
  TRUE,
  'fork',
  'queen',
  'g4',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  974,
  '0Aox8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3qr1k1/1b1n2bp/3p1ppB/p7/2NNr3/P1P4Q/1P3PPP/1R2R1K1 w - - 0 29',
  'Nxd6',
  'c4d6',
  TRUE,
  'fork',
  'rook',
  'e4',
  'Your rook is part of a fork',
  'Your knight is part of a fork',
  'Your queen is part of a fork',
  FALSE,
  914,
  '0Ap5R'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rr2/ppp3k1/4b1p1/3p1pq1/P2Pn3/1P6/2PNQP2/2KR1B1R b - - 3 19',
  'Nc3',
  'e4c3',
  TRUE,
  'fork',
  'queen',
  'e2',
  'Your queen is part of a fork',
  'Your knight is part of a fork',
  'Your bishop is part of a fork',
  FALSE,
  1916,
  '0Axxt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/pp2Qpp1/q2P2p1/8/5R2/5P1P/6P1/7K b - - 2 31',
  'Qxd6',
  'a6d6',
  TRUE,
  'fork',
  'queen',
  'e7',
  'Your queen is part of a fork',
  'Your bishop is part of a fork',
  'Your knight is part of a fork',
  FALSE,
  1054,
  '0B1Tc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/2r4p/4p1p1/1p1q1pP1/p1bP1P1Q/P6R/5B2/2R3K1 b - - 5 34',
  'Be2',
  'c4e2',
  TRUE,
  'discoveredAttack',
  'rook',
  'c1',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  FALSE,
  1780,
  '001h8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/pp3ppp/2p5/4pb2/2B2q2/P1P1nP2/1P1Q3P/3R1R1K b - - 1 22',
  'Nxc4',
  'e3c4',
  TRUE,
  'discoveredAttack',
  'queen',
  'd2',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1433,
  '00IqI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/p3bpp1/2pp1nb1/4p1Q1/8/1B3N1P/PPP3P1/R1B2RK1 b - - 0 18',
  'Ne4',
  'f6e4',
  TRUE,
  'discoveredAttack',
  'queen',
  'g5',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1896,
  '00Knu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3q1r1k/p3r1pp/1p1b1p2/2p1n3/3pR2N/1QPP2P1/PP1B1P1P/R5K1 b - - 3 21',
  'Nxd3',
  'e5d3',
  TRUE,
  'discoveredAttack',
  'rook',
  'e4',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  'Discovered attack on your queen',
  FALSE,
  985,
  '00M92'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1qr1k1/1p2bppp/2p2B2/p2p4/3P4/2N2N2/PPP1QPPP/2KRR3 b - - 0 12',
  'Bxf6',
  'e7f6',
  TRUE,
  'discoveredAttack',
  'queen',
  'e2',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  809,
  '00MS3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/5p2/k3p1p1/2B1Pr2/2P3n1/1p3NPp/4QP1P/6K1 w - - 0 34',
  'Nh4',
  'f3h4',
  TRUE,
  'discoveredAttack',
  'knight',
  'g4',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  FALSE,
  1944,
  '00OYl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr2r1/3q1p2/pp1b1n1p/2pP4/2Pp1B2/PQ1P3P/4B1PK/R4R2 w - - 2 21',
  'Bxd6',
  'f4d6',
  TRUE,
  'discoveredAttack',
  'knight',
  'f6',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  FALSE,
  1997,
  '00UJF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/p4p2/1p3q1p/1P6/3b2p1/P3B1P1/Q1P2PKP/4R3 w - - 0 32',
  'Bxd4',
  'e3d4',
  TRUE,
  'discoveredAttack',
  'rook',
  'e8',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  FALSE,
  1492,
  '00a98'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/pk1r1bR1/1p6/8/2P2N2/1P6/1K6/8 b - - 21 60',
  'Be6',
  'f7e6',
  TRUE,
  'discoveredAttack',
  'rook',
  'g7',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  'Discovered attack on your bishop',
  FALSE,
  957,
  '00hbV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/1ppbrpp1/7p/p2P4/3q1P2/P2B1P2/1P1Q2PP/3RR2K w - - 5 26',
  'Bh7+',
  'd3h7',
  TRUE,
  'discoveredAttack',
  'queen',
  'd4',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1466,
  '00kS9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k3rr/1pp1n3/p2qp1Bp/3p3Q/8/2N1P2P/PPPP2Rb/R1B2K2 w - - 0 24',
  'Bf7',
  'g6f7',
  TRUE,
  'discoveredAttack',
  'rook',
  'g8',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  FALSE,
  1038,
  '00rzv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/5ppp/p3nb2/2Bq4/1Q6/P6P/2R2PP1/2R3K1 w - - 3 30',
  'Be3',
  'c5e3',
  TRUE,
  'discoveredAttack',
  'rook',
  'c8',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  'Discovered attack on your queen',
  FALSE,
  1060,
  '00vjg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1rk1/1b1n1qn1/pp1Q2p1/2p3Pp/P1P1Pp1N/2P2B1P/5B1K/R4R2 b - - 1 25',
  'Ne5',
  'd7e5',
  TRUE,
  'discoveredAttack',
  'queen',
  'd6',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1943,
  '00xyk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4k3/R5R1/5pKp/1Pp3r1/8/6P1/4p2P/8 w - - 3 53',
  'Kxf6',
  'g6f6',
  TRUE,
  'discoveredAttack',
  'rook',
  'g5',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  FALSE,
  1460,
  '01CxB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bq3r/1np1k1b1/pp1p3p/3Pp2B/2P1Pp1Q/2N5/PP1N2PP/R4RK1 b - - 5 19',
  'Kd7',
  'e7d7',
  TRUE,
  'discoveredAttack',
  'queen',
  'h4',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  FALSE,
  1914,
  '01HAa'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/1pp3bk/3p3n/p2P3Q/P3p3/4q3/1P2Nr2/R2K2R1 b - - 7 39',
  'Rxe2',
  'f2e2',
  TRUE,
  'discoveredAttack',
  'rook',
  'g1',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  FALSE,
  1009,
  '01JIQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'q4rk1/n2P1ppp/p7/6b1/Pp1B2P1/1Pp1RN1n/2Q2P2/R4K2 w - - 0 30',
  'Nxg5',
  'f3g5',
  TRUE,
  'discoveredAttack',
  'knight',
  'h3',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  FALSE,
  1768,
  '01UiU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2b1rr1k/3q2pB/p1p2b2/PpPp4/1P1P1Np1/8/2Q2P1P/R4RK1 b - - 2 21',
  'Bxd4',
  'f6d4',
  TRUE,
  'discoveredAttack',
  'knight',
  'f4',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1157,
  '01VBW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/ppp1kpp1/3b3p/3pn2b/3P1B2/2P4P/PPBN1PP1/5K2 b - - 0 23',
  'Ng6',
  'e5g6',
  TRUE,
  'discoveredAttack',
  'bishop',
  'f4',
  'Discovered attack on your bishop',
  'Discovered attack on your knight',
  'Discovered attack on your queen',
  FALSE,
  1662,
  '01ctt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/pR1N2p1/2p2p1k/4p2p/2B1Pn1N/1P6/P1P2PPP/3R2K1 w - - 4 31',
  'Nxf6',
  'd7f6',
  TRUE,
  'discoveredAttack',
  'rook',
  'd8',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  'Discovered attack on your queen',
  FALSE,
  1099,
  '01pl8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r5/1b4kp/pN1P2p1/5p2/3Rpq2/1Q5P/PPr3P1/3R2K1 w - - 1 32',
  'Nxc8',
  'b6c8',
  TRUE,
  'discoveredAttack',
  'bishop',
  'b7',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  FALSE,
  1040,
  '020Jm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p4bkp/4r3/2Q5/8/N4qbP/PPP1nP1K/3R1R2 w - - 0 27',
  'fxg3',
  'f2g3',
  TRUE,
  'discoveredAttack',
  'queen',
  'f3',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1016,
  '02BD5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1br1r1k1/p1qb1ppp/5n2/1p1p4/1P1P3n/2NQPN1P/3BBPP1/2R2RK1 w - - 2 20',
  'Nxd5',
  'c3d5',
  TRUE,
  'discoveredAttack',
  'queen',
  'c7',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1594,
  '02LXB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1p1b3k/p3p3/3pP1Bp/1P1n2r1/P7/3R2BK/6R1 w - - 0 33',
  'Bh3',
  'g2h3',
  TRUE,
  'discoveredAttack',
  'rook',
  'g4',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  'Discovered attack on your bishop',
  FALSE,
  1214,
  '02U6g'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rqr5/5ppk/p3p2p/8/4N2P/2n1BB2/PP3PP1/R3K2R w KQ - 0 21',
  'Nxc3',
  'e4c3',
  TRUE,
  'discoveredAttack',
  'rook',
  'a8',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  FALSE,
  1069,
  '02Vgp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r1k1/pppn1ppp/8/8/3qNPQ1/6P1/P5BP/R3RK2 b - - 3 18',
  'Nb6',
  'd7b6',
  TRUE,
  'discoveredAttack',
  'queen',
  'g4',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1300,
  '02Wym'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/1p1rp1bp/pB4p1/4rp2/P7/2P1Q2P/1P3PP1/4R1K1 w - - 0 34',
  'Qf4',
  'e3f4',
  TRUE,
  'discoveredAttack',
  'rook',
  'e5',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  'Discovered attack on your queen',
  FALSE,
  1055,
  '02a9L'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pp3pbp/5pp1/7q/1Q1PP1b1/3B1N1P/PP1B1P2/R3K2R w KQ - 0 18',
  'hxg4',
  'h3g4',
  TRUE,
  'discoveredAttack',
  'queen',
  'h5',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  841,
  '02bmv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r6r/pp1bqkQ1/1nn1N3/3pPp2/3P1P2/8/PPN3PP/R3K2R b KQ - 0 20',
  'Kxe6',
  'f7e6',
  TRUE,
  'discoveredAttack',
  'queen',
  'g7',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1351,
  '02qs2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bqr1k1/p3bppp/7B/3pQ2n/8/1PN5/PP3PPP/R3R1K1 b - - 4 18',
  'Bf6',
  'e7f6',
  TRUE,
  'discoveredAttack',
  'queen',
  'e5',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1008,
  '02y7C'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/p1npqppp/b1n1p3/1p2P3/4N3/3Q1N2/PPB2PPP/R2R2K1 b - - 3 17',
  'b4',
  'b5b4',
  TRUE,
  'discoveredAttack',
  'queen',
  'd3',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  FALSE,
  1807,
  '02yeg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr4/1rp1Q3/5p1p/4bN2/2b1p1P1/4P2P/1q3P2/R1R3K1 b - - 5 36',
  'Qe2',
  'b2e2',
  TRUE,
  'discoveredAttack',
  'rook',
  'a1',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  'Discovered attack on your queen',
  FALSE,
  1520,
  '033TG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q2k1/pb2b1p1/1p2p1rp/2p5/4PB2/2P1P3/PPQ3PP/RB3RK1 w - - 1 17',
  'e5',
  'e4e5',
  TRUE,
  'discoveredAttack',
  'rook',
  'g6',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  'Discovered attack on your queen',
  FALSE,
  1053,
  '03ELs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1r2/2p1k1p1/p1n1pbQp/3p2P1/3P3P/PP1B1N2/5P2/R4RK1 b - - 0 24',
  'Bxd4',
  'f6d4',
  TRUE,
  'discoveredAttack',
  'knight',
  'f3',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1724,
  '03HWv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1p4p1/p3p2p/6q1/3N1n2/P4Q1P/1PP3P1/4B2K b - - 0 29',
  'Nd5',
  'f4d5',
  TRUE,
  'discoveredAttack',
  'queen',
  'f3',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  'Discovered attack on your bishop',
  FALSE,
  1330,
  '03L7g'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r1q1rk1/p2bbpp1/2pppn1p/8/3NP2B/2N3R1/PPP2PPP/R2Q2K1 b - - 5 13',
  'Nxe4',
  'f6e4',
  TRUE,
  'discoveredAttack',
  'bishop',
  'h4',
  'Discovered attack on your bishop',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  FALSE,
  1708,
  '03Mqr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rr4/p4kp1/1p2pn1p/5n2/2p2P2/2P1b3/PPBN2PP/R1B2R1K w - - 7 21',
  'Nxc4',
  'd2c4',
  TRUE,
  'discoveredAttack',
  'bishop',
  'e3',
  'Discovered attack on your bishop',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  FALSE,
  1986,
  '03OFF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/p4pr1/2p2Q1p/8/3P4/2P2P2/P3KP1q/R3R3 w - - 3 24',
  'Kd2',
  'e2d2',
  TRUE,
  'discoveredAttack',
  'rook',
  'e8',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  FALSE,
  1685,
  '03PgX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1p1b1ppp/4p3/q2p2P1/3R4/PRN2P1B/1KP4P/8 b - - 0 26',
  'e5',
  'e6e5',
  TRUE,
  'discoveredAttack',
  'bishop',
  'h3',
  'Discovered attack on your bishop',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  FALSE,
  1414,
  '03Q8z'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1qk2r/ppp2ppp/8/3p1b2/1b1Pn3/2N2NP1/PPQ1PPBP/R1B1K2R b KQkq - 4 8',
  'Nxg3',
  'e4g3',
  TRUE,
  'discoveredAttack',
  'queen',
  'c2',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1347,
  '03bvO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/2q2pb1/p5p1/3pp3/1Pb4Q/1P6/2B2P1P/R1R3K1 b - - 0 36',
  'Bxb3',
  'c4b3',
  TRUE,
  'discoveredAttack',
  'bishop',
  'c2',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  FALSE,
  1215,
  '03mLW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rnb2rk1/pp2ppbp/3p2p1/q1pP4/4nB2/1PN1P3/P1PQNPPP/2KR1B1R w - - 8 10',
  'Nxe4',
  'c3e4',
  TRUE,
  'discoveredAttack',
  'queen',
  'a5',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1325,
  '03shw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/pb3ppp/4pn2/2n4q/8/B4NP1/P1Q1PPBP/3R2K1 b - - 0 18',
  'Nce4',
  'c5e4',
  TRUE,
  'discoveredAttack',
  'queen',
  'c2',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1237,
  '042sd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2b5/p2rk1Qp/1p1p4/2pP4/2P2p1q/1P1P4/PB4B1/6K1 b - - 10 40',
  'Kd8',
  'e7d8',
  TRUE,
  'discoveredAttack',
  'queen',
  'g7',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your knight',
  FALSE,
  1829,
  '043eX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3R4/ppp2pp1/2p3k1/6N1/2P1r1b1/1P2b1Pp/PBq4P/4Q1RK b - - 8 23',
  'Bxg1',
  'e3g1',
  TRUE,
  'discoveredAttack',
  'queen',
  'e1',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your knight',
  FALSE,
  1952,
  '04F9l'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn2kbnr/p6p/b1p1p1N1/3q1p1Q/PppPN3/4P3/1P3PPP/R1B1KB1R b KQkq - 0 11',
  'hxg6',
  'h7g6',
  TRUE,
  'discoveredAttack',
  'queen',
  'h5',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  FALSE,
  1995,
  '04HwQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q2kQ/p2nb1p1/bp2p3/3pP1P1/5r2/2P5/PP3PP1/R3K2R b KQ - 1 18',
  'Kf7',
  'g8f7',
  TRUE,
  'discoveredAttack',
  'queen',
  'h8',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1683,
  '04Z1o'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5kb/ppp2N1p/3p2p1/6B1/2Pnr3/PP4P1/4P1KP/R4R2 b - - 1 23',
  'Nc2',
  'd4c2',
  TRUE,
  'discoveredAttack',
  'rook',
  'a1',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  'Discovered attack on your bishop',
  FALSE,
  1121,
  '04iAq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2r2p1p/R7/p1r2p1R/2n1Bk2/2P2P2/P4PKP/8 b - - 7 32',
  'fxe4',
  'f5e4',
  TRUE,
  'discoveredAttack',
  'rook',
  'h5',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  'Discovered attack on your knight',
  FALSE,
  1339,
  '04igQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1kQ1/1p5B/p1nppp2/8/8/5N2/PP3PPP/6K1 b - - 3 20',
  'Ke7',
  'f8e7',
  TRUE,
  'discoveredAttack',
  'queen',
  'g8',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your knight',
  FALSE,
  1363,
  '04r2j'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/1ppqb1p1/p1np1n1p/4p3/4P2N/1PN1B2P/1PP2PP1/R2Q1RK1 b - - 5 14',
  'Nxe4',
  'f6e4',
  TRUE,
  'discoveredAttack',
  'knight',
  'h4',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1987,
  '04xhH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/1b3pp1/pp3q1p/2pPnB2/2P1Q3/6BP/PP3PP1/R3R1K1 b - - 1 22',
  'Nxc4',
  'e5c4',
  TRUE,
  'discoveredAttack',
  'queen',
  'e4',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1489,
  '04xhV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/2r1q2p/b5pQ/3pPpN1/2p2n2/P6R/P4KP1/1B5R w - - 0 34',
  'Nxh7',
  'g5h7',
  TRUE,
  'discoveredAttack',
  'knight',
  'f4',
  'Discovered attack on your knight',
  'Discovered attack on your bishop',
  'Discovered attack on your queen',
  FALSE,
  1932,
  '052st'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/1Qb2qp1/7p/8/3p4/3N2PP/5PK1/4R3 b - - 0 41',
  'Bd8',
  'c7d8',
  TRUE,
  'discoveredAttack',
  'queen',
  'b7',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  FALSE,
  1108,
  '0570Z'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3R4/1q2rk1p/p3pb1B/1p3p2/8/PP1Q1P2/1P5P/7K b - - 9 34',
  'Re8',
  'e7e8',
  TRUE,
  'discoveredAttack',
  'rook',
  'd8',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  FALSE,
  1085,
  '05FwN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2bnNb1r/r4ppp/p3p2k/1p2N3/1B4PP/8/PP3P2/2KR3R b - - 2 20',
  'Bxb4',
  'f8b4',
  TRUE,
  'discoveredAttack',
  'knight',
  'e8',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1731,
  '05JMW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/1p3pp1/p2n3p/3Q4/1P6/P3PPP1/1B3KRq/8 b - - 4 27',
  'Ne4+',
  'd6e4',
  TRUE,
  'discoveredAttack',
  'queen',
  'd5',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1923,
  '05O47'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/Q4ppp/4p3/n2bP3/8/8/r2N1RPP/6K1 b - - 1 26',
  'Nc6',
  'a5c6',
  TRUE,
  'discoveredAttack',
  'queen',
  'a7',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  FALSE,
  1168,
  '05SOD'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'R1b2rk1/1r3ppp/2N1p3/1p6/2pPn3/2P1P3/4BPPP/4K2R b K - 8 16',
  'Bd7',
  'c8d7',
  TRUE,
  'discoveredAttack',
  'rook',
  'a8',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  'Discovered attack on your bishop',
  FALSE,
  943,
  '05c3K'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1r2k2/1R4pp/B2pbn2/2p5/8/P3PN1P/2P1KPP1/1R6 w - - 3 24',
  'R7b6',
  'b7b6',
  TRUE,
  'discoveredAttack',
  'rook',
  'c8',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  'Discovered attack on your bishop',
  FALSE,
  1353,
  '05coF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2r1/1kpq1pbp/1pn1p3/1Q1p1p2/N2P1P2/P3P1P1/1KP3BP/3RR3 b - - 0 23',
  'Na7',
  'c6a7',
  TRUE,
  'discoveredAttack',
  'queen',
  'b5',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1912,
  '05fbj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r2k3/p1q1p1r1/3p2p1/3B1b2/2P1N3/1P3nPp/P2Q1P1P/4RR1K w - - 1 31',
  'Nxd6+',
  'e4d6',
  TRUE,
  'discoveredAttack',
  'knight',
  'f3',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1071,
  '05ngU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rk2/pq3p1p/8/3N4/3P4/1P1bPQP1/P4PKR/8 w - - 2 34',
  'Nf6',
  'd5f6',
  TRUE,
  'discoveredAttack',
  'queen',
  'b7',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1852,
  '05qM5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rqrbk1/p1nn4/1p2p3/5p1N/2PQ4/5B2/PP3PPP/2R2RK1 b - - 0 21',
  'Nc5',
  'd7c5',
  TRUE,
  'discoveredAttack',
  'queen',
  'd4',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1211,
  '065Qo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r3/4qk1Q/2p1r1p1/p2p1p2/8/1P3RP1/P1P4P/5RK1 b - - 1 36',
  'Kf6',
  'f7f6',
  TRUE,
  'discoveredAttack',
  'queen',
  'h7',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1836,
  '06DT8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k5/1pp4p/3q1pb1/P7/5Q2/3r2B1/5PPP/R5K1 w - - 3 32',
  'Qh6',
  'f4h6',
  TRUE,
  'discoveredAttack',
  'queen',
  'd6',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  716,
  '06Oin'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4R1rk/ppq4p/2p5/6Qp/8/6b1/PPP2rB1/4R2K b - - 1 33',
  'Rff8',
  'f2f8',
  TRUE,
  'discoveredAttack',
  'rook',
  'e1',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  FALSE,
  1644,
  '06S6c'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2Qbrkp1/2p1qpp1/1p2p3/4P3/2P2N2/5RP1/6K1 b - - 3 36',
  'Be8',
  'd7e8',
  TRUE,
  'discoveredAttack',
  'queen',
  'c7',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  FALSE,
  1114,
  '06Uu3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rq1rk1/pb3ppp/4pN2/3n4/2pP4/2p2Q1P/PPB2PPB/R3R1K1 b - - 0 19',
  'Nxf6',
  'd5f6',
  TRUE,
  'discoveredAttack',
  'queen',
  'f3',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1810,
  '06WI2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r3rk1/6p1/pN1q3p/Pp1P2b1/1Bp1bp2/7P/1P1QR1P1/3R2K1 b - - 0 32',
  'f3',
  'f4f3',
  TRUE,
  'discoveredAttack',
  'queen',
  'd2',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1894,
  '06YkJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rrk1/p2qb2p/2p3p1/5b2/3p4/5N2/PP1NQPPP/R4RK1 b - - 9 19',
  'Bb4',
  'e7b4',
  TRUE,
  'discoveredAttack',
  'queen',
  'e2',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1052,
  '06gEZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rnbqr1k1/ppp1bppp/3p1B2/8/2BN4/8/PPP1QPPP/RN2R1K1 b - - 0 10',
  'Bxf6',
  'e7f6',
  TRUE,
  'discoveredAttack',
  'queen',
  'e2',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your knight',
  FALSE,
  1175,
  '06mpv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4b1r/pp1k2p1/3q3p/2p5/3n2n1/5N2/PPP1QPPP/RNBR2K1 w - - 4 14',
  'Nxd4',
  'f3d4',
  TRUE,
  'discoveredAttack',
  'knight',
  'g4',
  'Discovered attack on your knight',
  'Discovered attack on your bishop',
  'Discovered attack on your queen',
  FALSE,
  853,
  '06mwE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/ppp1nppp/8/8/2BP2n1/1PBQ1N1q/P4P2/R5K1 w - - 2 19',
  'Ne5',
  'f3e5',
  TRUE,
  'discoveredAttack',
  'queen',
  'h3',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  991,
  '06xMJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1k3r1/p2n1Rb1/2ppB3/4pQ2/8/2P5/Pq4PP/RN5K w - - 0 24',
  'Rxd7',
  'f7d7',
  TRUE,
  'discoveredAttack',
  'rook',
  'g8',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  FALSE,
  1356,
  '071x4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2R5/2p1rpk1/1p1p1qp1/4n2p/1PPQ1P2/4P2P/4B1P1/6K1 b - - 0 37',
  'Nc6',
  'e5c6',
  TRUE,
  'discoveredAttack',
  'queen',
  'd4',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1217,
  '0769v'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/7p/3k2p1/pp1P4/2r2N1P/2K3P1/2R5 w - - 2 46',
  'Kb2',
  'c2b2',
  TRUE,
  'discoveredAttack',
  'rook',
  'c3',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  FALSE,
  1584,
  '077Ow'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/p5p1/3Q1p1p/2P5/1q6/4B3/P4PPP/4R1K1 w - - 6 41',
  'Bd2',
  'e3d2',
  TRUE,
  'discoveredAttack',
  'rook',
  'e8',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  FALSE,
  842,
  '07AL3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/pp4p1/2p3p1/8/3P1qn1/2P1R3/PP4B1/R1BQ2K1 w - - 8 24',
  'Rf3',
  'e3f3',
  TRUE,
  'discoveredAttack',
  'queen',
  'f4',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  FALSE,
  1998,
  '07AUs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/p1q1KQ2/1p3Pp1/8/2P5/8/5P2/8 w - - 19 69',
  'Kf8',
  'e7f8',
  TRUE,
  'discoveredAttack',
  'queen',
  'c7',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1771,
  '07C2e'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/ppp1bppp/3p4/4N2b/2B1P1n1/2N1B2P/PPP1QP2/R4RK1 b - - 0 14',
  'Nxe3',
  'g4e3',
  TRUE,
  'discoveredAttack',
  'queen',
  'e2',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your knight',
  FALSE,
  1653,
  '07I2e'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r1k/3nNBpp/p7/q3b1B1/8/5Q2/PP3PP1/2R4K b - - 0 21',
  'Bf6',
  'e5f6',
  TRUE,
  'discoveredAttack',
  'bishop',
  'g5',
  'Discovered attack on your bishop',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  FALSE,
  1529,
  '07Qdg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2k3r/ppp3p1/3b1p2/3qnNP1/3pR3/3P4/PP3PQ1/R1B3K1 b - - 9 25',
  'Nxd3',
  'e5d3',
  TRUE,
  'discoveredAttack',
  'knight',
  'f5',
  'Discovered attack on your knight',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  FALSE,
  1261,
  '07WGq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/2q2p1p/p3pbpB/2pB4/2Pn4/P3Q2P/5PP1/3RR1K1 b - - 1 25',
  'exd5',
  'e6d5',
  TRUE,
  'discoveredAttack',
  'queen',
  'e3',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  827,
  '07ele'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/6p1/4pqn1/p3r2p/3R3P/P3NP2/1P2RQP1/7K w - - 1 42',
  'Nc4',
  'e3c4',
  TRUE,
  'discoveredAttack',
  'rook',
  'e5',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  'Discovered attack on your queen',
  FALSE,
  1434,
  '07ivm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2r/ppppnpp1/2n4p/1B2p1q1/3NP3/3PPQ2/PPP3PP/RN3RK1 b kq - 4 9',
  'exd4',
  'e5d4',
  TRUE,
  'discoveredAttack',
  'bishop',
  'b5',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  FALSE,
  1095,
  '07jeO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rk2r/pp1n1ppp/4p3/6P1/1bq2B1P/3R1P2/PPP1Q1B1/2KR4 w k - 5 22',
  'Rxd7',
  'd3d7',
  TRUE,
  'discoveredAttack',
  'queen',
  'c4',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1680,
  '07quM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r1k/p4Qp1/3p3p/8/8/4q3/PPP2RPP/5RK1 w - - 3 26',
  'Qb7',
  'f7b7',
  TRUE,
  'discoveredAttack',
  'rook',
  'f8',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  FALSE,
  1939,
  '07tc1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1qr1k1/pp1bnppp/8/1B1p4/3N4/B1P5/P1P1QPPP/R3R1K1 b - - 4 12',
  'Ng6',
  'e7g6',
  TRUE,
  'discoveredAttack',
  'queen',
  'e2',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your knight',
  FALSE,
  1404,
  '07vlT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3R4/pbp1r1k1/1p3q1p/8/4P3/2P1Q2N/PP5P/6K1 b - - 0 36',
  'Rxe4',
  'e7e4',
  TRUE,
  'discoveredAttack',
  'rook',
  'd8',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  FALSE,
  1822,
  '07xMX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2k2/Qb2qr2/1p2Ppp1/3p1p1p/3P3P/2P3R1/P4PP1/4R1K1 w - - 0 33',
  'exf7',
  'e6f7',
  TRUE,
  'discoveredAttack',
  'queen',
  'e7',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1768,
  '07xkS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6kr/5p1n/4p1PQ/pp6/2pq1P1R/P2r4/1P4PK/2R5 b - - 0 37',
  'Nf8',
  'h7f8',
  TRUE,
  'discoveredAttack',
  'queen',
  'h6',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1620,
  '07zxP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2qk/6p1/p4pQB/1p2p3/3n3P/1P4PK/P7/5R2 b - - 0 33',
  'gxh6',
  'g7h6',
  TRUE,
  'discoveredAttack',
  'queen',
  'g6',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1696,
  '082is'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1rk1/p2q1p1p/1p3Pp1/2p2pP1/2PP4/2P4Q/PB5P/1R4K1 b - - 1 25',
  'f4',
  'f5f4',
  TRUE,
  'discoveredAttack',
  'queen',
  'h3',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1795,
  '08Dg2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3Q1k1r/p7/1p3p1q/4pB2/4P3/7p/PP6/1K6 b - - 1 40',
  'Kg7',
  'f8g7',
  TRUE,
  'discoveredAttack',
  'queen',
  'd8',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1277,
  '08K8t'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/1bp1b1pp/1p2pp2/pP1q4/8/2PB4/PB3PPP/RN1QR1K1 w kq - 2 16',
  'Be4',
  'd3e4',
  TRUE,
  'discoveredAttack',
  'queen',
  'd5',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1229,
  '08OYU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b3k1/p5b1/3p4/2pP3q/2N1PR2/P2P1K2/7P/1R1Q4 w - - 0 26',
  'Ke3',
  'f3e3',
  TRUE,
  'discoveredAttack',
  'queen',
  'h5',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1686,
  '08PJS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/p5b1/2P1p2p/4r1p1/1Q1N4/P7/KP4PP/5q2 b - - 1 39',
  'Rd5',
  'e5d5',
  TRUE,
  'discoveredAttack',
  'knight',
  'd4',
  'Discovered attack on your knight',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  FALSE,
  1905,
  '08PuP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pb2qpp1/1p2p2p/2pnP2P/4Q1P1/3B1N2/PPP5/2KR3R b - - 1 18',
  'Nf6',
  'd5f6',
  TRUE,
  'discoveredAttack',
  'queen',
  'e4',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1433,
  '08Pxi'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1k3r/pbqp1Q1p/1p2pp2/8/3P4/2PB4/P4PPP/2R2RK1 b - - 1 18',
  'd5',
  'd7d5',
  TRUE,
  'discoveredAttack',
  'queen',
  'f7',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1086,
  '08SIl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/7k/1p2n1pp/p3P3/5p1P/P1QP1q2/1P3P2/3RKR2 w - - 1 29',
  'd4',
  'd3d4',
  TRUE,
  'discoveredAttack',
  'queen',
  'f3',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  FALSE,
  1552,
  '08T8X'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1rk1/Q4ppp/4p3/8/8/3q3P/6P1/3R1R1K b - - 3 24',
  'Qe2',
  'd3e2',
  TRUE,
  'discoveredAttack',
  'rook',
  'd1',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  FALSE,
  1572,
  '08ubk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k5r/ppqbbpp1/2p2n1r/4p1Q1/4P3/2N3PP/PPP2PB1/3R1RNK b - - 2 20',
  'Nxe4',
  'f6e4',
  TRUE,
  'discoveredAttack',
  'queen',
  'g5',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1640,
  '08xX1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/ppq2p1p/2pbpp2/2n5/3P4/2NQ1B2/PPP2PPP/2KR3R w - - 6 14',
  'dxc5',
  'd4c5',
  TRUE,
  'discoveredAttack',
  'bishop',
  'd6',
  'Discovered attack on your bishop',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  FALSE,
  1146,
  '08ye2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/pb4pp/1p3p2/1Bb5/3n1B2/5N2/PP3PPP/3R2K1 b - - 3 20',
  'Ne2+',
  'd4e2',
  TRUE,
  'discoveredAttack',
  'rook',
  'd1',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  'Discovered attack on your bishop',
  FALSE,
  1218,
  '097Ea'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r1k1/7p/p5p1/2Bp1n2/2P1p3/3B1RPq/PPQ4P/4R2K b - - 0 27',
  'exf3',
  'e4f3',
  TRUE,
  'discoveredAttack',
  'rook',
  'e1',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  'Discovered attack on your queen',
  FALSE,
  1480,
  '098JW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/5pk1/3R2p1/3P4/2P1P3/2q3p1/6P1/r2N1RK1 w - - 0 35',
  'Nxc3',
  'd1c3',
  TRUE,
  'discoveredAttack',
  'rook',
  'a1',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  'Discovered attack on your bishop',
  FALSE,
  1412,
  '09GVA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5b1r/5p1p/3kp1p1/8/3P1P2/Q7/PrP3qP/R3K2R b KQ - 2 21',
  'Kd5',
  'd6d5',
  TRUE,
  'discoveredAttack',
  'queen',
  'a3',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1817,
  '09IAD'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk2r/pb1p2bp/1p1Ppn1p/2p1N3/2P1N3/3B4/PP2QPPP/R3K2R b KQkq - 1 15',
  'Nxe4',
  'f6e4',
  TRUE,
  'discoveredAttack',
  'knight',
  'e5',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1514,
  '09M0S'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5rk/7p/5pn1/p6R/2q5/P4P2/1PP2PQK/6R1 b - - 3 31',
  'Ne7',
  'g6e7',
  TRUE,
  'discoveredAttack',
  'queen',
  'g2',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1269,
  '09RMj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r5/8/5R2/rk4R1/p1p5/1p5P/1P4P1/6K1 b - - 11 50',
  'Kb4',
  'b5b4',
  TRUE,
  'discoveredAttack',
  'rook',
  'g5',
  'Discovered attack on your rook',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  FALSE,
  841,
  '09YGk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr2r1/R1pq4/2np4/8/Q1P5/2PP3n/P2BP2N/5R1K b - - 0 22',
  'Nxa7',
  'c6a7',
  TRUE,
  'discoveredAttack',
  'queen',
  'a4',
  'Discovered attack on your queen',
  'Discovered attack on your bishop',
  'Discovered attack on your rook',
  FALSE,
  1903,
  '09ZmZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7Q/pp2kp2/7p/3p4/8/3B3P/PPP2PPK/RNq1r3 w - - 6 22',
  'Nc3',
  'b1c3',
  TRUE,
  'discoveredAttack',
  'queen',
  'c1',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1734,
  '09kvX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5kr1/5p2/p5r1/3qPR2/8/1P5P/P3RQPK/8 w - - 7 44',
  'e6',
  'e5e6',
  TRUE,
  'discoveredAttack',
  'queen',
  'd5',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  1530,
  '09l4Z'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2b2k1/pppr1p2/5p1p/3N1b2/2B5/8/PPP2PPP/2KR3R w - - 2 17',
  'Nxf6+',
  'd5f6',
  TRUE,
  'discoveredAttack',
  'rook',
  'd7',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  'Discovered attack on your knight',
  FALSE,
  1035,
  '09mZt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7R/p4rp1/p4k1p/2qp4/5Q2/1P5P/6PK/8 b - - 9 37',
  'Ke7',
  'f6e7',
  TRUE,
  'discoveredAttack',
  'queen',
  'f4',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your knight',
  FALSE,
  1332,
  '0A3cu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1p3Nbp/8/r1pQ4/8/4q1n1/P1P2RPN/6K1 b - - 3 29',
  'c4',
  'c5c4',
  TRUE,
  'discoveredAttack',
  'queen',
  'd5',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  FALSE,
  1397,
  '0A8Ka'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/1p1b1ppp/p1nQ1n2/q1p5/4P3/2N5/PPPBBPPP/R3K2R w KQkq - 3 11',
  'Nd5',
  'c3d5',
  TRUE,
  'discoveredAttack',
  'queen',
  'a5',
  'Discovered attack on your queen',
  'Discovered attack on your knight',
  'Discovered attack on your bishop',
  FALSE,
  1756,
  '0ACFj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1r3k1/pp2ppbp/3pb1p1/3q4/3BN2P/P7/1PPQBPP1/1K1R3R w - - 1 15',
  'Bxg7',
  'd4g7',
  TRUE,
  'discoveredAttack',
  'queen',
  'd5',
  'Discovered attack on your queen',
  'Discovered attack on your rook',
  'Discovered attack on your bishop',
  FALSE,
  893,
  '0ADxl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/6k1/2n1ppP1/1pPp3K/pP6/P1bN2R1/8/5R2 w - - 2 49',
  'Nf4',
  'd3f4',
  TRUE,
  'discoveredAttack',
  'bishop',
  'c3',
  'Discovered attack on your bishop',
  'Discovered attack on your knight',
  'Discovered attack on your rook',
  FALSE,
  1865,
  '0AEy1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r3r/pQNk1ppp/1qnb1n2/1B6/8/8/PPP3PP/3R1R1K w - - 5 19',
  'Rxd6+',
  'd1d6',
  TRUE,
  'pin',
  'knight',
  'c6',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1402,
  '000lC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rnbq3r/1p2bkpp/p4n2/8/2pNP3/2N5/PPP3PP/R1BQ1RK1 b - - 1 11',
  'Bc5',
  'e7c5',
  TRUE,
  'pin',
  'knight',
  'd4',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1859,
  '001kG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kbnr/ppp1qppp/2n5/3pP3/5B2/4PQ2/PPP2PPP/RN2KB1R w KQkq - 1 7',
  'Bb5',
  'f1b5',
  TRUE,
  'pin',
  'knight',
  'c6',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1564,
  '002Tf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bqk2r/pp1nbppp/3p4/1B1p4/3P1B2/8/PPP2PPP/R2QK1NR w KQkq - 2 9',
  'Nf3',
  'g1f3',
  TRUE,
  'pin',
  'knight',
  'd7',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your rook is pinned',
  FALSE,
  1003,
  '003o0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p1p4p/4Pk2/2PP1p1P/1r3r2/5B2/P3RK2/8 b - - 3 38',
  'Ke7',
  'f6e7',
  TRUE,
  'pin',
  'bishop',
  'f3',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1269,
  '004Lu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/pp3pp1/2p1q1Pp/3b4/8/6Q1/PB3Pp1/3RrNK1 b - - 2 27',
  'Rxd1',
  'e1d1',
  TRUE,
  'pin',
  'knight',
  'f1',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  801,
  '0061g'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bqk2r/pp3ppp/4p2n/3pP3/1b1P1P2/2N5/PP4PP/R1BQKB1R b KQkq - 2 9',
  'Nf5',
  'h6f5',
  TRUE,
  'pin',
  'knight',
  'c3',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your rook is pinned',
  FALSE,
  1408,
  '008D5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/2R3pp/2p4q/1p1p4/3P4/P7/1PP2R2/1K1N4 b - - 3 32',
  'Re1',
  'e8e1',
  TRUE,
  'pin',
  'knight',
  'd1',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your bishop is pinned',
  FALSE,
  976,
  '008oX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rr2k1/pp4bp/4qpp1/3Pp3/8/4Q2P/4B1P1/2RR3K b - - 0 26',
  'Rxc1',
  'c8c1',
  TRUE,
  'pin',
  'rook',
  'd1',
  'Your rook is pinned',
  'Your queen is pinned',
  'Your bishop is pinned',
  FALSE,
  1642,
  '00Cqg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r3k/p5pp/2r2q2/2p4Q/8/8/P5PP/3R1R1K b - - 5 29',
  'Rxd1',
  'd8d1',
  TRUE,
  'pin',
  'rook',
  'f1',
  'Your rook is pinned',
  'Your queen is pinned',
  'Your bishop is pinned',
  FALSE,
  1295,
  '00MFe'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/6b1/p2Nn2p/1P1Qp3/6nq/2P5/1PB2PP1/R1B1R1K1 w - - 1 30',
  'g3',
  'g2g3',
  TRUE,
  'pin',
  'knight',
  'e6',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  915,
  '00MGA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rqk2r/3n4/1p2p3/p3N2p/Q1PP2p1/P2BP3/3K1Pb1/R6R w k - 0 22',
  'Rxh5',
  'h1h5',
  TRUE,
  'pin',
  'knight',
  'd7',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1351,
  '00MTn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4qr2/pR1b2pk/5p1p/4pPP1/3bB3/3P3Q/P1r4P/4BR1K b - - 0 24',
  'Bc6',
  'd7c6',
  TRUE,
  'pin',
  'bishop',
  'e4',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1857,
  '00NEO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3qk2r/1p1bbppp/4pn2/1BPp1n2/3P4/4PN2/5PPP/BN1QK2R w Kk - 1 15',
  'Qe2',
  'd1e2',
  TRUE,
  'pin',
  'bishop',
  'd7',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your knight is pinned',
  FALSE,
  1497,
  '00Ngg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6nr/1pN2ppp/p2Qbk2/2B1p3/3nq3/8/PP2BPPP/5K1R w - - 8 19',
  'Bxd4',
  'c5d4',
  TRUE,
  'pin',
  'bishop',
  'e6',
  'Your bishop is pinned',
  'Your knight is pinned',
  'Your queen is pinned',
  FALSE,
  992,
  '00VSe'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2r/ppp2p2/2nppq1p/3P2p1/1bP3P1/2N2N2/PP2PPP1/2RQKB1R b Kkq - 0 11',
  'Ne5',
  'c6e5',
  TRUE,
  'pin',
  'knight',
  'c3',
  'Your knight is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  1398,
  '00abm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2rk1/2QR1p1p/p3p1p1/1p4q1/5P2/P1N5/BPP3bP/2K4R w - - 1 20',
  'Qxc8',
  'c7c8',
  TRUE,
  'pin',
  'rook',
  'f8',
  'Your rook is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  1602,
  '00bnu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/1pp4k/p2p3p/3Ppq2/2P2bb1/1N2R3/PP1Q4/1K1N2R1 w - - 8 27',
  'Qc2',
  'd2c2',
  TRUE,
  'pin',
  'queen',
  'f5',
  'Your queen is pinned',
  'Your rook is pinned',
  'Your bishop is pinned',
  FALSE,
  1939,
  '00bqJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r4k/p4p1p/b4p2/8/4P2P/1Pqr1QP1/P4PB1/2RR2K1 b - - 1 25',
  'Qxc1',
  'c3c1',
  TRUE,
  'pin',
  'rook',
  'd1',
  'Your rook is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  1782,
  '00bri'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/p7/3p4/2pPbr1p/2P1RR2/2B3qP/P3Q3/7K w - - 1 33',
  'Rxf5',
  'f4f5',
  TRUE,
  'pin',
  'bishop',
  'e5',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  1841,
  '00f2T'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6kp/p2P2b1/2p5/2P5/P5P1/1rPR1K2/8 b - - 0 40',
  'Rxc2',
  'b2c2',
  TRUE,
  'pin',
  'rook',
  'd2',
  'Your rook is pinned',
  'Your knight is pinned',
  'Your bishop is pinned',
  FALSE,
  1349,
  '00ir2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rnbqkb1r/ppp3pp/5n2/3P1p2/4pB2/2N5/PP3PPP/R2QKBNR b KQkq - 0 7',
  'Bb4',
  'f8b4',
  TRUE,
  'pin',
  'knight',
  'c3',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  1505,
  '00isY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'Qr5k/5pp1/5N1p/4q3/4P3/8/7P/6RK w - - 6 36',
  'Ra1',
  'g1a1',
  TRUE,
  'pin',
  'rook',
  'b8',
  'Your rook is pinned',
  'Your queen is pinned',
  'Your knight is pinned',
  FALSE,
  1759,
  '00lL3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/ppp1Nk1p/2n5/8/8/2P2pP1/P6P/R1Br1BK1 b - - 0 20',
  'Kxe7',
  'f7e7',
  TRUE,
  'pin',
  'bishop',
  'f1',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your knight is pinned',
  FALSE,
  809,
  '00mvr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rbk1/ppq2rpp/2p2n2/8/8/1Q2B1N1/PPP2PPP/R3R1K1 w - - 5 18',
  'Bxa7',
  'e3a7',
  TRUE,
  'pin',
  'rook',
  'f7',
  'Your rook is pinned',
  'Your queen is pinned',
  'Your bishop is pinned',
  FALSE,
  1849,
  '00oGl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1kbnN/ppp3pp/3p4/8/8/2NP4/PPP4P/R2QKBq1 b Qq - 3 15',
  'Bh3',
  'c8h3',
  TRUE,
  'pin',
  'bishop',
  'f1',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your knight is pinned',
  FALSE,
  1317,
  '00pVS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5q2/3r4/P1k2p1p/1p2pNp1/2b1P1P1/2P2P1P/3r2BK/R5Q1 b - - 4 40',
  'Qc5',
  'f8c5',
  TRUE,
  'pin',
  'bishop',
  'g2',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  1616,
  '00rL0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rBbqk2r/1p3ppp/p3pn2/8/1b1P4/2N2N1P/PP3PP1/R2QKB1R b KQkq - 0 10',
  'Rxb8',
  'a8b8',
  TRUE,
  'pin',
  'knight',
  'c3',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1168,
  '00s16'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4p1k1/p2pRq2/3P1p2/6r1/1P4Q1/4PP2/6K1 w - - 4 39',
  'Rxf6',
  'e6f6',
  TRUE,
  'pin',
  'rook',
  'g4',
  'Your rook is pinned',
  'Your knight is pinned',
  'Your bishop is pinned',
  FALSE,
  1970,
  '00yyG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q2rk/pp3pbn/2p1b3/3p3P/3P1Q2/2NB1P2/PPP3P1/2KR3R b - - 2 21',
  'Bh6',
  'g7h6',
  TRUE,
  'pin',
  'queen',
  'f4',
  'Your queen is pinned',
  'Your knight is pinned',
  'Your rook is pinned',
  FALSE,
  804,
  '0139J'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r4/p1p3pp/Pp3r2/3pR3/Q2N4/8/1PPq1PPP/4R1K1 w - - 3 25',
  'Re8',
  'e5e8',
  TRUE,
  'pin',
  'rook',
  'd8',
  'Your rook is pinned',
  'Your queen is pinned',
  'Your bishop is pinned',
  FALSE,
  1296,
  '014It'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r1r1k1/1p3p1p/p3p1pQ/3b4/7R/1P1P1P2/2P3PP/q3NK1R b - - 4 24',
  'Rxc2',
  'c8c2',
  TRUE,
  'pin',
  'knight',
  'e1',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1079,
  '015jf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/4pBb1/Q2pNn1p/8/p3qP1n/P3B3/1PP2P2/R3K3 b Q - 5 25',
  'Kb8',
  'c8b8',
  TRUE,
  'pin',
  'bishop',
  'e3',
  'Your bishop is pinned',
  'Your knight is pinned',
  'Your queen is pinned',
  FALSE,
  1424,
  '018Bb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k2r1r/p2n1Q1p/1pqbp3/8/3P4/2P2N2/P2B1PPP/R4RK1 w - - 1 19',
  'Qxe6',
  'f7e6',
  TRUE,
  'pin',
  'knight',
  'd7',
  'Your knight is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  971,
  '01Ag5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5n1k/6p1/7p/8/Qb1P2N1/2q1B2P/6P1/6K1 w - - 0 31',
  'Qe8',
  'a4e8',
  TRUE,
  'pin',
  'knight',
  'f8',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  1307,
  '01FB6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/3R3p/6pk/5p2/5PP1/1r5P/r2B1K2/8 b - - 0 46',
  'Rbb2',
  'b3b2',
  TRUE,
  'pin',
  'bishop',
  'd2',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  886,
  '01Ie5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2R5/p5pk/2p1r1q1/4p1pn/1P4Q1/P4P1P/6P1/2R4K w - - 7 37',
  'Qe4',
  'g4e4',
  TRUE,
  'pin',
  'queen',
  'g6',
  'Your queen is pinned',
  'Your rook is pinned',
  'Your knight is pinned',
  FALSE,
  943,
  '01LGS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r3/1R2bkpp/1Q1p4/B4p2/4nNP1/7P/2q2P2/1R4K1 w - - 1 36',
  'Qc7',
  'b6c7',
  TRUE,
  'pin',
  'bishop',
  'e7',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your knight is pinned',
  FALSE,
  1163,
  '01LVo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p7/6p1/P1KR1k1p/1P2r3/8/8/8 b - - 2 52',
  'Re5',
  'e4e5',
  TRUE,
  'pin',
  'rook',
  'd5',
  'Your rook is pinned',
  'Your bishop is pinned',
  'Your knight is pinned',
  FALSE,
  1653,
  '01NZA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bqk1nr/pp3ppp/2nbp3/1Bp5/3pP3/5NN1/PPPP1PPP/R1BQK2R w KQkq - 4 7',
  'd3',
  'd2d3',
  TRUE,
  'pin',
  'knight',
  'c6',
  'Your knight is pinned',
  'Your queen is pinned',
  'Your bishop is pinned',
  FALSE,
  1168,
  '01Suf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r5/3Qnk1p/8/4B2b/Pp2p3/1P2P3/5PPP/3R2K1 w - - 3 32',
  'Rd6',
  'd1d6',
  TRUE,
  'pin',
  'knight',
  'e7',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your rook is pinned',
  FALSE,
  724,
  '01Vbe'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1qknQ/6p1/6P1/p2p1pR1/3N1P2/1P2p3/P1P4P/4R2K w - - 0 32',
  'Nxf5',
  'd4f5',
  TRUE,
  'pin',
  'knight',
  'g8',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your rook is pinned',
  FALSE,
  1379,
  '01X6J'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/2p2pk1/q4np1/3PQ3/4P3/5PPp/2R2NKP/8 w - - 0 34',
  'Kxh3',
  'g2h3',
  TRUE,
  'pin',
  'knight',
  'f6',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1541,
  '01Z1w'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2R5/2p2bk1/2Np4/4p3/P7/1Pn1K3/8 w - - 1 49',
  'Rxc6',
  'c7c6',
  TRUE,
  'pin',
  'bishop',
  'f6',
  'Your bishop is pinned',
  'Your knight is pinned',
  'Your queen is pinned',
  FALSE,
  765,
  '01Z5o'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p1q3k1/6r1/3ppR2/7Q/7P/P5PK/8 w - - 6 54',
  'Rg5',
  'f5g5',
  TRUE,
  'pin',
  'rook',
  'g6',
  'Your rook is pinned',
  'Your queen is pinned',
  'Your knight is pinned',
  FALSE,
  1181,
  '01bkF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr1b1r/pbp5/1pn1q1pp/3p1p2/3P4/P1P1BQ1B/1P3P1P/R3K1R1 b Q - 1 18',
  'g5',
  'g6g5',
  TRUE,
  'pin',
  'bishop',
  'e3',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  908,
  '01gQ1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3R1bk1/pQ3p1p/2B1b1p1/8/8/q5P1/4PP1P/6K1 w - - 2 27',
  'Qb8',
  'b7b8',
  TRUE,
  'pin',
  'bishop',
  'f8',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your knight is pinned',
  FALSE,
  1890,
  '01m0q'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rnb2r2/ppp2B1k/3p3p/2b4Q/4P3/3P4/PP1NKPPP/q7 b - - 0 14',
  'Qxb2',
  'a1b2',
  TRUE,
  'pin',
  'knight',
  'd2',
  'Your knight is pinned',
  'Your queen is pinned',
  'Your bishop is pinned',
  FALSE,
  1061,
  '01q3y'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4nrk1/2pR2pp/5p2/p7/P5QP/1q6/1B4P1/1K6 b - - 1 27',
  'f5',
  'f6f5',
  TRUE,
  'pin',
  'bishop',
  'b2',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  1374,
  '01tol'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1pp2Rpk/3p3p/1q1Pb3/4P3/3P4/5Q1P/1r3B1K b - - 1 32',
  'Bf6',
  'e5f6',
  TRUE,
  'pin',
  'bishop',
  'f1',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  1730,
  '01vf9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2r/pppp1ppp/6n1/3Pp3/1bP1P3/2N1BPP1/PPQ1B1P1/R4KNq b kq - 1 11',
  'd6',
  'd7d6',
  TRUE,
  'pin',
  'knight',
  'g1',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your rook is pinned',
  FALSE,
  1007,
  '020Xh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r3/5p2/1Q2k3/3p4/7K/P5PN/7q/8 b - - 11 49',
  'Ke5',
  'e6e5',
  TRUE,
  'pin',
  'knight',
  'h3',
  'Your knight is pinned',
  'Your queen is pinned',
  'Your bishop is pinned',
  FALSE,
  1295,
  '022ky'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6p1/3k3p/8/pp1r4/4RP1P/B3K1P1/8 w - - 0 46',
  'Rd3',
  'e3d3',
  TRUE,
  'pin',
  'rook',
  'd4',
  'Your rook is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  1307,
  '0234Y'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/pp5p/2pN2p1/2P1n3/5Pq1/1P5b/P4RB1/Q5K1 b - - 2 24',
  'Rf8',
  'a8f8',
  TRUE,
  'pin',
  'bishop',
  'g2',
  'Your bishop is pinned',
  'Your knight is pinned',
  'Your rook is pinned',
  FALSE,
  1099,
  '023oo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/6b1/2p3R1/p2p4/P7/QP6/2P1r3/1K6 w - - 0 35',
  'Qd6',
  'a3d6',
  TRUE,
  'pin',
  'bishop',
  'g7',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1080,
  '029IP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rqk1nr/pbp2ppp/1pnb4/1B1p4/8/P3PN2/1P3PPP/RNBQ1RK1 w k - 0 10',
  'Qxd5',
  'd1d5',
  TRUE,
  'pin',
  'knight',
  'c6',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your rook is pinned',
  FALSE,
  1184,
  '02Goa'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'Q6B/2r1kp2/2Pp4/p6p/P3n1pq/8/1P3PPP/R5K1 w - - 5 28',
  'Re1',
  'a1e1',
  TRUE,
  'pin',
  'knight',
  'e4',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  783,
  '02HAo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k1nr/pp1b1ppp/2nB4/1B1N4/Q2P4/7P/Pq1NKP2/8 b kq - 1 15',
  'O-O-O',
  'e8c8',
  TRUE,
  'pin',
  'knight',
  'd2',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  1844,
  '02I6H'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5nr/p1Nk1ppp/1pn5/1Bb1p3/4P3/1Q6/PPP3qP/R1BK3R w - - 3 13',
  'Qxf7+',
  'b3f7',
  TRUE,
  'pin',
  'knight',
  'c6',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your bishop is pinned',
  FALSE,
  1762,
  '02Id6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2r/ppp2pp1/4pq1p/3pP3/1bP5/2NBP1P1/PP3PP1/R2QK2R b KQkq - 0 11',
  'Qxe5',
  'f6e5',
  TRUE,
  'pin',
  'knight',
  'c3',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your bishop is pinned',
  FALSE,
  1122,
  '02NKd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2rk1/5pp1/p5np/b2p4/3P4/Pq1BPN2/1PR2QPP/3R2K1 w - - 6 26',
  'Rxc8',
  'c2c8',
  TRUE,
  'pin',
  'rook',
  'f8',
  'Your rook is pinned',
  'Your knight is pinned',
  'Your queen is pinned',
  FALSE,
  1387,
  '02O8w'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk2r/ppp3pp/4pn2/3pP3/1b3B2/2NQ3R/PPP1PP2/R3K3 b Qkq - 0 12',
  'Ne4',
  'f6e4',
  TRUE,
  'pin',
  'knight',
  'c3',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your bishop is pinned',
  FALSE,
  1078,
  '02PdH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/3bp1kn/5qp1/pp6/3R4/1P2N1QP/P5P1/1B4K1 b - - 0 33',
  'Qxd4',
  'f6d4',
  TRUE,
  'pin',
  'knight',
  'e3',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  882,
  '02QP1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r3rk1/p7/2Q3pp/3p4/4q2P/8/2PR4/2K3R1 b - - 3 26',
  'Qe3',
  'e4e3',
  TRUE,
  'pin',
  'rook',
  'd2',
  'Your rook is pinned',
  'Your queen is pinned',
  'Your knight is pinned',
  FALSE,
  1465,
  '02YGv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1p3rpp/p5p1/2pBq3/2Pb4/1Q4P1/PP3PP1/R4RK1 w - - 10 26',
  'Rae1',
  'a1e1',
  TRUE,
  'pin',
  'rook',
  'f7',
  'Your rook is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  1057,
  '02ffy'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6r1/1p1k3p/8/1p4p1/3b4/1P2N1B1/b1P3PP/4R1K1 b - - 5 22',
  'Bb1',
  'a2b1',
  TRUE,
  'pin',
  'knight',
  'e3',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your bishop is pinned',
  FALSE,
  1598,
  '02fsg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4k1r1/8/p7/2pP2b1/P5p1/7p/2BNr1PP/R4R1K w - - 0 34',
  'Rfe1',
  'f1e1',
  TRUE,
  'pin',
  'rook',
  'e2',
  'Your rook is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  1544,
  '02gM8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kr2/pppn2Q1/3p3p/8/8/1PP1R2P/Pq2B2K/8 b - - 3 25',
  'Kd8',
  'e8d8',
  TRUE,
  'pin',
  'bishop',
  'e2',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1471,
  '02gWm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/p1q3bp/1pn3p1/5p2/2p1NP2/2P1Q2P/PP3BB1/3RR1K1 b - - 1 22',
  'Rxd1',
  'd8d1',
  TRUE,
  'pin',
  'rook',
  'e1',
  'Your rook is pinned',
  'Your bishop is pinned',
  'Your knight is pinned',
  FALSE,
  1473,
  '02hCI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k4r/pp3p2/2qP2p1/5p2/1P6/PQ4Kn/2p2R1P/R7 w - - 0 29',
  'Rxc2',
  'f2c2',
  TRUE,
  'pin',
  'queen',
  'c6',
  'Your queen is pinned',
  'Your rook is pinned',
  'Your knight is pinned',
  FALSE,
  1392,
  '02ncI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/pp1q3p/4p1p1/2bN4/P5Pn/8/RPP4P/2BQR2K b kq - 0 19',
  'Qc6',
  'd7c6',
  TRUE,
  'pin',
  'knight',
  'd5',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your rook is pinned',
  FALSE,
  923,
  '02nxc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1N1k2r/1p1n1p2/1q4p1/1Bb1p2p/4n2P/4BN2/2P2PP1/R2Q1K1R b kq - 0 16',
  'Rxa1',
  'a8a1',
  TRUE,
  'pin',
  'queen',
  'd1',
  'Your queen is pinned',
  'Your bishop is pinned',
  'Your rook is pinned',
  FALSE,
  1992,
  '02smc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/6pp/pqP1R3/3Q4/8/8/P4rPP/R5K1 w - - 1 22',
  'Re8+',
  'e6e8',
  TRUE,
  'pin',
  'rook',
  'f8',
  'Your rook is pinned',
  'Your queen is pinned',
  'Your knight is pinned',
  FALSE,
  1266,
  '02veN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1n3rk/6b1/p5Qp/1pq1PpN1/8/6P1/PP3R1P/5RK1 b - - 1 26',
  'hxg5',
  'h6g5',
  TRUE,
  'pin',
  'rook',
  'f2',
  'Your rook is pinned',
  'Your queen is pinned',
  'Your knight is pinned',
  FALSE,
  1209,
  '02wEG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b3k1/p4pbp/4p1p1/8/4Q3/2p1RN1P/q4PP1/1R4K1 w - - 0 23',
  'Qxa8',
  'e4a8',
  TRUE,
  'pin',
  'bishop',
  'c8',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  1961,
  '02xLN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pp1q3p/2p1bn2/4Rp2/2pP2p1/3B1P2/PPQN2PP/3R2K1 w - - 0 19',
  'Bxc4',
  'd3c4',
  TRUE,
  'pin',
  'bishop',
  'e6',
  'Your bishop is pinned',
  'Your knight is pinned',
  'Your queen is pinned',
  FALSE,
  1111,
  '02ziV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3q3k/1p4p1/p1p5/2P2pQP/PP3P1K/8/8/8 b - - 0 46',
  'Qf6',
  'd8f6',
  TRUE,
  'pin',
  'queen',
  'g5',
  'Your queen is pinned',
  'Your bishop is pinned',
  'Your rook is pinned',
  FALSE,
  1640,
  '02zzr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/6p1/6p1/3P4/7q/1rBK1Q2/8/4R3 b - - 0 51',
  'Qxe1',
  'h4e1',
  TRUE,
  'pin',
  'bishop',
  'c3',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  1282,
  '0335v'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bk3r/1p3ppp/p7/2b5/P7/4Bp2/1P3PPP/R3KB1R b KQ - 1 14',
  'Re8',
  'h8e8',
  TRUE,
  'pin',
  'bishop',
  'e3',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1984,
  '035YV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/1R4bk/3p1qp1/2p1p2p/2P1B3/r2PQ3/5PPP/5RK1 w - - 2 23',
  'Qh3',
  'e3h3',
  TRUE,
  'pin',
  'bishop',
  'g7',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  1307,
  '036SV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/pp3pbp/1qpp4/3p1N2/2P1rQ2/8/PP3RPP/1RB4K w - - 1 21',
  'Qg5',
  'f4g5',
  TRUE,
  'pin',
  'bishop',
  'g7',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  715,
  '037Me'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/5p2/2p1bnp1/p3r3/q3Pp2/B2B4/1PP3QP/K4RR1 b - - 5 28',
  'Rb3',
  'b8b3',
  TRUE,
  'pin',
  'bishop',
  'a3',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  1857,
  '037Y1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3Q4/1R2bk2/4qnp1/pp6/2p2P2/P7/6PP/5RK1 w - - 1 32',
  'Qb6',
  'd8b6',
  TRUE,
  'pin',
  'bishop',
  'e7',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your knight is pinned',
  FALSE,
  1289,
  '03A3b'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1r1k/pp4pp/2qPP1p1/2b5/3p1B2/1P3QP1/P6P/R4R1K b - - 2 26',
  'Bxd6',
  'c5d6',
  TRUE,
  'pin',
  'queen',
  'f3',
  'Your queen is pinned',
  'Your rook is pinned',
  'Your bishop is pinned',
  FALSE,
  1648,
  '03Cz5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bqk2r/ppp2ppp/1n2p3/2Pp4/1b1PnB2/2N2NP1/PP2PP1P/2RQKB1R b Kkq - 0 8',
  'Nc4',
  'b6c4',
  TRUE,
  'pin',
  'knight',
  'c3',
  'Your knight is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  1131,
  '03ISd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/5pp1/p2p3p/2bN4/2p1PP2/P6K/1P1Q2R1/5q2 b - - 7 45',
  'Rxe4',
  'e8e4',
  TRUE,
  'pin',
  'rook',
  'g2',
  'Your rook is pinned',
  'Your knight is pinned',
  'Your queen is pinned',
  FALSE,
  1593,
  '03Myn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r1k2r/ppqn1ppp/4p3/3pN3/Q2P4/P3P3/5PPP/2R2RK1 b k - 3 17',
  'Qxc1',
  'c7c1',
  TRUE,
  'pin',
  'rook',
  'f1',
  'Your rook is pinned',
  'Your knight is pinned',
  'Your queen is pinned',
  FALSE,
  1144,
  '03Pky'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'Qnk5/2p3b1/pp1r3p/3p2p1/NP1P2n1/P3qr1P/1BR3P1/5R1K w - - 0 25',
  'Rxf3',
  'f1f3',
  TRUE,
  'pin',
  'knight',
  'b8',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  756,
  '03R9Y'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'Q7/2R4p/p5pk/4P3/5rq1/4B3/1P5P/6K1 w - - 10 37',
  'Qg2',
  'a8g2',
  TRUE,
  'pin',
  'rook',
  'f4',
  'Your rook is pinned',
  'Your queen is pinned',
  'Your knight is pinned',
  FALSE,
  1036,
  '03VTq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bqkb1r/pp3pp1/5p1p/3p4/3N4/2NQ4/PPP2PPP/R3K2R b KQkq - 1 10',
  'Bb4',
  'f8b4',
  TRUE,
  'pin',
  'knight',
  'c3',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1379,
  '03VbK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k6/ppR1n2p/6p1/1P1p4/3q4/P2r4/2R4P/1KQ5 b - - 1 35',
  'Rd1',
  'd3d1',
  TRUE,
  'pin',
  'queen',
  'c1',
  'Your queen is pinned',
  'Your rook is pinned',
  'Your bishop is pinned',
  FALSE,
  857,
  '03XPS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rk1nr/pp3ppp/2nq4/5b2/3p4/4PN2/PP3PPP/R1BQKB1R w KQk - 1 11',
  'Bb5',
  'f1b5',
  TRUE,
  'pin',
  'knight',
  'c6',
  'Your knight is pinned',
  'Your queen is pinned',
  'Your bishop is pinned',
  FALSE,
  1093,
  '03XzC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1kbnr/pp1n1ppp/3p4/qBp2N2/4P3/8/PPP2PPP/RNBQK2R w KQkq - 4 7',
  'c3',
  'c2c3',
  TRUE,
  'pin',
  'knight',
  'd7',
  'Your knight is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  1159,
  '03Z5v'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn4k1/5ppp/1p1qp3/1Q6/Pp1P1P2/4PP2/2rNK2P/R5R1 b - - 6 21',
  'Ra5',
  'a8a5',
  TRUE,
  'pin',
  'knight',
  'd2',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1460,
  '03ZQd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4q1pk/5pbp/3B4/7P/P3P1Q1/7K/8 b - - 0 38',
  'Qe5',
  'e7e5',
  TRUE,
  'pin',
  'queen',
  'g3',
  'Your queen is pinned',
  'Your bishop is pinned',
  'Your rook is pinned',
  FALSE,
  1500,
  '03bjc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/ppp3pR/2np2Q1/8/8/2P2NB1/PP3KP1/1Bb5 b - - 0 18',
  'Qf6',
  'd8f6',
  TRUE,
  'pin',
  'knight',
  'f3',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  1412,
  '03iZt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/1p2qppp/pb6/3nPQN1/1P6/4P3/P1P2PPP/3r1BK1 b - - 5 23',
  'Nxe3',
  'd5e3',
  TRUE,
  'pin',
  'bishop',
  'f1',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your knight is pinned',
  FALSE,
  1563,
  '03l70'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2k5/2p4P/1p1b4/5r2/2K3Q1/P1P2P2/2b5 w - - 3 43',
  'h7',
  'h6h7',
  TRUE,
  'pin',
  'rook',
  'f4',
  'Your rook is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  1684,
  '03ojQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/pp3pp1/2n1p3/2bpPnq1/Q4P1p/2N5/PP1B2PP/R4R1K w kq - 0 16',
  'fxg5',
  'f4g5',
  TRUE,
  'pin',
  'knight',
  'c6',
  'Your knight is pinned',
  'Your bishop is pinned',
  'Your rook is pinned',
  FALSE,
  955,
  '03oqC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/1b4b1/5Np1/R5N1/3p3Q/3Pn2P/1P1q2BK/8 b - - 5 33',
  'Bxf6',
  'g7f6',
  TRUE,
  'pin',
  'bishop',
  'g2',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your knight is pinned',
  FALSE,
  1142,
  '03pzC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kb1r/ppp1qp1p/2n4p/4p3/8/4PN1P/PPP2PP1/R2QKB1R w KQkq - 0 10',
  'Bb5',
  'f1b5',
  TRUE,
  'pin',
  'knight',
  'c6',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1009,
  '03r1E'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/5p2/2r3k1/p1P5/5PP1/r3B2P/4K3/2R5 b - - 0 35',
  'Re6',
  'c6e6',
  TRUE,
  'pin',
  'bishop',
  'e3',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  958,
  '03r6k'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/p1pP2pp/8/5p1Q/8/6PP/P1P2qBK/8 b - - 2 26',
  'Rd8',
  'e8d8',
  TRUE,
  'pin',
  'bishop',
  'g2',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  887,
  '03s9M'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1kbr3r/pp3p2/5p2/PP1BnP2/3QP3/6Bq/6KP/2R1R3 w - - 1 27',
  'Kg1',
  'g2g1',
  TRUE,
  'pin',
  'knight',
  'e5',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1362,
  '03wJT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/p1p3pp/1p2p3/2P1n1r1/5q2/2P3N1/P1Q2P1P/R4RK1 b - - 0 23',
  'Qg4',
  'f4g4',
  TRUE,
  'pin',
  'knight',
  'g3',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1857,
  '03wyj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1RQ2bk1/7p/3p1rp1/2p5/P1P1p3/8/q4PPP/1R4K1 w - - 2 35',
  'Qc6',
  'c8c6',
  TRUE,
  'pin',
  'bishop',
  'f8',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1091,
  '03xmY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/5p1p/p4b2/1p2pR2/6Q1/7R/PPq3PP/3r2BK b - - 2 28',
  'Rg8',
  'f8g8',
  TRUE,
  'pin',
  'bishop',
  'g1',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1479,
  '03yno'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/ppp2qp1/8/3p2B1/3P4/2P3nP/PPQ3P1/6K1 w - - 3 25',
  'Qf2',
  'c2f2',
  TRUE,
  'pin',
  'queen',
  'f7',
  'Your queen is pinned',
  'Your knight is pinned',
  'Your rook is pinned',
  FALSE,
  1238,
  '03ytg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k1nr/ppp1bpQp/8/8/5P2/2N5/PPP2P1P/R1B1KB1q b Qkq - 0 11',
  'O-O-O',
  'e8c8',
  TRUE,
  'pin',
  'bishop',
  'f1',
  'Your bishop is pinned',
  'Your queen is pinned',
  'Your knight is pinned',
  FALSE,
  1646,
  '040Jq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r1r1k1/1bp4p/p5p1/2Pp1pB1/1b3P2/qB1Q4/4RRPP/6K1 b - - 1 32',
  'Bxc5',
  'b4c5',
  TRUE,
  'pin',
  'rook',
  'f2',
  'Your rook is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  1662,
  '041JI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bk1b1r/pppp1Qpp/8/4Np2/3n3q/5PP1/PPP5/RNB1KB1R b KQ - 0 10',
  'Qxh1',
  'h4h1',
  TRUE,
  'pin',
  'bishop',
  'f1',
  'Your bishop is pinned',
  'Your knight is pinned',
  'Your queen is pinned',
  FALSE,
  1255,
  '041jK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6rk/5prp/p4Q2/1p1bP1q1/5R2/3B4/2P3PP/6RK w - - 3 29',
  'Rh4',
  'f4h4',
  TRUE,
  'pin',
  'rook',
  'g7',
  'Your rook is pinned',
  'Your bishop is pinned',
  'Your queen is pinned',
  FALSE,
  1517,
  '042G3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/3q1p1R/4p3/3k1nQ1/4p2P/2B5/5PPK/3r4 w - - 9 37',
  'g4',
  'g2g4',
  TRUE,
  'pin',
  'knight',
  'f5',
  'Your knight is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1824,
  '045AU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5p2/3pp2p/6pP/r2BK1P1/1r6/8/2R5 b - - 1 35',
  'Rbb4',
  'b3b4',
  TRUE,
  'pin',
  'bishop',
  'd4',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your knight is pinned',
  FALSE,
  754,
  '04BD7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn2k2r/pp1q1ppp/3bbn2/2pp2N1/8/6P1/PPPP1PBP/RNBQR1K1 w kq - 8 9',
  'Bxd5',
  'g2d5',
  TRUE,
  'pin',
  'bishop',
  'e6',
  'Your bishop is pinned',
  'Your knight is pinned',
  'Your queen is pinned',
  FALSE,
  1231,
  '04CtU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr1b1r/p4ppp/1P6/4q3/8/1Q6/1P1N4/R2K4 b - - 6 27',
  'Qd5',
  'e5d5',
  TRUE,
  'pin',
  'knight',
  'd2',
  'Your knight is pinned',
  'Your queen is pinned',
  'Your rook is pinned',
  FALSE,
  1983,
  '04DFs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k1nr/ppp2ppp/8/2bPp3/3n3q/2N2P2/PPP2BPP/R2QKBNR b KQkq - 2 7',
  'Nxf3+',
  'd4f3',
  TRUE,
  'pin',
  'bishop',
  'f2',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1615,
  '04E4E'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/3R2pk/8/4N1pq/4P3/5PQ1/3R2K1/1r6 w - - 3 48',
  'Qh3',
  'g3h3',
  TRUE,
  'pin',
  'queen',
  'h5',
  'Your queen is pinned',
  'Your rook is pinned',
  'Your bishop is pinned',
  FALSE,
  1449,
  '04G8a'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1qkr3r/1p4Rp/4p3/Q2p4/1P2P3/P7/5nK1/8 b - - 3 29',
  'Rhg8',
  'h8g8',
  TRUE,
  'pin',
  'rook',
  'g7',
  'Your rook is pinned',
  'Your queen is pinned',
  'Your bishop is pinned',
  FALSE,
  1253,
  '04GBX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/5bp1/7p/p2r4/2KB4/1PP1R1P1/P6P/8 w - - 5 36',
  'Rf3',
  'e3f3',
  TRUE,
  'pin',
  'bishop',
  'f7',
  'Your bishop is pinned',
  'Your rook is pinned',
  'Your queen is pinned',
  FALSE,
  1147,
  '04I5l'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4k1r/pNqnppb1/6pn/2p3Np/7P/2P2Q2/PP3PP1/R1B1K2R b KQ - 2 15',
  'Rb8',
  'a8b8',
  TRUE,
  'trapped',
  'knight',
  'b7',
  'Your knight is trapped',
  'Your rook is trapped',
  'Your bishop is trapped',
  FALSE,
  1405,
  '003S3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/p4p1p/1p6/6q1/3P2n1/P4Q2/1P1B2P1/7K w - - 0 34',
  'Bxg5',
  'd2g5',
  TRUE,
  'trapped',
  'knight',
  'g4',
  'Your knight is trapped',
  'Your rook is trapped',
  'Your bishop is trapped',
  FALSE,
  990,
  '007Rn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rk3/5p1r/p2Np1p1/3bP3/P2n4/8/1P3RPP/5RK1 b - - 4 25',
  'Ke7',
  'e8e7',
  TRUE,
  'trapped',
  'knight',
  'd6',
  'Your knight is trapped',
  'Your rook is trapped',
  'Your bishop is trapped',
  FALSE,
  1162,
  '009IO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/R3Rp2/6p1/1p5p/1P5K/2nr4/7P/8 b - - 7 43',
  'Rd4+',
  'd3d4',
  TRUE,
  'trapped',
  'rook',
  'e7',
  'Your rook is trapped',
  'Your bishop is trapped',
  'Your queen is trapped',
  FALSE,
  1150,
  '00O3h'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kb1r/ppp2pp1/3p4/1P2p3/2P3pn/2N1P2q/PB1P1P1N/R2Q1RK1 w kq - 0 15',
  'Qxg4',
  'd1g4',
  TRUE,
  'trapped',
  'queen',
  'h3',
  'Your queen is trapped',
  'Your rook is trapped',
  'Your knight is trapped',
  FALSE,
  1170,
  '00Zit'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r5/2r3k1/p1q1b1pp/3pn3/3R4/4P1N1/PQ4PP/R5K1 b - - 7 32',
  'Qc1+',
  'c6c1',
  TRUE,
  'trapped',
  'queen',
  'b2',
  'Your queen is trapped',
  'Your knight is trapped',
  'Your rook is trapped',
  FALSE,
  1842,
  '00dwJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/pp2nppp/4p3/2PpP3/bn1N2Q1/q1N5/2PB1PPP/1K1R1B1R w - - 4 14',
  'Bb5',
  'f1b5',
  TRUE,
  'trapped',
  'bishop',
  'a4',
  'Your bishop is trapped',
  'Your knight is trapped',
  'Your rook is trapped',
  FALSE,
  1941,
  '00rHa'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/q1pb1pbk/3p2pp/3P4/2Pp2P1/2BP3P/2Q2PB1/R5K1 b - - 8 24',
  'Qxa1+',
  'a7a1',
  TRUE,
  'trapped',
  'bishop',
  'c3',
  'Your bishop is trapped',
  'Your queen is trapped',
  'Your knight is trapped',
  FALSE,
  1913,
  '01MnR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1r1k/ppp2Pb1/7p/4pbNR/4n3/BPP2P2/P3K1P1/R7 w - - 0 23',
  'fxe4',
  'f3e4',
  TRUE,
  'trapped',
  'rook',
  'f8',
  'Your rook is trapped',
  'Your bishop is trapped',
  'Your knight is trapped',
  FALSE,
  1066,
  '01TSj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r3/3NP1kp/2p2Rp1/5p2/8/2rp3P/5PP1/4R1K1 w - - 2 34',
  'Rf8',
  'f6f8',
  TRUE,
  'trapped',
  'rook',
  'e8',
  'Your rook is trapped',
  'Your queen is trapped',
  'Your bishop is trapped',
  FALSE,
  1633,
  '01UyQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/ppp5/6p1/3Bn1Np/3B1r2/3P4/PPP1K3/R7 w - - 0 29',
  'Bxe5+',
  'd4e5',
  TRUE,
  'trapped',
  'rook',
  'f4',
  'Your rook is trapped',
  'Your queen is trapped',
  'Your knight is trapped',
  FALSE,
  1046,
  '01c49'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/ppq3pp/8/3pn1B1/8/3B1N1b/PP2NKPb/2RQR3 w - - 0 19',
  'Rxc7',
  'c1c7',
  TRUE,
  'trapped',
  'bishop',
  'h2',
  'Your bishop is trapped',
  'Your knight is trapped',
  'Your rook is trapped',
  FALSE,
  1933,
  '01g9c'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'N1b4r/pp2kppp/4p3/8/3P4/2q1P3/2pN1PPP/R1Q1KB1R w KQ - 6 19',
  'Qa3+',
  'c1a3',
  TRUE,
  'trapped',
  'queen',
  'c3',
  'Your queen is trapped',
  'Your bishop is trapped',
  'Your rook is trapped',
  FALSE,
  1106,
  '01oGn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/ppk5/2n3pp/2b1pN1q/3pP1n1/1P5P/1P2N1P1/R1BQ1R1K w - - 0 22',
  'Neg3',
  'e2g3',
  TRUE,
  'trapped',
  'queen',
  'h5',
  'Your queen is trapped',
  'Your bishop is trapped',
  'Your rook is trapped',
  FALSE,
  1791,
  '01q4A'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1rk1/pb3p1p/1pn2Ppb/3pP1n1/7q/1P4N1/PB2N1PP/RB1Q1RK1 w - - 1 20',
  'Rf4',
  'f1f4',
  TRUE,
  'trapped',
  'queen',
  'h4',
  'Your queen is trapped',
  'Your knight is trapped',
  'Your bishop is trapped',
  FALSE,
  1653,
  '01zuf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/7p/3b4/p5q1/P2Q1p2/1PN4P/1P4P1/5RK1 w - - 2 33',
  'Qd5+',
  'd4d5',
  TRUE,
  'trapped',
  'queen',
  'g5',
  'Your queen is trapped',
  'Your rook is trapped',
  'Your bishop is trapped',
  FALSE,
  1112,
  '02DOR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'Bn3k2/6p1/n1p1P2p/3p4/pr3p2/R4P1P/5BP1/6K1 b - - 5 39',
  'Nc7',
  'a6c7',
  TRUE,
  'trapped',
  'bishop',
  'a8',
  'Your bishop is trapped',
  'Your rook is trapped',
  'Your knight is trapped',
  FALSE,
  1092,
  '02PuU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2Q2r2/6kp/3P4/pN1Qp2q/2P1P3/P3brPp/6bP/R3R1K1 w - - 1 32',
  'Rxe3',
  'e1e3',
  TRUE,
  'trapped',
  'bishop',
  'g2',
  'Your bishop is trapped',
  'Your queen is trapped',
  'Your rook is trapped',
  FALSE,
  1203,
  '02R28'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1nr1/pp2pk1R/2p1pb2/3p1nB1/3P1NQ1/2N5/PPP2P2/2KR4 b - - 2 18',
  'Nxh7',
  'f8h7',
  TRUE,
  'trapped',
  'bishop',
  'g5',
  'Your bishop is trapped',
  'Your knight is trapped',
  'Your queen is trapped',
  FALSE,
  1768,
  '02fKi'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/2RR4/5p2/p3pKbk/P3P2p/1p6/1P6/8 w - - 7 44',
  'Rh7+',
  'd7h7',
  TRUE,
  'trapped',
  'rook',
  'h8',
  'Your rook is trapped',
  'Your bishop is trapped',
  'Your knight is trapped',
  FALSE,
  1901,
  '02oEK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2r1/1kpq1p1B/pp2b3/4P3/8/2B5/nPP2QPP/2KRR3 w - - 0 22',
  'Kb1',
  'c1b1',
  TRUE,
  'trapped',
  'knight',
  'a2',
  'Your knight is trapped',
  'Your queen is trapped',
  'Your rook is trapped',
  FALSE,
  1856,
  '037Iw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qr1k1/pb1nbp2/1pp1pn1Q/6N1/3P3P/2NB4/PPP2PP1/1K1RR3 b - - 2 15',
  'Bf8',
  'e7f8',
  TRUE,
  'trapped',
  'queen',
  'h6',
  'Your queen is trapped',
  'Your rook is trapped',
  'Your bishop is trapped',
  FALSE,
  1147,
  '03HHe'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/4bp2/2pqpnpN/p7/3P4/2N1P3/2Q2PPP/1B3RK1 b - - 0 22',
  'Kh7',
  'g8h7',
  TRUE,
  'trapped',
  'knight',
  'h6',
  'Your knight is trapped',
  'Your rook is trapped',
  'Your queen is trapped',
  FALSE,
  1396,
  '03HuZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2N/pppp2pp/2n5/3Qp3/2B5/8/PPP4P/RNB1q1Kn w q - 2 12',
  'Bf1',
  'c4f1',
  TRUE,
  'trapped',
  'knight',
  'h1',
  'Your knight is trapped',
  'Your bishop is trapped',
  'Your rook is trapped',
  FALSE,
  1156,
  '03U5L'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/1p4pp/1b3p2/pP2pP1n/P1P3R1/2q4r/3NQPK1/3R4 w - - 0 32',
  'f3',
  'f2f3',
  TRUE,
  'trapped',
  'rook',
  'h3',
  'Your rook is trapped',
  'Your knight is trapped',
  'Your bishop is trapped',
  FALSE,
  1948,
  '03ZFL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6p1/3q3k/7p/Q6P/6P1/7K/8 w - - 0 50',
  'Qf4+',
  'a4f4',
  TRUE,
  'trapped',
  'queen',
  'd6',
  'Your queen is trapped',
  'Your rook is trapped',
  'Your bishop is trapped',
  FALSE,
  1451,
  '03hD4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/8/1p1PKp2/8/2k5/p7/Rb6 b - - 0 68',
  'Kb2',
  'c3b2',
  TRUE,
  'trapped',
  'rook',
  'a1',
  'Your rook is trapped',
  'Your knight is trapped',
  'Your bishop is trapped',
  FALSE,
  1710,
  '03rqx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1rq1b1k1/2p2ppp/3p4/8/2Q2PP1/1BB1n1rP/PPP2R1K/3R4 w - - 3 28',
  'Qd4',
  'c4d4',
  TRUE,
  'trapped',
  'rook',
  'g3',
  'Your rook is trapped',
  'Your bishop is trapped',
  'Your knight is trapped',
  FALSE,
  1928,
  '03vMK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2k5/1p5R/2p1Pp1p/5P2/3PBKPr/8/4b3 w - - 3 44',
  'Kg2',
  'f3g2',
  TRUE,
  'trapped',
  'rook',
  'h3',
  'Your rook is trapped',
  'Your bishop is trapped',
  'Your knight is trapped',
  FALSE,
  952,
  '03yBf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2k1b1r/pppq1B1p/2n1p1p1/4B3/3Pb3/4PN1P/PP3PP1/R2QK2R b KQ - 1 12',
  'Nxe5',
  'c6e5',
  TRUE,
  'trapped',
  'bishop',
  'f7',
  'Your bishop is trapped',
  'Your knight is trapped',
  'Your rook is trapped',
  FALSE,
  1827,
  '043If'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r2/pp1b3p/5npk/q1p3N1/8/2N1Q3/PP3PPP/R3K2R b KQ - 7 19',
  'Rae8',
  'a8e8',
  TRUE,
  'trapped',
  'queen',
  'e3',
  'Your queen is trapped',
  'Your knight is trapped',
  'Your rook is trapped',
  FALSE,
  1708,
  '04JOd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r3/6p1/pp3pkp/2pP4/2B2PnP/1P2P3/P3K1P1/R6R w - - 3 25',
  'Kf3',
  'e2f3',
  TRUE,
  'trapped',
  'knight',
  'g4',
  'Your knight is trapped',
  'Your rook is trapped',
  'Your queen is trapped',
  FALSE,
  1030,
  '04Y1s'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/6pp/p7/3p1p2/3Q1P2/1P3KPr/P1P4q/3R2R1 w - - 7 35',
  'Rg2',
  'g1g2',
  TRUE,
  'trapped',
  'queen',
  'h2',
  'Your queen is trapped',
  'Your rook is trapped',
  'Your bishop is trapped',
  FALSE,
  1687,
  '04aX2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1k1r/ppp1b1p1/6Bp/3N2N1/2Q2Pb1/8/PP4PP/R1n2K1R b - - 0 15',
  'Be2+',
  'g4e2',
  TRUE,
  'trapped',
  'queen',
  'c4',
  'Your queen is trapped',
  'Your knight is trapped',
  'Your rook is trapped',
  FALSE,
  1635,
  '04pLQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/1P1R4/1PBk2p1/1P2bp1p/3p3P/4pKP1/8/8 b - - 6 58',
  'Kc5',
  'd6c5',
  TRUE,
  'trapped',
  'bishop',
  'c6',
  'Your bishop is trapped',
  'Your rook is trapped',
  'Your queen is trapped',
  FALSE,
  968,
  '052Za'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pp3ppp/2nbpq2/3p2B1/3P1n2/2PB1N1P/PP2QPP1/R4RK1 w - - 12 14',
  'Qc2',
  'e2c2',
  TRUE,
  'trapped',
  'queen',
  'f6',
  'Your queen is trapped',
  'Your knight is trapped',
  'Your rook is trapped',
  FALSE,
  1520,
  '054n8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1r4k/3qppbp/6pn/1p1PP3/p1B1P1P1/1bQ4P/1B1N1P2/R1R3K1 w - - 0 29',
  'Bxb5',
  'c4b5',
  TRUE,
  'trapped',
  'bishop',
  'b3',
  'Your bishop is trapped',
  'Your rook is trapped',
  'Your queen is trapped',
  FALSE,
  1883,
  '05GRU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn3rk1/ppp2pp1/5n1p/4P3/2B3q1/1QN1B2b/PP3PP1/3R1RK1 w - - 1 15',
  'Qxb7',
  'b3b7',
  TRUE,
  'trapped',
  'bishop',
  'h3',
  'Your bishop is trapped',
  'Your rook is trapped',
  'Your queen is trapped',
  FALSE,
  1818,
  '05fac'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1rk1/1p3p1n/p2p4/4pP1Q/3pPb1P/P2q1P2/BP6/R4RK1 b - - 0 23',
  'Nf6',
  'h7f6',
  TRUE,
  'trapped',
  'queen',
  'h5',
  'Your queen is trapped',
  'Your rook is trapped',
  'Your bishop is trapped',
  FALSE,
  1771,
  '05pu5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3q1rk1/p4pp1/1n1b1n1p/2pPp3/Q7/1BPPBP2/Pr1N1P1P/R3K2R w KQ - 2 16',
  'Qa3',
  'a4a3',
  TRUE,
  'trapped',
  'rook',
  'b2',
  'Your rook is trapped',
  'Your bishop is trapped',
  'Your knight is trapped',
  FALSE,
  1793,
  '05uHR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3k2r1/pBp2p2/7b/4PPqp/3P1p2/P1P3rP/1R3R1K/5Q2 w - - 1 30',
  'Bf3',
  'b7f3',
  TRUE,
  'trapped',
  'rook',
  'g3',
  'Your rook is trapped',
  'Your bishop is trapped',
  'Your queen is trapped',
  FALSE,
  1588,
  '05zBI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6rr/pppkq1N1/2n5/4pQp1/1b6/8/PP3PPP/R1B3K1 b - - 2 20',
  'Kd6',
  'd7d6',
  TRUE,
  'trapped',
  'knight',
  'g7',
  'Your knight is trapped',
  'Your queen is trapped',
  'Your rook is trapped',
  FALSE,
  1192,
  '060Y9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/4rkp1/1p1q1p2/p4P2/P1PpQ1P1/1P6/4R1K1 w - - 14 48',
  'Qxe6+',
  'e3e6',
  TRUE,
  'trapped',
  'queen',
  'd5',
  'Your queen is trapped',
  'Your bishop is trapped',
  'Your rook is trapped',
  FALSE,
  1372,
  '06D1c'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5ppp/p4b1B/3p1P2/3Pr3/1qr5/1R4QP/5RK1 b - - 1 32',
  'Bxd4+',
  'f6d4',
  TRUE,
  'trapped',
  'bishop',
  'h6',
  'Your bishop is trapped',
  'Your queen is trapped',
  'Your rook is trapped',
  FALSE,
  1654,
  '070k6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1r1k/1b2npR1/p3pq2/1p1p2Rp/4P3/8/PPPQB2P/7K b - - 3 27',
  'Ng6',
  'e7g6',
  TRUE,
  'trapped',
  'rook',
  'g7',
  'Your rook is trapped',
  'Your bishop is trapped',
  'Your queen is trapped',
  FALSE,
  1173,
  '074BS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1rb1r1k1/p4pb1/1p3qpp/2p5/4B2P/2N1P3/PPPQ1PP1/2KR3R w - - 2 16',
  'Qd6',
  'd2d6',
  TRUE,
  'trapped',
  'rook',
  'b8',
  'Your rook is trapped',
  'Your queen is trapped',
  'Your bishop is trapped',
  FALSE,
  1986,
  '074kn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/6p1/2Bp3p/3P3q/4Q1r1/1r6/3R1P2/4KR2 w - - 1 42',
  'Qe8+',
  'e4e8',
  TRUE,
  'trapped',
  'queen',
  'h5',
  'Your queen is trapped',
  'Your rook is trapped',
  'Your knight is trapped',
  FALSE,
  1928,
  '07AeA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/pQ3pp1/1p5p/4p3/4P3/2N2P1q/Pr1r2PP/R5RK w - - 1 28',
  'Qb8+',
  'b7b8',
  TRUE,
  'trapped',
  'queen',
  'h3',
  'Your queen is trapped',
  'Your rook is trapped',
  'Your knight is trapped',
  FALSE,
  1644,
  '07CVs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pp2q1pp/4b3/8/4Q3/P3N3/nPP1PPPP/2KR1B1R w - - 1 18',
  'Kb1',
  'c1b1',
  TRUE,
  'trapped',
  'knight',
  'a2',
  'Your knight is trapped',
  'Your bishop is trapped',
  'Your rook is trapped',
  FALSE,
  1609,
  '07OuM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/pR6/4p1k1/5pp1/3p3r/1B1P1PKb/PPP5/7R w - - 0 31',
  'Bxe6',
  'b3e6',
  TRUE,
  'trapped',
  'bishop',
  'h3',
  'Your bishop is trapped',
  'Your rook is trapped',
  'Your knight is trapped',
  FALSE,
  1198,
  '07Pke'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4Q1rk/2RQ3p/pp4pq/8/7b/6P1/6PK/8 w - - 0 36',
  'Qe5+',
  'e8e5',
  TRUE,
  'trapped',
  'bishop',
  'h4',
  'Your bishop is trapped',
  'Your queen is trapped',
  'Your rook is trapped',
  FALSE,
  1559,
  '07ZOF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/ppp1n1pp/2nb1p2/3pN3/3P3q/2PB1Q2/PP3P2/RNB1R1K1 w kq - 2 13',
  'Qg4',
  'f3g4',
  TRUE,
  'trapped',
  'queen',
  'h4',
  'Your queen is trapped',
  'Your rook is trapped',
  'Your bishop is trapped',
  FALSE,
  1989,
  '07dfQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/pp3r2/6R1/3pP3/3P4/P2K3p/1P3k2/8 w - - 2 47',
  'Rf6+',
  'g6f6',
  TRUE,
  'trapped',
  'rook',
  'f7',
  'Your rook is trapped',
  'Your knight is trapped',
  'Your queen is trapped',
  FALSE,
  773,
  '07dqo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1r/pp1q1pk1/4bR1p/3pP1pQ/7P/3B2P1/PP4P1/5RK1 b - - 0 24',
  'Bg4',
  'e6g4',
  TRUE,
  'trapped',
  'queen',
  'h5',
  'Your queen is trapped',
  'Your rook is trapped',
  'Your bishop is trapped',
  FALSE,
  1936,
  '07pIs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/pp3pbp/2pR2p1/2n1q3/2PNpQb1/1P4P1/PB2PPBP/5RK1 b - - 3 18',
  'g5',
  'g6g5',
  TRUE,
  'trapped',
  'rook',
  'd6',
  'Your rook is trapped',
  'Your bishop is trapped',
  'Your knight is trapped',
  FALSE,
  1903,
  '080T4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rBk/1b2bpp1/p3p3/8/1Pp2q2/7R/2Q3PP/4R2K b - - 1 26',
  'Qh6',
  'f4h6',
  TRUE,
  'trapped',
  'bishop',
  'g8',
  'Your bishop is trapped',
  'Your rook is trapped',
  'Your queen is trapped',
  FALSE,
  1129,
  '08BdR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/r4p1p/pp3Q1B/2p5/3p2P1/1B1P1bqP/PPP4b/4RR1K w - - 0 26',
  'Rxf3',
  'f1f3',
  TRUE,
  'trapped',
  'bishop',
  'h2',
  'Your bishop is trapped',
  'Your rook is trapped',
  'Your queen is trapped',
  FALSE,
  1626,
  '08LPF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr2r1/1pp1bp1p/p1n5/3pP2q/3PnPp1/2N1B1R1/PPB1QP1P/R6K w - - 1 19',
  'Nxd5',
  'c3d5',
  TRUE,
  'trapped',
  'knight',
  'e4',
  'Your knight is trapped',
  'Your bishop is trapped',
  'Your rook is trapped',
  FALSE,
  1363,
  '08QKN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/p5p1/2p1R2p/2PpQ3/2nP4/B3PP1P/P5PK/4q3 w - - 9 34',
  'Re8+',
  'e6e8',
  TRUE,
  'trapped',
  'rook',
  'b8',
  'Your rook is trapped',
  'Your queen is trapped',
  'Your knight is trapped',
  FALSE,
  1184,
  '08V6a'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/1pp1N3/3p3p/3Pq1p1/2P1Qp2/P6P/4BPPK/8 b - - 3 25',
  'Kg7',
  'g8g7',
  TRUE,
  'trapped',
  'knight',
  'e7',
  'Your knight is trapped',
  'Your queen is trapped',
  'Your bishop is trapped',
  FALSE,
  1121,
  '08jRp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5ppp/p1pb3q/1p6/3P2P1/1BP1n1P1/PP1N1KQ1/R1B1r3 w - - 1 23',
  'Qf3',
  'g2f3',
  TRUE,
  'trapped',
  'knight',
  'e3',
  'Your knight is trapped',
  'Your rook is trapped',
  'Your bishop is trapped',
  FALSE,
  1837,
  '08qdE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/1p2p1bp/r1p1P3/p5Q1/4B1N1/2B1K3/PPP5/3q1rN1 b - - 14 29',
  'Re1+',
  'f1e1',
  TRUE,
  'trapped',
  'knight',
  'g1',
  'Your knight is trapped',
  'Your queen is trapped',
  'Your bishop is trapped',
  FALSE,
  1724,
  '094oI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/4Qpp1/R6p/2p2B1n/2P2P2/4PRKP/P5P1/3r3q w - - 5 30',
  'Kg4',
  'g3g4',
  TRUE,
  'trapped',
  'knight',
  'h5',
  'Your knight is trapped',
  'Your rook is trapped',
  'Your queen is trapped',
  FALSE,
  1555,
  '09EXc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1r5/3Q1Rp1/1p3bkp/p7/PnP1P3/6P1/5PP1/6K1 b - - 2 30',
  'Rd8',
  'c8d8',
  TRUE,
  'trapped',
  'rook',
  'f7',
  'Your rook is trapped',
  'Your queen is trapped',
  'Your knight is trapped',
  FALSE,
  1975,
  '09IzA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2r1k/p4Nbp/2p3p1/4p3/8/1Q4P1/P1PqpP2/5RK1 b - - 1 26',
  'Kg8',
  'h8g8',
  TRUE,
  'trapped',
  'knight',
  'f7',
  'Your knight is trapped',
  'Your rook is trapped',
  'Your queen is trapped',
  FALSE,
  1280,
  '09XK7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/3R1Np1/1b4bp/3B4/p7/1P4P1/P4PKP/3r4 w - - 1 30',
  'Ne5+',
  'f7e5',
  TRUE,
  'trapped',
  'bishop',
  'g6',
  'Your bishop is trapped',
  'Your rook is trapped',
  'Your knight is trapped',
  FALSE,
  1613,
  '09Zli'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r1q2k/pb1n3B/1p5r/5QNp/2N2B2/1Pb1P3/P3KPP1/8 b - - 2 23',
  'Bg7',
  'c3g7',
  TRUE,
  'trapped',
  'bishop',
  'h7',
  'Your bishop is trapped',
  'Your knight is trapped',
  'Your queen is trapped',
  FALSE,
  1141,
  '09aOZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r3/ppp2pk1/3p3p/8/2P1Pn1K/2N1BP1n/PP2B2P/R4R2 w - - 4 24',
  'Bd1',
  'e2d1',
  TRUE,
  'trapped',
  'knight',
  'h3',
  'Your knight is trapped',
  'Your rook is trapped',
  'Your bishop is trapped',
  FALSE,
  1695,
  '09bR0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bqr1k1/1pp2p2/2np4/p5B1/1bBPn3/P1N4P/1P3PP1/R2QK2R w KQ - 0 15',
  'Bxd8',
  'g5d8',
  TRUE,
  'trapped',
  'bishop',
  'b4',
  'Your bishop is trapped',
  'Your rook is trapped',
  'Your knight is trapped',
  FALSE,
  1274,
  '09mu0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/p5pp/1p1q1p2/1n1p1Pn1/3P1NP1/1P2R2P/PB6/4Q1K1 w - - 1 29',
  'Re8+',
  'e3e8',
  TRUE,
  'trapped',
  'rook',
  'c8',
  'Your rook is trapped',
  'Your knight is trapped',
  'Your queen is trapped',
  FALSE,
  1936,
  '0A2Kx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rrq2k/pb3ppB/4n3/3pb2R/N7/Pp2PPP1/2Q2KP1/7R b - - 1 27',
  'Rxc2+',
  'c8c2',
  TRUE,
  'trapped',
  'bishop',
  'h7',
  'Your bishop is trapped',
  'Your rook is trapped',
  'Your knight is trapped',
  FALSE,
  1408,
  '0AH5d'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6rk/Q4Rq1/bp2p3/3p3p/3P4/P1P1r3/1PB2P2/4K2R w - - 4 42',
  'Kd1',
  'e1d1',
  TRUE,
  'trapped',
  'rook',
  'e3',
  'Your rook is trapped',
  'Your bishop is trapped',
  'Your queen is trapped',
  FALSE,
  1950,
  '0AHOI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6kp/3qp1p1/1pp5/3nQ3/P6P/1P3P2/4R1K1 w - - 5 35',
  'Qe5+',
  'e4e5',
  TRUE,
  'trapped',
  'queen',
  'd6',
  'Your queen is trapped',
  'Your knight is trapped',
  'Your bishop is trapped',
  FALSE,
  1112,
  '0APD2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/3P3p/8/8/3P4/4rk2/1KP1rp2/5R2 b - - 0 55',
  'Re1',
  'e2e1',
  TRUE,
  'trapped',
  'rook',
  'f1',
  'Your rook is trapped',
  'Your knight is trapped',
  'Your bishop is trapped',
  FALSE,
  1895,
  '0AVeZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b4k/pp1p1Q2/8/8/3q4/8/PP3nPP/R3R1K1 b - - 7 25',
  'Nd3+',
  'f2d3',
  TRUE,
  'trapped',
  'rook',
  'e1',
  'Your rook is trapped',
  'Your queen is trapped',
  'Your bishop is trapped',
  FALSE,
  1920,
  '0Acwa'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rq1rk1/1p3pp1/p3p2p/4N3/3np1PP/8/PPPQ1P2/2KR3R b - - 1 21',
  'Rxc2+',
  'c8c2',
  TRUE,
  'trapped',
  'queen',
  'd2',
  'Your queen is trapped',
  'Your rook is trapped',
  'Your knight is trapped',
  FALSE,
  1402,
  '0AjqL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2r1k/p4ppB/4p3/4q3/8/4B3/P4P2/1Q1R2K1 b - - 2 36',
  'g6',
  'g7g6',
  TRUE,
  'trapped',
  'bishop',
  'h7',
  'Your bishop is trapped',
  'Your rook is trapped',
  'Your queen is trapped',
  FALSE,
  1255,
  '0Ak4D'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/5k1p/3p1pp1/2pPb3/2P1P3/3KB3/pr1N1PPP/R7 w - - 10 33',
  'f4',
  'f2f4',
  TRUE,
  'trapped',
  'bishop',
  'e5',
  'Your bishop is trapped',
  'Your rook is trapped',
  'Your queen is trapped',
  FALSE,
  1453,
  '0Anap'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/7p/1p4pk/3B4/p7/P4RP1/2nr1PKP/2N5 w - - 2 32',
  'Rd3',
  'f3d3',
  TRUE,
  'trapped',
  'rook',
  'd2',
  'Your rook is trapped',
  'Your knight is trapped',
  'Your queen is trapped',
  FALSE,
  1130,
  '0ArIk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1Nq1knr/pp3p1p/2B3p1/2p5/8/2P5/P2B1PPP/3Q1RK1 b - - 0 18',
  'bxc6',
  'b7c6',
  TRUE,
  'trapped',
  'knight',
  'c8',
  'Your knight is trapped',
  'Your queen is trapped',
  'Your bishop is trapped',
  FALSE,
  954,
  '0AuBt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/3p1kp1/2pPp3/4P1K1/1P2R1P1/8/5r2 w - - 11 59',
  'Rf3+',
  'e3f3',
  TRUE,
  'trapped',
  'rook',
  'f1',
  'Your rook is trapped',
  'Your bishop is trapped',
  'Your knight is trapped',
  FALSE,
  1430,
  '0AxE3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1r4p1/p2k1p1p/Prp5/2KpPP1P/Rp1P2P1/1R6/8 w - - 6 44',
  'Rbxb3',
  'b2b3',
  TRUE,
  'trapped',
  'rook',
  'b5',
  'Your rook is trapped',
  'Your bishop is trapped',
  'Your knight is trapped',
  FALSE,
  1579,
  '0AxUL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qr1k1/ppp1bp1p/3p2pB/3N3n/3PP3/8/PP2QPPP/R4RK1 b - - 5 14',
  'Bg5',
  'e7g5',
  TRUE,
  'trapped',
  'bishop',
  'h6',
  'Your bishop is trapped',
  'Your queen is trapped',
  'Your knight is trapped',
  FALSE,
  1914,
  '0BB2L'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4Q2p/5ppk/P7/2p5/4p1P1/4qP1P/6K1 w - - 2 37',
  'Qxe3+',
  'e7e3',
  TRUE,
  'trapped',
  'queen',
  'e2',
  'Your queen is trapped',
  'Your rook is trapped',
  'Your knight is trapped',
  FALSE,
  853,
  '0BDIF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2k3r/pp3Bpp/1bp1N2n/4pq2/Q3N1b1/8/PP3PPP/R1n2R1K b - - 3 17',
  'Kc8',
  'd8c8',
  TRUE,
  'trapped',
  'bishop',
  'f7',
  'Your bishop is trapped',
  'Your knight is trapped',
  'Your rook is trapped',
  FALSE,
  1020,
  '0BI9t'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1r2/pbpp1kbQ/1pn1p1n1/4P1p1/3P1P2/2P5/PP1N2PP/R4RK1 b - - 0 16',
  'Rh8',
  'f8h8',
  TRUE,
  'trapped',
  'queen',
  'h7',
  'Your queen is trapped',
  'Your rook is trapped',
  'Your knight is trapped',
  FALSE,
  1700,
  '0BIkl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p4p2/1pnp2p1/5k1p/2P2P2/PNPK2PP/8/8 w - - 0 33',
  'Nd4+',
  'b3d4',
  TRUE,
  'trapped',
  'knight',
  'c6',
  'Your knight is trapped',
  'Your queen is trapped',
  'Your bishop is trapped',
  FALSE,
  1940,
  '0BInM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1b1r/1b1p1kpp/p4n2/np2P3/2p2Q2/1B6/PPPP1PPP/RNB2RK1 b - - 2 11',
  'Qc7',
  'd8c7',
  TRUE,
  'trapped',
  'bishop',
  'b3',
  'Your bishop is trapped',
  'Your queen is trapped',
  'Your rook is trapped',
  FALSE,
  1349,
  '0BYn1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4k1r/1pp2p2/p2p3p/3N4/3P2q1/8/PPP5/1K2Q1NR b - - 1 23',
  'Re8',
  'a8e8',
  TRUE,
  'mateThreat',
  'king',
  'b1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1338,
  '003mh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn3rk1/4pp1p/3p2pB/2q4P/3bP1b1/Pp2Q3/1P2B3/1K1R2NR w - - 0 20',
  'Qxd4',
  'e3d4',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1807,
  '007en'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/1Q2bppp/p1N1p3/1p6/2pP1n2/2P5/PP3PPP/R4RK1 b - - 1 18',
  'Qd5',
  'd8d5',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1198,
  '00BJm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2pR2kp/pb4p1/8/5p1P/B6K/P1r5/6r1 b - - 3 39',
  'Kh6',
  'g7h6',
  TRUE,
  'mateThreat',
  'king',
  'h3',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1817,
  '00CBU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r6k/pp2n1pp/2nN4/4p1Br/1PB5/2P4b/P3Nb1P/R2R3K b - - 1 22',
  'Rxg5',
  'h5g5',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  864,
  '00GBX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r6r/1bpnk3/1p1pB3/pP1P3q/P3PQP1/2b2N1P/2P2P2/R3R1K1 b - - 0 24',
  'Qxh3',
  'h5h3',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  971,
  '00JfN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4k2/pp3p2/2pNR2p/5Qp1/1P3n2/3P4/P1PK1qPP/8 w - - 6 31',
  'Kc3',
  'd2c3',
  TRUE,
  'mateThreat',
  'king',
  'f8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1774,
  '00Lt1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k5r/ppp1R2p/3r1p2/5Q2/3p4/2qP4/2P2PPP/2K1R3 b - - 5 26',
  'Ra6',
  'd6a6',
  TRUE,
  'mateThreat',
  'king',
  'c1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1029,
  '00RYH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k3nr/ppp2ppp/2n5/8/8/1Q2P3/q2r1PPP/1R2KB1R b K - 1 15',
  'Rxf2',
  'd2f2',
  TRUE,
  'mateThreat',
  'king',
  'e1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1188,
  '00SIE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r4k/q2b1Q1p/2p2P2/1p2p3/4P3/p2P3R/4N1rK/R7 w - - 0 38',
  'Kxg2',
  'h2g2',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1535,
  '00T4i'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p3Q2p/6p1/4p1k1/5q2/8/Pr4PP/6K1 b - - 1 36',
  'Qf6',
  'f4f6',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1470,
  '00TLz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/pp5p/5pbQ/q2p4/6PP/1Br2P2/P1P5/4RRK1 w - - 0 24',
  'Re7',
  'e1e7',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1245,
  '00aOF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/3Pkppp/4p3/3p4/8/8/P4PPP/2R3K1 w - - 0 29',
  'Rc8',
  'c1c8',
  TRUE,
  'mateThreat',
  'king',
  'e7',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  798,
  '00jOm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r1r3k/2q1b1pp/p7/3Q2pP/3B4/Pp6/1P3P2/1K1N2RR w - - 1 28',
  'Qe5',
  'd5e5',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1467,
  '00mg9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/p2Q1pp1/1p2P1rp/2p5/P1Pp4/5q2/1P3P1P/3RRK2 b - - 0 31',
  'Rg2',
  'g6g2',
  TRUE,
  'mateThreat',
  'king',
  'f1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1978,
  '016b0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p2Q1p2/1p3p1p/2b1k3/5P2/8/PPBr1q1P/R6K b - - 0 31',
  'Kxf4',
  'e5f4',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1465,
  '01CAb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6rk/1p3p2/1qb1pP1p/p2p2B1/P2P2Q1/2P5/7P/R4RK1 w - - 0 26',
  'Qh5',
  'g4h5',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  975,
  '01GiU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/1pp2Npp/p6r/4pP2/2Q1Pq2/8/PP4PP/3R3K b - - 5 32',
  'Rxf7',
  'f8f7',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1295,
  '01Wqv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1p4p1/p1pqPnQR/4p3/P7/1P2P3/6PP/5RK1 w - - 1 27',
  'Rxf6',
  'f1f6',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1366,
  '01Xwq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/2Q2ppp/6n1/8/3Pq3/p3P3/P5PP/5RK1 b - - 1 37',
  'Nh4',
  'g6h4',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1125,
  '01XyB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr3/1p1q2pk/5b1p/p1pB1b1Q/2P5/KP1n4/P4P2/2B3RR b - - 9 33',
  'b5',
  'b7b5',
  TRUE,
  'mateThreat',
  'king',
  'a3',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1731,
  '01Y67'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6rk/3Q2bp/p2p4/q4p2/P7/2p4P/2P5/K3R1R1 b - - 8 34',
  'Qb4',
  'a5b4',
  TRUE,
  'mateThreat',
  'king',
  'a1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1458,
  '01aP5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r3k/pQ2b1pp/8/8/2p2q1n/2B2p2/PP3P1P/1K4NN w - - 0 27',
  'Qxe7',
  'b7e7',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1168,
  '01awh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/4rpp1/p2b1R2/1ppPq1N1/8/2NQ3P/PP6/5RK1 b - - 0 24',
  'gxf6',
  'g7f6',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1019,
  '01axW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'Q4rk1/5ppp/4p3/1R1p4/2q5/8/P5PP/1R5K b - - 0 23',
  'Qxb5',
  'c4b5',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1297,
  '01e5j'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/5p1p/4pnpP/Bb1p4/p2P3Q/q2BPP2/1rPK2P1/3R3R w - - 5 25',
  'Qxf6',
  'h4f6',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1834,
  '01lcr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/p5R1/8/2p2p1k/2K1rB2/2P2bR1/PP3P2/8 w - - 3 40',
  'Kb3',
  'c4b3',
  TRUE,
  'mateThreat',
  'king',
  'h5',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1623,
  '01wIv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6Q1/pp4p1/3R3p/7k/2P4n/4P2P/5qPK/8 w - - 6 37',
  'Qxg7',
  'g8g7',
  TRUE,
  'mateThreat',
  'king',
  'h5',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1272,
  '021GH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/6pp/2R1p3/p4p2/Q2rq3/6P1/3K1P2/3R4 w - - 0 47',
  'Qxd4',
  'a4d4',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1498,
  '021aU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/pp3ppp/2bNp3/8/1QB2qn1/8/PP3PPP/R4RK1 b kq - 5 15',
  'Kd7',
  'e8d7',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1424,
  '02BTw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/1b4b1/2p1p2p/pp4pQ/8/P5BP/1Pq3PN/5R1K b - - 0 24',
  'c5',
  'c6c5',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1282,
  '02CQe'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/ppp3p1/3pR3/4b3/6Q1/3q2P1/P4PK1/8 w - - 0 37',
  'Qh5',
  'g4h5',
  TRUE,
  'mateThreat',
  'king',
  'f8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1401,
  '02Jb3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/p4p2/1p2p2P/6QP/2r1P3/2q5/P7/1K1R3R b - - 2 29',
  'Kf8',
  'g8f8',
  TRUE,
  'mateThreat',
  'king',
  'b1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1601,
  '02Jjx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/p1p2ppp/2pp4/2b3B1/3Nq3/2P4P/PP3PP1/R2Q1RK1 b - - 0 12',
  'Bxh3',
  'c8h3',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1928,
  '02Mow'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/5pp1/7p/Q3n3/5q2/2P3RP/P4PPK/1r6 b - - 2 36',
  'Qxf2',
  'f4f2',
  TRUE,
  'mateThreat',
  'king',
  'h2',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1923,
  '02RJH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q2k1/2RP1ppp/8/p2Q4/Pb1P4/8/5PPP/6K1 b - - 3 26',
  'Qxc7',
  'd8c7',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1910,
  '02X4a'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k5/1R2R3/1P1r4/7p/6p1/6P1/3n1PKP/3r4 b - - 0 37',
  'Nf3',
  'd2f3',
  TRUE,
  'mateThreat',
  'king',
  'g2',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1846,
  '02ZMM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b3R1/1pp4p/1b5k/3p4/4Bn2/p1P2R2/PPP3PP/2K5 w - - 0 28',
  'Rxf4',
  'f3f4',
  TRUE,
  'mateThreat',
  'king',
  'h6',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1008,
  '02dOI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/p1p3p1/Q6p/8/3q4/3B4/P1P2PPP/3K3R w - - 0 26',
  'Re1',
  'h1e1',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1285,
  '02fdp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/4p2p/4p1pB/1p1q4/p2Pn2Q/7P/P4PP1/2R3K1 w - - 1 28',
  'Qxe7',
  'h4e7',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1935,
  '02lVn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kb1r/pQ1n1pp1/4p1p1/8/6Pq/7P/PPP3B1/R1B2K1R b kq - 2 15',
  'Bc5',
  'f8c5',
  TRUE,
  'mateThreat',
  'king',
  'f1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1968,
  '02tmM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bk1r2/pppp2pp/8/2PNnq2/5Q2/8/PPP3PP/R1B1R1K1 w - - 1 17',
  'Qxe5',
  'f4e5',
  TRUE,
  'mateThreat',
  'king',
  'd8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1272,
  '02zar'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rb1/R7/4r1k1/3pRp1p/5K1P/2PB4/P1P5/8 w - - 1 41',
  'Bxf5+',
  'd3f5',
  TRUE,
  'mateThreat',
  'king',
  'g6',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1298,
  '030s5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rk5r/2pQ2R1/8/b6p/P3q3/2P4p/5P2/R1B3K1 w - - 3 32',
  'Rb1+',
  'a1b1',
  TRUE,
  'mateThreat',
  'king',
  'b8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1554,
  '033X8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/R3R3/7p/8/8/PPnbp2P/5r2/6K1 b - - 7 38',
  'Be4',
  'd3e4',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1225,
  '03517'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5Q2/7p/6p1/7k/6P1/P3q2P/1P5K/3q4 b - - 0 48',
  'Kh4',
  'h5h4',
  TRUE,
  'mateThreat',
  'king',
  'h2',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1625,
  '037GX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r1r1k1/1b3p1p/p2q1Bp1/3P2P1/1p2p1R1/3B3Q/PPP4P/1K6 b - - 1 23',
  'exd3',
  'e4d3',
  TRUE,
  'mateThreat',
  'king',
  'b1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1599,
  '03AWC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r3rk1/pPp2pp1/1b3q2/4p1N1/8/6P1/PP1B1P1P/R2Q1BK1 w - - 1 18',
  'Qc2',
  'd1c2',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1131,
  '03Anu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'N4k1r/pp2nppp/3p2q1/4n3/4Pb2/2P2B1b/PP3PPP/RN1Q1R1K b - - 4 14',
  'Nxf3',
  'e5f3',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1175,
  '03Cgx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/7p/4N3/Q4p2/3Ppp1q/4P3/PPr3PP/1R4K1 w - - 1 29',
  'Qxf5',
  'a5f5',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1011,
  '03LZy'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/p5p1/2bq1p1p/8/2p1PPQ1/R1BP4/2P3PP/R5K1 w - - 0 23',
  'Rxa7',
  'a3a7',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1868,
  '03MIV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/Qpp2p2/p1p5/q2b3p/8/B2P3P/1PP5/2K1R2R b - - 5 22',
  'Bxh1',
  'd5h1',
  TRUE,
  'mateThreat',
  'king',
  'c1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1325,
  '03RXa'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1N1k/pp3Qp1/2p1p2p/3p2b1/3Pn3/3BP2P/PPP3P1/5RK1 w - - 7 26',
  'Nxe6',
  'f8e6',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1034,
  '03SX5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/qp3p2/p1pB2p1/Q2pPp2/5P2/PR6/1P4pP/2R4K w - - 0 28',
  'Kxg2',
  'h1g2',
  TRUE,
  'mateThreat',
  'king',
  'c8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1482,
  '03VQ8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rk2/4p3/4QPp1/2pP2N1/qp2P3/1p6/8/K2R3R w - - 1 34',
  'Kb1',
  'a1b1',
  TRUE,
  'mateThreat',
  'king',
  'f8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1072,
  '03Xkm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rk2/1pq1rpb1/2p4p/5Q1P/p2P2R1/P7/BP3PP1/3R2K1 w - - 3 32',
  'Qh7',
  'f5h7',
  TRUE,
  'mateThreat',
  'king',
  'f8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  790,
  '03Xyr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/2q2ppp/2p3b1/1pn1p1b1/4P1PP/1PP2PN1/1BB5/1K4QR b - - 2 24',
  'Qa7',
  'c7a7',
  TRUE,
  'mateThreat',
  'king',
  'b1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1567,
  '03ZEN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/p4p1P/1p2p2Q/3qP3/2p3P1/P1Pr4/1P3PK1/7R w - - 3 36',
  'Kf1',
  'g2f1',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1612,
  '03bky'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1p3Npp/p1nr4/2p5/8/4R3/PP4PP/5R1K b - - 0 23',
  'Rxf7',
  'f8f7',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  826,
  '03dR1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4qkR/p5p1/bpn1p1B1/3pP1P1/3P2P1/1Q6/P2B4/4K3 b - - 6 22',
  'Kxh8',
  'g8h8',
  TRUE,
  'mateThreat',
  'king',
  'e1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  890,
  '03emm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4q1k1/ppp2p1p/2np4/3Qb1pN/2P5/6BP/P5P1/7K b - - 1 28',
  'Bxg3',
  'e5g3',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1322,
  '03iNA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/1pR1pk1p/p5p1/3bQ3/P3B3/1P5P/5PPK/4q3 b - - 7 29',
  'Qxe4',
  'e1e4',
  TRUE,
  'mateThreat',
  'king',
  'h2',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1181,
  '03jLN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/4p2p/p2pN1p1/1p1P3r/2P5/1P2Bq2/P2Q1P2/5KRr w - - 6 33',
  'Qd4',
  'd2d4',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1349,
  '03mG5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2br3k/p3R1pp/1bp5/8/2BnP3/2N3B1/P2K2PP/8 w - - 5 27',
  'Be5',
  'g3e5',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1331,
  '03rSW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4Q3/2p3pk/1p1r4/pP1Pp3/P3Pp1p/2N2b1q/5PRN/6RK w - - 0 34',
  'Qxe5',
  'e8e5',
  TRUE,
  'mateThreat',
  'king',
  'h7',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1825,
  '03rTq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'k2r3r/R7/2p3Qp/2q5/4P3/P1b5/2p3PP/1R5K b - - 0 23',
  'Qxa7',
  'c5a7',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1262,
  '03sAP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5K2/5p2/4br2/3p3k/3P1P2/6Q1/8/8 w - - 9 73',
  'Kg7',
  'f8g7',
  TRUE,
  'mateThreat',
  'king',
  'h5',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1072,
  '03wLs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1b1n4/p2p1nQ1/4pP2/4P2k/2pP2P1/2q4P/5R1K b - - 0 33',
  'Kh3',
  'h4h3',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  793,
  '03ySy'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/pQ5p/3N1r1k/4p1Bn/8/1P6/P4qPP/R2b3K b - - 0 24',
  'Kxg5',
  'h6g5',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1316,
  '046G8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/r5p1/3p1pQp/p1nPp3/1p2P3/1P2PR1R/P1B1q1PP/6K1 w - - 4 28',
  'Rxh6+',
  'h3h6',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1447,
  '04846'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5r1/1p1k1p2/p3b2q/3Bb3/8/P2Q3P/1P3PP1/R4RK1 b - - 0 24',
  'Qxh3',
  'h6h3',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1504,
  '04BBn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r1k1r2/2p2qp1/1pQp3p/p2P4/4R1BP/8/PPP3p1/2K1R3 w - - 0 32',
  'Re7',
  'e4e7',
  TRUE,
  'mateThreat',
  'king',
  'd8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1930,
  '04Dsf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1Q3/ppp3kp/3p2p1/4b3/2B1P3/2N3P1/PPPq2KP/5R2 w - - 11 25',
  'Rf2',
  'f1f2',
  TRUE,
  'mateThreat',
  'king',
  'g7',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1904,
  '04KSR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/5pp1/7p/1p1R4/6Pk/1P2RPr1/2r5/5K2 b - - 7 46',
  'Rh3',
  'g3h3',
  TRUE,
  'mateThreat',
  'king',
  'f1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1430,
  '04LFh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p3q1k1/Q3p1pp/2p1r3/7P/6r1/P4R1K/5R2 b - - 1 39',
  'Rg4',
  'g3g4',
  TRUE,
  'mateThreat',
  'king',
  'h2',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1919,
  '04NON'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4qk1/pp3rp1/2npN2p/3p4/3P2n1/2P3P1/PPQNP3/R4RK1 b - - 0 20',
  'Rxf1+',
  'f7f1',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1800,
  '04U0h'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/1Q5p/8/1pP2pq1/1Pb2R1R/P4PPK/4r3/8 b - - 4 42',
  'Rdd2',
  'd8d2',
  TRUE,
  'mateThreat',
  'king',
  'h3',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1880,
  '04W0F'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5kr1/p3b3/6PK/1R6/8/1P6/8/8 b - - 4 65',
  'Bf6',
  'e7f6',
  TRUE,
  'mateThreat',
  'king',
  'h6',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  996,
  '04X1b'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/1pp3p1/5p1p/3QRP1P/2q5/2B5/r7/1K6 b - - 1 36',
  'Qxc3',
  'c4c3',
  TRUE,
  'mateThreat',
  'king',
  'b1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1497,
  '04jHM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b3k1/2p3pp/1p1b3r/p2pN3/1n1PP3/1P4qP/PB2BRP1/R4QK1 b - - 3 21',
  'Rxh3',
  'h6h3',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1284,
  '04kz9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r2nr/pp2b3/6n1/8/2Q1N3/4q3/PP4PP/2RR3K b - - 7 23',
  'Qf4',
  'e3f4',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1238,
  '04pjM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k5/5p2/Q1P2p2/4p3/7p/P6P/6PK/3r1r2 b - - 4 37',
  'Kc7',
  'c8c7',
  TRUE,
  'mateThreat',
  'king',
  'h2',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1751,
  '04uxm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/2R5/1p4P1/7P/8/8/1rp2P2/6K1 w - - 0 44',
  'h6',
  'h5h6',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  927,
  '04vOl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5kr/pppb4/1P2pQ1p/6p1/1n6/q3P1B1/3KNPPP/3R1B1R w - - 4 21',
  'Be5',
  'g3e5',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1269,
  '04wRt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r2r3/3qP1pQ/5kBp/p7/3b1P1P/1p4P1/1P2R3/5R1K w - - 5 38',
  'Bxe8',
  'g6e8',
  TRUE,
  'mateThreat',
  'king',
  'f6',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1394,
  '04wY8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k6/1pq2pp1/p5p1/3Q2P1/7r/4R3/PPP5/2K5 b - - 1 26',
  'Rh2',
  'h4h2',
  TRUE,
  'mateThreat',
  'king',
  'c1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1166,
  '04wkA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3kb/4pp1p/3p1npB/4PN1P/6P1/rp3P2/1PqQ4/K2R3R w - - 0 26',
  'bxa3',
  'b2a3',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1380,
  '04yPy'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2r2k1/5p1p/p5pP/2q1P1b1/8/2p5/PPP1BQ2/1K3R2 b - - 1 27',
  'Qb4',
  'c5b4',
  TRUE,
  'mateThreat',
  'king',
  'b1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1052,
  '04yij'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/7k/p3Q2p/4B1pq/8/1Pr2PKN/6PP/7R w - - 2 28',
  'Qe7+',
  'e6e7',
  TRUE,
  'mateThreat',
  'king',
  'h7',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1301,
  '052ra'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/8/5P2/4R1K1/5P1P/1p6/8/1r6 w - - 0 53',
  'Kg6',
  'g5g6',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1144,
  '054BF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5p2/p1b1p3/1p2q1r1/5N1Q/1PP5/2P2rP1/3R2RK b - - 4 31',
  'Rxf4',
  'f2f4',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1813,
  '05BWr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/p5R1/kp6/8/Pr6/1P5r/1RK5 b - - 5 50',
  'Rf3',
  'b3f3',
  TRUE,
  'mateThreat',
  'king',
  'c1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  971,
  '05CfQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/p3Nppp/1p1Np3/1Pr1P3/5q1P/2P2bQ1/P5P1/3R2K1 b - - 1 31',
  'Qxg3',
  'f4g3',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1249,
  '05E1y'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3rk2/4q3/6QP/p2p4/PbN5/1P3P1N/1BP5/2K4R w - - 1 30',
  'h7',
  'h6h7',
  TRUE,
  'mateThreat',
  'king',
  'f8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1431,
  '05F17'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1Q4k1/1pp1rppp/p1qp4/8/8/2P5/PP1n1PPP/4R1K1 b - - 1 22',
  'Qe8',
  'c6e8',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  829,
  '05Pp0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/6p1/Q3p1qp/8/P2p4/3P3P/2r2rP1/4R1RK b - - 1 27',
  'Rxg2',
  'f2g2',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1731,
  '05R0f'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/3R2Rp/p7/1p6/5rK1/1B6/PP5P/8 w - - 7 33',
  'Kg5',
  'g4g5',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1408,
  '05U3P'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/pppq1R2/6Qp/3PP3/5KnP/2P1b3/PP4P1/8 w - - 7 35',
  'Ke4',
  'f4e4',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1718,
  '05Zga'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5n1k/R7/p4p2/3B3p/2p2N2/1q2B2b/4R2P/6K1 w - - 0 39',
  'Bd4',
  'e3d4',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1546,
  '05dji'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/p1R2pp1/1p1p2np/1P6/3qPP2/3B2P1/Q6P/7K b - - 2 25',
  'Qxd3',
  'd4d3',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1017,
  '05iFh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk2r/ppp3pp/2b1P3/1B6/6n1/1QN5/PP3pPP/R4K1R b kq - 1 16',
  'Bxb5+',
  'c6b5',
  TRUE,
  'mateThreat',
  'king',
  'f1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1588,
  '05jJv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1r1k/pQ3p1p/2n3p1/8/2B3q1/1P6/P1P4P/1R3R1K b - - 1 24',
  'Rd2',
  'd8d2',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1911,
  '05keZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/ppn3p1/1np1p1B1/4p3/2PP1q2/1P4R1/PB4PP/R2Q2K1 w - - 4 24',
  'Qh5',
  'd1h5',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1265,
  '05nsE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/1bp2p2/1p4pp/p3n3/Pb2NP1q/1P1P4/2P1Q1BP/B2R1RK1 b - - 0 22',
  'Ng4',
  'e5g4',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1488,
  '05ovL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r3r/2p2pp1/Qp2p1n1/7p/Pq1b2nP/5NP1/5PB1/R1B1R1K1 w - - 1 20',
  'Nxd4',
  'f3d4',
  TRUE,
  'mateThreat',
  'king',
  'b8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1471,
  '05rib'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5p2/Q5pK/7P/2P1P3/p7/6q1/8 b - - 2 43',
  'Qxe4',
  'g2e4',
  TRUE,
  'mateThreat',
  'king',
  'h6',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1081,
  '05soM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4p2k/3p4/4b3/8/2pq4/5PR1/2Q4K w - - 0 47',
  'Qg5',
  'c1g5',
  TRUE,
  'mateThreat',
  'king',
  'h7',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1618,
  '05xMB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/1qn4p/3p2p1/3Pp3/1P2PpQ1/8/1B3PPP/6K1 b - - 1 36',
  'Qxb4',
  'b7b4',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1069,
  '061ui'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5qk1/pp4p1/6Q1/6N1/1bPp4/3n4/PP4PP/R3r1K1 w - - 3 27',
  'Rxe1',
  'a1e1',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1272,
  '067sz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kbr1/pp2pp1p/5n2/3pN3/1P1Pn3/1N1QP3/P4q2/2RKR3 b q - 1 23',
  'Qxa2',
  'f2a2',
  TRUE,
  'mateThreat',
  'king',
  'd1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1490,
  '069CB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5p1p/3rp1pP/1pR5/5P2/P2P4/KP1n4/3B3q b - - 0 34',
  'Qxd1',
  'h1d1',
  TRUE,
  'mateThreat',
  'king',
  'a2',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  899,
  '06CGE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/pbp1R3/1p5p/5qpQ/2P5/2P3P1/P4PP1/4R1K1 w - - 3 30',
  'Qxh6',
  'h5h6',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1139,
  '06CtE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k5/p1pr3r/1p1Bp1Q1/1q1pP2p/3n2p1/8/PP3PPP/2RKR3 b - - 1 24',
  'Nf5',
  'd4f5',
  TRUE,
  'mateThreat',
  'king',
  'd1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1859,
  '06DfC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k1r3/1pp2ppp/p3rn2/8/8/2PQB1Pq/PP1R1P1P/5RK1 b - - 5 18',
  'Ng4',
  'f6g4',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1287,
  '06Fqx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/1R4P1/8/3p4/2nq3P/p7/PP6/K3R3 b - - 0 37',
  'Kh7',
  'h8h7',
  TRUE,
  'mateThreat',
  'king',
  'a1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1475,
  '06IxM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/2p3pp/1p1rP3/p3R3/7q/P1Q5/1P3PPP/4R1K1 w - - 0 26',
  'e7',
  'e6e7',
  TRUE,
  'mateThreat',
  'king',
  'h8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1183,
  '06P12'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r3rk1/QPp2ppp/3p4/7q/2B1Pn2/2N2P2/PP3P1P/R5RK w - - 7 19',
  'Qd4',
  'a7d4',
  TRUE,
  'mateThreat',
  'king',
  'g8',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1059,
  '06PPM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/p4ppk/3P4/1Q6/7p/P3q2P/5rP1/1R5K b - - 2 33',
  'Qg3',
  'e3g3',
  TRUE,
  'mateThreat',
  'king',
  'h1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1034,
  '06Sq9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r1q2k1/p1p1rpp1/1pB4p/2B3n1/8/6Q1/PPP3PP/R3R1K1 b - - 0 20',
  'Rxe1+',
  'e7e1',
  TRUE,
  'mateThreat',
  'king',
  'g1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  1365,
  '06UJo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/5Rpk/7p/p3p2P/1pn1N1P1/2P5/r7/2K5 b - - 0 29',
  'b3',
  'b4b3',
  TRUE,
  'mateThreat',
  'king',
  'c1',
  'Checkmate threat next move',
  'Discovered check threat',
  'Perpetual check threat',
  FALSE,
  977,
  '06UQ4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/p2kp1P1/3p4/2pP4/2P2B2/pN6/5PK1/8 b - - 1 41',
  'a2',
  'a3a2',
  TRUE,
  'promotion',
  'pawn',
  'a2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1463,
  '00BCa'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p7/5P2/PP1bp3/4N3/K2p4/2k5/8 b - - 0 48',
  'd2',
  'd3d2',
  TRUE,
  'promotion',
  'pawn',
  'd2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1747,
  '00Nqd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1R6/8/p1P3k1/6pp/1P6/6PK/r6P/8 w - - 1 40',
  'c7',
  'c6c7',
  TRUE,
  'promotion',
  'pawn',
  'c7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1033,
  '00TFd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/R4pp1/1p2p2p/1q2P3/3Pp3/1p2P2P/5QP1/6K1 b - - 1 34',
  'b2',
  'b3b2',
  TRUE,
  'promotion',
  'pawn',
  'b2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1039,
  '00rYm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr4/2pR4/2P1K1P1/8/8/p3n3/8/8 b - - 1 49',
  'a2',
  'a3a2',
  TRUE,
  'promotion',
  'pawn',
  'a2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1725,
  '00ueM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rk3/3N2R1/4P1pr/3pP3/2p5/6p1/PP6/2K5 b - - 3 29',
  'g2',
  'g3g2',
  TRUE,
  'promotion',
  'pawn',
  'g2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1862,
  '00yzf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/P6p/1N1b4/5k2/7K/3r4/R7 w - - 0 48',
  'a7',
  'a6a7',
  TRUE,
  'promotion',
  'pawn',
  'a7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1567,
  '01YlD'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/R7/2P4k/3n3p/P5p1/4P1P1/r4PKP/8 w - - 2 39',
  'c7',
  'c6c7',
  TRUE,
  'promotion',
  'pawn',
  'c7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1269,
  '02LST'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1bK5/pP3p2/B7/1P4p1/6k1/7p/8/8 b - - 1 43',
  'h2',
  'h3h2',
  TRUE,
  'promotion',
  'pawn',
  'h2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1308,
  '02YZr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/npp5/p2P1q1p/8/8/1P1QP2p/P1P5/1R5K w - - 0 33',
  'd7',
  'd6d7',
  TRUE,
  'promotion',
  'pawn',
  'd7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1308,
  '02gNv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk1r1/pbppbp2/1pP1pn2/8/2P5/1P2Pp2/PB2B1PP/RN1Q1RK1 w q - 0 13',
  'cxb7',
  'c6b7',
  TRUE,
  'promotion',
  'pawn',
  'b7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1970,
  '02vpt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/3PQppp/p7/6P1/8/2pq4/P5PP/4R2K b - - 0 30',
  'c2',
  'c3c2',
  TRUE,
  'promotion',
  'pawn',
  'c2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1570,
  '03JeC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/4q3/2p1P1p1/3pQpNp/3P1P2/1rp4P/6PK/8 b - - 3 42',
  'c2',
  'c3c2',
  TRUE,
  'promotion',
  'pawn',
  'c2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1789,
  '03JyE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5p1p/P4pp1/8/5B2/5RKP/PP2r3/4n3 w - - 4 36',
  'a7',
  'a6a7',
  TRUE,
  'promotion',
  'pawn',
  'a7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1505,
  '03Qzn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5R2/1P6/2K4P/6k1/5p2/1r6/4p3/8 w - - 0 65',
  'h7',
  'h6h7',
  TRUE,
  'promotion',
  'pawn',
  'h7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1923,
  '03nu3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/3k4/5P1R/1p1N4/4PKP1/r6P/1b6/8 w - - 3 47',
  'f7',
  'f6f7',
  TRUE,
  'promotion',
  'pawn',
  'f7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1431,
  '03oB6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/1p5p/1b2P1pq/pP1P1r2/P7/3Q2P1/6PN/R3R2K w - - 1 32',
  'e7',
  'e6e7',
  TRUE,
  'promotion',
  'pawn',
  'e7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1411,
  '03tOG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/3P2kp/2K2b2/3B4/1P6/3r1p2/8/7R b - - 1 50',
  'f2',
  'f3f2',
  TRUE,
  'promotion',
  'pawn',
  'f2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1840,
  '04BvX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/p5pp/P2P1p2/3Q4/1r4b1/5N2/1r2qPPP/R2R2K1 w - - 5 30',
  'd7',
  'd6d7',
  TRUE,
  'promotion',
  'pawn',
  'd7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1187,
  '04FwR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/2R5/4P1k1/1p1q1pp1/1P6/6P1/2Q2P1K/8 w - - 0 46',
  'e7',
  'e6e7',
  TRUE,
  'promotion',
  'pawn',
  'e7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1350,
  '04UFy'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qr1k1/ppp2p1p/5pPB/8/6Q1/2Pp4/P1B3PP/bN3K1R b - - 0 19',
  'dxc2',
  'd3c2',
  TRUE,
  'promotion',
  'pawn',
  'c2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1612,
  '04kFZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/7p/bPBB4/5pp1/3P4/4P1PK/5P1P/4n3 w - - 0 40',
  'b7',
  'b6b7',
  TRUE,
  'promotion',
  'pawn',
  'b7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1837,
  '05Hgo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1R6/5pk1/3P4/1P1K1B1p/4Pp2/2r2n2/4R3/1r6 w - - 9 63',
  'd7',
  'd6d7',
  TRUE,
  'promotion',
  'pawn',
  'd7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1368,
  '05M2H'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1b6/4N1KP/8/2pp4/2k3P1/8/8 w - - 0 62',
  'h7',
  'h6h7',
  TRUE,
  'promotion',
  'pawn',
  'h7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  970,
  '05QJG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/6p1/3Q3p/6P1/2pKP2P/3p4/P1q5/8 b - - 6 51',
  'd2',
  'd3d2',
  TRUE,
  'promotion',
  'pawn',
  'd2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1761,
  '05XHe'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/3P4/p3P3/1p3Bp1/6P1/8/PP3k1K/3RR3 w - - 0 44',
  'e7',
  'e6e7',
  TRUE,
  'promotion',
  'pawn',
  'e7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1184,
  '064nH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/P1p5/2P5/2P1Pk1p/7p/6p1/6K1 w - - 1 43',
  'a7',
  'a6a7',
  TRUE,
  'promotion',
  'pawn',
  'a7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1445,
  '06PHz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2k2/5pp1/P3p1p1/3pP3/3P1q2/1P2N3/3KQ3/R7 w - - 2 36',
  'a7',
  'a6a7',
  TRUE,
  'promotion',
  'pawn',
  'a7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1275,
  '06hG5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4k3/6Bb/3P1p1P/p1N2p2/8/2K3p1/r7/8 b - - 0 46',
  'g2',
  'g3g2',
  TRUE,
  'promotion',
  'pawn',
  'g2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1310,
  '06nSt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/7b/7P/2p2PB1/6P1/1pk1p3/4K3/8 b - - 0 46',
  'b2',
  'b3b2',
  TRUE,
  'promotion',
  'pawn',
  'b2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1463,
  '06qxl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/3R3p/p1n1N1k1/5pB1/5P2/p1q2PK1/8/8 b - - 2 37',
  'a2',
  'a3a2',
  TRUE,
  'promotion',
  'pawn',
  'a2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1896,
  '07H8i'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/3Rpk1p/2Pp3P/3P1K2/8/8/8/8 w - - 7 53',
  'c7',
  'c6c7',
  TRUE,
  'promotion',
  'pawn',
  'c7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1168,
  '07VcA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4R3/1pp2p1k/1b4p1/1P1Q4/2P3K1/4p1P1/8/5q2 b - - 7 40',
  'e2',
  'e3e2',
  TRUE,
  'promotion',
  'pawn',
  'e2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1913,
  '08Cs3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/4R3/6P1/5PK1/2r5/1bp5/8/8 b - - 2 69',
  'c2',
  'c3c2',
  TRUE,
  'promotion',
  'pawn',
  'c2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1092,
  '08EWN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/R7/1PB5/4kppp/4p3/P3K1P1/r6P/8 w - - 2 40',
  'b7',
  'b6b7',
  TRUE,
  'promotion',
  'pawn',
  'b7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1283,
  '08dSr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4RR2/1r6/5p1p/5kpP/8/p4P1K/1r4P1/8 b - - 9 47',
  'a2',
  'a3a2',
  TRUE,
  'promotion',
  'pawn',
  'a2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1740,
  '094WA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3k4/3P4/2P1K3/5p2/7p/6pP/8/8 b - - 0 49',
  'g2',
  'g3g2',
  TRUE,
  'promotion',
  'pawn',
  'g2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1872,
  '09Pcz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4k3/6RP/2p1r3/2B2p2/6p1/PPP3P1/7K w - - 0 43',
  'h7',
  'h6h7',
  TRUE,
  'promotion',
  'pawn',
  'h7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1611,
  '09Vav'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4bk2/P3p3/3p1p1P/3P4/1pr1PK2/R3B3/8 w - - 0 47',
  'a7',
  'a6a7',
  TRUE,
  'promotion',
  'pawn',
  'a7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1846,
  '09nKF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1q3k2/5p2/R2nb3/4Q2p/3pP3/1pbB4/5PP1/6K1 b - - 0 44',
  'b2',
  'b3b2',
  TRUE,
  'promotion',
  'pawn',
  'b2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1434,
  '09orT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rk3/R5Pb/2P5/4P3/1N6/8/3p1K2/8 w - - 2 52',
  'c7',
  'c6c7',
  TRUE,
  'promotion',
  'pawn',
  'c7',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1756,
  '09ppM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/6Rp/p3q2P/1p3pQ1/8/P3p3/1P6/K7 b - - 3 40',
  'e2',
  'e3e2',
  TRUE,
  'promotion',
  'pawn',
  'e2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1312,
  '09zrb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/3PR1p1/5pkp/8/4P3/1p4P1/3r3P/4K3 b - - 1 37',
  'b2',
  'b3b2',
  TRUE,
  'promotion',
  'pawn',
  'b2',
  'A pawn is about to promote',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1367,
  '0A577'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1qr1k1/ppp3pQ/3p1pP1/3Pp3/2P1P3/8/PP3PP1/R1B1K3 b Q - 2 16',
  'Kf8',
  'g8f8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  947,
  '002Mm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/p2k1pp1/p1p1pn2/3p4/3P4/P3PQp1/1PP2P1q/2K4R w - - 0 20',
  'Rxh2',
  'h1h2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your rook is under attack',
  TRUE,
  1296,
  '0040n'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r2/2q1NN2/4bQpk/2n4p/pp5P/8/1PP2PP1/2KR3R b - - 0 28',
  'Bxf7',
  'e6f7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1585,
  '006pe'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3N1r2/6R1/kp6/p2pPp1Q/2pP2P1/2q5/2P5/2K5 w - - 0 38',
  'Ra7+',
  'g7a7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1109,
  '0071K'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/p2k4/1pp5/2K4P/1P1P1RP1/7r/8 w - - 0 46',
  'Kc3',
  'c4c3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  897,
  '00HzR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1bR3q1/pQ6/8/6r1/4R2P/P7/6K1 w - - 0 28',
  'hxg4',
  'h3g4',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  1053,
  '00OOp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/p1p2R2/1r2rp2/3p1Q2/2qP2R1/2P4P/6PK/4q3 b - - 0 33',
  'Kxf7',
  'f8f7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1364,
  '00ROK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/pp1n2r1/3p2N1/2pQ4/2P5/4P1P1/qP2KPP1/7R b - - 1 24',
  'Rgf7',
  'g7f7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your rook is under attack',
  TRUE,
  1872,
  '00Se9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/ppprN1pp/8/8/2r5/2P5/P5PP/3R1RK1 b - - 5 26',
  'Rxe7',
  'd7e7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  703,
  '00eAX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6p1/5p1p/R5kP/2b3P1/1r3PK1/8/8 b - - 4 61',
  'Bd5',
  'c4d5',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  774,
  '00eCY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/p4r1p/2pp1Q2/2p5/3b1P2/3P2R1/PqPB2PP/4RK2 b - - 0 21',
  'Bxf6',
  'd4f6',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  927,
  '00i7t'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/8/8/p1pR4/P1Pb4/1P1p2P1/6P1/1R3K2 w - - 3 38',
  'Ke1',
  'f1e1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  1574,
  '00k2Z'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6r1/4p3/3p1kp1/2pP1n2/1p2pRP1/1P6/4RP1P/6K1 w - - 0 40',
  'gxf5',
  'g4f5',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1990,
  '00lo9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1k1R3/pppr1B2/5p1p/8/8/8/PPP2PPP/2K5 b - - 1 20',
  'Rd8',
  'd7d8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  1046,
  '00mJY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r2r2k/Q1R4p/4q1p1/4Bb2/8/8/PP3PPP/3R2K1 b - - 0 28',
  'Qxe5',
  'e6e5',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1225,
  '00qX2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2brk1Q/pp3pp1/1q1pb1n1/1Bp1p1P1/4P3/P1PPBN2/5P2/1R2K2R b K - 10 26',
  'Nxh8',
  'g6h8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1101,
  '00sd6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6pk/8/R7/5Pp1/p5P1/7P/r3K3 w - - 2 46',
  'Kd2',
  'e1d2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1604,
  '013bF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k4r/ppp1q1p1/3b2p1/3Q4/1P2NPn1/P1P3N1/6P1/R1B2RKr w - - 5 21',
  'Nxh1',
  'g3h1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1512,
  '0156a'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6rk/p1N2R1p/1n1Q4/2p1p3/8/7P/PPP3P1/4q2K w - - 1 33',
  'Kh2',
  'h1h2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  948,
  '0198M'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6Rk/pp6/1bpN3p/4P1p1/7q/3Q3P/PP4P1/7K b - - 0 28',
  'Kxg8',
  'h8g8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your queen is under attack',
  TRUE,
  981,
  '01IFr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/1ppQ1pp1/1p5p/1P6/3P4/2P5/3B1PPP/5qK1 w - - 0 22',
  'Kxf1',
  'g1f1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  839,
  '01OgB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2Qk1/p2p1ppp/1pn5/3N2q1/4PR2/3B4/PPP3PP/5RK1 b - - 0 17',
  'Kxf8',
  'g8f8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your knight is under attack',
  TRUE,
  1080,
  '01QrX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/1p2bppp/pqnp4/3Np3/2B1PP2/PN6/1PP2nPP/R1BQ1R1K w - - 5 13',
  'Kg1',
  'h1g1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  1377,
  '01TmZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2p5/3b2kp/3p2p1/P3p1K1/1P2R2P/1B4P1/8 w - - 2 36',
  'h4',
  'h3h4',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your knight is under attack',
  TRUE,
  1182,
  '01Yqt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/p5pp/8/6N1/2Q5/8/Pq3P1P/1b3RK1 b - - 3 30',
  'Kh8',
  'g8h8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your queen is under attack',
  TRUE,
  1792,
  '01bxA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/8/2k1pB1p/2Pp4/3K2p1/8/8 w - - 0 43',
  'Be4',
  'f5e4',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1831,
  '01mGb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5qk1/p2nN1pp/5r2/1p1p2N1/2pP4/2P5/PPQ3PP/5RK1 b - - 0 24',
  'Qxe7',
  'f8e7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  859,
  '01wdX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3nRk1/1p4b1/3p4/p1pP2NQ/P1P3N1/3q3P/1P6/6K1 b - - 14 34',
  'Bxf8',
  'g7f8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your queen is under attack',
  TRUE,
  1726,
  '01wn6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p4pp1/7p/4k3/1pppP1P1/1P3PP1/P1PK4/8 b - - 0 31',
  'c3+',
  'c4c3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  1470,
  '026YW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1rb1k2r/npN1ppb1/5npp/4p3/8/5N2/PPP2PPP/2KR1B1R b - - 1 14',
  'Kf8',
  'e8f8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your rook is under attack',
  TRUE,
  1028,
  '02Ack'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k5/2p2B2/pp3Q1p/1K2p3/1B2P3/3r1Pr1/P1q5/R2R4 w - - 0 30',
  'Kxa6',
  'b5a6',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1155,
  '02BZl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1r3R1k/p3p2p/3pN3/P1pPn1Q1/2P1P3/3q2P1/6K1 b - - 0 36',
  'Rxf7',
  'b7f7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your queen is under attack',
  TRUE,
  1417,
  '02E6H'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6kr/pp3R2/7p/3P4/6nb/NQP5/PP4PP/4r1K1 w - - 1 28',
  'Rf1',
  'f7f1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1137,
  '02MTH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1r3kR/p4p2/1qb1pPp1/8/8/5PB1/PPPQp3/4K3 b - - 3 30',
  'Kxh8',
  'g8h8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  839,
  '02N0o'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3k3r/ppp2Bb1/2nRQ2p/q5p1/5p2/8/PPP2BPP/3N2K1 b - - 0 20',
  'cxd6',
  'c7d6',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your queen is under attack',
  TRUE,
  1232,
  '02Nya'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'k1r5/1p3pQ1/4p2p/p1q4P/5P2/6P1/PP6/1K1R4 w - - 1 33',
  'Qh7',
  'g7h7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1812,
  '02SQO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k2Q2/pR4pp/2prr3/N2n4/3q4/6P1/P4PKP/8 b - - 11 31',
  'Rd8',
  'd6d8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1572,
  '02g7h'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/5p2/7p/3R2p1/6P1/2k1P2P/5r2/K2B3R w - - 1 37',
  'Kb1',
  'a1b1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1090,
  '02hB2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/2KP1k2/8/5p2/p4Ppp/P1P5/1P2R3/8 b - - 2 54',
  'Rxd7+',
  'd8d7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1920,
  '02irR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b3r1/2b5/p4n1p/3p2k1/3P4/3BP1PN/PP3P2/3Q2K1 b - - 0 28',
  'Bxh3',
  'c8h3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your queen is under attack',
  TRUE,
  1161,
  '02rHW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5R2/p2q2pk/b3p2p/3pP1P1/8/BP2Q2P/2r5/6K1 b - - 0 34',
  'Qb5',
  'd7b5',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your queen is under attack',
  TRUE,
  1662,
  '02rb6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3Q2k1/p4ppp/1p3b2/8/8/BPq1rN2/P5PP/3R2K1 b - - 2 24',
  'Bxd8',
  'f6d8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  765,
  '02u4D'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/1p3ppp/p1n1b3/2NpP3/3P4/P1qB3P/5PP1/2RQ1RK1 b - - 6 18',
  'Qxd4',
  'c3d4',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1751,
  '02viV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1nqr1k1/1pp2p2/p5pp/3P4/P1BN2b1/1PQ2P2/6PP/3R1K1R b - - 0 20',
  'Bd7',
  'g4d7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1907,
  '02yun'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1p1r4/p3R1p1/2p1R2p/2Pr1k2/5PPP/PP5K/8 b - - 0 36',
  'Kxf3',
  'f4f3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1430,
  '032t1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn2k2r/pp2qppp/2p2n2/2b2p2/2BP4/5N2/PPPK1PPP/R1BQ3R w kq - 3 10',
  'dxc5',
  'd4c5',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your knight is under attack',
  TRUE,
  1582,
  '033xz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r1k/5p1p/2p2b1N/P7/4P3/2n5/6RP/6RK b - - 0 33',
  'Nxe4',
  'c3e4',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1613,
  '037lM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k1r/1p3ppp/1p4b1/nB1P2B1/1P4P1/P4P2/3r3P/1K1R3R w - - 5 26',
  'Bd3',
  'b5d3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  1163,
  '038La'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/2R2p1k/1K2b2n/2R1P3/p2p1Q2/P2N4/1P2P3/7q w - - 13 46',
  'Ka5',
  'b6a5',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your knight is under attack',
  TRUE,
  1360,
  '03LO1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/6pk/3R3p/4p3/PQ2Pq2/8/1P4PP/3r2K1 w - - 0 33',
  'Rxd1',
  'd6d1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1429,
  '03O2D'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2rk1/5p2/6P1/5b2/3q4/B4Q2/8/K5RR w - - 0 33',
  'Bb2',
  'a3b2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your queen is under attack',
  TRUE,
  1201,
  '03UCL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/1bpn2b1/pp4Q1/5p2/2BPp3/P6P/1PP2PPN/R4RK1 b - - 4 18',
  'Kh8',
  'g8h8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1073,
  '03XGl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3Q3k/q3r1p1/2p1r1Bp/p7/Pp6/5P1P/1P4P1/4R2K b - - 1 38',
  'Re8',
  'e7e8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1339,
  '03eaM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k3r1/p4R1p/2p1p3/8/4Q3/q5P1/P6r/5R1K w - - 0 26',
  'Kxh2',
  'h1h2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1368,
  '03tWQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4R1k/p3q1pp/1p6/3pB3/3Pb3/2P3Q1/P5PP/5RK1 b - - 0 27',
  'Rxf8',
  'a8f8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  1845,
  '04E5q'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7R/5p2/4b2p/4P3/4K1Pk/7P/7b/8 b - - 6 48',
  'Kxh3',
  'h4h3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1032,
  '04F28'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r1k/ppp2p2/3p1Q2/3P1q1p/3p1P2/5N2/PPP5/1K4RR b - - 0 22',
  'Qxf6',
  'f5f6',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  951,
  '04HGi'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/5p1p/8/7R/5p2/5k2/PbP4P/3K2R1 w - - 2 28',
  'Ke1',
  'd1e1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  962,
  '04Hrx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6B1/p2R2pk/6Np/5P2/6P1/7P/P1r2r2/6K1 b - - 1 29',
  'Kxg8',
  'h7g8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your rook is under attack',
  TRUE,
  1649,
  '04I7U'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/ppp2ppp/8/8/1bB1q2n/PP2PP2/1B5P/R1Q2RrK w - - 2 20',
  'Kxg1',
  'h1g1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your rook is under attack',
  TRUE,
  1811,
  '04Mu6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r5/1b3pkp/p3p2Q/2qpP3/3N3R/7P/P5PK/q7 b - - 1 28',
  'Kg8',
  'g7g8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1649,
  '04VCD'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5b2/p4k1p/8/2nP4/8/8/P3KP2/2R5 w - - 6 35',
  'Ke3',
  'e2e3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your bishop is under attack',
  TRUE,
  1180,
  '04e1F'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r1r3k/Q3R1pp/4P3/5p2/6qP/4P1K1/P4PP1/7R w - - 4 27',
  'Kh2',
  'g3h2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1050,
  '04nTB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6kR/pp2qpb1/2prr3/4PQp1/3P2P1/5P2/PP6/2K4R b - - 1 27',
  'Bxh8',
  'g7h8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  982,
  '053f9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5p1p/4pnp1/ppq1N3/5P2/2P4P/PP4PK/3Q4 b - - 0 27',
  'Qf2',
  'c5f2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your knight is under attack',
  TRUE,
  1581,
  '059XJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k4r1/ppp2q2/2n5/7p/3PR3/2PB4/PP1Q2KP/RN6 w - - 1 24',
  'Kh1',
  'g2h1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1341,
  '05Ake'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4R3/8/kp2p3/3p4/P2P1p2/K1P5/8/5r2 w - - 0 46',
  'Rxe6',
  'e8e6',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1863,
  '05DY3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/4ppbp/2Pp2p1/1B2n3/1p6/1P3P2/1BPQ2PP/q1KR3R w kq - 3 20',
  'Bxa1',
  'b2a1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1665,
  '05LLQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2R3k1/4rpp1/3p2b1/3P4/4p1P1/P3P2P/1P3Q1K/3q4 b - - 1 36',
  'Kh7',
  'g8h7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  894,
  '05SLl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn6/1k1R2p1/1pp5/8/5Q2/p7/q4PPP/3R2K1 b - - 0 24',
  'Nxd7',
  'b8d7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  842,
  '05U9v'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/p4Qpp/7q/8/4P3/2P5/P5PP/3R1R1K b - - 0 25',
  'Rxf7',
  'f8f7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  857,
  '05YjH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pp5Q/4bBp1/2pqN3/2pP1R2/8/PPP3PP/3R2K1 b - - 0 21',
  'Kxh7',
  'g8h7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  708,
  '05ad0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/pp5p/2P4r/8/P2Pp3/8/1P2RP2/4QKq1 w - - 0 36',
  'Kxg1',
  'f1g1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  961,
  '05bZx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/pb2q3/1p5p/2p1B1P1/6R1/2P3Q1/P1P2PP1/6K1 b - - 0 35',
  'Qxe5',
  'e7e5',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1383,
  '05f8h'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k5Q/3R4/5b2/5p2/8/8/P1K1b1r1/7R b - - 0 46',
  'Bxh8',
  'f6h8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1250,
  '0658k'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r1r1k1/3R3p/p1p1PpQB/1p2q3/2n2N2/2P5/PP4PP/1K6 b - - 0 28',
  'hxg6',
  'h7g6',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your knight is under attack',
  TRUE,
  1044,
  '065Vb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/4kp2/pqPRp3/1p3p2/8/1Q3PP1/6Kr/3R4 w - - 0 26',
  'Kxh2',
  'g2h2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1451,
  '06Bhj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/pp3rbp/4R1p1/2qp4/6n1/1P1B2Q1/PBP2PPP/1R4K1 w - - 1 20',
  'Qxg4',
  'g3g4',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  968,
  '06S7w'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r1k/1p2NppR/p2pb3/2n5/2P1P3/5PP1/PPB2K2/R7 b - - 0 23',
  'Kxh7',
  'h8h7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your rook is under attack',
  TRUE,
  1505,
  '06TSO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/p2q1p1p/2p3p1/Q4p2/2PPn3/1N6/P4PPP/4RRK1 b - - 6 22',
  'f4',
  'f5f4',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1680,
  '06cN5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/6p1/2p1Rp1p/q1Pp1Q2/3P4/2r3PP/5P2/6K1 b - - 1 33',
  'Qa1+',
  'a5a1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1033,
  '06cRU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2k2P2/4K3/8/4P3/1R6/1pp2r2/8 w - - 0 46',
  'Rxb2',
  'b3b2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1889,
  '06dIK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6k1/2P1pp2/6pp/B3PKP1/2R2P2/r7/6b1 w - - 0 49',
  'Kg3',
  'f4g3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1660,
  '06ftU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/pb3p1P/4p2B/8/8/3B4/qP1bQ1PP/4R2K b - - 0 24',
  'Kh8',
  'g8h8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  1089,
  '06umd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p4pk1/8/3P3p/2p1bP1P/P3N3/1P1R4/K1r5 w - - 4 38',
  'Ka2',
  'a1a2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1520,
  '06wTL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/pppq1pp1/2n1b2p/2bnP1B1/2B5/5N2/PPP1QPPP/RN3RK1 w kq - 0 10',
  'Bh4',
  'g5h4',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  1836,
  '06zvj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1rk1/ppp2ppp/1b6/2q5/N1B2Bn1/5n2/PP3PPP/R1Q1R1K1 w - - 2 21',
  'gxf3',
  'g2f3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your knight is under attack',
  TRUE,
  1771,
  '070h2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k5/1bp5/1pnpp2q/pB4b1/P1NPP3/2P2Rp1/1P2Q1P1/3R3K w - - 1 28',
  'Kg1',
  'h1g1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your queen is under attack',
  TRUE,
  987,
  '071tn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r3/pppq3k/3p1Bp1/3P1p2/2P4Q/3p4/P5PP/5RK1 b - - 1 24',
  'Kg8',
  'h7g8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  947,
  '0724T'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1r2k1/pp3ppp/2pq4/5b2/8/2P1P1P1/PPQ1NPBP/R3K2R w KQ - 7 15',
  'Qxf5',
  'c2f5',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1070,
  '077bf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/6kp/pp1p4/2pP2K1/P1P4P/1P6/8 w - - 2 48',
  'h4',
  'h3h4',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your knight is under attack',
  TRUE,
  1545,
  '07KTr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rrk1/pp6/6p1/3p3p/3R2n1/1PN4Q/P4qPP/5RK1 w - - 0 23',
  'Rxf2',
  'f1f2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your rook is under attack',
  TRUE,
  976,
  '07Owc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/p5p1/1p3r1p/1N1pR3/PP6/6Pb/5B1Q/3q2K1 w - - 1 35',
  'Re1',
  'e5e1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your queen is under attack',
  TRUE,
  1177,
  '07VPp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/8/3R4/pp3k2/2pP1p2/P1P2b1r/1P3P1K/6R1 w - - 0 37',
  'Kxh3',
  'h2h3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  925,
  '07cYB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5Qk1/p1qr1p1p/p1p3p1/8/3P4/2P4P/PP3PPb/R1B1R2K b - - 0 20',
  'Kxf8',
  'g8f8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  883,
  '07eNy'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/1R3R1p/3B4/6p1/p7/P4P1P/8/4r1K1 w - - 1 32',
  'Kg2',
  'g1g2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1198,
  '07j7w'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/6pp/2p2r2/1P1p4/3Pp3/8/1B2QbPq/R4R1K w - - 0 27',
  'Kxh2',
  'h1h2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  859,
  '07mJq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4R1k1/p2n2p1/2p4p/2pp2b1/8/8/PP2B2r/3K1R2 b - - 1 27',
  'Kh7',
  'g8h7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  1240,
  '07t1W'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2rk1/p5pp/b3p3/2P1B3/3PQ3/1R6/P2q2PP/4R1K1 w - - 3 25',
  'Rg3',
  'b3g3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1690,
  '07tSd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2b1r1k1/2rN3p/7R/p2p1pPN/1p1PqP2/4P3/PP1Q4/1K5R w - - 1 32',
  'Ka1',
  'b1a1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1140,
  '08CdO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1qr2r1k/p5pR/4Q1p1/8/3b4/1PN1P3/P2K1PP1/2R5 b - - 0 26',
  'Kxh7',
  'h8h7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1310,
  '08N4L'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6rk/1b3p1Q/p1q2Pp1/1p1r4/3p1R2/P2B4/1PPR2PP/7K b - - 0 31',
  'Kxh7',
  'h8h7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  1167,
  '08Zja'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/2pq1p1p/2bp1B2/p5Q1/1p3P2/7P/PPP1r1P1/R4RK1 b - - 2 23',
  'Kf8',
  'g8f8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  977,
  '08aXs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qnr1k/pp3N1P/5nR1/3p4/5P2/2pQ4/PP3P2/2K3R1 b - - 0 24',
  'Rxf7',
  'f8f7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  820,
  '08kPY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/8/p7/1pPkp1p1/1P4P1/P2K4/8 b - - 1 51',
  'e3+',
  'e4e3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1122,
  '08s4P'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/3R4/2p2Pp1/4pkPp/2N1N3/2P1KP2/r5nP/7R w - - 4 34',
  'Kd3',
  'e3d3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1050,
  '08vK0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k6/pp6/q3p3/P2pP3/BP1P2N1/2Q2pP1/5P2/6Kr w - - 1 40',
  'Kxh1',
  'g1h1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  850,
  '095f7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3k2r1/p5q1/1P1p4/P7/4R3/3Q1P2/8/5qK1 w - - 0 38',
  'Kxf1',
  'g1f1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1375,
  '0968M'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rkR/1p4p1/1q2p1P1/3pn3/1p1P4/P7/6P1/R1BQK3 b Q - 1 21',
  'Kxh8',
  'g8h8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  874,
  '09EHY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/7p/1p6/p7/P5Pp/1P5P/k1K5/8 b - - 0 44',
  'h6',
  'h7h6',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your queen is under attack',
  TRUE,
  1333,
  '09Mof'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6Qk/p1p2r1p/1p4pB/2n1p3/2P1q3/P1P4P/5P1K/3R2R1 b - - 0 24',
  'Kxg8',
  'h8g8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  810,
  '09OHV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/pp4p1/4p1p1/3p2q1/1P4r1/P7/1BR4P/5Q1K b - - 3 29',
  'Qe3',
  'g5e3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1822,
  '09Ouj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bb1rk1/ppR2Qpp/7B/4p3/2n1P3/6P1/Pq3PBP/3R2K1 b - - 0 21',
  'Rxf7',
  'f8f7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  1531,
  '09SWu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qnrk1/pp2ppBp/1np3p1/4Pb2/2BP4/2N2N1P/PP1Q1PP1/R3K2R b KQ - 0 13',
  'Nxc4',
  'b6c4',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1821,
  '09awJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3R3r/r4p1k/1qp2p1p/p4N1Q/1p2P3/1P5P/1PP2PP1/6K1 b - - 7 27',
  'Qxd8',
  'b6d8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your knight is under attack',
  TRUE,
  1402,
  '09rSN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rr1k/ppp2Npp/4Q3/2q5/3p4/8/PPP2PPP/1K1R4 b - - 4 21',
  'Kg8',
  'h8g8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1275,
  '09t3o'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'QQ6/5pk1/4p3/3pPbq1/8/6rp/5P2/R4RKB w - - 0 33',
  'fxg3',
  'f2g3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  1348,
  '09u7M'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1pR5/p4k2/8/7r/2NB2p1/PPP3P1/4r1K1 w - - 1 29',
  'Bf1',
  'd3f1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1452,
  '09uWW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1r2/2p2kpp/1p6/pBbbPp2/P4P2/2P1p1P1/2P4P/R1B1R2K w - - 2 21',
  'Kg1',
  'h1g1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  924,
  '0A7Mm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn2k2r/pQ3ppp/3qpn2/1p6/1P6/P2B3P/2P2PP1/R4RK1 b kq - 0 17',
  'O-O',
  'e8g8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  1590,
  '0AByB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r1k/pb1q1pBP/1p6/3pnp2/3p4/2P2P2/P2QN1P1/R3K2R b KQ - 0 22',
  'Kxg7',
  'h8g7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your knight is under attack',
  TRUE,
  1791,
  '0ACBx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/7p/5Q2/6R1/3p4/P7/1Pq2PPP/4R1K1 b - - 0 29',
  'Rxf6',
  'f8f6',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  780,
  '0AD6V'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rq1rkR/5pp1/p3b1n1/2p5/4N3/1P6/PBQ3K1/7R b - - 2 31',
  'Nxh8',
  'g6h8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your bishop is under attack',
  TRUE,
  1162,
  '0AFgX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/4Qp1p/6p1/8/8/2Pq4/PP1r1PPP/1K5R w - - 1 26',
  'Ka1',
  'b1a1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  711,
  '0AG9S'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/1Rp3pp/5p2/1Q6/2nP4/2P1qPB1/6PP/6K1 w - - 1 28',
  'Bf2',
  'g3f2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  956,
  '0AJj3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2pk1pp1/1pQp3p/pPb2P2/P1P4B/5P1P/6PK/q7 b - - 9 34',
  'Kc8',
  'd7c8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  1574,
  '0ANEk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/2b1k3/Q1pq4/1P1p1B2/P2P4/4P1rP/5PK1/2R2R2 w - - 0 39',
  'fxg3',
  'f2g3',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  1014,
  '0AP1s'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4Q1k1/6p1/p3p1p1/3pqpP1/5r2/1P6/P7/1KR5 b - - 3 33',
  'Kh7',
  'g8h7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  943,
  '0ARRh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3br1k1/5Qpp/4p3/1qppP3/p2P4/2B5/PP4PP/5R1K b - - 1 25',
  'Kh8',
  'g8h8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  988,
  '0AYpQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1Q3ppp/1p4r1/2pN4/7q/P2P3P/1PP5/R4RK1 w - - 1 27',
  'Kh2',
  'g1h2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  949,
  '0AfZi'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rk2/p5Rp/2p3pQ/2p2p2/2P3b1/3p2P1/PBP2PKP/7q w - - 4 26',
  'Kxh1',
  'g2h1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  1269,
  '0Ahnh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/Qpq2ppp/8/4N2n/3p1P2/P6P/1PP3P1/2RR2K1 w - - 2 25',
  'Rxd4',
  'd1d4',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1668,
  '0AogE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6R1/5r2/1p1kq1R1/p6P/8/8/P4PK1/8 b - - 3 42',
  'Rf6',
  'f7f6',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1681,
  '0Aq3m'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/7P/p5p1/P2R2k1/3Pp3/8/6K1/8 b - - 0 77',
  'Kf4',
  'g5f4',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1982,
  '0Aqwk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rrk1/3Q3p/n3p1R1/3pPp2/p2P1P1q/P3P2P/BP5K/6R1 b - - 0 25',
  'hxg6',
  'h7g6',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1059,
  '0At2V'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1rnk1/1p4bQ/4p1P1/q2pP1N1/p2P2p1/4B3/PPP5/2K2R1R b - - 3 21',
  'Nxh7',
  'f8h7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1539,
  '0AtZ4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rqrk2/3n1p2/p2bpn1Q/1b1pN3/1p1P4/6RP/PP2NPP1/1BB3K1 b - - 0 25',
  'Ke7',
  'f8e7',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your knight is under attack',
  TRUE,
  1935,
  '0Awt3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k1r/pp6/1q2r3/4p1Q1/2P1BP2/1P1P4/P3n1PP/R4RK1 w - - 1 25',
  'Kh1',
  'g1h1',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1416,
  '0Axww'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/p4k1p/5q2/2Q1p3/3p4/8/PP3PrP/4RRK1 w - - 0 24',
  'Kxg2',
  'g1g2',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1169,
  '0BM26'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r5/r3p1kR/3p1pp1/1p1P1b2/p7/P1B2P2/1PP5/2K4R b - - 1 33',
  'Kf8',
  'g7f8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  1445,
  '0BOKT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat, threat_type,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1R4k1/3bpp1p/3p2pb/q2P4/3Q4/r4NP1/5NPP/6K1 b - - 3 31',
  'Bf8',
  'h6f8',
  FALSE,
  'none',
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your queen is under attack',
  TRUE,
  1062,
  '0BVKK'
);
