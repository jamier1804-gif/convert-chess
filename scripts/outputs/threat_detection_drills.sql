-- Threat Detection Drills  (883 total)

CREATE TABLE IF NOT EXISTS threat_detection_drills (
  id                    SERIAL PRIMARY KEY,
  fen                   TEXT NOT NULL,
  opponent_move_san     TEXT NOT NULL,
  opponent_move_uci     TEXT NOT NULL,
  has_threat            BOOLEAN NOT NULL,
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

INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/6k1/2b1pp2/8/P1N3p1/5nP1/4RP2/Q4K2 w - - 2 38',
  'Rxe6',
  'e2e6',
  TRUE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4R1k1/p5pp/3B4/5q2/8/5P1P/6K1 b - - 5 40',
  'Kf6',
  'g7f6',
  TRUE,
  'rook',
  'e7',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1088,
  '001xl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/5ppp/4p3/4N3/8/1Pn5/5PPP/5RK1 w - - 0 28',
  'Rc1',
  'f1c1',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  654,
  '002GQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4k1r/pNqnppb1/6pn/2p3Np/7P/2P2Q2/PP3PP1/R1B1K2R b KQ - 2 15',
  'Rb8',
  'a8b8',
  TRUE,
  'knight',
  'b7',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1380,
  '003S3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4k1r/1pp2p2/p2p3p/3N4/3P2q1/8/PPP5/1K2Q1NR b - - 1 23',
  'Re8',
  'a8e8',
  TRUE,
  'queen',
  'e1',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1331,
  '003mh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rr1k/pQpn2pp/3p1q2/8/8/2P5/PP3PPP/RN3RK1 w - - 1 16',
  'Qxc7',
  'b7c7',
  TRUE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rk2/p1q5/1p3Q1b/8/1p5N/2P1p3/P3P3/2K5 b - - 0 43',
  'Qf7',
  'c7f7',
  TRUE,
  'queen',
  'f6',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1394,
  '005Bm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rk2r/2qn1pp1/p1Q1R3/3n3p/8/8/PP4PP/5R1K b k - 0 23',
  'fxe6',
  'f7e6',
  TRUE,
  'queen',
  'c6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1091,
  '005nD'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1q3k1/4bppp/pp2pn2/4B3/8/2N2Q2/PPPR1PPP/6K1 b - - 0 18',
  'Nd7',
  'f6d7',
  TRUE,
  'bishop',
  'e5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1401,
  '0068B'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/1p1rqpp1/p3pnp1/2PN4/8/1Q5P/PP3PP1/3RR1K1 b - - 0 24',
  'Qxc5',
  'e7c5',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1065,
  '008Y3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/1p3p1p/p1p3p1/8/6bP/Q3b3/PP2B1P1/R3K2R w KQ - 2 20',
  'g3',
  'g2g3',
  TRUE,
  'bishop',
  'g4',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1373,
  '009zS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/2q2ppp/p3bp2/2P2N1Q/Ppp5/8/1PP2PPP/R2R2K1 b - - 6 21',
  'Qxc5',
  'c7c5',
  TRUE,
  'knight',
  'f5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1545,
  '00AFG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/p2Q1p1p/1p2p1p1/8/1P1P4/P3P3/1B2Nb1q/2KR1R2 w - - 0 19',
  'Rh1',
  'f1h1',
  TRUE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/6k1/1p1pr1p1/p1p2p2/PnP1p1P1/1P6/3R1PBP/4R1K1 b - - 0 29',
  'Nd3',
  'b4d3',
  TRUE,
  'rook',
  'e1',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your other rook is under attack',
  FALSE,
  1402,
  '00Erm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/pp3ppp/2p5/4pb2/2B2q2/P1P1nP2/1P1Q3P/3R1R1K b - - 1 22',
  'Nxc4',
  'e3c4',
  TRUE,
  'queen',
  'd2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1434,
  '00IqI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/8/2Pk4/pK4p1/3N4/5P2/3b4 b - - 7 59',
  'Be2',
  'd1e2',
  TRUE,
  'knight',
  'd3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  777,
  '00K0G'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk3/5p1r/p1p1p3/1p1pP1p1/P1nP2Pn/2P2NB1/2P2P2/R1QR2K1 w q - 1 21',
  'Nxg5',
  'f3g5',
  TRUE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/5pp1/4p3/7R/2P5/2n2N2/5r2/2K4R b - - 2 37',
  'g6',
  'g7g6',
  TRUE,
  'knight',
  'f3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1147,
  '00L76'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk2r/pp1n1ppp/4pn2/3p2B1/1b1P4/2N1QN1P/PPb1BPP1/R4RK1 w kq - 0 12',
  'Nxd5',
  'c3d5',
  TRUE,
  'bishop',
  'b4',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1302,
  '00LI0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'kr6/1pR4p/p4R2/n2r4/P3p3/4B3/6PP/6K1 b - - 0 38',
  'Rd3',
  'd5d3',
  TRUE,
  'bishop',
  'e3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1118,
  '00LNB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/2r1q1p1/p3p1Q1/1p1p4/nP1P4/2P4R/P4PPP/2R3K1 b - - 0 30',
  'Qf6',
  'e7f6',
  TRUE,
  'queen',
  'g6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1438,
  '00M1q'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3q1r1k/p3r1pp/1p1b1p2/2p1n3/3pR2N/1QPP2P1/PP1B1P1P/R5K1 b - - 3 21',
  'Nxd3',
  'e5d3',
  TRUE,
  'rook',
  'e4',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1000,
  '00M92'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rqk2r/3n4/1p2p3/p3N2p/Q1PP2p1/P2BP3/3K1Pb1/R6R w k - 0 22',
  'Rxh5',
  'h1h5',
  TRUE,
  'rook',
  'h8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1338,
  '00MTn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/1p3pp1/pB2qb1p/2P5/1P6/6QP/4r1P1/3R3K b - - 4 33',
  'Be5',
  'f6e5',
  TRUE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r1r2/pp4p1/6q1/2Qp4/5bP1/2P4p/PPN3NP/R4R1K w - - 0 30',
  'Nxf4',
  'g2f4',
  TRUE,
  'queen',
  'g6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1467,
  '00QnO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b5/p4pkp/3p2p1/2pPr3/2P5/1P1B4/R4PPP/R5K1 w - - 0 24',
  'Rxa7',
  'a2a7',
  TRUE,
  'rook',
  'a8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your other rook is under attack',
  FALSE,
  1567,
  '00R4l'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5pp1/p1N1b3/1n5p/1B4P1/P4P1P/2K5/8 b - - 2 42',
  'Bd5',
  'e6d5',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  709,
  '00TAb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p3Q2p/6p1/4p1k1/5q2/8/Pr4PP/6K1 b - - 1 36',
  'Qf6',
  'f4f6',
  TRUE,
  'queen',
  'e7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1470,
  '00TLz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/5pp1/2p5/P1N4p/2Pp1n2/1P3P2/5P1P/3R2K1 w - - 1 26',
  'Rxd4',
  'd1d4',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  712,
  '00Ui0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4Q3/5ppk/2p2b1p/1pq1pP2/2r1B3/5P1P/6P1/5R1K b - - 3 33',
  'Qe7',
  'c5e7',
  TRUE,
  'queen',
  'e8',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1293,
  '00Uo9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k3rr/ppp2p1p/2np1B2/8/4P3/2NB1b2/PPP2PPP/R4RK1 w - - 1 13',
  'Bxh8',
  'f6h8',
  TRUE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/ppp3pp/6q1/3Pnp2/1PP1p3/7P/P2QNPP1/R4RK1 w - - 1 17',
  'Qd4',
  'd2d4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1054,
  '00XL2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/5pp1/8/1p2N3/1P6/7P/3nR1P1/2r3K1 w - - 1 48',
  'Kh2',
  'g1h2',
  TRUE,
  'knight',
  'd2',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1222,
  '00Y6y'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1pr2pk1/3R1np1/6p1/p5Pn/1B2P2P/P3qP2/3R2KQ w - - 0 41',
  'R6d2',
  'd6d2',
  TRUE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kb1r/ppp2pp1/3p4/1P2p3/2P3pn/2N1P2q/PB1P1P1N/R2Q1RK1 w kq - 0 15',
  'Qxg4',
  'd1g4',
  TRUE,
  'queen',
  'h3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1170,
  '00Zit'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/1p3p2/2p1ppp1/3p4/2nP4/1QB2B1P/rPP2PP1/qNKR3R w - - 3 22',
  'Be2',
  'f3e2',
  TRUE,
  'knight',
  'c4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1378,
  '00aDl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r1q1r2/Q2k3p/2pp1npb/2p2P2/8/2N5/PP3PPP/4RRK1 b - - 0 19',
  'Qc7',
  'd8c7',
  TRUE,
  'queen',
  'a7',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1111,
  '00d9q'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4k2r/1pb3pp/p4p2/2P1p2b/1PBn4/P3N1P1/3B1P1P/5RK1 w k - 3 23',
  'Nd5',
  'e3d5',
  TRUE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/p2n1pkp/4p1p1/2Np4/1r6/1P1K1P1P/P3R1P1/2R5 b - - 5 36',
  'Rc8',
  'b8c8',
  TRUE,
  'knight',
  'c5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1314,
  '00f1Y'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1b1r2k1/4pp1p/p1N3p1/1p6/8/PP2BN1P/6P1/6K1 b - - 0 27',
  'Rc8',
  'd8c8',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your other knight is under attack',
  FALSE,
  853,
  '00f9k'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p7/2R3p1/4Nnk1/2P4p/7K/Pr6/8 b - - 3 50',
  'Kf4',
  'g5f4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1264,
  '00ft3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/p4pp1/1p5p/1Q6/8/5P2/qP4PP/3R2K1 b - - 3 30',
  'Qc4',
  'a2c4',
  TRUE,
  'queen',
  'b5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1284,
  '00g5H'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/5ppp/b3p3/3q4/3r4/p2PQP1P/3R1NPK/R7 w - - 0 35',
  'Rxa3',
  'a1a3',
  TRUE,
  'bishop',
  'a6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1482,
  '00gcY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4Q3/p4r2/1pp1k1pR/5p2/4p1q1/8/PP3P2/5K2 b - - 3 46',
  'Re7',
  'f7e7',
  TRUE,
  'queen',
  'e8',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1282,
  '00h41'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/pk1r1bR1/1p6/8/2P2N2/1P6/1K6/8 b - - 21 60',
  'Be6',
  'f7e6',
  TRUE,
  'rook',
  'g7',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  994,
  '00hbV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r2R2k/3P2p1/p4q1p/8/2P5/5P2/P4P1P/6K1 b - - 1 34',
  'Qf8',
  'f6f8',
  TRUE,
  'rook',
  'e8',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1349,
  '00i6P'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/pQ4p1/2p4p/4r3/3r1p1n/6N1/PP2R1PP/6K1 b - - 0 30',
  'fxg3',
  'f4g3',
  TRUE,
  'rook',
  'e2',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1491,
  '00iAF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/R5p1/5q1p/8/3p4/1P4Q1/P3rPPP/5RK1 w - - 2 38',
  'Qg4',
  'g3g4',
  TRUE,
  'rook',
  'e2',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your other rook is under attack',
  FALSE,
  1381,
  '00j3i'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r3r/1b1p1p2/p3p3/1p2Pn2/3n2Np/P1Q5/1P3PPP/1B2NRK1 w - - 2 26',
  'Bxf5',
  'b1f5',
  TRUE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/1ppbrpp1/7p/p2P4/3q1P2/P2B1P2/1P1Q2PP/3RR2K w - - 5 26',
  'Bh7+',
  'd3h7',
  TRUE,
  'queen',
  'd4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1512,
  '00kS9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1R3rk1/p2q1ppp/3bpn2/3p4/Q2P4/2N3P1/P3PP1P/2B2RK1 b - - 0 17',
  'Qxa4',
  'd7a4',
  TRUE,
  'rook',
  'b8',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1398,
  '00km1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2k1r/pppp2pp/5q2/4n3/2Bp4/8/PPP2PPP/RN1QR1K1 w - - 2 13',
  'Qxd4',
  'd1d4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1218,
  '00mvP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2r2/1b4pk/p4q1p/2p2p1Q/4pP2/2P1R2N/PP4PP/2R3K1 b - - 4 32',
  'Qg6',
  'f6g6',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1518,
  '00o3m'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1p4pp/p7/3R1N2/4rn2/6KP/PPR2PP1/8 w - - 1 34',
  'Rd4',
  'd5d4',
  TRUE,
  'rook',
  'e4',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your other rook is under attack',
  FALSE,
  1427,
  '00oQO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1kbnN/ppp3pp/3p4/8/8/2NP4/PPP4P/R2QKBq1 b Qq - 3 15',
  'Bh3',
  'c8h3',
  TRUE,
  'bishop',
  'f1',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1343,
  '00pVS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4k1r/p3nppp/3Qp1b1/8/B7/P1q5/2P2PPP/3R1RK1 b - - 5 18',
  'Bxc2',
  'g6c2',
  TRUE,
  'bishop',
  'a4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1371,
  '00r1D'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/2p5/r1PpQp2/1pN1p1b1/1P2P1p1/r5Pq/5P2/R2R2K1 w - - 2 37',
  'Nxa6',
  'c5a6',
  TRUE,
  'rook',
  'a3',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1592,
  '00rwh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3k2q1/pp3pN1/2b5/2pp2Q1/6n1/3P1N2/PbP2PPP/5K2 b - - 3 26',
  'Bf6',
  'b2f6',
  TRUE,
  'knight',
  'g7',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your other knight is under attack',
  FALSE,
  1326,
  '00rx9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p6p/3b2pk/5p1n/2B4q/1P3P2/P5QP/5R1K w - - 10 35',
  'Rd1',
  'f1d1',
  TRUE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/1p2R1k1/7p/P4rpB/8/2n3P1/1q4PP/3R2K1 b - - 1 32',
  'Kg8',
  'g7g8',
  TRUE,
  'rook',
  'd1',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your other rook is under attack',
  FALSE,
  1401,
  '00u0R'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr1bnr/2p2p1p/1pbq2pP/p3N3/P2P4/4B3/1PP2PP1/RN1QK2R b KQ - 0 16',
  'Bxg2',
  'c6g2',
  TRUE,
  'rook',
  'h1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1522,
  '00unD'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/5ppp/p3nb2/2Bq4/1Q6/P6P/2R2PP1/2R3K1 w - - 3 30',
  'Be3',
  'c5e3',
  TRUE,
  'rook',
  'c8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1060,
  '00vjg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/ppp2ppp/8/1B1pN3/3bn3/8/PPP2qPP/RNBQR2K w - - 0 12',
  'Nf3',
  'e5f3',
  TRUE,
  'bishop',
  'd4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1413,
  '00wPZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3q2k1/r1p3p1/P1Pp3p/3Pp1b1/R3Qr2/5N1P/5PP1/R5K1 w - - 1 27',
  'Qe3',
  'e4e3',
  TRUE,
  'rook',
  'a7',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1158,
  '00wYl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/1R3ppp/8/2p5/q2p1B2/3Q2P1/P1R2P1P/6K1 w - - 3 28',
  'Qc4',
  'd3c4',
  TRUE,
  'queen',
  'a4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1379,
  '00xIC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/1pp2ppp/8/p2pn3/P2bN3/3BB2Q/1P3PPP/R4RK1 b - - 1 17',
  'Bxe3',
  'd4e3',
  TRUE,
  'bishop',
  'd3',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1380,
  '00y9H'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k1b3/pp6/2p1N1p1/2P2p2/3K4/P4r2/8/R7 b - - 1 31',
  'Bf7',
  'e8f7',
  TRUE,
  'knight',
  'e6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1303,
  '00yLn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/p7/2p1r1bp/3p2p1/8/1PP3BP/P4P2/3R1K2 w - - 0 35',
  'Re1',
  'd1e1',
  TRUE,
  'rook',
  'e6',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  961,
  '00ybx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5qk1/p1pb2p1/5p2/r2N1P1p/2Pp3Q/2n5/P5PP/R4RK1 w - - 0 25',
  'Qxd4',
  'h4d4',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  824,
  '01194'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1r1k/5Qpp/1qp3n1/p3p1N1/P2B4/3P4/B1P2P2/R4K2 b - - 2 25',
  'Qxd4',
  'b6d4',
  TRUE,
  'rook',
  'a1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1333,
  '0123H'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q2rk/pp3pbn/2p1b3/3p3P/3P1Q2/2NB1P2/PPP3P1/2KR3R b - - 2 21',
  'Bh6',
  'g7h6',
  TRUE,
  'queen',
  'f4',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  804,
  '0139J'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2N3k1/1p5p/BP4p1/3n1p2/4p3/2n3P1/5P1P/6K1 b - - 5 37',
  'Na4',
  'c3a4',
  TRUE,
  'bishop',
  'a6',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1538,
  '0147O'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r4/p1p3pp/Pp3r2/3pR3/Q2N4/8/1PPq1PPP/4R1K1 w - - 3 25',
  'Re8',
  'e5e8',
  TRUE,
  'rook',
  'd8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your other rook is under attack',
  FALSE,
  1296,
  '014It'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/5ppp/p3b3/1p2P3/3n1PP1/N6P/PP6/R1B1R1K1 w - - 0 19',
  'Be3',
  'c1e3',
  TRUE,
  'knight',
  'd4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  824,
  '014KA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/pp2qp2/3p2pB/2nP4/P1P5/2P2R2/5QPP/4rRK1 w - - 7 24',
  'Rxf7',
  'f3f7',
  TRUE,
  'rook',
  'e1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1449,
  '0155R'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/ppp5/1b6/5Npp/6p1/1P1p2P1/PB1Pn1KP/4R3 b - - 3 29',
  'Rd5',
  'd8d5',
  TRUE,
  'knight',
  'f5',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  808,
  '016Im'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rqk/1p4p1/B1n3Qp/3p4/8/2P2P2/P6P/6RK b - - 0 29',
  'Rf6',
  'f8f6',
  TRUE,
  'bishop',
  'a6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1372,
  '017zX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r1k/1p2b1p1/4p1Qp/1qppP3/p4P2/2P1P1P1/PP4P1/1K1R3R b - - 0 20',
  'Qe8',
  'b5e8',
  TRUE,
  'queen',
  'g6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1441,
  '0199s'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/5p1p/4p1p1/p1p1P3/2Pn1P2/PPR1Q1P1/7q/1R3K2 w - - 4 30',
  'Qf2',
  'e3f2',
  TRUE,
  'queen',
  'h2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1454,
  '019V8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5pp1/7p/2n5/rnN1PP2/3PK2P/6B1/2R5 w - - 3 40',
  'Kd4',
  'e3d4',
  TRUE,
  'knight',
  'c5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your other knight is under attack',
  FALSE,
  1471,
  '019se'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bq1rk1/pp1p1ppp/2n1pn2/4P3/2B5/2B5/PPP2PPP/R2QK1NR b KQ - 0 9',
  'Nxe5',
  'c6e5',
  TRUE,
  'bishop',
  'c4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1376,
  '01Az7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1r1/pp1kRp1p/2n2p2/2pN3q/2P3bN/1P4P1/P2P1P1P/R3Q1K1 b - - 0 18',
  'Nxe7',
  'c6e7',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1211,
  '01Bcd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3q1r1/1ppn3k/p2p3b/3Pp1Bp/1PP1N2P/5P1Q/P7/2K2RR1 w - - 9 27',
  'Nf6+',
  'e4f6',
  TRUE,
  'knight',
  'd7',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1499,
  '01Cqi'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4R3/6p1/5bk1/N6p/8/1P6/6PP/3r1K2 w - - 1 45',
  'Re1',
  'e8e1',
  TRUE,
  'rook',
  'd1',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  986,
  '01DJq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/2p3p1/7p/p4N2/Pb1B1n2/3B1b2/1PP4P/R5K1 b - - 0 23',
  'Nxd3',
  'f4d3',
  TRUE,
  'knight',
  'f5',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1407,
  '01EEp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pp1q2pp/3p1p2/2p1nP2/5Q2/2P4P/PP1N1PP1/4RRK1 b - - 3 17',
  'Nd3',
  'e5d3',
  TRUE,
  'queen',
  'f4',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1185,
  '01F1N'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r5/p2q1k1p/1p2p1p1/3b4/4n3/Q3PN2/5PPP/3R2K1 b - - 7 27',
  'Nc3',
  'e4c3',
  TRUE,
  'rook',
  'd1',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1191,
  '01GT7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/pR2bppp/4p3/3N4/8/8/P4PPP/4R1K1 b kq - 0 20',
  'Bf6',
  'e7f6',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1125,
  '01GXf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/1pp2r2/p3n3/3pP1qp/2P2R1P/8/PP1Q2P1/5RK1 b - - 0 22',
  'Qh6',
  'g5h6',
  TRUE,
  'rook',
  'f4',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your other rook is under attack',
  FALSE,
  1302,
  '01I9O'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/pp3pp1/3b3p/3Bn3/P2N1q2/2P4P/1P3PP1/RN1Q1RK1 w - - 1 17',
  'Ne2',
  'd4e2',
  TRUE,
  'queen',
  'f4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  974,
  '01IFU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k2r3/1p3ppp/3p4/2n5/1rPN4/1P3P2/P5PP/2KR1R2 w - - 1 23',
  'Rfe1',
  'f1e1',
  TRUE,
  'rook',
  'e8',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your other rook is under attack',
  FALSE,
  1343,
  '01IX7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/KP2r1pk/5p2/7p/4b2P/3Q4/8/8 w - - 3 72',
  'Qxe4+',
  'd3e4',
  TRUE,
  'rook',
  'e7',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1157,
  '01Kjm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/1pqb1p1p/4p1nQ/p1bp3N/3p4/P2B1P2/1PP2P1P/R3R1K1 b - - 0 17',
  'Bf8',
  'c5f8',
  TRUE,
  'queen',
  'h6',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1148,
  '01LO7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p6k/2pr2p1/4Np1p/4n2P/2n1P1P1/P4PB1/2R3K1 w - - 4 37',
  'Bxe4',
  'g2e4',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1059,
  '01LPz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r3/1R2bkpp/1Q1p4/B4p2/4nNP1/7P/2q2P2/1R4K1 w - - 1 36',
  'Qc7',
  'b6c7',
  TRUE,
  'queen',
  'c2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1163,
  '01LVo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rrk1/ppp1qppp/8/6N1/4N1P1/b2Q3P/P4P2/1R4K1 b - - 0 24',
  'h6',
  'h7h6',
  TRUE,
  'knight',
  'g5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  876,
  '01LlS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2p5/1p2B3/p7/5r2/P4pN1/1PP4k/1K4R1 w - - 1 59',
  'Ne2',
  'g3e2',
  TRUE,
  'rook',
  'f4',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1171,
  '01M89'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1r2/pp1k4/2p4Q/3pn3/8/2P3PP/PP1N4/2KR1R2 w - - 2 28',
  'Rfe1',
  'f1e1',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1052,
  '01OKt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r3r/4bk2/1RQ1p3/3pP2p/P2n4/5p1P/6P1/R5K1 w - - 0 31',
  'Qc3',
  'c6c3',
  TRUE,
  'knight',
  'd4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  708,
  '01P8L'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1r1k/ppp2Pb1/7p/4pbNR/4n3/BPP2P2/P3K1P1/R7 w - - 0 23',
  'fxe4',
  'f3e4',
  TRUE,
  'bishop',
  'f5',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1066,
  '01TSj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'k1r4r/1p6/p2Q3b/4p3/N7/7P/PPP2P2/1K5b b - - 0 29',
  'Rhd8',
  'h8d8',
  TRUE,
  'queen',
  'd6',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1172,
  '01U1t'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/ppp2ppp/n3b3/1N1p1q2/3P4/1BP5/PP4PP/R1BQ3K b kq - 0 14',
  'c6',
  'c7c6',
  TRUE,
  'knight',
  'b5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1287,
  '01U4x'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/p4k2/2np3p/P4K1P/2P5/8/4B3 w - - 1 47',
  'Bf2',
  'e1f2',
  TRUE,
  'knight',
  'c5',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  752,
  '01U73'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2b1rr1k/3q2pB/p1p2b2/PpPp4/1P1P1Np1/8/2Q2P1P/R4RK1 b - - 2 21',
  'Bxd4',
  'f6d4',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1157,
  '01VBW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k5/pp4pp/4pr2/2qpNn2/8/2P3P1/PP4PP/R2Q1R1K w - - 2 20',
  'Nd3',
  'e5d3',
  TRUE,
  'queen',
  'c5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1217,
  '01Vrb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/pp1b1Npp/3p2r1/8/PnN5/8/5RP1/5RK1 b - - 1 26',
  'Bxa4',
  'd7a4',
  TRUE,
  'knight',
  'f7',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your other knight is under attack',
  FALSE,
  1125,
  '01VvX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/pppb1pp1/2n4p/3nP3/8/B1P2N2/P3QPPP/R2R2K1 w - - 0 14',
  'Bxf8',
  'a3f8',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1476,
  '01X4v'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/1Rp1qpp1/7p/8/5Q2/1PP5/5PPP/3r1RK1 w - - 5 26',
  'Rxc7',
  'b7c7',
  TRUE,
  'queen',
  'e7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1194,
  '01Xzx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/5ppp/p3p1n1/1p2N2Q/3P4/2P5/P1B2PbP/2R2RK1 w - - 0 18',
  'Kxg2',
  'g1g2',
  TRUE,
  'knight',
  'g6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  899,
  '01Ykl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r3k/pQ2b1pp/8/8/2p2q1n/2B2p2/PP3P1P/1K4NN w - - 0 27',
  'Qxe7',
  'b7e7',
  TRUE,
  'rook',
  'd8',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1168,
  '01awh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4R3/8/2n3pp/pp6/1k6/1P1P3P/P3KP2/8 w - - 6 50',
  'Re6',
  'e8e6',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  656,
  '01bbw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/ppp5/6p1/3Bn1Np/3B1r2/3P4/PPP1K3/R7 w - - 0 29',
  'Bxe5+',
  'd4e5',
  TRUE,
  'rook',
  'f4',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1046,
  '01c49'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qr1k1/pbp2ppp/1pn2n2/8/3PN3/5NP1/PP2QPBP/R3R1K1 b - - 2 13',
  'Nxd4',
  'c6d4',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1450,
  '01dLk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pp3ppp/2p2q2/3p4/4n3/1P1BQN2/1K3PPP/3R3R w - - 2 18',
  'Kc2',
  'b2c2',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1111,
  '01fHH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/ppp4p/3qpQp1/5n2/4R3/2P1P2P/P4PP1/5RK1 b kq - 9 22',
  'Rf8',
  'h8f8',
  TRUE,
  'queen',
  'f6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1466,
  '01gro'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/8/p2b1q2/1p1p4/1P1P3p/P2Q2P1/5PK1/4R3 w - - 0 38',
  'Qf3',
  'd3f3',
  TRUE,
  'queen',
  'f6',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1425,
  '01i0G'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/ppp2ppp/2nbp3/6B1/P2P2n1/2N2N1q/1PP1BP2/R2QR1K1 w - - 2 14',
  'Bf1',
  'e2f1',
  TRUE,
  'queen',
  'h3',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1338,
  '01jao'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k6/1q6/1p3Q1p/2r1p1p1/6P1/8/5PPK/1R6 b - - 0 38',
  'Qc6',
  'b7c6',
  TRUE,
  'queen',
  'f6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1461,
  '01kWj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r1k1/pp3p2/2p3pp/8/2P1BPN1/2P5/P5PP/R4RK1 b - - 0 17',
  'Rxe4',
  'e8e4',
  TRUE,
  'knight',
  'g4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  923,
  '01knl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2rk/1pq2pp1/p2pbR1p/8/8/3B4/PPPQ1PPP/3R2K1 b - - 1 24',
  'Qe7',
  'c7e7',
  TRUE,
  'rook',
  'f6',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  957,
  '01l8L'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/pppq2b1/2bp2pp/5p2/2P1N2N/7P/PP1BQPP1/4R1K1 w - - 0 24',
  'Nf6+',
  'e4f6',
  TRUE,
  'rook',
  'e8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  867,
  '01lNV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k5/p7/8/4P2p/5Q2/1PPqP1PK/7P/8 w - - 3 44',
  'Qc4+',
  'f4c4',
  TRUE,
  'queen',
  'd3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1166,
  '01luH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/pp2rp1p/5Rp1/1q6/8/1P4Q1/P4PPP/5RK1 w - - 1 22',
  'a4',
  'a2a4',
  TRUE,
  'queen',
  'b5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1297,
  '01m5k'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rbk1/3n3p/3p2p1/3Pp3/2p1P1P1/PqN1BP2/7Q/4K2R b K - 2 26',
  'Qxc3+',
  'b3c3',
  TRUE,
  'bishop',
  'e3',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1067,
  '01mMm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/BRp2pp1/3b3p/8/2P2P2/6P1/P6P/3R2K1 w - - 1 23',
  'c5',
  'c4c5',
  TRUE,
  'bishop',
  'd6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1368,
  '01o3H'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1rk1/1pp2ppp/pb1p2N1/4p3/1P1n4/PB1P3P/1BP2PP1/R4R1K b - - 0 21',
  'Nxb3',
  'd4b3',
  TRUE,
  'knight',
  'g6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1526,
  '01ojd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/pp2Rp2/1n4pk/4Q3/3N2q1/8/PP3PPP/5bK1 w - - 4 29',
  'Kxf1',
  'g1f1',
  TRUE,
  'rook',
  'h8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1240,
  '01osm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/3b1p1p/3pp1p1/Pp5q/1N6/1Pr1PP2/4QP1P/1R3R1K b - - 4 25',
  'Qc5',
  'h5c5',
  TRUE,
  'knight',
  'b4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1332,
  '01pBQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/R5pk/p1b4p/4pp2/7P/1B4P1/PP1r1P2/5K2 w - - 4 34',
  'Rxa6',
  'a7a6',
  TRUE,
  'bishop',
  'c6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1493,
  '01pkQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/pR1N2p1/2p2p1k/4p2p/2B1Pn1N/1P6/P1P2PPP/3R2K1 w - - 4 31',
  'Nxf6',
  'd7f6',
  TRUE,
  'rook',
  'd8',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1142,
  '01pl8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r3/pp3ppk/7p/1qpQ3b/5B2/8/PPP2PP1/2K1R3 w - - 3 24',
  'Rxe8',
  'e1e8',
  TRUE,
  'bishop',
  'h5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1591,
  '01q52'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/p4ppp/R1B1b3/2P5/4p3/2b1P3/4KPPP/7R w - - 6 26',
  'Rc1',
  'h1c1',
  TRUE,
  'bishop',
  'c3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1202,
  '01q7V'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k3r2/pp2b2Q/3p2p1/5nB1/3q4/8/PP3PPP/2R3K1 b - - 1 23',
  'Bxg5',
  'e7g5',
  TRUE,
  'rook',
  'c1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  925,
  '01ref'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rr1k/2p3pp/p2P4/1p3p2/1P4n1/1BP1qP1R/P4QP1/R5K1 w - - 0 25',
  'fxg4',
  'f3g4',
  TRUE,
  'queen',
  'e3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1427,
  '01tjv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1q2nr1k/5p1p/4NP2/p7/5p1Q/4R3/1PP3PP/1K6 b - - 0 32',
  'fxe3',
  'f4e3',
  TRUE,
  'knight',
  'e6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1217,
  '01uDg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r2k1nr/N3pp1p/6p1/8/8/8/PbP2PPP/R1B1K2R w KQk - 0 14',
  'Rb1',
  'a1b1',
  TRUE,
  'bishop',
  'b2',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  862,
  '01vlR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2b2rk1/3pbppp/3r4/q7/2p5/6P1/PPQ1PPBP/R1B1K2R w KQ - 2 16',
  'Bd2',
  'c1d2',
  TRUE,
  'queen',
  'a5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1351,
  '01xVK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qb2k/4b1p1/p3p2p/1p1pn1P1/3n3P/P1N5/1P3P2/RBBQK2R w KQ - 3 23',
  'Qxd4',
  'd1d4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  923,
  '01xjo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2rk1/pp2ppbp/3p2p1/5b2/2PP1B1N/1PnQ4/q3BPPP/2R2RK1 w - - 4 19',
  'Nxf5',
  'h4f5',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  948,
  '01yLY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr1b1r/pp1n1pp1/1qp1pnp1/8/2BP1BP1/2N2Q1P/PPP2P2/2K1R2R b - - 1 15',
  'Qxd4',
  'b6d4',
  TRUE,
  'bishop',
  'c4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1050,
  '01z9G'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/2p3p1/p1p4p/4N1b1/8/2P1p3/PP2K2P/8 b - - 1 35',
  'Bf4',
  'g5f4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  936,
  '01zIg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qr1k1/1pp1bpp1/p6p/3n4/2Bn1Q1B/2NP3P/PPP2P2/2KR3R w - - 0 17',
  'Nxd5',
  'c3d5',
  TRUE,
  'knight',
  'd4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1372,
  '0216j'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/pbp2pbn/1p1pp1p1/n5P1/3BP3/P1NP3Q/BPP2PP1/R3K2R b KQ - 2 14',
  'Nxg5',
  'h7g5',
  TRUE,
  'bishop',
  'd4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1509,
  '021Dc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5N2/4k3/p1P1pp2/1p6/1P6/P4r2/1PK5/8 b - - 0 37',
  'Rf4',
  'f3f4',
  TRUE,
  'knight',
  'f8',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1006,
  '024y2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r3r1k/ppp2pp1/8/8/1nP5/1P5R/PbBq1PPP/1Q4K1 b - - 1 20',
  'Kg8',
  'h8g8',
  TRUE,
  'bishop',
  'c2',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1356,
  '0263h'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/8/1pR1p1b1/3pk3/P2bP1P1/1P1B1K1P/8 w - - 0 44',
  'h4',
  'h2h4',
  TRUE,
  'bishop',
  'g5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1438,
  '02647'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/pb3k1p/1p3pp1/1N6/4nP2/6P1/P5BP/5K2 b - - 3 28',
  'a6',
  'a7a6',
  TRUE,
  'knight',
  'b5',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1392,
  '026Yj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1rbr2k1/ppN2ppp/3p4/4n2q/8/1B4Q1/PPP2PPP/3RR1K1 w - - 3 19',
  'Rxe5',
  'e1e5',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  821,
  '026wE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/kpQ2p2/r2R3p/4pb2/2N1q3/8/PP3P1P/K1R5 b - - 3 27',
  'Rc8',
  'h8c8',
  TRUE,
  'queen',
  'c7',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1322,
  '028B5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p4bkp/4r3/2Q5/8/N4qbP/PPP1nP1K/3R1R2 w - - 0 27',
  'fxg3',
  'f2g3',
  TRUE,
  'queen',
  'f3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1006,
  '02BD5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/pp3ppp/2bNp3/8/1QB2qn1/8/PP3PPP/R4RK1 b kq - 5 15',
  'Kd7',
  'e8d7',
  TRUE,
  'knight',
  'd6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1440,
  '02BTw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/p4pp1/4p1p1/3p4/7Q/1NP1P3/PP1K1Pqn/R4R2 w - - 0 25',
  'Qg3',
  'h4g3',
  TRUE,
  'queen',
  'g2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1592,
  '02Bcd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/p2R4/6p1/5p2/4bP2/r1K5/P3R3/8 w - - 4 41',
  'Kd4',
  'c3d4',
  TRUE,
  'bishop',
  'e4',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1235,
  '02BgN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5ppp/p3p3/2r1N3/2P2P2/7P/PR4P1/1b4K1 b - - 1 26',
  'f6',
  'f7f6',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  900,
  '02CAR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5rk/4q2p/1np1Pp2/1p1p1N2/3P4/2P4R/5PPP/q1RQ2K1 b - - 1 35',
  'Qea3',
  'e7a3',
  TRUE,
  'rook',
  'c1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1364,
  '02CJx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/7p/3b4/p5q1/P2Q1p2/1PN4P/1P4P1/5RK1 w - - 2 33',
  'Qd5+',
  'd4d5',
  TRUE,
  'queen',
  'g5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1112,
  '02DOR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk2r/1pp3p1/p1nbbn1p/3p1p2/3P4/PQN1PN1P/1PPB1P2/R3KB1R w KQkq - 0 13',
  'Qxb7',
  'b3b7',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1431,
  '02FSn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/5ppp/8/R7/2QP4/P1P2qPP/1P3P2/3R2K1 w - - 1 28',
  'Qd3',
  'c4d3',
  TRUE,
  'queen',
  'f3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1425,
  '02FdM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/p1p2ppp/1b6/3N4/3n2Q1/2q4P/P5P1/3R1R1K b - - 1 24',
  'Qc6',
  'c3c6',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1056,
  '02Gk6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rqk1nr/pbp2ppp/1pnb4/1B1p4/8/P3PN2/1P3PPP/RNBQ1RK1 w k - 0 10',
  'Qxd5',
  'd1d5',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1184,
  '02Goa'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'Q6B/2r1kp2/2Pp4/p6p/P3n1pq/8/1P3PPP/R5K1 w - - 5 28',
  'Re1',
  'a1e1',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  828,
  '02HAo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/p6p/1p1q2p1/3P1p2/8/3Q2PP/P4P2/4R1K1 b - - 1 28',
  'Qxd5',
  'd6d5',
  TRUE,
  'queen',
  'd3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1069,
  '02IJi'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/ppp3p1/3pR3/4b3/6Q1/3q2P1/P4PK1/8 w - - 0 37',
  'Qh5',
  'g4h5',
  TRUE,
  'bishop',
  'e5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1401,
  '02Jb3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/p2R2pp/1pN1p3/8/8/8/bP3PPP/6K1 b - - 0 26',
  'Rc8',
  'b8c8',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  929,
  '02Jv8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/Q4pk1/4pq1p/3p2p1/1R6/2P4P/Pr3PP1/4R1K1 w - - 3 26',
  'Qxa8',
  'a7a8',
  TRUE,
  'rook',
  'b2',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1217,
  '02Kg8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/3q1p1p/6p1/3nN3/3Q4/P7/2RK1PPP/3r4 w - - 8 35',
  'Kxd1',
  'd2d1',
  TRUE,
  'queen',
  'd7',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1303,
  '02LLO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r3/p2k1ppp/bn6/3pr3/8/BP3P2/P2N1KPP/R3R3 w - - 2 22',
  'Bb2',
  'a3b2',
  TRUE,
  'rook',
  'e5',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1359,
  '02Lx4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/p1p3p1/2p5/2Pp4/3P1N1q/3B1Prb/PP1R3Q/1R5K w - - 3 29',
  'Ng2',
  'f4g2',
  TRUE,
  'queen',
  'h4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1579,
  '02MA3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b4k/2qnNpbp/pp3np1/3p2B1/B1pP4/2P5/PP1N1PPP/R3Q1K1 w - - 0 17',
  'Nxd5',
  'e7d5',
  TRUE,
  'queen',
  'c7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1486,
  '02McK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4N3/p7/3k1p2/2p1p3/4q3/P7/1P6/K5R1 b - - 3 47',
  'Kd7',
  'd6d7',
  TRUE,
  'knight',
  'e8',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  989,
  '02NG1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2r/ppp2pp1/4pq1p/3pP3/1bP5/2NBP1P1/PP3PP1/R2QK2R b KQkq - 0 11',
  'Qxe5',
  'f6e5',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1122,
  '02NKd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2krr3/ppq3pb/2p4p/4p2P/4N1P1/1P2Q3/P1P2P2/1K1R3R b - - 2 24',
  'Rd4',
  'd8d4',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1464,
  '02NlV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/pppp1ppn/7p/2q1P3/2B2P2/2Q5/P5PP/RN2R2K b - - 2 17',
  'b5',
  'b7b5',
  TRUE,
  'bishop',
  'c4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  846,
  '02Nzh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2b2k2/2r5/1p1Np1Np/p4p2/P7/2P5/1P3PPP/6K1 b - - 2 35',
  'Kg7',
  'f8g7',
  TRUE,
  'knight',
  'g6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  874,
  '02ODb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/Q5p1/4pk2/p2q4/P1pn4/8/5PPP/R5K1 w - - 2 29',
  'Rd1',
  'a1d1',
  TRUE,
  'knight',
  'd4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1140,
  '02Oc8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'Bn3k2/6p1/n1p1P2p/3p4/pr3p2/R4P1P/5BP1/6K1 b - - 5 39',
  'Nc7',
  'a6c7',
  TRUE,
  'bishop',
  'a8',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1092,
  '02PuU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/p7/1p6/8/P4pk1/2N2Np1/1P4P1/5K2 b - - 9 41',
  'Rd3',
  'd8d3',
  TRUE,
  'knight',
  'f3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  859,
  '02R8D'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1r3k1/p4ppp/8/4P3/3PQnq1/5N2/P4PPP/R4RK1 w - - 5 22',
  'g3',
  'g2g3',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1241,
  '02RSU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/2R5/p2r3p/3p1bp1/3P4/1P3P2/P5PP/4R1K1 b - - 0 25',
  'Rc8',
  'f8c8',
  TRUE,
  'rook',
  'c7',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  978,
  '02Rqq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5pp1/7p/2N5/2R1N3/5nPK/5P1P/6r1 w - - 9 39',
  'Kg4',
  'h3g4',
  TRUE,
  'knight',
  'f3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1139,
  '02TQx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/p4ppp/3r1n2/2b3B1/Q7/6P1/PPB1qP1P/R4RK1 w - - 7 24',
  'Rae1',
  'a1e1',
  TRUE,
  'queen',
  'e2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1124,
  '02U27'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1p1b3k/p3p3/3pP1Bp/1P1n2r1/P7/3R2BK/6R1 w - - 0 33',
  'Bh3',
  'g2h3',
  TRUE,
  'rook',
  'g4',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1228,
  '02U6g'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2nk1/pb4pp/1p2p3/3pP1q1/3P4/1P3QP1/P2N2B1/5RK1 b - - 1 23',
  'Ba6',
  'b7a6',
  TRUE,
  'knight',
  'd2',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1223,
  '02Ub7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/1p1k3p/pR4n1/2p5/6P1/2B4P/P4K2/8 b - - 2 35',
  'Kc7',
  'd7c7',
  TRUE,
  'rook',
  'b6',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1576,
  '02VMR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r2/p2bRp1k/1pp2qpp/3p1p2/3P4/1NQ5/PPP2PPP/4R1K1 b - - 3 20',
  'Be6',
  'd7e6',
  TRUE,
  'rook',
  'e7',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1394,
  '02WN6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r1k1/pppn1ppp/8/8/3qNPQ1/6P1/P5BP/R3RK2 b - - 3 18',
  'Nb6',
  'd7b6',
  TRUE,
  'queen',
  'g4',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1307,
  '02Wym'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/5ppp/rn6/2Q3P1/1p5P/qP6/P3R3/1K1R4 b - - 2 27',
  'Qa5',
  'a3a5',
  TRUE,
  'queen',
  'c5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1052,
  '02X70'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2p3pk/pq1nR2p/6pP/P2P2P1/rp2R3/2PQ1P2/1K6 w - - 0 37',
  'Rxb3',
  'e3b3',
  TRUE,
  'rook',
  'a3',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1315,
  '02YQP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr4/1bp1n1pp/pp4q1/3Pn3/4P3/2NB4/PP1Q1PPP/2R1R1K1 w - - 2 18',
  'f4',
  'f2f4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1047,
  '02ZJA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rk1nr/p1p2ppp/2p5/4p3/4P1b1/2P2N2/PPP3PP/R1B1K2R w KQk - 0 10',
  'Nxe5',
  'f3e5',
  TRUE,
  'bishop',
  'g4',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  790,
  '02a0j'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/1p1rp1bp/pB4p1/4rp2/P7/2P1Q2P/1P3PP1/4R1K1 w - - 0 34',
  'Qf4',
  'e3f4',
  TRUE,
  'rook',
  'e5',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your other rook is under attack',
  FALSE,
  1118,
  '02a9L'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3R1rk1/1b3pp1/4pb1p/p1r5/Ppp2B2/1Q2PN2/1P3PPP/R5K1 b - - 0 23',
  'cxb3',
  'c4b3',
  TRUE,
  'rook',
  'd8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1345,
  '02aU0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pp3pbp/5pp1/7q/1Q1PP1b1/3B1N1P/PP1B1P2/R3K2R w KQ - 0 18',
  'hxg4',
  'h3g4',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  809,
  '02bmv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k1r1/pp2p3/6b1/3Pp3/N3n2p/8/PPB3PP/1R3RK1 w q - 0 27',
  'Rfe1',
  'f1e1',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1579,
  '02cXW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1q1kb1r/5pp1/3p3p/3Ppb2/2N4P/1nP2N2/1P2QPP1/R1B1K2R w KQkq - 3 20',
  'Nb6',
  'c4b6',
  TRUE,
  'rook',
  'a8',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1557,
  '02cv1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn2kb1r/ppp2p1p/4pp2/8/2qP2P1/7P/PPP2PB1/R1BQK2R w KQkq - 0 13',
  'Bxb7',
  'g2b7',
  TRUE,
  'rook',
  'a8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1285,
  '02dIS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k2Q2/pR4pp/2prr3/N2n4/3q4/6P1/P4PKP/8 b - - 11 31',
  'Rd8',
  'd6d8',
  TRUE,
  'queen',
  'f8',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1578,
  '02g7h'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn3rk1/pp3ppp/2p1p1b1/8/2Pq4/P4N1P/2P1BPP1/R1Q2RK1 b - - 3 18',
  'Qe4',
  'd4e4',
  TRUE,
  'bishop',
  'e2',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1388,
  '02itv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b4r/1p1pkppp/pq1Np3/3Bn3/8/P4P2/1P1B2PP/R2QK2R b KQ - 0 17',
  'Qxd6',
  'b6d6',
  TRUE,
  'bishop',
  'd5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1402,
  '02jBf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1r1k/p1p3pp/5p2/1bbN1P1Q/5R2/1B4B1/PPP3PP/7K b - - 2 21',
  'Be8',
  'b5e8',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1345,
  '02kXd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/5pp1/p1p2q2/2Q5/3P3P/8/P4PP1/2R3K1 w - - 2 27',
  'Qxc6',
  'c5c6',
  TRUE,
  'rook',
  'e8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1395,
  '02kge'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4k2p/7P/1bnBBp2/6p1/1P2P1P1/5P2/4K3 w - - 1 50',
  'Bc4',
  'd5c4',
  TRUE,
  'bishop',
  'b5',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1320,
  '02lyy'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/1Q3ppk/1p2q2p/1R6/2P1p3/1P2P1PP/5P2/R2r3K w - - 1 34',
  'Rxd1',
  'a1d1',
  TRUE,
  'rook',
  'd8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1421,
  '02mvf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/pR3ppp/5q2/2p1p3/2P5/2QPPBPb/P4P1P/6K1 w - - 1 23',
  'Bg2',
  'f3g2',
  TRUE,
  'bishop',
  'h3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1291,
  '02nF0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk2r/1p2bp1p/p1n1b3/3pPpp1/3P4/PQN2N2/1P3PPP/R1B2RK1 w kq - 0 13',
  'Qxb7',
  'b3b7',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1575,
  '02nYL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/pp1q3p/4p1p1/2bN4/P5Pn/8/RPP4P/2BQR2K b kq - 0 19',
  'Qc6',
  'd7c6',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  923,
  '02nxc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/ppp2ppp/5q2/2PQ4/7r/P3B3/1P2nPPP/R4R1K w - - 3 19',
  'Qxb7',
  'd5b7',
  TRUE,
  'rook',
  'a8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1525,
  '02o2h'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/1p1n1ppp/8/3Pp3/p3P3/P2K1B2/6PP/1R6 w - - 1 29',
  'Rxb7',
  'b1b7',
  TRUE,
  'knight',
  'd7',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  954,
  '02p8e'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1rk1/4bpp1/p3pn1p/8/1p1B1N2/3R2Q1/PPq2PPP/R5K1 b - - 1 20',
  'Bc5',
  'e7c5',
  TRUE,
  'bishop',
  'd4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1554,
  '02qOC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1q2r2/pbpk1Np1/1p2p1Bp/4P3/3P3Q/2n5/P1P3PP/R4RK1 w - - 2 21',
  'Qg3',
  'h4g3',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  732,
  '02qXX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1q1rk1/3b1pbp/p2p2p1/1pp3B1/3Pn3/5N1P/PPBQNPP1/R3K2R w KQ - 0 15',
  'Bxd8',
  'g5d8',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1033,
  '02rcU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk2r/1Np3p1/4p2p/3pn3/P3n3/2P5/1P3RPP/R1BQ2K1 b kq - 0 16',
  'Nxf2',
  'e4f2',
  TRUE,
  'queen',
  'd1',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1378,
  '02vbv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/pp1pqpbp/6p1/3nP3/2p2P2/P5Q1/1PP1B1PP/RNB2RK1 w - - 0 13',
  'Bxc4',
  'e2c4',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1075,
  '02weX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/1bpr2pp/p3Qpq1/1p2p1N1/1P6/P1PPP2P/5RP1/5R1K b - - 1 25',
  'Kf8',
  'g8f8',
  TRUE,
  'knight',
  'g5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1345,
  '02xFH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2r/ppp1qppp/3p1n2/4n3/2Bb4/5N2/PP3PPP/RNBQR1K1 w kq - 0 10',
  'Qxd4',
  'd1d4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  840,
  '02z11'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pp1q3p/2p1bn2/4Rp2/2pP2p1/3B1P2/PPQN2PP/3R2K1 w - - 0 19',
  'Bxc4',
  'd3c4',
  TRUE,
  'bishop',
  'e6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1082,
  '02ziV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rb1/R7/4r1k1/3pRp1p/5K1P/2PB4/P1P5/8 w - - 1 41',
  'Bxf5+',
  'd3f5',
  TRUE,
  'rook',
  'e6',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your other rook is under attack',
  FALSE,
  1298,
  '030s5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn2kb1r/pp3ppp/2p1pn2/q2pN3/2PP1BP1/4P2P/PP3P2/1R1QKB1R w Kkq - 1 10',
  'Qd2',
  'd1d2',
  TRUE,
  'queen',
  'a5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1262,
  '031qu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn3rk1/ppp2ppp/4q3/8/4Pn1B/2P1b3/PPQNBPPP/R3K2R w KQ - 0 14',
  'fxe3',
  'f2e3',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  984,
  '034yN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rB1k1/p2P4/1pp1p2p/2n2pb1/2P5/P2n1R2/6PB/5R1K b - - 0 35',
  'Nxd7',
  'c5d7',
  TRUE,
  'bishop',
  'e8',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1401,
  '036BY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2bk1/5ppp/p2p4/3P2PP/P1nQ1B2/1q6/1P6/1K1RR3 w - - 0 27',
  'Rd3',
  'd1d3',
  TRUE,
  'queen',
  'b3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1375,
  '0371L'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3q2k/6b1/p5pp/1nQ1Nr2/5P2/2P5/PP4PP/R3R1K1 b - - 0 23',
  'Rc8',
  'a8c8',
  TRUE,
  'queen',
  'c5',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1296,
  '03726'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1Bp2pkp/5np1/4n3/1pPpP3/3P2P1/2P2P1P/B5K1 w - - 4 31',
  'Bxd4',
  'a1d4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  811,
  '0377r'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5r1/ppp2p1k/2np1Ppq/8/4PNP1/1N6/PPP5/2KR3Q b - - 1 29',
  'g5',
  'g6g5',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  918,
  '0380K'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/p6p/1b3Q1p/8/2qn1Nk1/8/PP3P2/R4RK1 w - - 0 27',
  'f3+',
  'f2f3',
  TRUE,
  'rook',
  'h8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1369,
  '038rm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/5r1p/p2qN1pQ/2p1nP2/2Pp4/4p2P/PP4P1/4RRK1 b - - 3 31',
  'Nd3',
  'e5d3',
  TRUE,
  'knight',
  'e6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1544,
  '038tw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/p1pPqPpp/1p6/8/2Q5/6P1/P4P1P/4R1K1 b - - 0 28',
  'Qxf7',
  'e7f7',
  TRUE,
  'queen',
  'c4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1327,
  '0397H'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/8/2pPp1bR/2P1P3/5rkp/4K3/8 b - - 3 62',
  'Kg4',
  'g3g4',
  TRUE,
  'rook',
  'h5',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1238,
  '039Zj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/3k4/7r/3R3p/3P4/5P1P/4b1PK/8 b - - 0 51',
  'Ke6',
  'd7e6',
  TRUE,
  'rook',
  'd5',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  940,
  '039f2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r3k/p3q2P/1p6/5QP1/1P1pp3/P7/2PB4/2K5 b - - 0 41',
  'Qxh7',
  'e7h7',
  TRUE,
  'queen',
  'f5',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1452,
  '039kX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn2k3/pp3p2/2pp4/4p1r1/2P1P1b1/2NP2Pq/PP1Q1P1N/R4R1K w q - 0 20',
  'Qxg5',
  'd2g5',
  TRUE,
  'bishop',
  'g4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  991,
  '039vE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rq2k1/1p3p1p/p3p1pP/3pP1Q1/1P1P4/5N2/2R2PP1/6K1 b - - 0 39',
  'Qxg5',
  'd8g5',
  TRUE,
  'rook',
  'c2',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1314,
  '03BAr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5kr1/p1q2p2/1p2p3/2p5/6Q1/P1P4P/3n1PP1/3RR1K1 w - - 3 26',
  'Qh4',
  'g4h4',
  TRUE,
  'knight',
  'd2',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1155,
  '03D2V'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q2k1/pb2b1p1/1p2p1rp/2p5/4PB2/2P1P3/PPQ3PP/RB3RK1 w - - 1 17',
  'e5',
  'e4e5',
  TRUE,
  'rook',
  'g6',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1053,
  '03ELs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/7r/3pkpp1/7P/1PP5/7R/2K4P/8 b - - 0 43',
  'Rxh5',
  'h7h5',
  TRUE,
  'rook',
  'h3',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1506,
  '03Efd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6B1/4k1p1/1p3p1p/8/P4P2/5KP1/1Pn5/8 w - - 5 38',
  'Bb3',
  'g8b3',
  TRUE,
  'knight',
  'c2',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  695,
  '03H8v'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/4bp2/2pqpnpN/p7/3P4/2N1P3/2Q2PPP/1B3RK1 b - - 0 22',
  'Kh7',
  'g8h7',
  TRUE,
  'knight',
  'h6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1396,
  '03HuZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/p7/7p/1PN1kpp1/P2n4/3R2P1/6KP/8 b - - 0 34',
  'Kd5',
  'e5d5',
  TRUE,
  'knight',
  'c5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1351,
  '03J5u'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'k6r/pb2p2p/1p1p2p1/8/2Q5/8/P1Pq2PP/1R4RK w - - 0 24',
  'Rbd1',
  'b1d1',
  TRUE,
  'queen',
  'd2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1088,
  '03JUH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/2p3p1/p1q1pn1p/1p2p3/4P2P/1QP2N1P/PP4P1/3R2K1 w - - 1 27',
  'Nxe5',
  'f3e5',
  TRUE,
  'queen',
  'c6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1205,
  '03JlF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2r2k1/6pp/p2Np1q1/1pP5/3Pbn2/P1Q2PP1/7P/2R2RK1 w - - 0 28',
  'fxe4',
  'f3e4',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  914,
  '03KkY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6pp/6k1/3p4/3Q4/1qn4P/5PP1/3R2K1 w - - 5 32',
  'Rd3',
  'd1d3',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1246,
  '03Lh3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/5pkp/4p3/3p4/4n1P1/1r5P/1P3RK1/1R6 w - - 8 47',
  'Rf3',
  'f2f3',
  TRUE,
  'rook',
  'b3',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1461,
  '03Lp2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2R5/7k/6pp/4NB2/3p1P2/3P1KPq/7r/8 b - - 2 49',
  'Qh5+',
  'h3h5',
  TRUE,
  'bishop',
  'f5',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1449,
  '03Lsq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/ppp1bpp1/2n1b2p/3nP3/2B5/5N2/PPP1QPPP/RNBR2K1 w - - 5 10',
  'Nc3',
  'b1c3',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1394,
  '03MvE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/pp3ppp/2p1r3/2n1P3/8/1P5q/PBP2P1N/R2QR1K1 w - - 2 20',
  'Re3',
  'e1e3',
  TRUE,
  'queen',
  'h3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1502,
  '03NYL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/1p3pp1/p6p/4Q3/1P2P3/2P1Kr2/7q/3RR3 w - - 0 29',
  'Kxf3',
  'e3f3',
  TRUE,
  'queen',
  'h2',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1071,
  '03Nhj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3rk/Qp1q3p/5n2/3pnp2/4pN2/PNP4P/1P3PP1/3R1RK1 w - - 5 24',
  'Qd4',
  'a7d4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1008,
  '03NmB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/ppb2p1k/2p5/5NRp/3P4/1P3P2/P4P2/7K b - - 0 28',
  'f6',
  'f7f6',
  TRUE,
  'rook',
  'g5',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  894,
  '03OK7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6pk/7p/2p1B3/2B2P2/5K2/7P/3r4 w - - 4 35',
  'Bb3',
  'c4b3',
  TRUE,
  'rook',
  'd1',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1032,
  '03ONM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/1r4p1/3k1p1p/3P3P/1pK3P1/1R3P2/8 w - - 0 42',
  'Rxb3',
  'b2b3',
  TRUE,
  'rook',
  'b6',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1345,
  '03PlA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/3bP3/1p4k1/2p1B2p/2P1q3/6R1/8/5BK1 b - - 1 47',
  'Kf5',
  'g6f5',
  TRUE,
  'bishop',
  'e5',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1322,
  '03PqC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/5pk1/p2r2p1/1p6/1P2p1Pp/P1R1P2P/5PK1/8 b - - 0 38',
  'Rd3',
  'd6d3',
  TRUE,
  'rook',
  'c3',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1273,
  '03Qyl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/3q1pkp/p5p1/2rP1B2/4R3/6P1/3Q3P/6K1 b - - 0 45',
  'Qxf5',
  'd7f5',
  TRUE,
  'rook',
  'e4',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1452,
  '03TIU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/p1R2Npp/1p2p3/4P3/6Pb/3R3P/qP2QP2/6K1 b - - 0 27',
  'Rxf7',
  'f8f7',
  TRUE,
  'rook',
  'c7',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your other rook is under attack',
  FALSE,
  1600,
  '03TUS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2N/pppp2pp/2n5/3Qp3/2B5/8/PPP4P/RNB1q1Kn w q - 2 12',
  'Bf1',
  'c4f1',
  TRUE,
  'knight',
  'h1',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1137,
  '03U5L'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1R1P1p2/5rk1/2p3p1/1p6/2br1B2/4RPK1/8 b - - 4 53',
  'g4',
  'g5g4',
  TRUE,
  'bishop',
  'f3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1179,
  '03UFV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/5r1k/5R1p/p1p5/1p2Q3/1P1P1pP1/P1PK3P/5q2 b - - 1 38',
  'Kg7',
  'h7g7',
  TRUE,
  'rook',
  'f6',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1410,
  '03VdR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2r2k1/pp2bppp/2N1p3/3q4/3P4/P3B2P/1P2bPP1/R2Q1RK1 b - - 0 15',
  'Bxd1',
  'e2d1',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  955,
  '03Vfo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/pp1n1r1Q/6p1/2p5/2B2P2/1P2P1R1/PB1q3P/2R2K2 b - - 0 28',
  'Kxh7',
  'g8h7',
  TRUE,
  'bishop',
  'b2',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1523,
  '03W5g'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/pp3kpp/1r2p3/3n4/1PN5/P5PP/6P1/4R1K1 b - - 2 29',
  'Rc6',
  'b6c6',
  TRUE,
  'knight',
  'c4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  955,
  '03W5s'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6pk/8/p1p1r2p/2Bn1R2/7P/P5PK/8 b - - 0 35',
  'Rf5',
  'e5f5',
  TRUE,
  'rook',
  'f4',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1457,
  '03WXE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2qr2k1/4bppp/4p3/4N1n1/Pp1P1Q2/1n4P1/1B3P1P/R4RK1 w - - 0 26',
  'h4',
  'h2h4',
  TRUE,
  'knight',
  'g5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1012,
  '03X3v'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r3/1p2kpp1/p1n3b1/8/7Q/P6P/1P1b2P1/3rNR1K b - - 4 32',
  'Kd7',
  'e7d7',
  TRUE,
  'knight',
  'e1',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1330,
  '03XLo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2bk1/1p3ppp/1P4b1/q2Np3/2B5/1Q2P2P/5PP1/2R3K1 b - - 0 30',
  'Qd2',
  'a5d2',
  TRUE,
  'rook',
  'c1',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1188,
  '03XSU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5b1r/2rk1pp1/1QnNp2p/1p1qP3/5P2/P2p1N1P/1P4P1/R1B2RK1 w - - 3 21',
  'Nxb5',
  'd6b5',
  TRUE,
  'rook',
  'c7',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1162,
  '03YOm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'b1r3k1/2r2p1p/p1PR2p1/Bp1p4/3b4/4PP2/PP4PP/2R3K1 w - - 0 23',
  'Bxc7',
  'a5c7',
  TRUE,
  'bishop',
  'd4',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1014,
  '03Zg7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1r1k/6p1/pp1N2qp/2pQ1pn1/5P2/2P5/PP4PP/3RR1K1 b - - 0 29',
  'Nf7',
  'g5f7',
  TRUE,
  'knight',
  'd6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1085,
  '03ZiE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/ppp1Qppp/1q4b1/6r1/2P2R2/2P1P2P/PB3PP1/1R4K1 b - - 8 22',
  'Bxb1',
  'g6b1',
  TRUE,
  'bishop',
  'b2',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  992,
  '03a1M'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/p4p1p/1b4pr/2Q1p2q/2B1PnRP/2P2P2/P4P2/2B3RK w - - 1 28',
  'Qd6',
  'c5d6',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1355,
  '03ag9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2b5/1p6/3RPk2/2Pp1Ppr/3N4/6K1/8/8 w - - 2 45',
  'Kg4',
  'g3g4',
  TRUE,
  'rook',
  'h5',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1054,
  '03av1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/k7/3R4/pp1p4/2pP4/P1n1K3/2P5/8 w - - 0 45',
  'Kd2',
  'e3d2',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1039,
  '03bUT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4q1pk/5pbp/3B4/7P/P3P1Q1/7K/8 b - - 0 38',
  'Qe5',
  'e7e5',
  TRUE,
  'bishop',
  'd5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1560,
  '03bjc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1qk2r/ppp2ppp/8/3p1b2/1b1Pn3/2N2NP1/PPQ1PPBP/R1B1K2R b KQkq - 4 8',
  'Nxg3',
  'e4g3',
  TRUE,
  'queen',
  'c2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1285,
  '03bvO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r1Rk2/1Q4p1/p2P1ppn/2P2b1q/3B4/7P/PP3Pp1/4R1K1 b - - 2 24',
  'Rxe8',
  'c8e8',
  TRUE,
  'rook',
  'e1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1190,
  '03by5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5N2/1p2n3/pk1b4/1P1p2P1/P2P1P2/2Pr1KP1/8/4R3 w - - 1 35',
  'Re3',
  'e1e3',
  TRUE,
  'rook',
  'd3',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1585,
  '03e7R'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4N3/8/p2pP3/Pk6/1P2r3/2K5/8 b - - 16 51',
  'Rxe5',
  'e3e5',
  TRUE,
  'knight',
  'e7',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  915,
  '03eHG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5rk/1bq2pp1/p4n1p/2p2BQ1/1p3p2/3p3R/PPP3PP/R5K1 b - - 1 24',
  'Ne4',
  'f6e4',
  TRUE,
  'queen',
  'g5',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1123,
  '03eh3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2p1rpk1/2pp2p1/p6p/2PP2bP/1PN3P1/P4P2/R4K2 w - - 0 26',
  'Re1',
  'a1e1',
  TRUE,
  'rook',
  'e7',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1184,
  '03fNg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/5pp1/p1N1p2p/1p6/3q1P2/P4Q1P/6PK/8 b - - 1 36',
  'Qd5',
  'd4d5',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  925,
  '03fwW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6p1/3q3k/7p/Q6P/6P1/7K/8 w - - 0 50',
  'Qf4+',
  'a4f4',
  TRUE,
  'queen',
  'd6',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1435,
  '03hD4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/5p2/1pp1N1q1/1b2P3/3P3Q/8/3b1PPP/2R3K1 b - - 0 29',
  'Bxc1',
  'd2c1',
  TRUE,
  'knight',
  'e6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1537,
  '03hFU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1b3pk1/1P2p3/4P2p/1RpP1n2/2P5/5K1P/8 w - - 0 36',
  'Ke3',
  'f2e3',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1005,
  '03jKe'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rr1k/p3R1p1/1p5p/2p5/2B2Nn1/2PP4/PP4KP/8 b - - 11 29',
  'Rxe7',
  'e8e7',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1173,
  '03k5W'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7b/4k2N/3p2r1/4p1p1/2B1P1Q1/PpB1q3/1P6/1K5R w - - 1 43',
  'Qc8',
  'g4c8',
  TRUE,
  'bishop',
  'h8',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1452,
  '03kEP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/2q2pb1/p5p1/3pp3/1Pb4Q/1P6/2B2P1P/R1R3K1 b - - 0 36',
  'Bxb3',
  'c4b3',
  TRUE,
  'bishop',
  'c2',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1215,
  '03mLW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r1k1/p1R2pp1/2Q4p/8/3N4/2P1q3/PP4PP/R5K1 w - - 0 24',
  'Kh1',
  'g1h1',
  TRUE,
  'rook',
  'a8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  710,
  '03mkp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/6p1/n2p4/p1pP2rp/2P1Q3/P4q1P/3P1P2/1BR2RK1 w - - 1 29',
  'Kh2',
  'g1h2',
  TRUE,
  'queen',
  'f3',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1552,
  '03nXf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/pb5p/1p4p1/3pn3/2qB4/2P4P/PPB2RP1/5QK1 w - - 4 35',
  'Qe1',
  'f1e1',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  930,
  '03naU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2R2rk1/5ppp/3qpn2/n7/3P4/r3PPPP/4N1B1/2Q2RK1 b - - 4 23',
  'Rxe3',
  'a3e3',
  TRUE,
  'knight',
  'e2',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1074,
  '03ney'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k5r/pppr2p1/3p4/3Pp1Pp/3n2n1/3P3B/PP2PP2/2KRB1R1 w - - 0 19',
  'e3',
  'e2e3',
  TRUE,
  'knight',
  'g4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your other knight is under attack',
  FALSE,
  1300,
  '03nuH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r3rk1/5ppp/p1bp4/q2Np1b1/4P3/6Q1/PPP2PPP/R5KR b - - 10 18',
  'Bh6',
  'g5h6',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1283,
  '03pfK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/p4kbp/b1B1pnp1/6B1/4N3/2p5/Pr3PPP/R1R3K1 b - - 1 20',
  'Rc8',
  'd8c8',
  TRUE,
  'bishop',
  'c6',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  841,
  '03puQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r1k/pb1nq1pp/1p6/2pBPp2/3n1N2/B1P3P1/P1Q2PK1/R4R2 b - - 1 22',
  'Nxc2',
  'd4c2',
  TRUE,
  'bishop',
  'a3',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1548,
  '03qvn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/5p2/2r3k1/p1P5/5PP1/r3B2P/4K3/2R5 b - - 0 35',
  'Re6',
  'c6e6',
  TRUE,
  'bishop',
  'e3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  949,
  '03r6k'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'k2r3r/R7/2p3Qp/2q5/4P3/P1b5/2p3PP/1R5K b - - 0 23',
  'Qxa7',
  'c5a7',
  TRUE,
  'rook',
  'b1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1266,
  '03sAP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kb1r/pp2pppp/1q3nn1/3P4/2p1P1b1/2P2NB1/PPB1Q1PP/RN2K2R b KQkq - 5 12',
  'Qxb2',
  'b6b2',
  TRUE,
  'rook',
  'a1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1412,
  '03tzC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1p6/p5k1/3Nn1p1/1P2P2r/P3K3/8/6R1 w - - 2 45',
  'Kd4',
  'e3d4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  844,
  '03w3Q'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1kbr3r/pp3p2/5p2/PP1BnP2/3QP3/6Bq/6KP/2R1R3 w - - 1 27',
  'Kg1',
  'g2g1',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1362,
  '03wJT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5K2/5p2/4br2/3p3k/3P1P2/6Q1/8/8 w - - 9 73',
  'Kg7',
  'f8g7',
  TRUE,
  'rook',
  'f6',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1089,
  '03wLs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2k5/1p5R/2p1Pp1p/5P2/3PBKPr/8/4b3 w - - 3 44',
  'Kg2',
  'f3g2',
  TRUE,
  'rook',
  'h3',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  935,
  '03yBf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/ppp1bppp/2n5/3q4/3P2b1/P4N2/1P1BBPPP/R2Q1RK1 b - - 0 12',
  'Nxd4',
  'c6d4',
  TRUE,
  'knight',
  'f3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1186,
  '03yU1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/5p1p/p4b2/1p2pR2/6Q1/7R/PPq3PP/3r2BK b - - 2 28',
  'Rg8',
  'f8g8',
  TRUE,
  'queen',
  'g4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1479,
  '03yno'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/ppp2qp1/8/3p2B1/3P4/2P3nP/PPQ3P1/6K1 w - - 3 25',
  'Qf2',
  'c2f2',
  TRUE,
  'knight',
  'g3',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1238,
  '03ytg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1rbqr1k1/5pp1/p6p/1pbBB3/7P/P3P1P1/1PP2P2/R2Q1RK1 b - - 0 16',
  'Rxe5',
  'e8e5',
  TRUE,
  'bishop',
  'd5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  792,
  '0403H'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/pb3ppp/4pn2/2n4q/8/B4NP1/P1Q1PPBP/3R2K1 b - - 0 18',
  'Nce4',
  'c5e4',
  TRUE,
  'queen',
  'c2',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1237,
  '042sd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1r2/pp4kp/5pp1/3B4/2P2nP1/1P5P/P4P2/R2Q1RK1 w - - 0 21',
  'Qd4',
  'd1d4',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  951,
  '044lp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/pQ5p/3N1r1k/4p1Bn/8/1P6/P4qPP/R2b3K b - - 0 24',
  'Kxg5',
  'h6g5',
  TRUE,
  'knight',
  'd6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1316,
  '046G8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rbb2rk1/1p3ppp/pqn2n2/3p4/3Pp3/P1N1B2P/1PP1BPPN/R2QK2R b KQ - 3 13',
  'Qxb2',
  'b6b2',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1357,
  '048VU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/1bb5/4p1k1/1P1p1p1B/2pP3q/2P3NP/3Q1P2/7K b - - 3 35',
  'Kf6',
  'g6f6',
  TRUE,
  'knight',
  'g3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1586,
  '04A8a'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/pp2bpk1/7p/P1p5/4q3/6P1/QP3P1P/R1R3K1 w - - 0 28',
  'Qc4',
  'a2c4',
  TRUE,
  'queen',
  'e4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1465,
  '04AF5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r3/p5pk/7p/4qn2/2P1Np2/1P3P2/P1Q3PP/3R3K w - - 5 42',
  'Nd6',
  'e4d6',
  TRUE,
  'knight',
  'f5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  700,
  '04ANp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5r1/1p1k1p2/p3b2q/3Bb3/8/P2Q3P/1P3PP1/R4RK1 b - - 0 24',
  'Qxh3',
  'h6h3',
  TRUE,
  'queen',
  'd3',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1448,
  '04BBn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr2nr/1bp1bppp/p1p5/4N3/3q1B2/2N2Q2/PPP3PP/R3RK2 w - - 1 15',
  'Nxf7',
  'e5f7',
  TRUE,
  'rook',
  'h8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1333,
  '04BPh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/pp1R2pp/2n2p2/2k5/5P2/1B5P/Pr4P1/6K1 b - - 2 30',
  'Nd4',
  'c6d4',
  TRUE,
  'bishop',
  'b3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1439,
  '04Ciw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn2k2r/pp1q1ppp/3bbn2/2pp2N1/8/6P1/PPPP1PBP/RNBQR1K1 w kq - 8 9',
  'Bxd5',
  'g2d5',
  TRUE,
  'bishop',
  'e6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1223,
  '04CtU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k1nr/ppp2ppp/8/2bPp3/3n3q/2N2P2/PPP2BPP/R2QKBNR b KQkq - 2 7',
  'Nxf3+',
  'd4f3',
  TRUE,
  'bishop',
  'f2',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1589,
  '04E4E'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r3/p1p3kp/1p4p1/4Np2/2nP1q1P/2P1nN2/PP4P1/1KQ1R2R w - - 1 22',
  'Nxc4',
  'e5c4',
  TRUE,
  'knight',
  'e3',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1534,
  '04EfB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/pppbb1p1/3p3n/3Ppp1Q/8/3PPNPP/PP3PB1/R1B2RK1 w - - 0 15',
  'e4',
  'e3e4',
  TRUE,
  'knight',
  'h6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1510,
  '04FGP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/3R2pk/8/4N1pq/4P3/5PQ1/3R2K1/1r6 w - - 3 48',
  'Qh3',
  'g3h3',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1449,
  '04G8a'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1qkr3r/1p4Rp/4p3/Q2p4/1P2P3/P7/5nK1/8 b - - 3 29',
  'Rhg8',
  'h8g8',
  TRUE,
  'rook',
  'g7',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1281,
  '04GBX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/pp2qppp/2p5/2bN3P/3Q2n1/1P2P3/1P1K2P1/R3R3 b - - 0 23',
  'Bxd4',
  'c5d4',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1276,
  '04H0e'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/5pp1/4b2p/2R1B3/2pP4/2n3P1/5P2/4R1K1 w - - 0 39',
  'Rc1',
  'e1c1',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  742,
  '04IRk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2Q5/1p3kp1/3p2p1/1Q1Pp3/2N1n3/P7/K1q5/8 w - - 0 33',
  'Qb2',
  'b5b2',
  TRUE,
  'queen',
  'c2',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1298,
  '04Ih2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/3R4/1p2p1p1/p3bpN1/8/6P1/P4P1P/6K1 b - - 2 29',
  'Rc7',
  'c8c7',
  TRUE,
  'rook',
  'd7',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1195,
  '04JC5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r3/1R3p2/4pk2/6p1/4P1P1/8/5K2/8 b - - 9 53',
  'Re7',
  'e8e7',
  TRUE,
  'rook',
  'b7',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1346,
  '04JNB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2krq2r/pp3p2/3ppNp1/2p5/PP1b2P1/3P3P/2Q4K/R1B2R2 b - - 2 21',
  'Bxf6',
  'd4f6',
  TRUE,
  'rook',
  'a1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1220,
  '04JPv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/5p1p/5R2/2K5/2P3k1/Pr6/8 b - - 1 46',
  'Rf2',
  'b2f2',
  TRUE,
  'rook',
  'f5',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1204,
  '04JQd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/5qp1/4p3/1pB1P3/6R1/1Q6/4nPPK/8 w - - 2 33',
  'Qxb5',
  'b3b5',
  TRUE,
  'knight',
  'e2',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  817,
  '04Li6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r1k1/pp2qp1p/2n1p1pQ/3p3N/3P4/2PB4/P4PPP/R4RK1 b - - 2 17',
  'Qf8',
  'e7f8',
  TRUE,
  'queen',
  'h6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1175,
  '04MdN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b3k1/5rpp/p1n1Np2/1p1n4/2pP1q2/2P2N2/PPB2PPP/R2QR1K1 w - - 1 18',
  'Be4',
  'c2e4',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1108,
  '04Mis'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k5r/1pp4p/p7/3r4/3n2Q1/1P6/P4PP1/2R2RK1 w - - 0 26',
  'Qg7',
  'g4g7',
  TRUE,
  'rook',
  'h8',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your other rook is under attack',
  FALSE,
  1395,
  '04NEC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2R4p/6pk/5p2/1rBP1KPP/4PP2/8/2r5 b - - 0 41',
  'Rbxc4',
  'b4c4',
  TRUE,
  'rook',
  'c7',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  960,
  '04PCA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r1k1/pp3ppp/5q2/3p4/3Pn3/BQP3P1/P4PBP/R3R1K1 w - - 7 16',
  'Qxd5',
  'b3d5',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1358,
  '04PtE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3q2k1/7p/2p1p3/p4pp1/8/P1N1PnP1/1PQ2P1P/7K w - - 0 26',
  'Kg2',
  'h1g2',
  TRUE,
  'knight',
  'f3',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  886,
  '04QAb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/p1q2pbp/1pp3p1/2QbP3/8/1PR2N2/P4PPP/4R1K1 w - - 0 21',
  'Qd6',
  'c5d6',
  TRUE,
  'queen',
  'c7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1487,
  '04QUG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r3k/1bq3n1/pp4B1/8/2p5/1P2Q2P/P2N2P1/7K b - - 1 35',
  'Rd6',
  'd8d6',
  TRUE,
  'bishop',
  'g6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1413,
  '04Qwc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1R3p1n/7P/2k5/p7/5K2/5PP1/8 w - - 0 54',
  'Rxf7',
  'b7f7',
  TRUE,
  'knight',
  'h7',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  675,
  '04SRI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/1bq2r1p/1p2Q1p1/1P6/6N1/5P2/7P/2R2R1K b - - 2 34',
  'Qe7',
  'c7e7',
  TRUE,
  'queen',
  'e6',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1598,
  '04U8S'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/2q2pkp/p3pNp1/2p5/2Pb4/P4Q1P/1R3PP1/4R1K1 b - - 0 35',
  'Rxb2',
  'b8b2',
  TRUE,
  'knight',
  'f6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  859,
  '04Vzh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p7/1p6/3k4/3P1R2/P7/1P2r1K1/8 w - - 1 46',
  'Rf2',
  'f4f2',
  TRUE,
  'rook',
  'e2',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1339,
  '04WoT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/2p2pk1/4p1p1/pp1p4/3P1P1r/P1PNq2P/1PQ3PK/RB6 w - - 6 36',
  'Qf2',
  'c2f2',
  TRUE,
  'queen',
  'e3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1316,
  '04Xrf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk1nr/p4p1b/2n1P1pp/1p1p4/2pP1NQ1/P1P3P1/1P1B1P1P/R3R2K b kq - 0 17',
  'Nf6',
  'g8f6',
  TRUE,
  'queen',
  'g4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1497,
  '04Xrh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/2p2p2/1p6/1P3pQ1/3Np1n1/2P1P1P1/3q1PK1/8 w - - 15 37',
  'Qxf5',
  'g5f5',
  TRUE,
  'knight',
  'g4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1241,
  '04Xuc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r3/6p1/pp3pkp/2pP4/2B2PnP/1P2P3/P3K1P1/R6R w - - 3 25',
  'Kf3',
  'e2f3',
  TRUE,
  'knight',
  'g4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1030,
  '04Y1s'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/p6p/3b1N2/1p4p1/5pP1/1Pr1P2P/P4K2/4R3 b - - 1 33',
  'Kg7',
  'g8g7',
  TRUE,
  'knight',
  'f6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  997,
  '04Y9U'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r3k/6pp/4Qp2/1Pq5/P7/1P1r1n2/5PPP/R1R3K1 w - - 3 34',
  'Kh1',
  'g1h1',
  TRUE,
  'queen',
  'c5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1547,
  '04ahy'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r5/7R/1k1p4/2pB4/Pp2P3/1P2P1r1/6P1/6K1 b - - 2 48',
  'Rc7',
  'c8c7',
  TRUE,
  'rook',
  'h7',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1450,
  '04b3d'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/pp1n1ppp/4p3/2P1n3/QP1N1B1q/3B4/P4PP1/RN3RK1 w - - 5 16',
  'Bg3',
  'f4g3',
  TRUE,
  'queen',
  'h4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1392,
  '04bIW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4k2/1p4p1/p4p2/1PP1p1n1/P1PpP3/B7/5R1P/1K6 b - - 3 29',
  'Nxe4',
  'g5e4',
  TRUE,
  'rook',
  'f2',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1225,
  '04bfk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/pb3p2/6pQ/3q4/8/3Br3/PPP3PP/5R1K w - - 1 29',
  'Rg1',
  'f1g1',
  TRUE,
  'rook',
  'e3',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1465,
  '04ccX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4k1N/pp4pp/2p5/6b1/2PR2b1/4n3/PP3PPP/RN4K1 w - - 0 19',
  'fxe3',
  'f2e3',
  TRUE,
  'bishop',
  'g4',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  693,
  '04dSw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rqr1k1/5ppp/p5B1/8/2Q3b1/PP2R1P1/5P1P/4R1K1 b - - 0 29',
  'Rxc4',
  'c8c4',
  TRUE,
  'bishop',
  'g6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  774,
  '04dmk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k1r/r4pp1/1qRbp3/p7/Q2P1P2/P2B2P1/3B3P/6K1 b - - 0 26',
  'Qb2',
  'b6b2',
  TRUE,
  'bishop',
  'd2',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1013,
  '04e2n'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2krr3/1pp2p1p/p1b3p1/6qn/2BbP3/2N2P2/PP1BQ1PP/2RR2K1 w - - 1 19',
  'Kh1',
  'g1h1',
  TRUE,
  'queen',
  'g5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1066,
  '04e55'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/k5r1/pp3b2/3Q4/6K1/PP6/8 w - - 0 54',
  'Kf4',
  'g3f4',
  TRUE,
  'bishop',
  'f5',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  666,
  '04f3m'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/7p/8/5k2/8/2KbpNP1/7P/8 b - - 3 56',
  'Be2',
  'd3e2',
  TRUE,
  'knight',
  'f3',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  947,
  '04f43'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2rk1/3Q1ppp/pq2p3/1p2N3/1P3P2/P1P5/5nPP/RNB2R1K w - - 3 18',
  'Kg1',
  'h1g1',
  TRUE,
  'knight',
  'f2',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1312,
  '04fMB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r2kb1r/3q1ppp/1B2pn2/8/8/5Q2/PP3PPP/3R1RK1 b k - 6 21',
  'Qb7',
  'd7b7',
  TRUE,
  'bishop',
  'b6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1258,
  '04fWN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk1nr/pp3ppp/4p3/3pn3/3B1PP1/2N5/PPb4P/R2QKB1R w KQkq - 0 12',
  'Qxc2',
  'd1c2',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1188,
  '04hML'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p3r3/3kp1Q1/3PN3/8/4q3/1P1R2P1/7K b - - 0 43',
  'Qxd2',
  'e3d2',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1154,
  '04jF9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2R1b3/2P1k3/2r5/5PKp/8/8/8/8 b - - 0 51',
  'Kd7',
  'e7d7',
  TRUE,
  'rook',
  'c8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1050,
  '04k4Q'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b3k1/2p3pp/1p1b3r/p2pN3/1n1PP3/1P4qP/PB2BRP1/R4QK1 b - - 3 21',
  'Rxh3',
  'h6h3',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1433,
  '04kz9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1kb/5p1p/2R3pB/3b4/6P1/3n2N1/1PP3BP/3R3K w - - 0 28',
  'Rxd3',
  'd1d3',
  TRUE,
  'bishop',
  'd5',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1495,
  '04lQ7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/pp1p1pbp/1qn1pnp1/2p3B1/2B1P3/P1NP1N2/1PP2PPP/R2QK2R b KQ - 0 9',
  'Qxb2',
  'b6b2',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1526,
  '04mZc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5q2/3Q2kp/3p4/p3b1N1/1p2P3/3K4/6rP/8 b - - 9 38',
  'Kf6',
  'g7f6',
  TRUE,
  'knight',
  'g5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1215,
  '04ntl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qr1k1/1p3pp1/p1pN2np/3p1b2/1P1P4/P4NP1/1BQ2PBP/R3R1K1 b - - 0 16',
  'Bxc2',
  'f5c2',
  TRUE,
  'knight',
  'd6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  940,
  '04p9Y'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rr1k/ppb2pp1/2p4q/6N1/3P1NPP/2P3P1/PPQ5/2K4R b - - 0 22',
  'f6',
  'f7f6',
  TRUE,
  'knight',
  'g5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1251,
  '04pbK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p4q1k/1p1b4/1P3rpp/3P4/6P1/1B2Q2P/4R1K1 w - - 2 30',
  'Qe6',
  'e2e6',
  TRUE,
  'bishop',
  'd6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1107,
  '04qZR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6pp/2Rbkp2/8/4pP2/4r2P/3N2P1/6K1 b - - 1 33',
  'Kd5',
  'e6d5',
  TRUE,
  'rook',
  'c6',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1118,
  '04rOq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/p3B3/2b2bPQ/q1P5/4p3/P2r4/8/5R1K b - - 0 39',
  'e3+',
  'e4e3',
  TRUE,
  'bishop',
  'e7',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1398,
  '04ri9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k6/ppq5/5r1p/3P1pp1/1n6/P3Q3/1P4PP/2KR3R w - - 1 27',
  'Kb1',
  'c1b1',
  TRUE,
  'knight',
  'b4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1541,
  '04s4u'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/5kp1/7p/8/5PKP/r5P1/5R2/8 w - - 3 40',
  'Rf3',
  'f2f3',
  TRUE,
  'rook',
  'a3',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1356,
  '04uPq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/5k1p/rB5R/P2p4/2n1pKP1/8/8 b - - 0 56',
  'Kg6',
  'f6g6',
  TRUE,
  'rook',
  'h5',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1289,
  '04uXY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r2r3/3qP1pQ/5kBp/p7/3b1P1P/1p4P1/1P2R3/5R1K w - - 5 38',
  'Bxe8',
  'g6e8',
  TRUE,
  'queen',
  'd7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1394,
  '04wY8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kb1r/pp3ppp/1q2p1b1/1Nnp4/5B2/3BPP2/PPP3PP/1R1Q1RK1 b kq - 2 14',
  'Bxd3',
  'g6d3',
  TRUE,
  'knight',
  'b5',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1441,
  '04wsf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1p1R1Qpp/2p5/p3p1B1/4P2P/6qB/1PP5/4b2K b - - 0 27',
  'Rxf7',
  'f8f7',
  TRUE,
  'bishop',
  'h3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1139,
  '04wxn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1br3pp/1npN1k2/1p1p4/r6P/6P1/4PPB1/2RR2K1 b - - 2 27',
  'Nc4',
  'b6c4',
  TRUE,
  'knight',
  'd6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1081,
  '04yM8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/2R2k1p/1p2rnp1/3p1pq1/PN1Pp3/6P1/6B1/4QK1R b - - 1 40',
  'Re7',
  'e6e7',
  TRUE,
  'rook',
  'c7',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1303,
  '051Lk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/5n2/3pR1k1/1p4r1/1P1B4/1KP5/8 b - - 0 49',
  'Kf4',
  'g5f4',
  TRUE,
  'rook',
  'e5',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1025,
  '051xA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/1r3p2/1P1Qp2p/3nP1p1/3p2P1/3P1K2/5P1P/1R6 w - - 0 35',
  'Ke4',
  'f3e4',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  987,
  '053S8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/ppp3b1/7p/2BN2pP/2P2pb1/P2R1P2/1P4P1/2K4R b - - 0 22',
  'Bf5',
  'g4f5',
  TRUE,
  'rook',
  'd3',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1567,
  '053zh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2rk1/p4ppp/2n1p3/1pPpP1q1/1P5n/2B2B2/P4PPP/2RQR1K1 w - - 3 20',
  'Bd2',
  'c3d2',
  TRUE,
  'queen',
  'g5',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1152,
  '05428'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7B/1p1k1p1p/3pp3/4b2N/2P4q/1QP5/PP3PPn/R6K w - - 1 31',
  'Bxe5',
  'h8e5',
  TRUE,
  'knight',
  'h2',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1213,
  '0557I'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'R7/8/5pk1/P3b3/6r1/8/5K2/3R4 w - - 3 45',
  'Rg1',
  'd1g1',
  TRUE,
  'rook',
  'g4',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1385,
  '055b5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/1Qb2qp1/7p/8/3p4/3N2PP/5PK1/4R3 b - - 0 41',
  'Bd8',
  'c7d8',
  TRUE,
  'queen',
  'b7',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1197,
  '0570Z'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/2p1b1kp/1qPp2p1/4p3/1pQ1R3/1P6/P4PPP/R5K1 w - - 2 29',
  'Qe6',
  'c4e6',
  TRUE,
  'bishop',
  'e7',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  840,
  '0579P'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p2r1k1p/3PpB2/1p4p1/1P4Pn/P6P/5P2/3R2K1 w - - 1 36',
  'Bxg5',
  'f6g5',
  TRUE,
  'knight',
  'h4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  784,
  '058ru'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1r3k1/1q1n1ppp/p2bpnb1/8/P1pN3P/2N1P3/3PBPP1/B1RQK2R b K - 2 16',
  'Qxg2',
  'b7g2',
  TRUE,
  'rook',
  'h1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1158,
  '0598v'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/2p1bpp1/4p2p/p1nbP3/1pBn1P2/2P1B2N/PP4PP/2KN2R1 w - - 1 21',
  'Bxd5',
  'c4d5',
  TRUE,
  'knight',
  'd4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1161,
  '05A4L'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2r/pp2bp2/2nq3p/3N4/7p/4QN2/PPP1BPPP/2KR4 b kq - 2 15',
  'Be6',
  'c8e6',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1434,
  '05BMF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1kbr1/pppp3p/5qp1/7Q/2P1Pp2/8/PPP2PPP/RNB1K2R w KQq - 0 10',
  'Qxh7',
  'h5h7',
  TRUE,
  'rook',
  'g8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1511,
  '05BVq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/3b1k1R/1p1q4/6R1/5pP1/7P/8/5K2 b - - 1 48',
  'Kf6',
  'f7f6',
  TRUE,
  'rook',
  'g5',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1335,
  '05BZd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5qk1/r2N2p1/2p4p/p2bB3/3P2Q1/7P/PP4P1/6K1 b - - 2 33',
  'Qf7',
  'f8f7',
  TRUE,
  'knight',
  'd7',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1062,
  '05Cqj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/p3Nppp/1p1Np3/1Pr1P3/5q1P/2P2bQ1/P5P1/3R2K1 b - - 1 31',
  'Qxg3',
  'f4g3',
  TRUE,
  'rook',
  'd1',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1249,
  '05E1y'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/p4ppp/4p3/3p4/3Nn3/N1r5/P4PPP/1Q3K2 w - - 0 22',
  'f3',
  'f2f3',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  814,
  '05EhC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3R4/1q2rk1p/p3pb1B/1p3p2/8/PP1Q1P2/1P5P/7K b - - 9 34',
  'Re8',
  'e7e8',
  TRUE,
  'rook',
  'd8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1085,
  '05FwN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/5k1p/4pp2/3p4/2bP4/BR2KP2/2r3PP/8 w - - 10 40',
  'Rb2',
  'b3b2',
  TRUE,
  'rook',
  'c2',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1346,
  '05G4K'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qkb1r/pp3ppp/4bn2/2p1Q3/3pPP2/3P4/PPP1N1PP/RNB2RK1 w kq - 1 12',
  'f5',
  'f4f5',
  TRUE,
  'bishop',
  'e6',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1316,
  '05HRv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k2r1nr/1p4pp/p4p2/5B2/3q2b1/8/PPPQN1PP/R3KR2 w Q - 2 17',
  'Qxd4',
  'd2d4',
  TRUE,
  'bishop',
  'g4',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1244,
  '05Hk5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr4/p1p4p/2N5/5b2/2Pb4/8/PP3PPP/R2K4 w - - 1 21',
  'Ne7+',
  'c6e7',
  TRUE,
  'bishop',
  'f5',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1401,
  '05K1G'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/pp5p/6p1/2n5/8/P3N3/2K1n1P1/1R6 w - - 10 37',
  'Rb5',
  'b1b5',
  TRUE,
  'knight',
  'c5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  948,
  '05MJo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2krr3/pp3pp1/8/2b4p/2p4n/P5N1/BPPQ1q1P/3R1K1R w - - 0 21',
  'Qxf2',
  'd2f2',
  TRUE,
  'bishop',
  'c5',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1284,
  '05Ou7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3Q4/4p2k/6p1/6np/4P3/BN3q1P/P6K/8 w - - 2 42',
  'Qd2',
  'd8d2',
  TRUE,
  'knight',
  'g5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1081,
  '05P9a'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/k7/2PKp3/4P3/2P5/5bp1/6B1/8 w - - 2 55',
  'Kd7',
  'd6d7',
  TRUE,
  'bishop',
  'f3',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1140,
  '05Pdl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4q1k/p1p1Nppp/bp1p1n1n/3P4/2P4Q/8/P3RPPP/4R1K1 b - - 11 22',
  'Re8',
  'a8e8',
  TRUE,
  'knight',
  'e7',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  983,
  '05QQ0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2R5/r4pk1/p2N2pp/1p6/4P1K1/1P1n4/P7/8 b - - 3 40',
  'Rd7',
  'a7d7',
  TRUE,
  'knight',
  'd6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1332,
  '05QgO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/ppp2ppp/8/4N1q1/3P1n2/2P1R2P/P2Q1PP1/4R1K1 w - - 7 20',
  'Rg3',
  'e3g3',
  TRUE,
  'queen',
  'g5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1219,
  '05Rlc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/Q4ppp/4p3/n2bP3/8/8/r2N1RPP/6K1 b - - 1 26',
  'Nc6',
  'a5c6',
  TRUE,
  'queen',
  'a7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1122,
  '05SOD'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/1pp1nppp/pq6/7Q/P3N3/2P5/1PB2PPP/R4RK1 b - - 2 16',
  'Qg6',
  'b6g6',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1014,
  '05T09'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/4k3/R5Bp/4n2P/1r6/4K3/8 w - - 4 54',
  'Ra4',
  'a5a4',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1279,
  '05ToE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4kb2/pp1b2pr/4p2N/3pP3/1q1P4/1P2PQ2/P2N2PP/5RK1 b - - 0 19',
  'Rxh6',
  'h7h6',
  TRUE,
  'knight',
  'd2',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1439,
  '05URT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b3k1/ppp3p1/7p/5B2/3p1Pn1/3P4/PPPB2Pq/R2QR1K1 w - - 1 23',
  'Kf1',
  'g1f1',
  TRUE,
  'knight',
  'g4',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1116,
  '05XGu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr4/Qpq3pp/2p2p2/5P2/8/2P5/Pr4PP/4RR1K b - - 0 28',
  'Qb6',
  'c7b6',
  TRUE,
  'queen',
  'a7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1187,
  '05Xf8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r5/8/5k2/6p1/p3R1Pp/PpK4P/1P6/8 w - - 9 45',
  'Rc4',
  'e4c4',
  TRUE,
  'rook',
  'c8',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  780,
  '05YD6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/pr2Q2p/2k5/4p3/8/2q4P/5PP1/R5K1 w - - 5 40',
  'Qa3',
  'e7a3',
  TRUE,
  'queen',
  'c3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1337,
  '05YDe'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/1pp2pbp/p1n3p1/4p3/4B2B/2Q1PN2/qPP2PPP/2KR3R b - - 1 14',
  'f5',
  'f7f5',
  TRUE,
  'bishop',
  'e4',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  997,
  '05YEP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2N/pppp2pp/8/2q1p3/2B1n3/5n2/PPP3PP/RNBQ1RK1 w q - 1 11',
  'Kh1',
  'g1h1',
  TRUE,
  'knight',
  'f3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1365,
  '05bKI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/1p2b2k/pq4p1/4pr1n/2P2p2/PN1Q1P2/1P1B2PP/3R1R1K w - - 3 22',
  'Ba5',
  'd2a5',
  TRUE,
  'queen',
  'b6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1083,
  '05bPj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2n5/4k3/4p3/pq1p2p1/1n6/1QB1P3/PP3PPP/4K2R w K - 0 26',
  'a3',
  'a2a3',
  TRUE,
  'knight',
  'b4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your other knight is under attack',
  FALSE,
  1141,
  '05bmO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/2R3kp/6n1/3b3B/7P/3r1PP1/6K1 b - - 5 57',
  'Kh5',
  'g6h5',
  TRUE,
  'bishop',
  'h4',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1129,
  '05dbs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bqnrk1/pp1p1pbp/2n1p1p1/4P3/2BN4/2N4P/PPP2PP1/R1BQR1K1 b - - 0 10',
  'Bxe5',
  'g7e5',
  TRUE,
  'knight',
  'd4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1361,
  '05fpr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rnb4r/ppp4p/2k1p3/3p1q2/2NPn3/2P5/P1PB2B1/2K2R1Q b - - 1 22',
  'Qg4',
  'f5g4',
  TRUE,
  'knight',
  'c4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1052,
  '05g0g'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/p2b2p1/1p1Np1Qp/3p4/3Pp3/P1P4P/3q2PK/5R2 b - - 0 38',
  'Rf8',
  'e8f8',
  TRUE,
  'rook',
  'f1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1079,
  '05hMr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4R3/kpp4p/8/1p6/4Pr2/1P3n1R/P2P4/3K4 w - - 0 35',
  'Ke2',
  'd1e2',
  TRUE,
  'knight',
  'f3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1046,
  '05hdy'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1kr2/3p3p/pq4p1/1p6/1n1NP3/1P2Q3/P2N1P1P/R3K2R w KQq - 7 18',
  'a3',
  'a2a3',
  TRUE,
  'knight',
  'b4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1520,
  '05hh9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'b4k2/4q3/1p2p1Q1/3pb1N1/1P6/8/2P2PP1/6K1 b - - 0 38',
  'Qf6',
  'e7f6',
  TRUE,
  'queen',
  'g6',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1291,
  '05hui'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/6p1/p2R3p/1p4b1/1n1P4/5N1P/PP3PP1/1B4K1 w - - 5 30',
  'a3',
  'a2a3',
  TRUE,
  'knight',
  'b4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1360,
  '05jG1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'b1r3k1/Q3bppp/4pn2/1p3n2/4pP2/6PB/1PP4P/2B2RK1 w - - 8 22',
  'Bxf5',
  'h3f5',
  TRUE,
  'bishop',
  'e7',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  921,
  '05mag'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r3/3qr3/3Rp1kp/3pBpp1/3P4/Q6P/5PPK/8 b - - 11 38',
  'Qa7',
  'd7a7',
  TRUE,
  'queen',
  'a3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1489,
  '05mc3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k3rr/1pq2p2/p1pbpQ2/P4p1p/2P5/8/1PP2PP1/3RR2K b - - 3 26',
  'Rg6',
  'g8g6',
  TRUE,
  'queen',
  'f6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1167,
  '05nFU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r2k3/p1q1p1r1/3p2p1/3B1b2/2P1N3/1P3nPp/P2Q1P1P/4RR1K w - - 1 31',
  'Nxd6+',
  'e4d6',
  TRUE,
  'knight',
  'f3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1071,
  '05ngU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rnb1k1nr/ppppqppp/8/b3N3/4P3/P7/1PPP1PPP/RNBQKB1R w KQkq - 1 5',
  'b4',
  'b2b4',
  TRUE,
  'bishop',
  'a5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1513,
  '05ox7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1b4k1/p3pr2/1p3p1Q/3P1P2/1P2pNq1/2P5/2R2R1K w - - 0 35',
  'Rg1',
  'f1g1',
  TRUE,
  'queen',
  'g3',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1444,
  '05rPP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/p5p1/2n5/4pB2/8/P4P2/2Pr1K1P/4R3 w - - 1 31',
  'Re2',
  'e1e2',
  TRUE,
  'rook',
  'd2',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1122,
  '05rUN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/ppp2ppp/3p4/3Nn3/8/5PP1/PPP1R2P/4R2K b - - 1 23',
  'c6',
  'c7c6',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1231,
  '05sbK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1qr1k1/p4pp1/1p1b2p1/1Q1p4/3P2P1/2P1BN1P/P4P2/R4RK1 w - - 0 18',
  'Qxd5',
  'b5d5',
  TRUE,
  'rook',
  'a8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  981,
  '05tEn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/3b2pp/p1p1p3/1p1pNpq1/3Pn2r/P1P1PQ2/1P2B2P/R1B2RK1 w - - 0 20',
  'Kh1',
  'g1h1',
  TRUE,
  'bishop',
  'd7',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1325,
  '05tOd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1rb2rk1/4bppp/pPq2n2/4p3/3BP3/2NB1Q2/PP4PP/R4RK1 w - - 0 17',
  'Bxe5',
  'd4e5',
  TRUE,
  'rook',
  'b8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1430,
  '05vU4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/5nkp/R7/p7/1bB2P2/8/6PP/6K1 w - - 3 40',
  'Ra7',
  'a6a7',
  TRUE,
  'knight',
  'f7',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  732,
  '05vYM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bq1rk1/pp3ppp/8/4P3/2P3n1/3B4/P2QNPPP/3RK2R b K - 2 15',
  'Nxe5',
  'g4e5',
  TRUE,
  'bishop',
  'd3',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1083,
  '05wv0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r2k/pp3Q2/3p1n1b/2p1N3/1q2P3/8/PPP2PPP/1R3K1R w - - 0 20',
  'Qxf6+',
  'f7f6',
  TRUE,
  'bishop',
  'h6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1042,
  '05x7b'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k6/pp5Q/2p4p/3qr3/8/6PP/PPP2N1K/8 b - - 2 28',
  'Qd2',
  'd5d2',
  TRUE,
  'knight',
  'f2',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  925,
  '05xYX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/3n1pnp/3P2p1/1p6/1P5q/2Q4P/r5BK/4R3 b - - 1 35',
  'Qg5',
  'h4g5',
  TRUE,
  'bishop',
  'g2',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1448,
  '05xh6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bqr1k1/ppp2ppp/2n5/3n4/3P4/1QP2N2/P2BBPPP/R3K2R b KQ - 0 11',
  'Nf4',
  'd5f4',
  TRUE,
  'bishop',
  'e2',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  983,
  '05yYJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/pb4p1/1p5p/4Np2/3rp3/6P1/PP1NRPP1/5K2 w - - 0 28',
  'Nb3',
  'd2b3',
  TRUE,
  'rook',
  'd4',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1351,
  '05yoK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/6p1/1kp2r1p/7K/PNB5/1P6/8 b - - 7 56',
  'c4',
  'c5c4',
  TRUE,
  'knight',
  'b3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  656,
  '05zfC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4q1k1/pp5p/4rQp1/3pn3/8/2PB3P/PP4P1/4R2K w - - 2 25',
  'Qf4',
  'f6f4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1252,
  '060Q4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6rr/pppkq1N1/2n5/4pQp1/1b6/8/PP3PPP/R1B3K1 b - - 2 20',
  'Kd6',
  'd7d6',
  TRUE,
  'knight',
  'g7',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1197,
  '060Y9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/1pq4b/p7/5p1Q/1N2p3/P1P4P/1P3PP1/7K b - - 0 32',
  'Qf7',
  'c7f7',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1139,
  '061Ip'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'k2r1b2/pp2p1pr/4R3/2Rp4/3B1Q1p/q1N5/P1P2PPP/6K1 w - - 1 25',
  'Qc7',
  'f4c7',
  TRUE,
  'rook',
  'd8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  698,
  '061JT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/1qn4p/3p2p1/3Pp3/1P2PpQ1/8/1B3PPP/6K1 b - - 1 36',
  'Qxb4',
  'b7b4',
  TRUE,
  'bishop',
  'b2',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1069,
  '061ui'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2br2k1/4Rpp1/1p1P2qp/p1bB4/2Pp1BP1/1P3Q1P/P6K/8 b - - 2 30',
  'Bxd6',
  'c5d6',
  TRUE,
  'rook',
  'e7',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1130,
  '061vt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/7p/8/R1N2bk1/2p5/2P5/PP2r1PP/2K4R w - - 1 29',
  'Rd1',
  'h1d1',
  TRUE,
  'rook',
  'd8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your other rook is under attack',
  FALSE,
  1218,
  '062ao'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r3r/pbpPqp2/6pp/1B6/3N1P2/6P1/PP1N1K2/R2Q4 w - - 1 19',
  'Nc6+',
  'd4c6',
  TRUE,
  'queen',
  'e7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1031,
  '062v8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1rk1/1p1qpp1p/p5p1/2pN1b2/2P5/1P1P2P1/P1Q2P1P/R4BK1 b - - 0 23',
  'e6',
  'e7e6',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  752,
  '063sQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qkbnr/pbp3pp/1pn2p2/3Bp3/4P3/2P2N2/PP1P2PP/RNBQK2R w KQkq - 0 8',
  'Nxe5',
  'f3e5',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1460,
  '0641F'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p2k1pp1/7p/1p5P/1P2K1P1/1r1N4/7r/4R3 b - - 3 33',
  'Rd2',
  'h2d2',
  TRUE,
  'knight',
  'd3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  930,
  '064RR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rqrbk1/p1nn4/1p2p3/5p1N/2PQ4/5B2/PP3PPP/2R2RK1 b - - 0 21',
  'Nc5',
  'd7c5',
  TRUE,
  'queen',
  'd4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1211,
  '065Qo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/1p3p2/p2Q1P1p/6p1/6P1/4q2P/r1P1RR1K/8 b - - 1 30',
  'Qc5',
  'e3c5',
  TRUE,
  'queen',
  'd6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1386,
  '065ey'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3k4/bpp3p1/7p/PB3r2/4p3/4P3/4K1PP/3R4 b - - 1 25',
  'Kc8',
  'd8c8',
  TRUE,
  'bishop',
  'b5',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  942,
  '065lz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2rk1/p2b1ppp/4pb2/q7/1p6/1QN3P1/PP2PPBP/R2R2K1 w - - 0 19',
  'Ne4',
  'c3e4',
  TRUE,
  'bishop',
  'd7',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1420,
  '066PI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5qk1/pp4p1/6Q1/6N1/1bPp4/3n4/PP4PP/R3r1K1 w - - 3 27',
  'Rxe1',
  'a1e1',
  TRUE,
  'knight',
  'd3',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1272,
  '067sz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/3q3p/bp1R2p1/5N2/4P2K/P4PQ1/6P1/8 b - - 1 39',
  'Qf7',
  'd7f7',
  TRUE,
  'knight',
  'f5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1066,
  '068DQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk2r/pb1p1pbp/2p2np1/4p3/N1B1P3/8/PPP1QPPP/R1B1K2R w KQkq - 2 10',
  'Nc5',
  'a4c5',
  TRUE,
  'bishop',
  'b7',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1228,
  '069lM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr2r1/pbpq2b1/1p1p2Np/3PpP2/1PP5/P3Q3/6PP/R3K2R b KQ - 0 21',
  'Qxf5',
  'd7f5',
  TRUE,
  'knight',
  'g6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  900,
  '069rS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/pp3p1p/3p2p1/8/3n4/P2RN2q/1P6/1B1Q2K1 b - - 0 33',
  'Qg3+',
  'h3g3',
  TRUE,
  'knight',
  'e3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1106,
  '06AH0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/1p4pp/3p2q1/p2p1pB1/1n1Pp3/2Q1PP1N/PP4PP/2KR1B1R w - - 1 16',
  'a3',
  'a2a3',
  TRUE,
  'knight',
  'b4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1171,
  '06AOq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kR2/p2b2p1/2p1p3/1p1pNp2/5n2/P7/1PP1B3/2K4R b - - 0 24',
  'Kxf8',
  'e8f8',
  TRUE,
  'bishop',
  'e2',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1581,
  '06Acy'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p4k2/1p6/4P3/1P5Q/P1n1Bq2/5P2/6K1 w - - 1 49',
  'Qf4+',
  'h4f4',
  TRUE,
  'queen',
  'f3',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  774,
  '06Amy'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/4b1pp/p1N1p3/2n5/r7/4B1PK/7P/3R1R2 b - - 1 26',
  'Rxf1',
  'f8f1',
  TRUE,
  'rook',
  'd1',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1366,
  '06Asm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/3R1p2/pq1bp2p/2p3p1/P1Q1P3/1P3P2/2P1N1P1/6K1 w - - 4 26',
  'Qd3',
  'c4d3',
  TRUE,
  'bishop',
  'd6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1390,
  '06BHM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5Q2/7p/p5b1/1p3p2/5q1k/2P5/PK4R1/8 w - - 4 55',
  'Qb4',
  'f8b4',
  TRUE,
  'queen',
  'f4',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1371,
  '06BwQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/1b1qR3/pp3kr1/2p2p1Q/2p5/1P6/P4PP1/5RK1 w - - 0 29',
  'Rxd7',
  'e7d7',
  TRUE,
  'bishop',
  'b7',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1444,
  '06CXU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/R1p3pp/2p5/4q3/4Np2/P3pP2/1PP2r2/2K3Q1 b - - 3 32',
  'Qd5',
  'e5d5',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1002,
  '06DMB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4Bk1/1ppb2p1/p2p3p/3Pp2q/2PbB2P/2N3P1/PPQ4K/5R2 b - - 0 23',
  'Rxf8',
  'a8f8',
  TRUE,
  'rook',
  'f1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1146,
  '06FPT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/1R4P1/8/3p4/2nq3P/p7/PP6/K3R3 b - - 0 37',
  'Kh7',
  'h8h7',
  TRUE,
  'rook',
  'e1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1579,
  '06IxM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/p1p1qp1p/1p4p1/4b3/2P1Q3/1P4P1/PB3P1P/2RR2K1 w - - 0 19',
  'Re1',
  'd1e1',
  TRUE,
  'bishop',
  'e5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1035,
  '06JrE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/p1p2ppp/2p5/7Q/1p6/4q3/PPP3PP/4RR1K b - - 3 16',
  'Qh6',
  'e3h6',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1449,
  '06KGs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/5ppp/1p3q2/4p3/1P2Q3/6P1/4bP1P/2R1B1K1 b - - 1 25',
  'Bf3',
  'e2f3',
  TRUE,
  'queen',
  'e4',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  891,
  '06L3g'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn4k1/p5pp/2p1b2r/3B4/7q/5Q2/PP1N1R2/2R3K1 b - - 3 21',
  'Nd7',
  'b8d7',
  TRUE,
  'bishop',
  'd5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1380,
  '06LDv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/1pp3p1/p3p3/3pPp2/4b1Q1/PP2b1PP/1BP4K/R4R2 w - f6 0 22',
  'Qe2',
  'g4e2',
  TRUE,
  'bishop',
  'e3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1279,
  '06LcK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6r1/8/R7/p7/7k/5R2/r4P1K/8 b - - 3 48',
  'Kg4',
  'h4g4',
  TRUE,
  'rook',
  'f3',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  995,
  '06Lxf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5q1/p1p2k2/1p2p1n1/2p2p1R/5pn1/P1Q5/6P1/3R2K1 b - - 5 30',
  'Qg7',
  'g8g7',
  TRUE,
  'queen',
  'c3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1369,
  '06Mbm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r6r/1p1nk2b/p1p2p2/7q/3PP1p1/1P6/P1Q1NPPB/R4RK1 w - - 2 23',
  'Ng3',
  'e2g3',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1486,
  '06NK7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r1r1k1/1b3p1p/pq4p1/8/Q1BR4/P6P/1P3PP1/1R4K1 b - - 0 25',
  'Qxd4',
  'b6d4',
  TRUE,
  'bishop',
  'c4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  896,
  '06NbQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p7/1p6/5p1R/6r1/3R2Pn/PP2k1K1/8 w - - 0 45',
  'Rc3',
  'd3c3',
  TRUE,
  'knight',
  'h3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1117,
  '06Nis'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/2p3pp/1p1rP3/p3R3/7q/P1Q5/1P3PPP/4R1K1 w - - 0 26',
  'e7',
  'e6e7',
  TRUE,
  'rook',
  'f8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your other rook is under attack',
  FALSE,
  1183,
  '06P12'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bqk1nr/ppp2p1p/6p1/3pb3/8/2N1PP2/PPP3PP/R2QKBNR w KQkq - 0 8',
  'Qxd5',
  'd1d5',
  TRUE,
  'bishop',
  'e5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1044,
  '06Qtv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k1r/p7/5p1p/1p2q2B/2p1b1R1/2P3P1/PP3P2/2KR4 b - - 3 36',
  'Rh7',
  'h8h7',
  TRUE,
  'bishop',
  'h5',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1223,
  '06RRt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/1p1Kp1kP/p7/P2P1n2/1P3p2/8/4B3 w - - 2 57',
  'Ke5',
  'd6e5',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  959,
  '06RfP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1r2/ppp1npkp/3p2p1/3Np1Q1/4B1bP/1P1P1NP1/P1P1PP2/4K2R b K - 3 14',
  'Bxf3',
  'g4f3',
  TRUE,
  'rook',
  'h1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1471,
  '06RsB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p3B2p/k7/8/1R2n3/PNP5/KP5r/8 w - - 2 39',
  'Bd8',
  'e7d8',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  925,
  '06SzP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1br2r2/p3R1kp/1p6/2p2q2/2Q5/8/PP3PPP/R5K1 b - - 1 23',
  'Rf7',
  'f8f7',
  TRUE,
  'rook',
  'e7',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your other rook is under attack',
  FALSE,
  1323,
  '06TYh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/1p1b2pp/pq2pr2/3p1nNQ/1P1P4/P1N5/5PPP/R3R1K1 b - - 3 20',
  'Rh6',
  'f6h6',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1556,
  '06UZW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2Qbrkp1/2p1qpp1/1p2p3/4P3/2P2N2/5RP1/6K1 b - - 3 36',
  'Be8',
  'd7e8',
  TRUE,
  'queen',
  'c7',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1114,
  '06Uu3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/pb5q/2p3pB/2Pp3B/1P1np3/P5Q1/6P1/5RK1 w - - 2 31',
  'Bxg6',
  'h5g6',
  TRUE,
  'rook',
  'e8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1155,
  '06V1F'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/5pkp/2ppbNp1/6Q1/2pqP2R/1r1P4/6PP/3R3K b - - 3 30',
  'Qxf6',
  'd4f6',
  TRUE,
  'queen',
  'g5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  964,
  '06XeN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/p5p1/2p1qn1p/4p3/4N3/P2R3P/1PP1Q1P1/7K w - - 1 25',
  'Rd6',
  'd3d6',
  TRUE,
  'queen',
  'e6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1519,
  '06YiM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/ppp2pbp/6p1/3pn3/8/1P2PN1P/P1P2PP1/R1BQ1RK1 w - - 0 12',
  'Bb2',
  'c1b2',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1001,
  '06YjZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4PR2/5Rp1/6k1/1pK3Pp/1Pn5/P7/4r3 w - - 5 59',
  'Kxb4',
  'c4b4',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1458,
  '06YqJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rQ2k2r/3qppbp/2bp1np1/2p3N1/5B2/2P1P3/P4PPP/1R2KB1R b Kkq - 5 17',
  'Rxb8',
  'a8b8',
  TRUE,
  'rook',
  'b1',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  954,
  '06Z0u'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/5pp1/7p/3B4/7P/1P3R1K/6P1/3n4 w - - 9 42',
  'Rd3',
  'f3d3',
  TRUE,
  'knight',
  'd1',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  734,
  '06Zbn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1rk/1pnq3p/p1pRNp2/5P2/7R/5Q1P/PPP3P1/6K1 b - - 0 29',
  'Qxd6',
  'd7d6',
  TRUE,
  'knight',
  'e6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1270,
  '06Zc5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1Q4k1/3bR3/1np4r/pp1p2p1/8/PB3P1P/2P3PK/2q5 b - - 1 33',
  'Nc8',
  'b6c8',
  TRUE,
  'rook',
  'e7',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1542,
  '06aNt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4k3/ppR5/5P2/5bP1/2n5/2B5/3pK2P/8 w - - 1 41',
  'h4',
  'h2h4',
  TRUE,
  'knight',
  'c4',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1308,
  '06au0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/4kp2/8/8/p1ppq2P/P5PK/1P3Q2/8 b - - 1 44',
  'Qe3',
  'e4e3',
  TRUE,
  'queen',
  'f2',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1302,
  '06c7a'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1bk2r/pp3ppp/3p4/2q1p3/1N2P3/3Q1N2/PPP2PPP/2KR3R w kq - 6 14',
  'Qxd6',
  'd3d6',
  TRUE,
  'queen',
  'c5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1575,
  '06cLs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3Q4/p4pp1/1p2p1qk/8/5nP1/5N2/P4P1K/8 b - - 10 40',
  'Qxg4',
  'g6g4',
  TRUE,
  'knight',
  'f3',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1224,
  '06cZu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1q1rk1/pb3ppp/1N2p3/8/3P4/3B1N2/PP1b1PPP/R2Q1RK1 b - - 0 12',
  'Bxf3',
  'b7f3',
  TRUE,
  'knight',
  'b6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1214,
  '06cqX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk1nr/pp3ppp/2nbb3/3p4/3B4/2N2P2/PPP1Q1PP/2KR1BNR w kq - 3 10',
  'Bxg7',
  'd4g7',
  TRUE,
  'rook',
  'h8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1397,
  '06dKN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k5/1p6/8/p4p1R/3p3P/3n4/PP1Kp1P1/8 w - - 2 37',
  'Kxe2',
  'd2e2',
  TRUE,
  'knight',
  'd3',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  824,
  '06doQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/pp4kp/3q2p1/2pNp3/2Pn2P1/3P3P/PP1Q4/5RK1 w - - 1 23',
  'Rf6',
  'f1f6',
  TRUE,
  'queen',
  'd6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1417,
  '06etj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p2Q2kp/5pp1/2p5/3b4/Pq5P/3B2P1/7K b - - 1 33',
  'Qf7',
  'b3f7',
  TRUE,
  'queen',
  'd7',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  928,
  '06fD0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6rk/pp4pp/5Q2/1P6/8/4PPPK/PB3q2/2R5 b - - 1 30',
  'gxf6',
  'g7f6',
  TRUE,
  'bishop',
  'b2',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1058,
  '06fqR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rrk1/p2qb2p/2p3p1/5b2/3p4/5N2/PP1NQPPP/R4RK1 b - - 9 19',
  'Bb4',
  'e7b4',
  TRUE,
  'queen',
  'e2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1052,
  '06gEZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5b1k/7p/bp3pp1/4p3/4P3/2PP1BP1/7P/1R4K1 w - - 0 39',
  'Rxb6',
  'b1b6',
  TRUE,
  'bishop',
  'a6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  839,
  '06guq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1qbr1/ppp1pNk1/1n1pP1pp/4Q3/7P/1P6/PBPP1PP1/RN2K2R b KQ - 0 14',
  'dxe5',
  'd6e5',
  TRUE,
  'knight',
  'f7',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1316,
  '06gwJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/pp3Q1p/2pkp3/3n4/6nB/5NP1/PP2qPKP/3R4 w - - 1 27',
  'Rd2',
  'd1d2',
  TRUE,
  'queen',
  'e2',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1306,
  '06iIw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/6p1/P6p/1k2pp2/8/3K1P1P/6P1/R7 b - - 2 52',
  'Rxa6',
  'a8a6',
  TRUE,
  'rook',
  'a1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1150,
  '06ilc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk2r/p1p3pp/2pbbp2/8/4p3/7P/PPP2PPN/RNBQR1K1 w kq - 0 13',
  'Rxe4',
  'e1e4',
  TRUE,
  'bishop',
  'e6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1199,
  '06is8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5Q2/Rbk3p1/1p1p2qp/2p1p3/4P2b/1P1PB3/1PPK3P/8 w - - 2 25',
  'Qa8',
  'f8a8',
  TRUE,
  'bishop',
  'b7',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your other bishop is under attack',
  FALSE,
  1424,
  '06jka'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/1p3pp1/3r3p/8/1P2nPB1/7P/P1rpR1PK/3R4 b - - 2 39',
  'Nc3',
  'e4c3',
  TRUE,
  'rook',
  'd1',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your other rook is under attack',
  FALSE,
  1183,
  '06kZ4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/4bppp/p2ppq2/1p6/4PP2/P2BB2P/1PPQN1P1/R6K b - - 5 19',
  'Qxb2',
  'f6b2',
  TRUE,
  'rook',
  'a1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1296,
  '06loL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1nqk1/pp1p1p1p/6p1/3Np3/3nP3/1B3P2/PPPQ2PP/2KR3R w - - 4 17',
  'Qc3',
  'd2c3',
  TRUE,
  'knight',
  'd4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  923,
  '06nNG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/7p/p4p2/3p3q/2n5/4P1P1/4KQ2/1R6 w - - 3 44',
  'Qf3',
  'f2f3',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1590,
  '06o6D'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1nkr2n1/1pp4p/3PB1b1/8/8/7p/P1P2QPP/qN4KR b - - 1 23',
  'Rd7',
  'd8d7',
  TRUE,
  'knight',
  'b1',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  885,
  '06oy2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/1pp1kp1p/rbq1p1p1/PN1p4/Q2P4/4P1P1/2P2PP1/R4RK1 b - - 6 20',
  'Rxa5',
  'a6a5',
  TRUE,
  'knight',
  'b5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1134,
  '06sCu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/7p/5qp1/3Q4/P2Pp3/8/1r3PPP/R4RK1 w - - 1 28',
  'Ra2',
  'a1a2',
  TRUE,
  'rook',
  'b2',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your other rook is under attack',
  FALSE,
  1315,
  '06sDc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/1p4pp/p3p3/8/3p1nP1/8/PPr4P/1K1RQ3 w - - 0 29',
  'Rxd4',
  'd1d4',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1073,
  '06scF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p2b3p/5k2/2P1R1p1/8/8/P5K1/8 w - - 3 33',
  'Rd5',
  'e5d5',
  TRUE,
  'bishop',
  'd7',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  970,
  '06skK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r1k1/4bppp/p1n5/3qNn2/2pP1P2/P1P3PP/B7/R1BQK1R1 b Q - 2 18',
  'f6',
  'f7f6',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1387,
  '06tEF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rkb1r/pQ1n1ppp/4pn2/1N5q/8/3P4/PPP2PPP/R1B2RK1 b k - 1 15',
  'Qd5',
  'h5d5',
  TRUE,
  'queen',
  'b7',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1173,
  '06tkk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'R7/5pbk/4p2p/3pP1p1/4R3/3B2P1/1r3P1P/6K1 b - - 0 33',
  'dxe4',
  'd5e4',
  TRUE,
  'bishop',
  'd3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1503,
  '06udd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/5p1p/5k2/4p1bP/6K1/2N2P2/8 b - - 2 52',
  'Bd1',
  'g4d1',
  TRUE,
  'knight',
  'c2',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  927,
  '06uwS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn2k1nr/1pp2p1p/p2pb1q1/7Q/2BPPp2/2N5/PPP3P1/R1B2K1R w kq - 1 12',
  'Qxg6',
  'h5g6',
  TRUE,
  'bishop',
  'e6',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1592,
  '06vF7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qkb1r/pp3ppp/2n5/1Bp5/8/5b2/PPP2PPP/R1BQK2R w KQkq - 0 10',
  'Qxf3',
  'd1f3',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1364,
  '06vTw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r1nrk1/q4p2/1n2pP2/p2p2pQ/1p1P4/1P1R2P1/P4P1P/4R1K1 b - - 2 28',
  'Nxf6',
  'e8f6',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1038,
  '06wTe'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1nrk/pp3p1p/2p1bPpQ/2q5/5R1R/2B4P/P1B3P1/7K b - - 11 34',
  'Qxc3',
  'c5c3',
  TRUE,
  'bishop',
  'c2',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1452,
  '06x5y'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/3q1ppp/p2p4/1p1Q4/8/P7/1P3PPP/2RR2K1 w - - 3 24',
  'Qxd6',
  'd5d6',
  TRUE,
  'queen',
  'd7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1134,
  '06x7s'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/5ppp/3R2n1/1QB5/pP6/P3PPP1/4K1q1/8 w - - 5 36',
  'Kd3',
  'e2d3',
  TRUE,
  'rook',
  'e8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1497,
  '06xVT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/k4R2/p1r5/2N2pP1/4pP2/4K3/1r6/8 b - - 3 44',
  'Kb6',
  'a7b6',
  TRUE,
  'knight',
  'c5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1368,
  '06xt9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1k3r/ppp3pp/4Q3/4N3/3qn1PP/2b5/PP6/R1B1KB1R w KQ - 0 15',
  'bxc3',
  'b2c3',
  TRUE,
  'queen',
  'd4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1524,
  '06yFN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/1p2bppp/p1bp1n2/3Np3/P1P1P3/1q1Q2P1/1B3PBP/R2R2K1 b - - 1 17',
  'Qxd3',
  'b3d3',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1508,
  '06yUK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/1r3p2/6p1/q4p2/P1BQ4/1P5R/1KP5/8 w - - 4 45',
  'Qd8+',
  'd4d8',
  TRUE,
  'queen',
  'a5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1062,
  '06yZ3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6p1/R4p1k/4p2p/2r1K2P/3N1PP1/8/8 w - - 2 49',
  'Kd5',
  'e4d5',
  TRUE,
  'rook',
  'c4',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1149,
  '06ybl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/pp1n1pp1/2p1pn1p/2b2q2/2B2B2/2N2Q1P/PPP4P/R4R1K b - - 6 17',
  'g5',
  'g7g5',
  TRUE,
  'bishop',
  'f4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1350,
  '06yrm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/p2pbpp1/2p4B/2q1P3/8/2nB2Q1/PPP3PP/2KR3R b - - 0 15',
  'Nxa2+',
  'c3a2',
  TRUE,
  'bishop',
  'h6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1254,
  '06zIZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qkbnr/1pp3pp/p1n5/3pp3/5B2/1QP1PP2/PP3P1P/RN2KB1R w KQkq - 0 9',
  'Qxb7',
  'b3b7',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1550,
  '071ju'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/pb1qb1p1/4p1QB/5r2/Pn1pN3/3B4/5PPP/R4RK1 b - - 0 22',
  'Bf6',
  'e7f6',
  TRUE,
  'bishop',
  'd3',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1559,
  '07400'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1r1k/1b2npR1/p3pq2/1p1p2Rp/4P3/8/PPPQB2P/7K b - - 3 27',
  'Ng6',
  'e7g6',
  TRUE,
  'rook',
  'g7',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1173,
  '074BS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2R5/2p1rpk1/1p1p1qp1/4n2p/1PPQ1P2/4P2P/4B1P1/6K1 b - - 0 37',
  'Nc6',
  'e5c6',
  TRUE,
  'queen',
  'd4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1217,
  '0769v'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1r1k/ppb3pp/2p5/5p2/2Q2P2/1PP1q1P1/PB3RKP/1R6 w - - 0 23',
  'Re2',
  'f2e2',
  TRUE,
  'queen',
  'e3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1183,
  '076AS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/7b/4pp1Q/p7/Pq1p4/1PR4P/1B3PP1/6K1 w - - 0 37',
  'Rc7',
  'c3c7',
  TRUE,
  'bishop',
  'h7',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1196,
  '076gW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/2p3pp/2Q1pq2/p7/3rP3/8/PP1R1PPP/3R2K1 w - - 0 26',
  'e5',
  'e4e5',
  TRUE,
  'rook',
  'd4',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your other rook is under attack',
  FALSE,
  1404,
  '0778a'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/pb2kr2/1p2pNnb/3pPr1p/2pP1P1P/2P2RP1/PP1N4/K5R1 b - - 8 28',
  'Nf8',
  'g6f8',
  TRUE,
  'knight',
  'f6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your other knight is under attack',
  FALSE,
  1045,
  '078nJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/1b5p/p3pnPQ/1p3q2/6R1/5P2/PPr3P1/R5K1 b - - 0 27',
  'Nxg4',
  'f6g4',
  TRUE,
  'queen',
  'h6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1544,
  '079JT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2R2rk1/pp2pp1p/1b4p1/8/4P3/2Q5/qP4PP/5R1K b - - 1 23',
  'Qe6',
  'a2e6',
  TRUE,
  'rook',
  'c8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your other rook is under attack',
  FALSE,
  1223,
  '079Wb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr1r2/ppp2Rp1/7p/2bBp3/4P3/3P4/PPnB2PP/1R3K2 b - - 5 17',
  'Rxd5',
  'd8d5',
  TRUE,
  'rook',
  'f7',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your other rook is under attack',
  FALSE,
  1123,
  '07AFw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/1p4R1/ppnp3p/4p3/P7/3P3q/1PP1Br1N/R2Q3K b - - 0 21',
  'Kxg7',
  'g8g7',
  TRUE,
  'knight',
  'h2',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  869,
  '07BNc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rnb1qrnk/ppp2pbp/3pp1p1/1N4B1/2PP4/4PN2/PPQ1BPPP/R4RK1 b - - 8 10',
  'a6',
  'a7a6',
  TRUE,
  'knight',
  'b5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1028,
  '07EIF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/6p1/1Rr2p1p/p1b1pP2/P5PP/4B3/1P6/1K6 b - - 0 34',
  'Rxb6',
  'c6b6',
  TRUE,
  'bishop',
  'e3',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  613,
  '07Fyj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k2N3/p4r2/1p3p2/3R1P1p/7P/1P5b/1K6/8 b - - 2 50',
  'Rf8',
  'f7f8',
  TRUE,
  'knight',
  'e8',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1006,
  '07GSL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/4R1p1/1p2N3/3p3p/4b3/P6P/6P1/6K1 b - - 3 30',
  'Rf7',
  'f8f7',
  TRUE,
  'rook',
  'e7',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1077,
  '07HZJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1rk1/pppb1pb1/6pp/2qNp3/3nP3/P1PP2P1/1P4BP/R1BQ1RK1 b - - 0 18',
  'Nb3+',
  'd4b3',
  TRUE,
  'rook',
  'a1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1521,
  '07Jg5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/1pp2pp1/p1n2brp/8/3P4/PQ2BNPq/1P3P2/2R1R1K1 w - - 1 23',
  'Qxb7',
  'b3b7',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1130,
  '07Jrr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4b1r/1p1knppp/p3p3/3pP3/1q6/1N6/PP1BQPPP/R4RK1 b - - 5 14',
  'Qe4',
  'b4e4',
  TRUE,
  'queen',
  'e2',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  956,
  '07KAk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k5r/ppp3p1/3bQ3/3pB2r/3P4/2P2RP1/P1P1q1B1/R5K1 w - - 0 22',
  'Raf1',
  'a1f1',
  TRUE,
  'bishop',
  'd6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1321,
  '07KFG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/4pr2/6Q1/3rP3/1p1p1p2/1P3P1P/P6K/8 b - - 0 33',
  'Rg7',
  'f7g7',
  TRUE,
  'queen',
  'g6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1554,
  '07Kpo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pp1n1ppp/2pbpn2/q2p1b2/2PP4/1P2PN2/PB2BPPP/R2QKN1R w KQ - 3 10',
  'Qd2',
  'd1d2',
  TRUE,
  'queen',
  'a5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1102,
  '07LV1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/4P1R1/1p4K1/7p/r4P2/8/8/8 b - - 0 44',
  'Rg8',
  'e8g8',
  TRUE,
  'rook',
  'g7',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1163,
  '07LpO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pb3ppp/1q6/2b5/N4n2/1B4Q1/PPP3PP/2KR3R w - - 0 19',
  'Nxb6',
  'a4b6',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1360,
  '07MYV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/p4p2/1p1q1N1p/2p1n1p1/6P1/2PP1R1P/4K1P1/8 b - - 9 36',
  'Kg7',
  'g8g7',
  TRUE,
  'knight',
  'f6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  816,
  '07OQ1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/pp3np1/2qp1p1p/2pN1R2/P3P3/1P6/2K1Q1PP/R7 b - - 0 26',
  'Re5',
  'e8e5',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1592,
  '07PDT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/pR6/4p1k1/5pp1/3p3r/1B1P1PKb/PPP5/7R w - - 0 31',
  'Bxe6',
  'b3e6',
  TRUE,
  'bishop',
  'h3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1198,
  '07Pke'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/q3nppp/1b6/3p1NP1/1pppnPQ1/7P/1PP3K1/2B2RN1 b - - 6 27',
  'Qd7',
  'a7d7',
  TRUE,
  'knight',
  'f5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1427,
  '07Q1l'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2r/ppp2pp1/2pq4/2b1n2p/4P3/3P1N1P/PPP1BPP1/R1BQ1RK1 w kq - 7 11',
  'Bf4',
  'c1f4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1055,
  '07Q5H'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/1p1K4/pB1R4/P7/8/1k6/3r4 w - - 13 78',
  'Kd7',
  'd6d7',
  TRUE,
  'rook',
  'd1',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1450,
  '07QKu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2k1r/pQp2ppp/3q4/3P4/4R1b1/3P2P1/PPP2b1P/2K2B1R b - - 2 18',
  'Bf3',
  'g4f3',
  TRUE,
  'rook',
  'h1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  825,
  '07Sk0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2r/p1pp1pp1/1p5p/2b1P3/4QB2/2N3P1/PPP5/R3KBq1 w Qkq - 0 13',
  'Qxa8',
  'e4a8',
  TRUE,
  'bishop',
  'c8',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1104,
  '07UYW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2k3r/ppp3p1/3b1p2/3qnNP1/3pR3/3P4/PP3PQ1/R1B3K1 b - - 9 25',
  'Nxd3',
  'e5d3',
  TRUE,
  'knight',
  'f5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1261,
  '07WGq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/8/p6R/1p5n/2p1N2k/2P5/PP6/1K6 b - - 1 39',
  'Re8',
  'a8e8',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1419,
  '07WfH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1P6/3b2p1/N1k2p1p/P1p1pP1P/2K3P1/8/8 b - - 2 67',
  'Kb6',
  'c5b6',
  TRUE,
  'knight',
  'a5',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  755,
  '07YCD'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/p1p4p/3p2p1/3q1n2/1P2Np2/P6P/1Q3PP1/R5K1 b - - 2 28',
  'Kg8',
  'h8g8',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  832,
  '07Yw9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5p1p/3p4/4qp2/1Q3B2/7P/6PK/r7 b - - 1 34',
  'Qc5',
  'e5c5',
  TRUE,
  'queen',
  'b4',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1508,
  '07aKu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/pb3ppp/1q1p4/8/N7/PP1r1P1n/3Q2PP/1R3R1K w - - 10 28',
  'Qxd3',
  'd2d3',
  TRUE,
  'knight',
  'h3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1525,
  '07bg6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bq1rk1/p4pp1/p4b1p/2Pp4/8/2N1PN2/PP3PPP/R2QK2R w KQ - 0 12',
  'Qxd5',
  'd1d5',
  TRUE,
  'rook',
  'a8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1012,
  '07bvQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4k3/R2b2b1/3p4/1P1Pp1p1/4PpP1/n1K2P2/P3r3/2N5 w - - 0 37',
  'Nxe2',
  'c1e2',
  TRUE,
  'knight',
  'a3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  961,
  '07cgD'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r1k/1p1qb3/2n3bp/p2pp1pN/P4pP1/1B1P3P/1PP1QPKN/R4R2 b - - 2 24',
  'Nd4',
  'c6d4',
  TRUE,
  'queen',
  'e2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1056,
  '07dH8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2r2k1/pb3p1p/1p1bpnBB/3qN3/3P4/6R1/PP3PPP/R2Q2K1 b - - 0 18',
  'Bxe5',
  'd6e5',
  TRUE,
  'bishop',
  'g6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1409,
  '07dHS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn3rk1/pp2bppp/5n2/3pNqB1/2p5/2NP4/PPP2PPP/R2QR1K1 w - - 8 13',
  'Nxd5',
  'c3d5',
  TRUE,
  'bishop',
  'e7',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1241,
  '07dUm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/5p2/2nB3p/pq1P2p1/8/1Bb2P1P/3R1P2/3Q2K1 w - - 1 37',
  'Rd3',
  'd2d3',
  TRUE,
  'bishop',
  'c3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1417,
  '07eCG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/3q3p/p5pb/1ppNRp2/1P1n4/P2Q1PB1/6PP/1R5K b - - 2 27',
  'Rxe5',
  'e8e5',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  936,
  '07fIh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rk2/p1p2pQ1/2p5/2p5/3qP3/3PN3/P4RP1/5RK1 b - - 0 27',
  'Kxg7',
  'f8g7',
  TRUE,
  'knight',
  'e3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1424,
  '07fNP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr2r1/1pp5/q2p1n2/4p3/4P2R/P1N5/1PP4Q/2KR4 w - - 3 26',
  'Rh6',
  'h4h6',
  TRUE,
  'knight',
  'f6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1148,
  '07gPV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rr1k1/p3qppp/5n2/b1p3B1/8/2PP1Q2/PP1N1PPP/R4K1R w - - 3 17',
  'Ne4',
  'd2e4',
  TRUE,
  'knight',
  'f6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1460,
  '07gkD'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5Bk1/ppp3b1/5qpp/3pN3/P2P1nQn/1PP5/4rP1P/R4RK1 b - - 0 32',
  'Kxf8',
  'g8f8',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1255,
  '07iR1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2r/ppppnpp1/2n4p/1B2p1q1/3NP3/3PPQ2/PPP3PP/RN3RK1 b kq - 4 9',
  'exd4',
  'e5d4',
  TRUE,
  'bishop',
  'b5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1095,
  '07jeO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/pbpn1p2/1p3q1p/4pN2/2P3Q1/PB6/2Pn1PPP/R4RK1 b - - 7 20',
  'Qg5',
  'f6g5',
  TRUE,
  'queen',
  'g4',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1160,
  '07jgg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rnrk/pp3p1p/2pq1PpQ/3p2P1/3P1R2/2N4P/PPP5/3R2K1 b - - 3 27',
  'Ne6',
  'f8e6',
  TRUE,
  'rook',
  'f4',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1411,
  '07lMF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/1brP4/p4k1p/1p1Bbp2/4p3/P1N5/1PP3PP/2RR3K b - - 4 35',
  'Bxd5',
  'b7d5',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  976,
  '07lwY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2NB1/pb2k3/1p6/3pN3/2PP4/8/PPK5/8 b - - 0 31',
  'Rxf8',
  'c8f8',
  TRUE,
  'bishop',
  'g8',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  824,
  '07mLm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5bk1/3N1p2/4p3/r3P1pp/2R5/6P1/5P1P/6K1 b - - 2 36',
  'Rd5',
  'a5d5',
  TRUE,
  'knight',
  'd7',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  892,
  '07nGX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rbk1/pp5p/6p1/7n/4P3/2N2N1P/PPq3P1/4R1QK w - - 0 29',
  'Re2',
  'e1e2',
  TRUE,
  'queen',
  'c2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1108,
  '07nND'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4Q3/1pqr2kp/p7/8/7P/6N1/PP4PK/8 b - - 0 33',
  'Re7',
  'd7e7',
  TRUE,
  'queen',
  'e8',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1053,
  '07nap'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5Q2/1pr4p/p5pk/4q3/8/1B4P1/P4P1P/6K1 b - - 4 29',
  'Qg7',
  'e5g7',
  TRUE,
  'queen',
  'f8',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1376,
  '07o6i'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2k3r/ppq1b1Q1/2p5/4N2p/3P4/4Pn1P/5PP1/2R1KB1R w K - 1 20',
  'Nxf3',
  'e5f3',
  TRUE,
  'rook',
  'h8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1300,
  '07ob5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3R4/pp3Npk/7p/n7/8/4PN1P/PP3nPK/2r5 w - - 0 24',
  'Rd2',
  'd8d2',
  TRUE,
  'knight',
  'f2',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your other knight is under attack',
  FALSE,
  964,
  '07qkL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'R7/4pQb1/3p2nk/1ppP1Bqp/5rP1/1PP5/6P1/6K1 b - - 3 36',
  'Ne5',
  'g6e5',
  TRUE,
  'queen',
  'f7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1374,
  '07qu3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/5ppp/p1R1p3/1P2k3/1P5P/5nP1/3p1K2/8 w - - 0 39',
  'Ke2',
  'f2e2',
  TRUE,
  'knight',
  'f3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1005,
  '07rmq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5pp1/7p/4B1n1/2Q1P3/3P3P/5qPK/8 w - - 1 35',
  'Bg3',
  'e5g3',
  TRUE,
  'queen',
  'f2',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1011,
  '07sX1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/pp2R3/2pR4/5qpk/2P3n1/P6K/1P2Q3/8 w - - 6 40',
  'Re4',
  'e7e4',
  TRUE,
  'knight',
  'g4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1384,
  '07tBC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/1pp3p1/p2pP1nq/1P3p2/P1P1p3/2B1r2P/3Q2BK/1R3R2 w - - 2 29',
  'Bd4',
  'c3d4',
  TRUE,
  'rook',
  'e3',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1295,
  '07uZC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3q2r/pp1bn1p1/1bn1N1k1/3pP3/3P1pQP/B1P5/P4PP1/RN2K2R b KQ - 0 16',
  'Kf7',
  'g6f7',
  TRUE,
  'knight',
  'e6',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1284,
  '07xqL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1q1rk1/pp6/3pPbn1/2p2ppR/2P5/2NB1P2/PP4P1/R1BQK3 w Q - 2 16',
  'Bxf5',
  'd3f5',
  TRUE,
  'knight',
  'g6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1202,
  '07yTN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/ppp2pp1/7p/2p1n2q/2B2Q2/2PPB3/PP4P1/R4RK1 w - - 0 20',
  'Qh2',
  'f4h2',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1354,
  '080Bq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bq1rk1/2p1bpp1/p1N4p/1p6/4P3/1P4Pn/1PP2PKP/R1BQR3 b - - 2 16',
  'Qxd1',
  'd8d1',
  TRUE,
  'rook',
  'e1',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1381,
  '080Tz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/5ppp/p2q4/1p1pnb2/6n1/2P3N1/PPN2PPP/R2Q1RK1 w - - 0 19',
  'Nxf5',
  'g3f5',
  TRUE,
  'queen',
  'd6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1188,
  '0820r'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1bk1/4qpp1/3p3p/1QpP4/4nBP1/1PN4P/2P2P2/R5K1 w - - 5 27',
  'Re1',
  'a1e1',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1192,
  '082TZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/1b1q1p2/p3p1pp/4P3/3r1P2/1R4PP/4BP2/Q5K1 b - - 0 29',
  'Qd5',
  'd7d5',
  TRUE,
  'rook',
  'b3',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1296,
  '082WX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/6R1/5p2/7p/r6P/5KPk/8 b - - 4 41',
  'Rg3',
  'a3g3',
  TRUE,
  'rook',
  'g6',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1586,
  '082mi'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1rb2rk1/2p1qp2/p1n1p2p/6P1/3P4/3BPNP1/1Q4P1/2KR3R w - - 1 20',
  'Qc2',
  'b2c2',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1381,
  '083Ij'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/5p1p/5q2/2p5/1b2RNP1/8/1PB2PKP/7R b - - 4 27',
  'Rd2',
  'd8d2',
  TRUE,
  'bishop',
  'c2',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1010,
  '083N7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1p4pp/p1n5/2P1P3/1B2Q3/P7/1q4PP/R5K1 w - - 3 30',
  'Rb1',
  'a1b1',
  TRUE,
  'queen',
  'b2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1402,
  '0840n'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/5p1p/6p1/8/2p1k3/2KnP3/6PP/3R4 w - - 2 33',
  'Kxc4',
  'c3c4',
  TRUE,
  'knight',
  'd3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1060,
  '08469'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r4k/1p3p1p/p1n1p1pq/3pP1N1/1b1P2Q1/1P6/P4PPP/3R2K1 b - - 13 30',
  'Be7',
  'b4e7',
  TRUE,
  'knight',
  'g5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  761,
  '084ID'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/p5p1/1n6/2Q5/2Pp2qp/3P1NN1/P5K1/8 w - - 0 41',
  'Qxd4',
  'c5d4',
  TRUE,
  'queen',
  'g4',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1095,
  '084gV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/3b1Rpp/1p3n2/3pN2B/p2K3P/P1P5/1P6/8 b - - 3 35',
  'Be6',
  'd7e6',
  TRUE,
  'bishop',
  'h5',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1523,
  '085QZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/kp3p2/p2Bp1p1/P2rP2p/b1rP4/7P/3R1PPK/1R6 b - - 17 37',
  'Rcxd4',
  'c4d4',
  TRUE,
  'rook',
  'd2',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your other rook is under attack',
  FALSE,
  1381,
  '085yj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/k1qp4/B4p2/1Q6/4P3/2N3P1/PP5r/1K1R4 w - - 3 31',
  'Nd5',
  'c3d5',
  TRUE,
  'queen',
  'c7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1022,
  '086IV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/1pp1qpp1/p2p1n1p/2b5/2PN4/4B1P1/PP1QPPKP/R4R2 w - - 2 15',
  'Nf5',
  'd4f5',
  TRUE,
  'queen',
  'e7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1300,
  '087CE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/p3kp2/PbP2n1R/1P3P1p/7K/8/8 w - - 2 49',
  'Kg4',
  'h3g4',
  TRUE,
  'knight',
  'f5',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1139,
  '087Yo'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/3nnppp/p1p1p3/2P1Pb2/1q3B2/2N4P/1P1QBPP1/3RR1K1 b - - 0 18',
  'Nd5',
  'e7d5',
  TRUE,
  'bishop',
  'f4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1519,
  '0884W'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3b4/p4pk1/1p1N2p1/1P5p/8/7P/P4PP1/6K1 b - - 0 32',
  'Bc7',
  'd8c7',
  TRUE,
  'knight',
  'd6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  811,
  '088Ur'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/B2k2pp/2p2b2/8/2N1p3/5b2/1PR2P1P/6K1 b - - 3 25',
  'Ra8',
  'h8a8',
  TRUE,
  'bishop',
  'a7',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  992,
  '0892s'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rnb1kb1r/ppp2ppp/5q2/3pN3/2B1n3/8/PPPPQPPP/RNB1K2R w KQkq - 1 6',
  'Nxf7',
  'e5f7',
  TRUE,
  'rook',
  'h8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1499,
  '089BI'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/1p2bNpp/pq3R2/3Q4/8/P2P4/1PP3PP/R1B4K b - - 0 18',
  'Bxf6',
  'e7f6',
  TRUE,
  'knight',
  'f7',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1338,
  '08Aqq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6rk/1pb2p1Q/p3nPp1/4q3/4B3/3R4/PP4PP/5R1K b - - 0 26',
  'Kxh7',
  'h8h7',
  TRUE,
  'bishop',
  'e4',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  984,
  '08B5W'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r3/p4kp1/2Npb2p/3n4/1pN2p2/7P/PbP2PP1/3R2K1 b - - 2 27',
  'Rc8',
  'e8c8',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your other knight is under attack',
  FALSE,
  1147,
  '08Bs1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kb1r/ppqb1ppp/4pn2/3Pn3/8/1QN2N2/PPP1BPPP/R1B1K2R w KQkq - 3 10',
  'Bf4',
  'c1f4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1327,
  '08DYu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7r/4b1k1/4B3/1P2Ppp1/p4P2/4q3/P5KP/3R1Q2 w - - 2 45',
  'Qf3',
  'f1f3',
  TRUE,
  'queen',
  'e3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1303,
  '08E4k'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3k2r1/3rp2q/p7/3p1p1p/1P1P4/N6Q/P2n1P1P/2R3RK w - - 2 30',
  'Qxh5',
  'h3h5',
  TRUE,
  'queen',
  'h7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1356,
  '08EmX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'Qn6/p5b1/3pp1k1/7p/3PN3/4B3/PPPNK1p1/q7 w - - 0 29',
  'Nf3',
  'd2f3',
  TRUE,
  'knight',
  'b8',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1344,
  '08FPd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5Q2/p7/2p5/3P3p/4p1k1/PP4b1/4r1K1/8 w - - 1 45',
  'Kf1',
  'g2f1',
  TRUE,
  'rook',
  'e2',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1157,
  '08GdT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r3rk1/p1p1nppp/5q2/4n3/1bPp4/5NP1/PP2PPBP/R1BQ1RK1 w - - 7 13',
  'Qxd4',
  'd1d4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  917,
  '08HRb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4Rb2/5pkp/1B4p1/1N4n1/1PR5/5nPP/4KP2/r7 w - - 7 33',
  'Nd4',
  'b5d4',
  TRUE,
  'knight',
  'f3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1541,
  '08HaP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/1b4p1/4p2p/ppb1P3/2p3rP/P1Pp1N1K/1P3PB1/3R1R2 b - - 4 31',
  'Bxf3',
  'b7f3',
  TRUE,
  'bishop',
  'g2',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  769,
  '08HhT'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/pp3p1p/5q2/2p4Q/2Pb1R2/3P2P1/PP3P1P/R5K1 b - - 0 19',
  'Qg6',
  'f6g6',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1301,
  '08JhJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/1pk2p2/2p4R/4bBB1/8/P7/1PP2Pb1/2K5 w - - 2 28',
  'Bf6',
  'g5f6',
  TRUE,
  'bishop',
  'e5',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1045,
  '08Jnq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3qr1k1/1r1b1ppp/p7/2pP4/4RB2/1P1Q1N2/P1N2PPP/2b3K1 b - - 0 21',
  'Bf5',
  'd7f5',
  TRUE,
  'rook',
  'e4',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  910,
  '08K4n'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'R1b1n1k1/6pp/2prp3/8/8/2rB3P/5PP1/3R2K1 b - - 1 30',
  'Rd8',
  'd6d8',
  TRUE,
  'bishop',
  'd3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1013,
  '08KuK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4b3/1pb3p1/p1p1p2p/2PpP1k1/PP1Pp3/4P3/4B1PP/4B1K1 b - - 5 25',
  'Bh5',
  'e8h5',
  TRUE,
  'bishop',
  'e2',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1551,
  '08Lcw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/pp1q1p2/3b1p1p/2pPp3/4N3/8/PPP2PPP/R2Q1RK1 b kq - 1 14',
  'f5',
  'f6f5',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  833,
  '08NhA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r2/5p2/2p1pqpk/p1Pp2NP/1p1P1P2/1P2n2Q/P5P1/R4RK1 b - - 2 27',
  'Nxf1',
  'e3f1',
  TRUE,
  'knight',
  'g5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1348,
  '08Oyj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r1k1/2p1bppp/p7/1p6/3PN3/7P/PP3PP1/R1B1R1K1 b - - 0 16',
  'Bb4',
  'e7b4',
  TRUE,
  'rook',
  'e1',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  882,
  '08QCN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr2r1/1pp1bp1p/p1n5/3pP2q/3PnPp1/2N1B1R1/PPB1QP1P/R6K w - - 1 19',
  'Nxd5',
  'c3d5',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1315,
  '08QKN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7Q/p1k5/1p2p1b1/2p1P1b1/5r2/1NP5/PP1K4/7R w - - 0 38',
  'Qg7+',
  'h8g7',
  TRUE,
  'bishop',
  'g6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  1319,
  '08RdY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1k3r/pbqp1Q1p/1p2pp2/8/3P4/2PB4/P4PPP/2R2RK1 b - - 1 18',
  'd5',
  'd7d5',
  TRUE,
  'queen',
  'f7',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1035,
  '08SIl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/7k/1p2n1pp/p3P3/5p1P/P1QP1q2/1P3P2/3RKR2 w - - 1 29',
  'd4',
  'd3d4',
  TRUE,
  'queen',
  'f3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1552,
  '08T8X'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2brr1k1/p3bp1Q/1qp3p1/5R2/4B3/P1B5/1PP3PP/R6K b - - 0 21',
  'Kxh7',
  'g8h7',
  TRUE,
  'rook',
  'f5',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your other rook is under attack',
  FALSE,
  1420,
  '08TCO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r3k/p3RpRp/1p2bP2/8/7P/r1P5/8/6K1 b - - 8 37',
  'Rg8',
  'd8g8',
  TRUE,
  'rook',
  'g7',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  859,
  '08TGD'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'q4rk1/p5pp/np1b4/2p5/8/4Q3/PPP1NP1P/2KR2R1 w - - 0 17',
  'Nc3',
  'e2c3',
  TRUE,
  'bishop',
  'd6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1069,
  '08Tdr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/pb2b2p/1q2p3/1Pp1B1p1/P3np2/4QP1P/4B1P1/R1R3K1 w - - 0 25',
  'Qd3',
  'e3d3',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1105,
  '08UbF'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/p5p1/2p1R2p/2PpQ3/2nP4/B3PP1P/P5PK/4q3 w - - 9 34',
  'Re8+',
  'e6e8',
  TRUE,
  'rook',
  'b8',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your queen is under attack',
  FALSE,
  1184,
  '08V6a'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/1n3p2/p6p/1p1pN3/3n4/6R1/P1B2PPP/4R2K b - - 1 26',
  'Kh8',
  'g8h8',
  TRUE,
  'bishop',
  'c2',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1265,
  '08Vip'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1ppq1pp1/3p1n2/1P3bNp/1nPPp2P/4P3/5PP1/Q1B1KB1R w K - 1 16',
  'Bd2',
  'c1d2',
  TRUE,
  'knight',
  'b4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1005,
  '08WU6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2r1/7p/pq1kpQ2/1p1b4/6P1/2P2P2/PP1R3P/R6K b - - 1 29',
  'Rdf8',
  'd8f8',
  TRUE,
  'queen',
  'f6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1471,
  '08WpJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/2p3pp/p1p5/2b1N3/4b3/2P4P/PP4P1/RN1R3K b kq - 0 19',
  'Rd8',
  'a8d8',
  TRUE,
  'rook',
  'd1',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your other rook is under attack',
  FALSE,
  1233,
  '08XLs'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kb1r/pp3ppp/1q2p3/3Pn2P/8/2P5/PP6/RNBQKB1R w KQkq - 1 15',
  'Qd4',
  'd1d4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1109,
  '08YEg'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r4/pp4p1/2p5/3pP3/6PR/2P1P1B1/2QK4/5q2 w - - 4 27',
  'Qd3',
  'c2d3',
  TRUE,
  'queen',
  'f1',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1072,
  '08YMd'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2k3r/3b1p1p/6pb/3N4/p4P2/8/PPPR2PP/2K1R3 b - - 0 19',
  'Re8',
  'h8e8',
  TRUE,
  'rook',
  'e1',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your other rook is under attack',
  FALSE,
  1412,
  '08YdG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/pppq1kQp/2nb1B2/3np3/8/3P4/PPP2PPP/2K2B1R b - - 8 17',
  'Ke6',
  'f7e6',
  TRUE,
  'bishop',
  'f6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1254,
  '08b0e'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/5ppp/p2p4/n3q3/B1p1P3/2P2Q1P/Pr4P1/1R3RK1 b - - 3 22',
  'Rxa2',
  'b2a2',
  TRUE,
  'bishop',
  'a4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1175,
  '08eJf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rnb1kbnr/pp1pqp2/2p4p/6NQ/2B1Pp2/2N5/PPPP2PP/R1B1K2R b KQkq - 0 7',
  'Qxg5',
  'e7g5',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1063,
  '08ffX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/pb1R3p/1pq1B3/6p1/2p5/2P3P1/PP2pP1P/4Q1K1 b - - 3 33',
  'Kf8',
  'g8f8',
  TRUE,
  'bishop',
  'e6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1493,
  '08ipk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/6p1/7p/8/4k3/7P/1pK2PP1/1R6 w - - 10 45',
  'Rxb2',
  'b1b2',
  TRUE,
  'rook',
  'b8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1227,
  '08j5B'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r5/5P1k/p3p3/1p1n3K/4r1P1/1P6/PB3P1P/8 b - - 6 35',
  'Rc2',
  'c8c2',
  TRUE,
  'bishop',
  'b2',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1481,
  '08j9i'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5Q2/7p/2p3pk/3p1p2/8/2q4P/P1P3PK/8 b - - 14 44',
  'Qg7',
  'c3g7',
  TRUE,
  'queen',
  'f8',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1158,
  '08jly'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rnb1k1nr/pp2ppbp/1qpp2p1/8/3PP3/P1N1B2P/1PP2PP1/R2QKBNR b KQkq - 0 6',
  'Qxb2',
  'b6b2',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1452,
  '08jmb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/r5kp/1p1q1p2/4p1p1/4Q3/2RPN2P/2P2PPK/8 b - - 0 42',
  'Qd4',
  'd6d4',
  TRUE,
  'rook',
  'c3',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1178,
  '08m4y'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/p3pp1p/6p1/3Q4/4P3/5B2/P2q1RPP/2r3K1 w - - 1 23',
  'Rf1',
  'f2f1',
  TRUE,
  'queen',
  'd2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1506,
  '08mXx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1n3rk1/r4ppp/p1b1p3/8/1p2QP2/1B5q/PPP1N1P1/3R1RK1 w - - 0 21',
  'Qxc6',
  'e4c6',
  TRUE,
  'queen',
  'h3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1539,
  '08mpr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/p4pp1/1p4p1/8/Pn4P1/5P1P/1PP4R/2KRr1N1 w - - 2 24',
  'Rxe1',
  'd1e1',
  TRUE,
  'rook',
  'e8',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  944,
  '08nu2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/p4p1p/n1p3pQ/8/1Pp1N1P1/P1P2r1P/8/b1K1R3 b - - 1 26',
  'Bxc3',
  'a1c3',
  TRUE,
  'rook',
  'e1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  884,
  '08sIP'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/3nqppp/p3p3/2pN3b/1P6/P4N1P/2P2PP1/R2QR1K1 b - - 0 18',
  'Qd6',
  'e7d6',
  TRUE,
  'knight',
  'd5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1176,
  '08u5M'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1rk1/Q4ppp/4p3/8/8/3q3P/6P1/3R1R1K b - - 3 24',
  'Qe2',
  'd3e2',
  TRUE,
  'rook',
  'd1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your other rook is under attack',
  FALSE,
  1563,
  '08ubk'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'R4nk1/pp3ppp/7q/2pP4/2P1bN2/P2B2QP/1P1K2Pn/8 w - - 0 23',
  'Bxe4',
  'd3e4',
  TRUE,
  'knight',
  'h2',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your other knight is under attack',
  FALSE,
  927,
  '08v0J'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/6p1/3r3p/3pNp2/1Pr3b1/P7/6P1/R4RK1 b - - 3 33',
  'Re4',
  'c4e4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  806,
  '08wZm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/pbp3p1/1p1qprN1/7Q/1n1P3P/8/PP3PP1/R4RK1 b - - 3 21',
  'Qd5',
  'd6d5',
  TRUE,
  'queen',
  'h5',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1576,
  '08wax'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/2p2ppp/p7/n3p1q1/2P1P3/7P/1rBN1QP1/5R1K b - - 4 28',
  'Rxc2',
  'b2c2',
  TRUE,
  'knight',
  'd2',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  980,
  '08zV1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1r1k/6p1/pn2Q2p/1pppN3/8/2P3P1/PP4PP/R3R1K1 b - - 2 21',
  'Rf6',
  'f8f6',
  TRUE,
  'queen',
  'e6',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  930,
  '08zkS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k1rbr1/ppp3pp/3p4/8/3qP3/2NPB1Q1/PP4PP/n4R1K b - - 1 15',
  'Qxd3',
  'd4d3',
  TRUE,
  'rook',
  'f1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1596,
  '0902z'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/ppp2p1p/2nb1qpB/4r3/4Q3/2PB3P/PP3PP1/4RRK1 w - - 0 16',
  'Qf4',
  'e4f4',
  TRUE,
  'queen',
  'f6',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1519,
  '092BS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/ppp2p1p/qn4p1/2P5/3Pp3/B3P3/PQ3PPP/1RR3K1 b - - 0 20',
  'Nc4',
  'b6c4',
  TRUE,
  'bishop',
  'a3',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1289,
  '092Z7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/Q4pp1/2p4p/5P2/3Pb1q1/8/P3R1PP/5R1K w - - 1 30',
  'Qe7',
  'a7e7',
  TRUE,
  'bishop',
  'e4',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1485,
  '096FJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn2r3/ppp2p1k/7p/3PNq2/5P2/8/PPP1QK1P/R5R1 w - - 0 18',
  'Qd3',
  'e2d3',
  TRUE,
  'queen',
  'f5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1401,
  '096Lr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r3rk1/p4p2/2p2Q2/4p3/1q2P3/1P4B1/P1P1B1PP/7K b - - 0 26',
  'Qd2',
  'b4d2',
  TRUE,
  'bishop',
  'e2',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your other bishop is under attack',
  FALSE,
  1553,
  '096Sv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/pp2pp1p/3pn1p1/3N4/2Q5/8/PP3PPP/R2R2K1 b - - 2 18',
  'Rc8',
  'a8c8',
  TRUE,
  'queen',
  'c4',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1485,
  '096U9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/p1p2ppp/1p6/2nPQbq1/2P5/P7/1P1RB1PP/2K4R w - - 4 21',
  'h4',
  'h2h4',
  TRUE,
  'queen',
  'g5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1376,
  '096sw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4kr2/pbp2PQ1/1p6/5N2/PP6/2P5/3q2PP/5K2 b - - 0 32',
  'Rxf7',
  'f8f7',
  TRUE,
  'knight',
  'f5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1189,
  '097Z4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1r1k1/7p/p5p1/2Bp1n2/2P1p3/3B1RPq/PPQ4P/4R2K b - - 0 27',
  'exf3',
  'e4f3',
  TRUE,
  'rook',
  'e1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1480,
  '098JW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6rk/1p4qp/p4p2/3Q1B2/1P3P2/P7/5b1P/5R1K w - - 0 37',
  'Be6',
  'f5e6',
  TRUE,
  'bishop',
  'f2',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1171,
  '098id'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/p4ppp/8/3P4/P4q2/2BQr2P/1PP3P1/3R2K1 w - - 1 23',
  'Qd4',
  'd3d4',
  TRUE,
  'queen',
  'f4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1418,
  '099OA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2bq3k/4PQbp/p4np1/2p2p2/P4P2/2P1B3/6PP/1R4K1 b - - 0 28',
  'Qg8',
  'd8g8',
  TRUE,
  'queen',
  'f7',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1594,
  '09BVh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/4Qpp1/R6p/2p2B1n/2P2P2/4PRKP/P5P1/3r3q w - - 5 30',
  'Kg4',
  'g3g4',
  TRUE,
  'knight',
  'h5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1555,
  '09EXc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/5kpp/5p2/1p6/2b1N3/P3K3/1P3PPP/2R5 w - - 2 29',
  'Nd2',
  'e4d2',
  TRUE,
  'bishop',
  'c4',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1392,
  '09Gi4'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/p2b3B/5K2/kp3P2/7P/8/8 w - - 0 45',
  'Ke6',
  'f5e6',
  TRUE,
  'bishop',
  'd6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1334,
  '09H5N'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/pp3pp1/2nbpq1p/8/3PB3/P5PP/1P3P2/R2QK1NR b KQkq - 0 13',
  'Qxd4',
  'f6d4',
  TRUE,
  'bishop',
  'e4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1008,
  '09HOf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn2b1k1/pp4pp/3b1p2/3p1Q2/3P4/N1P2N2/Pq1B1PPP/R5K1 w - - 0 16',
  'Qxd5+',
  'f5d5',
  TRUE,
  'bishop',
  'd6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1084,
  '09IPx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/pp4p1/1q1b2Qp/3p4/3Pn1P1/1PP4P/3N1P2/4N1K1 w - - 1 24',
  'Nxe4',
  'd2e4',
  TRUE,
  'bishop',
  'd6',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1288,
  '09KWR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/2p1pk2/p1Pp1p2/1p1P1Np1/1P2P1P1/P1R2n2/3n3K w - - 0 52',
  'Kg2',
  'h1g2',
  TRUE,
  'knight',
  'f2',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  709,
  '09Lts'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6r1/p1p4k/3pPQ2/3P3p/8/7P/r3qPP1/R4R1K w - - 0 38',
  'Rxa2',
  'a1a2',
  TRUE,
  'queen',
  'e2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  861,
  '09MTi'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kRr3/1pp3p1/p1n4p/4Pbq1/2B1QN2/2P5/PP4P1/1K3R2 b - - 0 25',
  'Rxd8',
  'e8d8',
  TRUE,
  'queen',
  'e4',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1529,
  '09MvE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r2/2q2pbk/1pp1b1pp/p1p1p3/P1N1Pn2/1PQPBN1P/2P2PP1/R4RK1 w - - 7 17',
  'Ncxe5',
  'c4e5',
  TRUE,
  'knight',
  'f4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1162,
  '09Nmb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/p1q2rpk/2p4p/2P5/2Q2Nb1/2P5/P5PP/R4RK1 w - - 1 23',
  'Ne6',
  'f4e6',
  TRUE,
  'bishop',
  'g4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1412,
  '09PP9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rr4/1b4bk/p2q1pp1/1p5p/5R2/1P1P2QP/P1n2P2/1NK3R1 b - - 1 29',
  'Bh6',
  'g7h6',
  TRUE,
  'rook',
  'f4',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1183,
  '09Qfw'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1rbq2k1/p2pp1bp/2p1n1p1/4Nr2/2P5/BPN5/P4PPP/R2QR1K1 w - - 1 16',
  'Nxc6',
  'e5c6',
  TRUE,
  'rook',
  'b8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1409,
  '09Sr1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r4/p4pk1/3Nr1p1/3BP2p/5q2/7P/PB2Q3/6K1 b - - 2 35',
  'Rdxd6',
  'd8d6',
  TRUE,
  'bishop',
  'd5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your other bishop is under attack',
  FALSE,
  1284,
  '09TwB'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q2r1/1pp1bp2/p2p3k/6pn/P1P1P1PQ/2N1B2P/1PP5/R5K1 b - - 0 19',
  'Rh8',
  'g8h8',
  TRUE,
  'queen',
  'h4',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1586,
  '09UnS'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4k3/2p3R1/3b4/2pN1P1K/p1P5/3P4/r7/8 b - - 0 55',
  'Be5',
  'd6e5',
  TRUE,
  'rook',
  'g7',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1233,
  '09V6J'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rq3rk1/1p2bppp/p1b1pn2/2p1n3/2P5/1QNP1N1P/PP2BPP1/R1B1R1K1 w - - 4 16',
  'Bf4',
  'c1f4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1340,
  '09W2L'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b5/4qpkp/pr1p2p1/2pP3P/4PQ2/3P4/RP2B1P1/R5K1 b - - 0 25',
  'Qf6',
  'e7f6',
  TRUE,
  'queen',
  'f4',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1182,
  '09WaG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2r1k/p4Nbp/2p3p1/4p3/8/1Q4P1/P1PqpP2/5RK1 b - - 1 26',
  'Kg8',
  'h8g8',
  TRUE,
  'knight',
  'f7',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1334,
  '09XK7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r3qk1/1p2pnb1/p2pB1p1/2pP3p/P1P1nP2/1Q4BP/1P4P1/R4RK1 w - - 2 23',
  'Qe3',
  'b3e3',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  1375,
  '09XYz'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/5p2/p3p1p1/1p1pB3/3P1Q1n/P4P1P/2q1K3/6R1 w - - 0 34',
  'Qd2',
  'f4d2',
  TRUE,
  'queen',
  'c2',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1463,
  '09YBt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/1Q3p1p/p5p1/4P3/5P1b/P4P1P/2r5/6RK w - - 0 30',
  'Qe4',
  'b7e4',
  TRUE,
  'rook',
  'c2',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your other rook is under attack',
  FALSE,
  1362,
  '09ZOa'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/ppq2ppp/3b1n2/3pn3/8/4PN1P/PP2BPPB/RN1Q1RK1 w - - 0 12',
  'Nc3',
  'b1c3',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  843,
  '09Zcn'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5q1k/p5p1/1p5p/8/4P3/P2Q2P1/1P2R1K1/2r5 w - - 6 44',
  'Qf3',
  'd3f3',
  TRUE,
  'queen',
  'f8',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1178,
  '09Zew'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/ppp1qrp1/3p3p/3Pp3/2P1Q2n/1PB2P2/P5PP/4RRK1 w - - 3 24',
  'g3',
  'g2g3',
  TRUE,
  'knight',
  'h4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  837,
  '09ahN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/4bppp/2B1p3/2P5/RnPPp3/3bB3/3N1PPP/6K1 w - - 1 31',
  'Ra8',
  'a4a8',
  TRUE,
  'rook',
  'b8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1361,
  '09bsX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/pq1p2rk/6p1/3n1R1p/2rPQ3/B1P1P3/P4PPP/6K1 b - - 0 31',
  'Rxc3',
  'c4c3',
  TRUE,
  'bishop',
  'a3',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1225,
  '09djv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7R/5p2/q2p2p1/3B2kp/4Pn2/1P3Q2/2P2PPb/5K2 w - - 7 38',
  'Bc4',
  'd5c4',
  TRUE,
  'queen',
  'a6',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  1050,
  '09eP1'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/pp6/2p5/2R2p1p/1P1P2q1/P4rP1/4QP1P/R4K2 w - - 4 35',
  'Kg2',
  'f1g2',
  TRUE,
  'rook',
  'f3',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your other rook is under attack',
  FALSE,
  1300,
  '09gv5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bqk2r/1p2bppp/p1n1p3/2np4/P2N1P2/N2BB3/1PP3PP/R2Q1RK1 b kq - 3 13',
  'Bf6',
  'e7f6',
  TRUE,
  'knight',
  'd4',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1126,
  '09hZC'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qk1nr/pppb2pp/5p2/3p4/Qb1nP3/2N2N2/PP1B1PPP/R3KB1R w KQkq - 0 9',
  'Qxb4',
  'a4b4',
  TRUE,
  'knight',
  'd4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1008,
  '09hnN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'Rn2k2b/2q1pn1p/1pP2p2/1Q6/4Pp2/8/1P3PPP/6K1 b - - 2 22',
  'Nd6',
  'f7d6',
  TRUE,
  'queen',
  'b5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1253,
  '09ihe'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k5r/p1p3q1/1pQ2N2/1Pn1p3/1bP4p/4P2P/P4PP1/3R2K1 b - - 11 28',
  'Rf8',
  'h8f8',
  TRUE,
  'knight',
  'f6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1136,
  '09ijW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5kr1/5p2/p5r1/3qPR2/8/1P5P/P3RQPK/8 w - - 7 44',
  'e6',
  'e5e6',
  TRUE,
  'queen',
  'd5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1556,
  '09l4Z'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1pq2k1p/p1p3n1/3p4/P2P2P1/2P1R2P/8/R5K1 b - - 2 27',
  'Qf4',
  'c7f4',
  TRUE,
  'rook',
  'e3',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1125,
  '09lre'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1r1k2/1p3ppp/p1pq1p2/3B4/3P4/2P3P1/PP2QP1P/1K2R1NR b - - 0 16',
  'Qxd5',
  'd6d5',
  TRUE,
  'rook',
  'h1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1091,
  '09m1d'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/8/1pkPBK2/5p2/1RP2P2/6P1/p7/Rb2r3 w - - 0 43',
  'Bxf5',
  'e6f5',
  TRUE,
  'bishop',
  'b1',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1544,
  '09m80'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r6/1p5R/pP2k3/b2pp3/8/3PN2P/6P1/7K b - - 3 41',
  'Bxb6',
  'a5b6',
  TRUE,
  'knight',
  'e3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  928,
  '09mGO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2b2k1/pppr1p2/5p1p/3N1b2/2B5/8/PPP2PPP/2KR3R w - - 2 17',
  'Nxf6+',
  'd5f6',
  TRUE,
  'rook',
  'd7',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your other rook is under attack',
  FALSE,
  1035,
  '09mZt'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2Rqk2r/3bbpp1/pn2p2p/1p1pP3/1P1n4/PQ2BN1P/3NBPP1/4K2R b Kk - 0 17',
  'Nxb3',
  'd4b3',
  TRUE,
  'rook',
  'c8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1431,
  '09oA9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2rk2p1/Q1pq1p2/3p4/3P3p/8/P5P1/4R1K1 b - - 2 35',
  'Qg3',
  'd6g3',
  TRUE,
  'rook',
  'e1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1558,
  '09ok6'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/p5pp/1pN2p2/8/1P6/8/P4PPP/5K2 b - - 0 28',
  'Rc8',
  'f8c8',
  TRUE,
  'knight',
  'c6',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  635,
  '09pP7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/1p4p1/7p/p4n2/6RN/2Q4P/4rqP1/2R4K b - - 13 38',
  'Re3',
  'e2e3',
  TRUE,
  'knight',
  'h4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1348,
  '09ppX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2p1rpk1/1pp3p1/4n3/2PN3P/1P4R1/P5PK/8 b - - 10 41',
  'c5',
  'c6c5',
  TRUE,
  'knight',
  'd4',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1036,
  '09qL5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/1q2pp1p/3p2p1/1p2n3/8/6Q1/PPrN1PpP/R3R1K1 w - - 2 24',
  'Nb3',
  'd2b3',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1105,
  '09tHX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/7B/3q3Q/8/4p3/P1p3PP/5P1K/4r3 b - - 2 44',
  'Kh8',
  'g8h8',
  TRUE,
  'queen',
  'h6',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your bishop is under attack',
  FALSE,
  1447,
  '09vaO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/1p5p/p5pb/3PpB2/8/P6P/1P1N2P1/3R3K b - - 0 31',
  'Bxd2',
  'h6d2',
  TRUE,
  'bishop',
  'f5',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1351,
  '09wAG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/p5pp/1p1bQ3/8/2P4q/8/PB4PP/2R3K1 w - - 0 24',
  'Qxd6',
  'e6d6',
  TRUE,
  'rook',
  'f8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1179,
  '09xw7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3r1k1/pp3ppp/4q3/3R2b1/2pP2n1/2N2Q1P/PPP2PP1/R5K1 w - - 0 17',
  'Rxg5',
  'd5g5',
  TRUE,
  'knight',
  'g4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  669,
  '09yll'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2p5/2p3k1/7p/2P3pP/6P1/2RR3K/5q2 w - - 3 50',
  'Rf2',
  'd2f2',
  TRUE,
  'queen',
  'f1',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1184,
  '0A1SZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7R/p4rp1/p4k1p/2qp4/5Q2/1P5P/6PK/8 b - - 9 37',
  'Ke7',
  'f6e7',
  TRUE,
  'queen',
  'f4',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1332,
  '0A3cu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/r6p/Pk2ppp1/8/3K1P2/8/R4P1P/8 b - - 2 38',
  'Rxa6',
  'a7a6',
  TRUE,
  'rook',
  'a2',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1308,
  '0A4Fy'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r7/pppb3k/3p3p/3Pp3/4N2p/3PP2q/PP2NPQ1/6K1 b - - 0 36',
  'Rg8',
  'a8g8',
  TRUE,
  'queen',
  'g2',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1315,
  '0A4KZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bq2kr/ppp3b1/2np1n1p/7B/3PpQ1B/2P1P3/PP1N1PPP/R3K2R w KQ - 2 16',
  'Nxe4',
  'd2e4',
  TRUE,
  'knight',
  'f6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1295,
  '0A5Iq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rrk1/1p4p1/2n2np1/p1p5/2Pp4/PP4qP/1BQN2B1/R3R1K1 w - - 0 23',
  'Nf1',
  'd2f1',
  TRUE,
  'queen',
  'g3',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1128,
  '0A5yN'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r2/p3Npk1/6b1/2R3Q1/8/8/Pq2nPPP/5R1K b - - 2 28',
  'Qf6',
  'b2f6',
  TRUE,
  'knight',
  'e7',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1431,
  '0A7Ua'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/ppp1bpp1/4qn2/1N1p3p/3R4/4P1Q1/PPP2PPP/R1B3K1 b - - 3 16',
  'Qc6',
  'e6c6',
  TRUE,
  'knight',
  'b5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1118,
  '0A8Ga'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1p3Nbp/8/r1pQ4/8/4q1n1/P1P2RPN/6K1 b - - 3 29',
  'c4',
  'c5c4',
  TRUE,
  'queen',
  'd5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1400,
  '0A8Ka'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/p3bppp/1p1Pp3/1Q6/1P3P2/8/2q3PP/3RR1K1 b - - 0 24',
  'Rxd6',
  'd8d6',
  TRUE,
  'rook',
  'd1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your other rook is under attack',
  FALSE,
  966,
  '0ABX8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k2r/pp1p1ppp/1qn1pn2/8/4P3/P1N1PN2/1PP3PP/R2QKB1R b KQkq - 0 8',
  'Qxb2',
  'b6b2',
  TRUE,
  'knight',
  'c3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1557,
  '0AEKr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rr2/p1pb2k1/5pP1/3q2P1/1PpnR3/8/P5QP/4R1K1 b - - 0 24',
  'f5',
  'f6f5',
  TRUE,
  'rook',
  'e4',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your other rook is under attack',
  FALSE,
  1490,
  '0AERU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/7p/1Q2k1p1/2p1P3/2P1N1P1/3rP3/PP4KP/3rq3 b - - 0 33',
  'Kxe5',
  'e6e5',
  TRUE,
  'knight',
  'e4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1545,
  '0AGF5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rk6/1p1R3p/p3p1n1/2p1N3/4P3/6P1/PPP2r1P/2K4R w - - 2 22',
  'Rxh7',
  'd7h7',
  TRUE,
  'knight',
  'g6',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  947,
  '0AGsr'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rrq2k/pb3ppB/4n3/3pb2R/N7/Pp2PPP1/2Q2KP1/7R b - - 1 27',
  'Rxc2+',
  'c8c2',
  TRUE,
  'knight',
  'a4',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1306,
  '0AH5d'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn5r/3q1k1p/1np3p1/p3B3/Pp2P3/5QP1/3N1P1P/b2R2K1 b - - 1 26',
  'Ke7',
  'f7e7',
  TRUE,
  'bishop',
  'e5',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1095,
  '0AHFA'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rnb2rk1/ppp1bppp/5n2/1N5q/4P3/3BBN2/PPP1Q1PP/R3K2R w KQ - 9 13',
  'Nxc7',
  'b5c7',
  TRUE,
  'rook',
  'a8',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1552,
  '0AI4O'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/5R1p/6pk/8/7P/6PK/B2q4 b - - 0 52',
  'Qxa1',
  'd1a1',
  TRUE,
  'rook',
  'f6',
  'Your rook is under attack',
  'Your knight is under attack',
  'Your bishop is under attack',
  FALSE,
  887,
  '0AJgL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k3/pp2qp2/4p1p1/1N1p4/2n4r/6Q1/PPP2PPP/2KR3R b q - 1 20',
  'a6',
  'a7a6',
  TRUE,
  'knight',
  'b5',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  987,
  '0AK8h'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1rr3k1/p2nppbp/1q4p1/2pPP3/8/PPNQ3P/2P1N1P1/1R3RK1 w - - 1 22',
  'e6',
  'e5e6',
  TRUE,
  'knight',
  'd7',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1117,
  '0AKYf'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rqb3k1/4b2p/p1np3B/1pp5/4P3/P2P2PB/1PP2Q1P/5RK1 b - - 5 24',
  'Ne5',
  'c6e5',
  TRUE,
  'bishop',
  'h3',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1349,
  '0ALqQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/1p2pk1p/1Pp3pP/4K1P1/Pn1B4/6P1/8 w - - 0 43',
  'Bc4',
  'd3c4',
  TRUE,
  'knight',
  'b3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1014,
  '0AMX3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1k1nr/pp1p1ppp/2q1p3/8/3PP1Q1/8/P2B1PPP/R3K1NR b KQkq - 1 10',
  'Nf6',
  'g8f6',
  TRUE,
  'queen',
  'g4',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  1115,
  '0AMic'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k1r/R3b2p/p1b1P1p1/2p5/1p3P2/5N2/PP2KP1P/3N4 w - - 2 25',
  'Rxa6',
  'a7a6',
  TRUE,
  'bishop',
  'c6',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your other bishop is under attack',
  FALSE,
  943,
  '0AN2k'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/6Rp/4rn1P/5k2/8/4BK2/8 b - - 8 44',
  'Nd4',
  'f5d4',
  TRUE,
  'bishop',
  'e2',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1525,
  '0AO02'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/1p2bppp/pqb1pn2/4B3/8/P1N4P/1PB1QPPK/2R5 b - - 4 21',
  'Qxb2',
  'b6b2',
  TRUE,
  'rook',
  'c1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1510,
  '0AO7M'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/5p1p/6p1/ppP5/8/q3P1P1/P1Q2P1P/3R2K1 b - - 0 25',
  'Qxc5',
  'a3c5',
  TRUE,
  'queen',
  'c2',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1100,
  '0AP8C'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6kp/3qp1p1/1pp5/3nQ3/P6P/1P3P2/4R1K1 w - - 5 35',
  'Qe5+',
  'e4e5',
  TRUE,
  'queen',
  'd6',
  'Your queen is under attack',
  'Your knight is under attack',
  'Your knight is under attack',
  FALSE,
  1048,
  '0APD2'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/3q1pB1/1pp3p1/7p/1PP1P3/1b2n1P1/4QPBP/6K1 w - - 0 28',
  'Qxe3',
  'e2e3',
  TRUE,
  'bishop',
  'b3',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1430,
  '0AQa0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r5/q7/4Q1pk/4R3/2n1P2p/p4P2/PpP3P1/1K1R4 w - - 3 34',
  'Qe7',
  'e6e7',
  TRUE,
  'queen',
  'a7',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1459,
  '0ARHK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k5r/p6r/Pp1pq3/2pNp3/2P1Q1pn/3P4/1P4K1/R1B4R w - - 0 30',
  'Kg3',
  'g2g3',
  TRUE,
  'knight',
  'h4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1289,
  '0AStj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r3rk1/2p1qpp1/1bp4p/p2np1Nb/P1PPN3/7P/1PQ2PP1/R1B2RK1 b - - 0 18',
  'Nb4',
  'd5b4',
  TRUE,
  'queen',
  'c2',
  'Your queen is under attack',
  'Your bishop is under attack',
  'Your knight is under attack',
  FALSE,
  992,
  '0AT0l'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/pp6/2b4p/5BpN/2n5/P4P1P/3r2PK/4R3 b - - 4 32',
  'Bd7',
  'c6d7',
  TRUE,
  'bishop',
  'f5',
  'Your bishop is under attack',
  'Your knight is under attack',
  'Your rook is under attack',
  FALSE,
  1164,
  '0ATU7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k2/5p2/5Q2/1p2P3/5K2/7P/6P1/5q2 w - - 6 50',
  'Kg3',
  'f4g3',
  TRUE,
  'queen',
  'f1',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your bishop is under attack',
  FALSE,
  1223,
  '0AVN5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/3k1pp1/p2P4/8/3n1P2/B7/5KP1/8 w - - 5 42',
  'Ke3',
  'f2e3',
  TRUE,
  'knight',
  'd4',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your bishop is under attack',
  FALSE,
  861,
  '0AVuU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/p1p2ppp/1p2pq2/4n3/8/1BN1B1P1/PP2QP1P/R4RK1 w - - 1 17',
  'Bd4',
  'e3d4',
  TRUE,
  'knight',
  'e5',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1101,
  '0AWQ7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/p4B1p/1p4p1/2qN4/2b5/3p4/Pb1Q2PP/4n2K b - - 0 31',
  'Bxd5',
  'c4d5',
  TRUE,
  'bishop',
  'f7',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  1451,
  '0AWyU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/1p1b3p/q3p1p1/p2p2Pr/6Q1/P1N1RN1n/1PP2PKP/4R3 w - - 0 24',
  'Nh4',
  'f3h4',
  TRUE,
  'knight',
  'h3',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your queen is under attack',
  FALSE,
  1573,
  '0AXlD'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3k4/3b4/p2ppp2/Q7/1p2P3/5P2/PPq1r3/K2N2R1 b - - 1 29',
  'Qc7',
  'c2c7',
  TRUE,
  'queen',
  'a5',
  'Your queen is under attack',
  'Your rook is under attack',
  'Your knight is under attack',
  FALSE,
  1200,
  '0AYeM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5n2/p4pk1/1p1R2p1/7p/PP2Br1P/5P2/5PK1/8 b - - 4 35',
  'f5',
  'f7f5',
  TRUE,
  'bishop',
  'e4',
  'Your bishop is under attack',
  'Your rook is under attack',
  'Your rook is under attack',
  FALSE,
  1449,
  '0AYeq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/8/1p2pk1p/2b1r1pP/6P1/1R1B3n/6K1/3R4 b - - 7 56',
  'Nf2',
  'h3f2',
  TRUE,
  'rook',
  'd1',
  'Your rook is under attack',
  'Your bishop is under attack',
  'Your other rook is under attack',
  FALSE,
  1196,
  '0AaC0'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rk3/pp3p1p/1qp1p3/5p2/1Q5P/1KPB4/P3N1r1/5R1R b - - 7 24',
  'Rxd3',
  'd8d3',
  TRUE,
  'knight',
  'e2',
  'Your knight is under attack',
  'Your queen is under attack',
  'Your rook is under attack',
  FALSE,
  1491,
  '0Abea'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/p1p2ppp/1p2p3/nPP5/Q2P1bq1/P3B3/3N1PPP/R4RK1 w - - 0 18',
  'd5',
  'd4d5',
  TRUE,
  'bishop',
  'f4',
  'Your bishop is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1594,
  '0Ac46'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2R1k1r1/pq1r1p2/4bQ1p/6p1/3P4/1P4b1/P4PPP/2R3K1 b - - 1 26',
  'Qxc8',
  'b7c8',
  TRUE,
  'rook',
  'c1',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your queen is under attack',
  FALSE,
  922,
  '0AcOR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/pp1P1r1p/1q4p1/4Q3/8/2N2P1n/PP3P2/R5K1 w - - 0 26',
  'Kg2',
  'g1g2',
  TRUE,
  'knight',
  'h3',
  'Your knight is under attack',
  'Your rook is under attack',
  'Your queen is under attack',
  FALSE,
  1594,
  '0AdKi'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/p1q2Npp/2pb4/1pn5/4P3/1BN1P1Q1/PPP3PP/R4RK1 b - - 0 15',
  'Bxg3',
  'd6g3',
  TRUE,
  'knight',
  'f7',
  'Your knight is under attack',
  'Your bishop is under attack',
  'Your rook is under attack',
  FALSE,
  1130,
  '0Aerv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2b1r2/1b3ppk/1qp2n1p/1p2pN2/pQ2P3/P1PP1N1P/BP4P1/R4RK1 w - - 2 26',
  'Kh1',
  'g1h1',
  TRUE,
  'rook',
  'f8',
  'Your rook is under attack',
  'Your queen is under attack',
  'Your knight is under attack',
  FALSE,
  1407,
  '0Af4Y'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rn1qr1k1/ppp3pQ/3p1pP1/3Pp3/2P1P3/8/PP3PP1/R1B1K3 b Q - 2 16',
  'Kf8',
  'g8f8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  908,
  '002Mm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4r2/2q1NN2/4bQpk/2n4p/pp5P/8/1PP2PP1/2KR3R b - - 0 28',
  'Bxf7',
  'e6f7',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1513,
  '006pe'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r3k/pp4bp/3Bn1p1/7n/8/8/PP3P1K/R4RN1 w - - 1 27',
  'Rad1',
  'a1d1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your bishop is under attack',
  TRUE,
  1458,
  '00PUc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/2p2Qpp/p7/4b3/8/8/1PP1KR2/2q5 b - - 0 24',
  'Kh8',
  'g8h8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  621,
  '00awK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6p1/5p1p/R5kP/2b3P1/1r3PK1/8/8 b - - 4 61',
  'Bd5',
  'c4d5',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  777,
  '00eCY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r2k/p4r1p/2pp1Q2/2p5/3b1P2/3P2R1/PqPB2PP/4RK2 b - - 0 21',
  'Bxf6',
  'd4f6',
  FALSE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1k1R3/pppr1B2/5p1p/8/8/8/PPP2PPP/2K5 b - - 1 20',
  'Rd8',
  'd7d8',
  FALSE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k4r/ppp1q1p1/3b2p1/3Q4/1P2NPn1/P1P3N1/6P1/R1B2RKr w - - 5 21',
  'Nxh1',
  'g3h1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your bishop is under attack',
  TRUE,
  1512,
  '0156a'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rk1/1p2bppp/pqnp4/3Np3/2B1PP2/PN6/1PP2nPP/R1BQ1R1K w - - 5 13',
  'Kg1',
  'h1g1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1388,
  '01TmZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/pBp2ppp/7r/1P5q/2PPN1b1/P7/3Q1PP1/R5K1 w - - 7 25',
  'Ng3',
  'e4g3',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your queen is under attack',
  TRUE,
  1344,
  '01k7T'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k5/2p2B2/pp3Q1p/1K2p3/1B2P3/3r1Pr1/P1q5/R2R4 w - - 0 30',
  'Kxa6',
  'b5a6',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1165,
  '02BZl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1r3R1k/p3p2p/3pN3/P1pPn1Q1/2P1P3/3q2P1/6K1 b - - 0 36',
  'Rxf7',
  'b7f7',
  FALSE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6kr/pp3R2/7p/3P4/6nb/NQP5/PP4PP/4r1K1 w - - 1 28',
  'Rf1',
  'f7f1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  1112,
  '02MTH'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q1rk1/pp3ppp/4p3/8/1b2B3/4R2Q/PP2nPPP/R1B3K1 w - - 2 16',
  'Rxe2',
  'e3e2',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  681,
  '02QHx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2q2rk/4p2Q/3p1bpB/p7/1P6/2N2P2/1PP3P1/2KR3R b - - 0 23',
  'Kxh7',
  'h8h7',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1448,
  '039ga'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/6pk/3R3p/4p3/PQ2Pq2/8/1P4PP/3r2K1 w - - 0 33',
  'Rxd1',
  'd6d1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1431,
  '03O2D'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2kr3r/qp3p2/p1pB2p1/Q2pPp2/5P2/PR6/1P4pP/2R4K w - - 0 28',
  'Kxg2',
  'h1g2',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1462,
  '03VQ8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/4p2p/p2pN1p1/1p1P3r/2P5/1P2Bq2/P2Q1P2/5KRr w - - 6 33',
  'Qd4',
  'd2d4',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1349,
  '03mG5'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7k/1Q4bp/6p1/8/8/8/5RPP/q5K1 w - - 1 27',
  'Rf1',
  'f2f1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  972,
  '0416t'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k3r2/pp5p/2B1pN2/8/3n2P1/7Q/PPPR3P/2K1q3 w - - 1 27',
  'Rd1',
  'd2d1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1076,
  '043dJ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1pkn3Q/2pb4/p3q3/8/5R2/PPB2rPP/7K w - - 0 30',
  'Rxf2',
  'f3f2',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your queen is under attack',
  TRUE,
  725,
  '04BWh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '7R/5p2/4b2p/4P3/4K1Pk/7P/7b/8 b - - 6 48',
  'Kxh3',
  'h4h3',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1071,
  '04F28'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3k2r1/p1p1np2/QBp4p/3pP3/6q1/2N2N2/PP3P1K/R4R2 w - - 3 24',
  'Rg1',
  'f1g1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your rook is under attack',
  TRUE,
  1474,
  '052ay'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6kR/pp2qpb1/2prr3/4PQp1/3P2P1/5P2/PP6/2K4R b - - 1 27',
  'Bxh8',
  'g7h8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  983,
  '053f9'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4Q1k1/1pr2rp1/6p1/pBPp4/Pn1P4/1P3Pq1/1K6/2R4R b - - 3 35',
  'Rf8',
  'f7f8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your queen is under attack',
  TRUE,
  1421,
  '05OvV'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2R3k1/4rpp1/3p2b1/3P4/4p1P1/P3P2P/1P3Q1K/3q4 b - - 1 36',
  'Kh7',
  'g8h7',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  966,
  '05SLl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'Q4bk1/5ppp/2p2n2/p1Pp4/8/1r2PN2/1B3PPP/q5K1 w - - 0 26',
  'Bxa1',
  'b2a1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your bishop is under attack',
  TRUE,
  698,
  '05bAj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bq1rk1/pppn1ppp/2n5/2b1P3/8/3B1N1P/PP3PP1/RNBQK2R w KQ - 4 10',
  'Bxh7+',
  'd3h7',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1373,
  '05mkR'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/7p/2p5/1p1k2KP/p1p5/8/P7/B7 w - - 0 42',
  'Kh6',
  'g5h6',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1544,
  '063HL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r1r1k1/3R3p/p1p1PpQB/1p2q3/2n2N2/2P5/PP4PP/1K6 b - - 0 28',
  'hxg6',
  'h7g6',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your knight is under attack',
  TRUE,
  1019,
  '065Vb'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r3k1/5pp1/4p2p/pB2P3/Pb3P2/3R1PPK/1r6/3R4 b - - 3 29',
  'Rcc2',
  'c8c2',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1101,
  '065cK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b1kb1r/pp3ppp/1q2p1n1/3pP3/2nP4/1PB4N/P3BPPP/RN1QK2R b KQkq - 0 12',
  'Na3',
  'c4a3',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1549,
  '067UQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k3r2/pp6/3p3p/8/1q6/2Q5/P4P2/K1R5 b - - 0 31',
  'Qf4',
  'b4f4',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  996,
  '06Nmx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/pp3rbp/4R1p1/2qp4/6n1/1P1B2Q1/PBP2PPP/1R4K1 w - - 1 20',
  'Qxg4',
  'g3g4',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your queen is under attack',
  TRUE,
  994,
  '06S7w'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/6p1/2p1Rp1p/q1Pp1Q2/3P4/2r3PP/5P2/6K1 b - - 1 33',
  'Qa1+',
  'a5a1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1018,
  '06cRU'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3k2r/4npb1/4p1p1/3qP2p/p2Q1PPP/P7/1PP4N/2KR3R b kq - 0 21',
  'Qa2',
  'd5a2',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1171,
  '06vMh'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p4pk1/8/3P3p/2p1bP1P/P3N3/1P1R4/K1r5 w - - 4 38',
  'Ka2',
  'a1a2',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1483,
  '06wTL'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k3r1/pp3p2/1p1p3p/4P3/1P2P3/P4q2/3Q1PrP/2RR1K2 b - - 2 25',
  'Kb8',
  'c8b8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1007,
  '07Dtq'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6k1/p5p1/1p3r1p/1N1pR3/PP6/6Pb/5B1Q/3q2K1 w - - 1 35',
  'Re1',
  'e5e1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1177,
  '07VPp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3rkR1r/pp2n1p1/2p4p/4q3/4P1b1/1BNQ4/PPP3PP/5R1K b - - 9 20',
  'Rxf8',
  'h8f8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1198,
  '07x9Z'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2b1r1k1/2rN3p/7R/p2p1pPN/1p1PqP2/4P3/PP1Q4/1K5R w - - 1 32',
  'Ka1',
  'b1a1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  1140,
  '08CdO'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1r4k1/5p2/p2p3p/3N1rp1/8/1P4PP/P1P3P1/3R2K1 b - - 0 27',
  'Re5',
  'f5e5',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1543,
  '08Hmm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/2R3kp/3Q2p1/p2p4/4qP2/4P2P/r5P1/6K1 b - - 6 41',
  'Kh6',
  'g7h6',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1254,
  '08Ma8'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '6rk/1b3p1Q/p1q2Pp1/1p1r4/3p1R2/P2B4/1PPR2PP/7K b - - 0 31',
  'Kxh7',
  'h8h7',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1167,
  '08Zja'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1b2rkR/1p4p1/1q2p1P1/3pn3/1p1P4/P7/6P1/R1BQK3 b Q - 1 21',
  'Kxh8',
  'g8h8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  928,
  '09EHY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r1r3/3q2pk/p2p2b1/1p1BbP2/1P6/P2PB2P/3Q2K1/2R2R2 b - - 0 33',
  'Bxf5',
  'g6f5',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  1426,
  '09LVe'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/7p/1p6/p7/P5Pp/1P5P/k1K5/8 b - - 0 44',
  'h6',
  'h7h6',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your bishop is under attack',
  TRUE,
  1333,
  '09Mof'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r1bb1rk1/ppR2Qpp/7B/4p3/2n1P3/6P1/Pq3PBP/3R2K1 b - - 0 21',
  'Rxf7',
  'f8f7',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1531,
  '09SWu'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4rr1k/ppp2Npp/4Q3/2q5/3p4/8/PPP2PPP/1K1R4 b - - 4 21',
  'Kg8',
  'h8g8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1300,
  '09t3o'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/1pR5/p4k2/8/7r/2NB2p1/PPP3P1/4r1K1 w - - 1 29',
  'Bf1',
  'd3f1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1452,
  '09uWW'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r5/pb3p1k/1p3q2/3p1Q2/3P3b/2N2P2/PP6/2K3RR b - - 0 24',
  'Qxf5',
  'f6f5',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your rook is under attack',
  TRUE,
  936,
  '09x4v'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r1r2/2p2kpp/1p6/pBbbPp2/P4P2/2P1p1P1/2P4P/R1B1R2K w - - 2 21',
  'Kg1',
  'h1g1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  924,
  '0A7Mm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rq1rkR/5pp1/p3b1n1/2p5/4N3/1P6/PBQ3K1/7R b - - 2 31',
  'Nxh8',
  'g6h8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your queen is under attack',
  TRUE,
  1189,
  '0AFgX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/pb3Npp/1p2Q3/5pq1/3P4/P3P3/1P3PPP/5RK1 b - - 2 22',
  'Rxf7',
  'f8f7',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1030,
  '0AMtQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3br1k1/5Qpp/4p3/1qppP3/p2P4/2B5/PP4PP/5R1K b - - 1 25',
  'Kh8',
  'g8h8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  988,
  '0AYpQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5rk1/1Q3ppp/1p4r1/2pN4/7q/P2P3P/1PP5/R4RK1 w - - 1 27',
  'Kh2',
  'g1h2',
  FALSE,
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
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5b2/p4p1k/1p6/4B2Q/2r4P/6PK/8/4q3 b - - 5 44',
  'Bh6',
  'f8h6',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your queen is under attack',
  TRUE,
  1142,
  '0Ai4l'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5k1r/pp6/1q2r3/4p1Q1/2P1BP2/1P1P4/P3n1PP/R4RK1 w - - 1 25',
  'Kh1',
  'g1h1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your knight is under attack',
  TRUE,
  1416,
  '0Axww'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2Rk1/pbq1r1p1/1p2p2p/4P1N1/3P4/3BQ3/PP4PP/5R1K b - - 0 21',
  'Rxf8',
  'c8f8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your queen is under attack',
  TRUE,
  1151,
  '0B9eZ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1R4k1/3bpp1p/3p2pb/q2P4/3Q4/r4NP1/5NPP/6K1 b - - 3 31',
  'Bf8',
  'h6f8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your knight is under attack',
  TRUE,
  1046,
  '0BVKK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4rk1/1p6/3p3p/p2Pp1b1/4B3/P7/1PQ1NqP1/1R2K2R w K - 1 26',
  'Kd1',
  'e1d1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1089,
  '0BdUG'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k2r2/8/p2p3p/1p1P1qp1/1PpbQ3/P1P2P1P/R5P1/6K1 w - - 0 34',
  'Qxd4',
  'e4d4',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  751,
  '0Bfjx'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4Rbk1/p7/3r1PK1/1ppB4/8/8/P1P5/8 b - - 2 44',
  'Rxd5',
  'd6d5',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  812,
  '0BqNv'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r2qkr2/1bpnn1N1/p2pQb1p/1p5P/2BP1p2/2N5/PPP2PP1/2KRR3 b q - 1 18',
  'Bxg7',
  'f6g7',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your bishop is under attack',
  TRUE,
  1592,
  '0BuUK'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3R1Q2/pq4pk/7p/5p2/8/1Pr4P/2P3P1/1K6 b - - 2 34',
  'Qxg2',
  'b7g2',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1522,
  '0BvPY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r1k2r/4ppb1/3q2b1/2B4p/8/P7/1PPQ2PP/1K1RR3 b k - 0 21',
  'Qxc5',
  'd6c5',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1537,
  '0CHkE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/p6R/6p1/7k/5KnP/4P1P1/r7/8 b - - 3 39',
  'Nh6',
  'g4h6',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  956,
  '0CmJ3'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4Q1k1/6pp/p3p1B1/1p1b4/2pN2q1/6P1/P4r1P/4R1K1 b - - 1 30',
  'Rf8',
  'f2f8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your bishop is under attack',
  TRUE,
  1277,
  '0CqZj'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '4r1k1/1p3Qpp/1p1p4/2p5/3Pr3/q1P1P3/P5PP/4RRK1 b - - 0 21',
  'Kh8',
  'g8h8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  988,
  '0CuNM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r1k/1Q5p/p4qp1/8/8/8/P4PPP/2r2RK1 w - - 1 29',
  'Rxc1',
  'f1c1',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  820,
  '0Cz6K'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r3kr2/p3bpQ1/bp2p3/7p/4P3/1B5P/PPP3P1/3R2K1 w q - 2 22',
  'Qd4',
  'g7d4',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your bishop is under attack',
  'Your rook is under attack',
  TRUE,
  966,
  '0DKG7'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r3k/1p4p1/p1n3Bp/2b1p3/4Q3/2P5/PP3qPP/5RK1 w - - 0 24',
  'Rxf2',
  'f1f2',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your bishop is under attack',
  TRUE,
  931,
  '0DVsQ'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '1k1r4/5R1p/1p6/nB3P2/3p4/P2Q4/1PP5/1K4q1 w - - 1 35',
  'Ka2',
  'b1a2',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1292,
  '0DrdY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2r2k2/3q1ppp/8/5N2/1pb5/4Q3/1P3PPP/4R1K1 b - - 8 26',
  'Qxf5',
  'd7f5',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1092,
  '0E5dY'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '3r2k1/6pp/p5r1/1p2p3/3qP1Pb/1P1B1Q1P/P7/R4R1K b - - 1 27',
  'Qxd3',
  'd4d3',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1115,
  '0ELFX'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/4Qp1p/pr3p2/8/2q5/6R1/5PPP/4R1K1 b - - 3 25',
  'Kh8',
  'g8h8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1334,
  '0EgHp'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2rq2k1/1p1bb1p1/p1nnprN1/3p2NQ/3P1P2/P3P3/1P5P/R1B2RK1 b - - 4 19',
  'Rxg6',
  'f6g6',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your rook is under attack',
  'Your queen is under attack',
  TRUE,
  1104,
  '0ErpE'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'rk3r2/pp2R1pp/1q4n1/3Q4/3p4/6P1/PP3PBP/2R3K1 b - - 7 25',
  'Nxe7',
  'g6e7',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  1173,
  '0EuAl'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r5k1/5Qpp/pp5q/2p5/2P5/2P4P/PP2p1P1/5RK1 b - - 1 26',
  'Kh8',
  'g8h8',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  949,
  '0FpyM'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '5r2/1n2k3/3pp3/7Q/1P6/2PP2q1/P7/2R1RK2 w - - 2 36',
  'Ke2',
  'f1e2',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your knight is under attack',
  'Your queen is under attack',
  TRUE,
  1469,
  '0FrWm'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '2k2b1r/Qpp2p1p/2q5/4pb2/8/2P4P/P4PP1/R2R2K1 b - - 0 19',
  'b6',
  'b7b6',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1476,
  '0G3Ns'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  'r4n1k/1b1n1QP1/p3p1P1/3pq3/Npp3P1/8/PPP5/1K3R2 b - - 0 30',
  'Qxg7',
  'e5g7',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your rook is under attack',
  TRUE,
  1284,
  '0G4Pc'
);
INSERT INTO threat_detection_drills
  (fen, opponent_move_san, opponent_move_uci, has_threat,
   correct_threat_piece, correct_threat_square, correct_option_text,
   wrong_option_1, wrong_option_2, no_threat_is_correct,
   difficulty, source_puzzle_id)
VALUES (
  '8/6pp/5p2/pp2kP2/3p2P1/P2P1K1P/1P6/8 b - - 0 32',
  'b4',
  'b5b4',
  FALSE,
  NULL,
  NULL,
  'No immediate threat',
  'Your queen is under attack',
  'Your bishop is under attack',
  TRUE,
  1158,
  '0G92F'
);
