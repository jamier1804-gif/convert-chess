import type { Drill } from '$lib/types';

export const proPracticeL1Drills: Drill[] = [
  {
    "id": "pro-l1-00fnd",
    "name": "Pawn Endgame #1",
    "fen": "8/1P6/8/7p/3P4/3k1p1P/4p3/3K4 w - - 0 49",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1770 — Source: lichess.org/training/00FND",
    "steps": [
      {
        "move": "d1e1",
        "uci": "d1e1",
        "auto": true
      },
      {
        "move": "d3e3",
        "uci": "d3e3"
      },
      {
        "move": "h3h4",
        "uci": "h3h4",
        "auto": true
      },
      {
        "move": "f3f2",
        "uci": "f3f2"
      }
    ]
  },
  {
    "id": "pro-l1-07gkj",
    "name": "Pawn Endgame #2",
    "fen": "8/5k2/5P1p/6PP/2p5/4p3/2K5/8 w - - 0 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1718 — Source: lichess.org/training/07Gkj",
    "steps": [
      {
        "move": "g5h6",
        "uci": "g5h6",
        "auto": true
      },
      {
        "move": "f7f6",
        "uci": "f7f6"
      },
      {
        "move": "c2d1",
        "uci": "c2d1",
        "auto": true
      },
      {
        "move": "c4c3",
        "uci": "c4c3"
      },
      {
        "move": "d1c2",
        "uci": "d1c2",
        "auto": true
      },
      {
        "move": "e3e2",
        "uci": "e3e2"
      },
      {
        "move": "h6h7",
        "uci": "h6h7",
        "auto": true
      },
      {
        "move": "f6g7",
        "uci": "f6g7"
      },
      {
        "move": "h7h8q",
        "uci": "h7h8q",
        "auto": true
      },
      {
        "move": "g7h8",
        "uci": "g7h8"
      }
    ]
  },
  {
    "id": "pro-l1-0dfxm",
    "name": "Pawn Endgame #3",
    "fen": "8/7p/8/3k1pp1/8/5K2/5PPP/8 b - - 1 41",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1968 — Source: lichess.org/training/0DFxM",
    "steps": [
      {
        "move": "h7h5",
        "uci": "h7h5",
        "auto": true
      },
      {
        "move": "h2h4",
        "uci": "h2h4"
      },
      {
        "move": "g5g4",
        "uci": "g5g4",
        "auto": true
      },
      {
        "move": "f3f4",
        "uci": "f3f4"
      },
      {
        "move": "d5e6",
        "uci": "d5e6",
        "auto": true
      },
      {
        "move": "f4g5",
        "uci": "f4g5"
      }
    ]
  },
  {
    "id": "pro-l1-0j2nd",
    "name": "Pawn Endgame #4",
    "fen": "8/8/1k6/pppp4/P2P1K2/1PP5/8/8 w - - 0 66",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1872 — Source: lichess.org/training/0J2nD",
    "steps": [
      {
        "move": "f4e5",
        "uci": "f4e5",
        "auto": true
      },
      {
        "move": "c5c4",
        "uci": "c5c4"
      },
      {
        "move": "b3c4",
        "uci": "b3c4",
        "auto": true
      },
      {
        "move": "b5a4",
        "uci": "b5a4"
      }
    ]
  },
  {
    "id": "pro-l1-0q4lb",
    "name": "Pawn Endgame #5",
    "fen": "8/8/2pk3p/6p1/p2PK1P1/P5P1/8/8 w - - 1 39",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1991 — Source: lichess.org/training/0Q4LB",
    "steps": [
      {
        "move": "e4d3",
        "uci": "e4d3",
        "auto": true
      },
      {
        "move": "d6d5",
        "uci": "d6d5"
      },
      {
        "move": "d3c3",
        "uci": "d3c3",
        "auto": true
      },
      {
        "move": "c6c5",
        "uci": "c6c5"
      },
      {
        "move": "d4c5",
        "uci": "d4c5",
        "auto": true
      },
      {
        "move": "d5c5",
        "uci": "d5c5"
      }
    ]
  },
  {
    "id": "pro-l1-0vwsf",
    "name": "Pawn Endgame #6",
    "fen": "5k2/p7/1p5p/3p1p2/PP3P2/4P3/5K1P/8 b - - 0 32",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2071 — Source: lichess.org/training/0VWSF",
    "steps": [
      {
        "move": "a7a6",
        "uci": "a7a6",
        "auto": true
      },
      {
        "move": "f2e2",
        "uci": "f2e2"
      },
      {
        "move": "f8e7",
        "uci": "f8e7",
        "auto": true
      },
      {
        "move": "e2d3",
        "uci": "e2d3"
      }
    ]
  },
  {
    "id": "pro-l1-0blxa",
    "name": "Pawn Endgame #7",
    "fen": "8/2p1k3/8/3K2p1/p6p/P4P1P/6P1/8 w - - 0 46",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2038 — Source: lichess.org/training/0blXA",
    "steps": [
      {
        "move": "d5c6",
        "uci": "d5c6",
        "auto": true
      },
      {
        "move": "e7e6",
        "uci": "e7e6"
      },
      {
        "move": "c6c7",
        "uci": "c6c7",
        "auto": true
      },
      {
        "move": "e6d5",
        "uci": "e6d5"
      },
      {
        "move": "c7d7",
        "uci": "c7d7",
        "auto": true
      },
      {
        "move": "d5c4",
        "uci": "d5c4"
      }
    ]
  },
  {
    "id": "pro-l1-0hjrh",
    "name": "Pawn Endgame #8",
    "fen": "8/8/1k3p2/6p1/1pK1P3/p5PP/8/8 b - - 1 48",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1737 — Source: lichess.org/training/0hjrh",
    "steps": [
      {
        "move": "b6a5",
        "uci": "b6a5",
        "auto": true
      },
      {
        "move": "c4b3",
        "uci": "c4b3"
      },
      {
        "move": "a5b5",
        "uci": "a5b5",
        "auto": true
      },
      {
        "move": "h3h4",
        "uci": "h3h4"
      },
      {
        "move": "a3a2",
        "uci": "a3a2",
        "auto": true
      },
      {
        "move": "b3a2",
        "uci": "b3a2"
      }
    ]
  },
  {
    "id": "pro-l1-0oggd",
    "name": "Pawn Endgame #9",
    "fen": "8/7p/1p6/2pk2p1/P5P1/1PK4P/8/8 b - - 1 45",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2021 — Source: lichess.org/training/0ogGd",
    "steps": [
      {
        "move": "d5e5",
        "uci": "d5e5",
        "auto": true
      },
      {
        "move": "c3c4",
        "uci": "c3c4"
      },
      {
        "move": "e5d6",
        "uci": "e5d6",
        "auto": true
      },
      {
        "move": "c4b5",
        "uci": "c4b5"
      },
      {
        "move": "d6c7",
        "uci": "d6c7",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      },
      {
        "move": "b6a5",
        "uci": "b6a5",
        "auto": true
      },
      {
        "move": "b5c5",
        "uci": "b5c5"
      }
    ]
  },
  {
    "id": "pro-l1-0uga5",
    "name": "Pawn Endgame #10",
    "fen": "8/8/4p3/1K2p3/7p/k6P/P5P1/8 b - - 0 48",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1756 — Source: lichess.org/training/0uga5",
    "steps": [
      {
        "move": "a3a2",
        "uci": "a3a2",
        "auto": true
      },
      {
        "move": "b5c4",
        "uci": "b5c4"
      },
      {
        "move": "a2b1",
        "uci": "a2b1",
        "auto": true
      },
      {
        "move": "c4d3",
        "uci": "c4d3"
      }
    ]
  },
  {
    "id": "pro-l1-117dh",
    "name": "Pawn Endgame #11",
    "fen": "8/8/2p5/p1p1p3/P2pPk2/1PPP4/3K4/8 w - - 1 46",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1928 — Source: lichess.org/training/117dH",
    "steps": [
      {
        "move": "b3b4",
        "uci": "b3b4",
        "auto": true
      },
      {
        "move": "d4c3",
        "uci": "d4c3"
      },
      {
        "move": "d2c3",
        "uci": "d2c3",
        "auto": true
      },
      {
        "move": "c5b4",
        "uci": "c5b4"
      }
    ]
  },
  {
    "id": "pro-l1-18w1w",
    "name": "Pawn Endgame #12",
    "fen": "8/8/5p2/3k1PpK/8/7P/8/8 w - - 5 44",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2056 — Source: lichess.org/training/18w1W",
    "steps": [
      {
        "move": "h5h6",
        "uci": "h5h6",
        "auto": true
      },
      {
        "move": "d5e4",
        "uci": "d5e4"
      },
      {
        "move": "h6g6",
        "uci": "h6g6",
        "auto": true
      },
      {
        "move": "e4e5",
        "uci": "e4e5"
      },
      {
        "move": "g6g7",
        "uci": "g6g7",
        "auto": true
      },
      {
        "move": "e5f5",
        "uci": "e5f5"
      },
      {
        "move": "g7f7",
        "uci": "g7f7",
        "auto": true
      },
      {
        "move": "f5e5",
        "uci": "f5e5"
      }
    ]
  },
  {
    "id": "pro-l1-1fbjd",
    "name": "Pawn Endgame #13",
    "fen": "8/1p2k2p/p5p1/4K3/5PP1/1P6/1P6/8 b - - 0 34",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1834 — Source: lichess.org/training/1Fbjd",
    "steps": [
      {
        "move": "h7h5",
        "uci": "h7h5",
        "auto": true
      },
      {
        "move": "g4h5",
        "uci": "g4h5"
      },
      {
        "move": "g6h5",
        "uci": "g6h5",
        "auto": true
      },
      {
        "move": "e5f5",
        "uci": "e5f5"
      },
      {
        "move": "h5h4",
        "uci": "h5h4",
        "auto": true
      },
      {
        "move": "f5g4",
        "uci": "f5g4"
      }
    ]
  },
  {
    "id": "pro-l1-1ndy6",
    "name": "Pawn Endgame #14",
    "fen": "8/8/5kpK/7p/6P1/7P/8/8 b - - 0 55",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2009 — Source: lichess.org/training/1NDy6",
    "steps": [
      {
        "move": "h5h4",
        "uci": "h5h4",
        "auto": true
      },
      {
        "move": "h6h7",
        "uci": "h6h7"
      },
      {
        "move": "f6g5",
        "uci": "f6g5",
        "auto": true
      },
      {
        "move": "h7g7",
        "uci": "h7g7"
      },
      {
        "move": "g5f4",
        "uci": "g5f4",
        "auto": true
      },
      {
        "move": "g7g6",
        "uci": "g7g6"
      }
    ]
  },
  {
    "id": "pro-l1-1vagw",
    "name": "Pawn Endgame #15",
    "fen": "8/8/pp4k1/3p2p1/PPP3K1/8/8/8 w - - 0 53",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1911 — Source: lichess.org/training/1VAgw",
    "steps": [
      {
        "move": "c4d5",
        "uci": "c4d5",
        "auto": true
      },
      {
        "move": "g6f6",
        "uci": "g6f6"
      },
      {
        "move": "d5d6",
        "uci": "d5d6",
        "auto": true
      },
      {
        "move": "f6e6",
        "uci": "f6e6"
      },
      {
        "move": "b4b5",
        "uci": "b4b5",
        "auto": true
      },
      {
        "move": "a6b5",
        "uci": "a6b5"
      }
    ]
  },
  {
    "id": "pro-l1-1apzz",
    "name": "Pawn Endgame #16",
    "fen": "8/2p1k3/1pK1Pp1p/p1p2P2/6PP/1P6/P7/8 w - - 1 34",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1981 — Source: lichess.org/training/1apZZ",
    "steps": [
      {
        "move": "c6c7",
        "uci": "c6c7",
        "auto": true
      },
      {
        "move": "b6b5",
        "uci": "b6b5"
      },
      {
        "move": "g4g5",
        "uci": "g4g5",
        "auto": true
      },
      {
        "move": "f6g5",
        "uci": "f6g5"
      }
    ]
  },
  {
    "id": "pro-l1-1gwis",
    "name": "Pawn Endgame #17",
    "fen": "8/8/6p1/1K2p2p/3k2PP/5P2/8/8 w - - 0 62",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2061 — Source: lichess.org/training/1gwiS",
    "steps": [
      {
        "move": "b5c6",
        "uci": "b5c6",
        "auto": true
      },
      {
        "move": "h5g4",
        "uci": "h5g4"
      },
      {
        "move": "f3g4",
        "uci": "f3g4",
        "auto": true
      },
      {
        "move": "e5e4",
        "uci": "e5e4"
      }
    ]
  },
  {
    "id": "pro-l1-1nokc",
    "name": "Pawn Endgame #18",
    "fen": "8/1k4p1/7p/3PK2P/1p6/6P1/8/8 w - - 0 45",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2070 — Source: lichess.org/training/1noKC",
    "steps": [
      {
        "move": "e5d4",
        "uci": "e5d4",
        "auto": true
      },
      {
        "move": "b7c7",
        "uci": "b7c7"
      },
      {
        "move": "d4c4",
        "uci": "d4c4",
        "auto": true
      },
      {
        "move": "c7d6",
        "uci": "c7d6"
      },
      {
        "move": "c4b4",
        "uci": "c4b4",
        "auto": true
      },
      {
        "move": "d6d5",
        "uci": "d6d5"
      }
    ]
  },
  {
    "id": "pro-l1-1ue1f",
    "name": "Pawn Endgame #19",
    "fen": "8/8/8/8/7p/5Pk1/4K3/8 w - - 2 63",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1996 — Source: lichess.org/training/1uE1f",
    "steps": [
      {
        "move": "f3f4",
        "uci": "f3f4",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      },
      {
        "move": "f4f5",
        "uci": "f4f5",
        "auto": true
      },
      {
        "move": "h3h2",
        "uci": "h3h2"
      }
    ]
  },
  {
    "id": "pro-l1-20pwe",
    "name": "Pawn Endgame #20",
    "fen": "8/5p1k/p4K1P/3p4/3P4/2P5/8/8 w - - 0 42",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1739 — Source: lichess.org/training/20Pwe",
    "steps": [
      {
        "move": "f6f7",
        "uci": "f6f7",
        "auto": true
      },
      {
        "move": "a6a5",
        "uci": "a6a5"
      },
      {
        "move": "f7e6",
        "uci": "f7e6",
        "auto": true
      },
      {
        "move": "a5a4",
        "uci": "a5a4"
      },
      {
        "move": "c3c4",
        "uci": "c3c4",
        "auto": true
      },
      {
        "move": "a4a3",
        "uci": "a4a3"
      },
      {
        "move": "c4d5",
        "uci": "c4d5",
        "auto": true
      },
      {
        "move": "a3a2",
        "uci": "a3a2"
      }
    ]
  },
  {
    "id": "pro-l1-26vws",
    "name": "Pawn Endgame #21",
    "fen": "8/8/7p/5K2/3kp3/p7/P4P1P/8 w - - 1 47",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1972 — Source: lichess.org/training/26vwS",
    "steps": [
      {
        "move": "f5g6",
        "uci": "f5g6",
        "auto": true
      },
      {
        "move": "d4c3",
        "uci": "d4c3"
      },
      {
        "move": "g6f5",
        "uci": "g6f5",
        "auto": true
      },
      {
        "move": "c3b2",
        "uci": "c3b2"
      },
      {
        "move": "f5e4",
        "uci": "f5e4",
        "auto": true
      },
      {
        "move": "b2a2",
        "uci": "b2a2"
      }
    ]
  },
  {
    "id": "pro-l1-2eaqj",
    "name": "Pawn Endgame #22",
    "fen": "8/5p2/4k1p1/7p/4PK1P/6P1/8/8 w - - 1 64",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1796 — Source: lichess.org/training/2Eaqj",
    "steps": [
      {
        "move": "f4g5",
        "uci": "f4g5",
        "auto": true
      },
      {
        "move": "e6e5",
        "uci": "e6e5"
      },
      {
        "move": "g5h6",
        "uci": "g5h6",
        "auto": true
      },
      {
        "move": "e5e4",
        "uci": "e5e4"
      },
      {
        "move": "h6g7",
        "uci": "h6g7",
        "auto": true
      },
      {
        "move": "e4f3",
        "uci": "e4f3"
      }
    ]
  },
  {
    "id": "pro-l1-2kqpy",
    "name": "Pawn Endgame #23",
    "fen": "8/4k3/4p1p1/6Pp/3K1P1P/8/8/8 b - - 2 50",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2092 — Source: lichess.org/training/2KqPY",
    "steps": [
      {
        "move": "e7f7",
        "uci": "e7f7",
        "auto": true
      },
      {
        "move": "d4c5",
        "uci": "d4c5"
      },
      {
        "move": "f7e7",
        "uci": "f7e7",
        "auto": true
      },
      {
        "move": "c5c6",
        "uci": "c5c6"
      },
      {
        "move": "e6e5",
        "uci": "e6e5",
        "auto": true
      },
      {
        "move": "f4e5",
        "uci": "f4e5"
      },
      {
        "move": "e7e6",
        "uci": "e7e6",
        "auto": true
      },
      {
        "move": "c6c7",
        "uci": "c6c7"
      }
    ]
  },
  {
    "id": "pro-l1-2qypl",
    "name": "Pawn Endgame #24",
    "fen": "8/8/1p1p1k2/1P2p3/2P1Pp2/2K2P2/8/8 w - - 3 53",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1730 — Source: lichess.org/training/2QYPL",
    "steps": [
      {
        "move": "c3b4",
        "uci": "c3b4",
        "auto": true
      },
      {
        "move": "f6g5",
        "uci": "f6g5"
      },
      {
        "move": "c4c5",
        "uci": "c4c5",
        "auto": true
      },
      {
        "move": "d6c5",
        "uci": "d6c5"
      },
      {
        "move": "b4c4",
        "uci": "b4c4",
        "auto": true
      },
      {
        "move": "g5h4",
        "uci": "g5h4"
      }
    ]
  },
  {
    "id": "pro-l1-2wrsd",
    "name": "Pawn Endgame #25",
    "fen": "8/1p2k1p1/p3p2p/P1p1K3/2P3PP/8/1P6/8 b - - 0 35",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2098 — Source: lichess.org/training/2WrsD",
    "steps": [
      {
        "move": "g7g6",
        "uci": "g7g6",
        "auto": true
      },
      {
        "move": "g4g5",
        "uci": "g4g5"
      },
      {
        "move": "h6g5",
        "uci": "h6g5",
        "auto": true
      },
      {
        "move": "h4g5",
        "uci": "h4g5"
      },
      {
        "move": "e7d7",
        "uci": "e7d7",
        "auto": true
      },
      {
        "move": "e5f6",
        "uci": "e5f6"
      },
      {
        "move": "e6e5",
        "uci": "e6e5",
        "auto": true
      },
      {
        "move": "f6e5",
        "uci": "f6e5"
      }
    ]
  },
  {
    "id": "pro-l1-2dsti",
    "name": "Pawn Endgame #26",
    "fen": "6k1/8/4pKpp/8/1P6/8/8/8 b - - 0 36",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1905 — Source: lichess.org/training/2dsTi",
    "steps": [
      {
        "move": "h6h5",
        "uci": "h6h5",
        "auto": true
      },
      {
        "move": "b4b5",
        "uci": "b4b5"
      },
      {
        "move": "g8f8",
        "uci": "g8f8",
        "auto": true
      },
      {
        "move": "b5b6",
        "uci": "b5b6"
      },
      {
        "move": "f8e8",
        "uci": "f8e8",
        "auto": true
      },
      {
        "move": "b6b7",
        "uci": "b6b7"
      }
    ]
  },
  {
    "id": "pro-l1-2kwbs",
    "name": "Pawn Endgame #27",
    "fen": "8/4k3/2p2pp1/1pP4p/1P2KP1P/6P1/8/8 b - - 0 53",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1810 — Source: lichess.org/training/2kWBS",
    "steps": [
      {
        "move": "e7e6",
        "uci": "e7e6",
        "auto": true
      },
      {
        "move": "f4f5",
        "uci": "f4f5"
      },
      {
        "move": "g6f5",
        "uci": "g6f5",
        "auto": true
      },
      {
        "move": "e4f4",
        "uci": "e4f4"
      },
      {
        "move": "e6d5",
        "uci": "e6d5",
        "auto": true
      },
      {
        "move": "f4f5",
        "uci": "f4f5"
      }
    ]
  },
  {
    "id": "pro-l1-2qop4",
    "name": "Pawn Endgame #28",
    "fen": "8/7p/8/8/6Kp/5P2/6kP/8 b - - 1 49",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2087 — Source: lichess.org/training/2qOp4",
    "steps": [
      {
        "move": "g2h2",
        "uci": "g2h2",
        "auto": true
      },
      {
        "move": "g4h4",
        "uci": "g4h4"
      },
      {
        "move": "h2g2",
        "uci": "h2g2",
        "auto": true
      },
      {
        "move": "f3f4",
        "uci": "f3f4"
      },
      {
        "move": "g2f3",
        "uci": "g2f3",
        "auto": true
      },
      {
        "move": "f4f5",
        "uci": "f4f5"
      }
    ]
  },
  {
    "id": "pro-l1-2vwtt",
    "name": "Pawn Endgame #29",
    "fen": "8/p4k2/1p2p2p/1P2P1p1/P3KPP1/8/8/8 b - - 2 42",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1716 — Source: lichess.org/training/2vWtt",
    "steps": [
      {
        "move": "f7g6",
        "uci": "f7g6",
        "auto": true
      },
      {
        "move": "f4f5",
        "uci": "f4f5"
      },
      {
        "move": "e6f5",
        "uci": "e6f5",
        "auto": true
      },
      {
        "move": "g4f5",
        "uci": "g4f5"
      },
      {
        "move": "g6f7",
        "uci": "g6f7",
        "auto": true
      },
      {
        "move": "e5e6",
        "uci": "e5e6"
      },
      {
        "move": "f7f6",
        "uci": "f7f6",
        "auto": true
      },
      {
        "move": "e4d5",
        "uci": "e4d5"
      }
    ]
  },
  {
    "id": "pro-l1-31y7l",
    "name": "Pawn Endgame #30",
    "fen": "8/8/4p3/1p4K1/1P2kP2/8/8/8 b - - 2 61",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1893 — Source: lichess.org/training/31y7L",
    "steps": [
      {
        "move": "e4f3",
        "uci": "e4f3",
        "auto": true
      },
      {
        "move": "f4f5",
        "uci": "f4f5"
      },
      {
        "move": "e6f5",
        "uci": "e6f5",
        "auto": true
      },
      {
        "move": "g5f5",
        "uci": "g5f5"
      }
    ]
  },
  {
    "id": "pro-l1-38kuo",
    "name": "Pawn Endgame #31",
    "fen": "8/1p6/p7/2PKp2p/P3Pk2/7P/8/8 w - - 5 39",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1812 — Source: lichess.org/training/38KuO",
    "steps": [
      {
        "move": "h3h4",
        "uci": "h3h4",
        "auto": true
      },
      {
        "move": "a6a5",
        "uci": "a6a5"
      },
      {
        "move": "d5c4",
        "uci": "d5c4",
        "auto": true
      },
      {
        "move": "f4e4",
        "uci": "f4e4"
      }
    ]
  },
  {
    "id": "pro-l1-3egv4",
    "name": "Pawn Endgame #32",
    "fen": "8/8/2p2p2/1pP1pPkp/pP1pP3/P2P1P2/6K1/8 b - - 2 38",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1991 — Source: lichess.org/training/3EGV4",
    "steps": [
      {
        "move": "g5h4",
        "uci": "g5h4",
        "auto": true
      },
      {
        "move": "f3f4",
        "uci": "f3f4"
      },
      {
        "move": "e5f4",
        "uci": "e5f4",
        "auto": true
      },
      {
        "move": "e4e5",
        "uci": "e4e5"
      },
      {
        "move": "f6e5",
        "uci": "f6e5",
        "auto": true
      },
      {
        "move": "f5f6",
        "uci": "f5f6"
      }
    ]
  },
  {
    "id": "pro-l1-3llx1",
    "name": "Pawn Endgame #33",
    "fen": "8/pp6/4k3/2P1pppp/P3P3/3K1P2/6PP/8 b - - 0 33",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2055 — Source: lichess.org/training/3Llx1",
    "steps": [
      {
        "move": "g5g4",
        "uci": "g5g4",
        "auto": true
      },
      {
        "move": "e4f5",
        "uci": "e4f5"
      },
      {
        "move": "e6f5",
        "uci": "e6f5",
        "auto": true
      },
      {
        "move": "f3g4",
        "uci": "f3g4"
      }
    ]
  },
  {
    "id": "pro-l1-3rquc",
    "name": "Pawn Endgame #34",
    "fen": "8/8/2p5/pk1pK3/3P4/1PP5/8/8 b - - 1 46",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1747 — Source: lichess.org/training/3RqUC",
    "steps": [
      {
        "move": "a5a4",
        "uci": "a5a4",
        "auto": true
      },
      {
        "move": "b3a4",
        "uci": "b3a4"
      },
      {
        "move": "b5a4",
        "uci": "b5a4",
        "auto": true
      },
      {
        "move": "e5d6",
        "uci": "e5d6"
      },
      {
        "move": "a4b5",
        "uci": "a4b5",
        "auto": true
      },
      {
        "move": "d6c7",
        "uci": "d6c7"
      },
      {
        "move": "c6c5",
        "uci": "c6c5",
        "auto": true
      },
      {
        "move": "c7d6",
        "uci": "c7d6"
      },
      {
        "move": "c5d4",
        "uci": "c5d4",
        "auto": true
      },
      {
        "move": "c3d4",
        "uci": "c3d4"
      },
      {
        "move": "b5c4",
        "uci": "b5c4",
        "auto": true
      },
      {
        "move": "d6e5",
        "uci": "d6e5"
      },
      {
        "move": "c4c3",
        "uci": "c4c3",
        "auto": true
      },
      {
        "move": "e5d5",
        "uci": "e5d5"
      }
    ]
  },
  {
    "id": "pro-l1-3xums",
    "name": "Pawn Endgame #35",
    "fen": "8/8/1k1p1p2/3Pp1p1/1PKpP1Pp/5P1P/8/8 w - - 0 58",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1922 — Source: lichess.org/training/3XUMS",
    "steps": [
      {
        "move": "c4b3",
        "uci": "c4b3",
        "auto": true
      },
      {
        "move": "b6b5",
        "uci": "b6b5"
      },
      {
        "move": "b3a3",
        "uci": "b3a3",
        "auto": true
      },
      {
        "move": "b5c4",
        "uci": "b5c4"
      },
      {
        "move": "b4b5",
        "uci": "b4b5",
        "auto": true
      },
      {
        "move": "c4b5",
        "uci": "c4b5"
      }
    ]
  },
  {
    "id": "pro-l1-3efqs",
    "name": "Pawn Endgame #36",
    "fen": "8/8/8/8/2K2pk1/P1P5/7P/8 w - - 2 43",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1831 — Source: lichess.org/training/3eFqS",
    "steps": [
      {
        "move": "c4d3",
        "uci": "c4d3",
        "auto": true
      },
      {
        "move": "g4f3",
        "uci": "g4f3"
      },
      {
        "move": "c3c4",
        "uci": "c3c4",
        "auto": true
      },
      {
        "move": "f3g2",
        "uci": "f3g2"
      },
      {
        "move": "c4c5",
        "uci": "c4c5",
        "auto": true
      },
      {
        "move": "f4f3",
        "uci": "f4f3"
      }
    ]
  },
  {
    "id": "pro-l1-3l9et",
    "name": "Pawn Endgame #37",
    "fen": "8/5pp1/1p2p2p/8/kPK4P/4P1P1/5P2/8 b - - 9 36",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2066 — Source: lichess.org/training/3l9eT",
    "steps": [
      {
        "move": "b6b5",
        "uci": "b6b5",
        "auto": true
      },
      {
        "move": "c4c5",
        "uci": "c4c5"
      },
      {
        "move": "h6h5",
        "uci": "h6h5",
        "auto": true
      },
      {
        "move": "e3e4",
        "uci": "e3e4"
      }
    ]
  },
  {
    "id": "pro-l1-3s0pm",
    "name": "Pawn Endgame #38",
    "fen": "8/8/5pp1/2pk1p1p/p1p2P1P/P1P1K1P1/1P6/8 b - - 1 37",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2095 — Source: lichess.org/training/3s0Pm",
    "steps": [
      {
        "move": "g6g5",
        "uci": "g6g5",
        "auto": true
      },
      {
        "move": "f4g5",
        "uci": "f4g5"
      },
      {
        "move": "f6g5",
        "uci": "f6g5",
        "auto": true
      },
      {
        "move": "h4g5",
        "uci": "h4g5"
      },
      {
        "move": "d5e5",
        "uci": "d5e5",
        "auto": true
      },
      {
        "move": "e3f3",
        "uci": "e3f3"
      }
    ]
  },
  {
    "id": "pro-l1-3yivl",
    "name": "Pawn Endgame #39",
    "fen": "8/p7/3k1p1p/1p4pP/3KP1P1/PP6/8/8 w - - 0 36",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1866 — Source: lichess.org/training/3yiVl",
    "steps": [
      {
        "move": "d4d3",
        "uci": "d4d3",
        "auto": true
      },
      {
        "move": "d6e5",
        "uci": "d6e5"
      },
      {
        "move": "d3e3",
        "uci": "d3e3",
        "auto": true
      },
      {
        "move": "a7a5",
        "uci": "a7a5"
      },
      {
        "move": "a3a4",
        "uci": "a3a4",
        "auto": true
      },
      {
        "move": "b5b4",
        "uci": "b5b4"
      }
    ]
  },
  {
    "id": "pro-l1-45xzy",
    "name": "Pawn Endgame #40",
    "fen": "8/8/6p1/5P2/1p4P1/8/k2K4/8 b - - 0 58",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1710 — Source: lichess.org/training/45xZy",
    "steps": [
      {
        "move": "b4b3",
        "uci": "b4b3",
        "auto": true
      },
      {
        "move": "f5g6",
        "uci": "f5g6"
      },
      {
        "move": "b3b2",
        "uci": "b3b2",
        "auto": true
      },
      {
        "move": "g6g7",
        "uci": "g6g7"
      },
      {
        "move": "b2b1q",
        "uci": "b2b1q",
        "auto": true
      },
      {
        "move": "g7g8q",
        "uci": "g7g8q"
      },
      {
        "move": "b1b3",
        "uci": "b1b3",
        "auto": true
      },
      {
        "move": "g8b3",
        "uci": "g8b3"
      }
    ]
  },
  {
    "id": "pro-l1-4d2zo",
    "name": "Pawn Endgame #41",
    "fen": "8/8/8/p1p1p1k1/2P3p1/1P2PpP1/1P6/5K2 w - - 0 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1829 — Source: lichess.org/training/4D2zo",
    "steps": [
      {
        "move": "f1f2",
        "uci": "f1f2",
        "auto": true
      },
      {
        "move": "g5f5",
        "uci": "g5f5"
      },
      {
        "move": "f2e1",
        "uci": "f2e1",
        "auto": true
      },
      {
        "move": "f5e4",
        "uci": "f5e4"
      },
      {
        "move": "e1d2",
        "uci": "e1d2",
        "auto": true
      },
      {
        "move": "f3f2",
        "uci": "f3f2"
      }
    ]
  },
  {
    "id": "pro-l1-4kkni",
    "name": "Pawn Endgame #42",
    "fen": "8/8/8/5kpK/7p/8/6PP/8 w - - 2 58",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2006 — Source: lichess.org/training/4KKnI",
    "steps": [
      {
        "move": "g2g3",
        "uci": "g2g3",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      },
      {
        "move": "h5h6",
        "uci": "h5h6",
        "auto": true
      },
      {
        "move": "f5g4",
        "uci": "f5g4"
      },
      {
        "move": "h6g6",
        "uci": "h6g6",
        "auto": true
      },
      {
        "move": "g4f3",
        "uci": "g4f3"
      },
      {
        "move": "g6g5",
        "uci": "g6g5",
        "auto": true
      },
      {
        "move": "f3g2",
        "uci": "f3g2"
      },
      {
        "move": "g5f4",
        "uci": "g5f4",
        "auto": true
      },
      {
        "move": "g2h2",
        "uci": "g2h2"
      },
      {
        "move": "f4f3",
        "uci": "f4f3",
        "auto": true
      },
      {
        "move": "h2g1",
        "uci": "h2g1"
      }
    ]
  },
  {
    "id": "pro-l1-4rqqz",
    "name": "Pawn Endgame #43",
    "fen": "8/8/7p/p3k1pP/P3P3/1P1K4/8/8 w - - 1 42",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1977 — Source: lichess.org/training/4RqqZ",
    "steps": [
      {
        "move": "d3e3",
        "uci": "d3e3",
        "auto": true
      },
      {
        "move": "g5g4",
        "uci": "g5g4"
      },
      {
        "move": "e3d3",
        "uci": "e3d3",
        "auto": true
      },
      {
        "move": "e5f4",
        "uci": "e5f4"
      },
      {
        "move": "e4e5",
        "uci": "e4e5",
        "auto": true
      },
      {
        "move": "f4e5",
        "uci": "f4e5"
      }
    ]
  },
  {
    "id": "pro-l1-4zrsi",
    "name": "Pawn Endgame #44",
    "fen": "8/pp6/4kpp1/7p/P3KP1P/6P1/1P6/8 b - - 0 35",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2064 — Source: lichess.org/training/4ZRSi",
    "steps": [
      {
        "move": "a7a5",
        "uci": "a7a5",
        "auto": true
      },
      {
        "move": "f4f5",
        "uci": "f4f5"
      },
      {
        "move": "g6f5",
        "uci": "g6f5",
        "auto": true
      },
      {
        "move": "e4f4",
        "uci": "e4f4"
      },
      {
        "move": "e6d5",
        "uci": "e6d5",
        "auto": true
      },
      {
        "move": "f4f5",
        "uci": "f4f5"
      }
    ]
  },
  {
    "id": "pro-l1-4fymg",
    "name": "Pawn Endgame #45",
    "fen": "8/1pp1k1pp/4P3/p3K3/8/2P5/P1P2P1P/8 w - - 0 24",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1785 — Source: lichess.org/training/4fyMG",
    "steps": [
      {
        "move": "a2a4",
        "uci": "a2a4",
        "auto": true
      },
      {
        "move": "b7b5",
        "uci": "b7b5"
      },
      {
        "move": "a4b5",
        "uci": "a4b5",
        "auto": true
      },
      {
        "move": "a5a4",
        "uci": "a5a4"
      },
      {
        "move": "c3c4",
        "uci": "c3c4",
        "auto": true
      },
      {
        "move": "a4a3",
        "uci": "a4a3"
      }
    ]
  },
  {
    "id": "pro-l1-4lkj2",
    "name": "Pawn Endgame #46",
    "fen": "8/5p2/K5p1/1p5p/6kP/8/PPP5/8 w - - 1 54",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1910 — Source: lichess.org/training/4lkj2",
    "steps": [
      {
        "move": "a6b5",
        "uci": "a6b5",
        "auto": true
      },
      {
        "move": "f7f5",
        "uci": "f7f5"
      },
      {
        "move": "c2c4",
        "uci": "c2c4",
        "auto": true
      },
      {
        "move": "f5f4",
        "uci": "f5f4"
      },
      {
        "move": "c4c5",
        "uci": "c4c5",
        "auto": true
      },
      {
        "move": "f4f3",
        "uci": "f4f3"
      },
      {
        "move": "c5c6",
        "uci": "c5c6",
        "auto": true
      },
      {
        "move": "f3f2",
        "uci": "f3f2"
      },
      {
        "move": "c6c7",
        "uci": "c6c7",
        "auto": true
      },
      {
        "move": "f2f1q",
        "uci": "f2f1q"
      }
    ]
  },
  {
    "id": "pro-l1-4snzn",
    "name": "Pawn Endgame #47",
    "fen": "8/8/3pk3/p1p5/P1P2KPp/1P6/8/8 b - - 0 43",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1781 — Source: lichess.org/training/4snZn",
    "steps": [
      {
        "move": "d6d5",
        "uci": "d6d5",
        "auto": true
      },
      {
        "move": "c4d5",
        "uci": "c4d5"
      },
      {
        "move": "e6d5",
        "uci": "e6d5",
        "auto": true
      },
      {
        "move": "g4g5",
        "uci": "g4g5"
      },
      {
        "move": "h4h3",
        "uci": "h4h3",
        "auto": true
      },
      {
        "move": "f4g3",
        "uci": "f4g3"
      },
      {
        "move": "h3h2",
        "uci": "h3h2",
        "auto": true
      },
      {
        "move": "g3h2",
        "uci": "g3h2"
      }
    ]
  },
  {
    "id": "pro-l1-4zabe",
    "name": "Pawn Endgame #48",
    "fen": "8/8/p3k3/2K5/1P6/8/8/8 b - - 4 51",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1925 — Source: lichess.org/training/4zabE",
    "steps": [
      {
        "move": "e6d7",
        "uci": "e6d7",
        "auto": true
      },
      {
        "move": "c5b6",
        "uci": "c5b6"
      },
      {
        "move": "a6a5",
        "uci": "a6a5",
        "auto": true
      },
      {
        "move": "b6a5",
        "uci": "b6a5"
      },
      {
        "move": "d7c6",
        "uci": "d7c6",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      }
    ]
  },
  {
    "id": "pro-l1-561st",
    "name": "Pawn Endgame #49",
    "fen": "8/8/6p1/5pkp/8/4KPP1/7P/8 w - - 0 55",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2038 — Source: lichess.org/training/561sT",
    "steps": [
      {
        "move": "h2h3",
        "uci": "h2h3",
        "auto": true
      },
      {
        "move": "f5f4",
        "uci": "f5f4"
      },
      {
        "move": "e3f2",
        "uci": "e3f2",
        "auto": true
      },
      {
        "move": "f4g3",
        "uci": "f4g3"
      },
      {
        "move": "f2g3",
        "uci": "f2g3",
        "auto": true
      },
      {
        "move": "h5h4",
        "uci": "h5h4"
      }
    ]
  },
  {
    "id": "pro-l1-5czgt",
    "name": "Pawn Endgame #50",
    "fen": "8/5p2/8/6p1/4k1Pp/7P/4KP2/8 w - - 4 50",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1753 — Source: lichess.org/training/5Czgt",
    "steps": [
      {
        "move": "f2f3",
        "uci": "f2f3",
        "auto": true
      },
      {
        "move": "e4f4",
        "uci": "e4f4"
      },
      {
        "move": "e2f2",
        "uci": "e2f2",
        "auto": true
      },
      {
        "move": "f7f6",
        "uci": "f7f6"
      },
      {
        "move": "f2g2",
        "uci": "f2g2",
        "auto": true
      },
      {
        "move": "f4e3",
        "uci": "f4e3"
      },
      {
        "move": "g2f1",
        "uci": "g2f1",
        "auto": true
      },
      {
        "move": "e3f3",
        "uci": "e3f3"
      }
    ]
  },
  {
    "id": "pro-l1-5jbzo",
    "name": "Pawn Endgame #51",
    "fen": "8/8/6p1/p1k2p2/5P1p/1P3P1P/1PK5/8 w - - 5 55",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1711 — Source: lichess.org/training/5JbZO",
    "steps": [
      {
        "move": "c2b1",
        "uci": "c2b1",
        "auto": true
      },
      {
        "move": "c5d4",
        "uci": "c5d4"
      },
      {
        "move": "b1c2",
        "uci": "b1c2",
        "auto": true
      },
      {
        "move": "d4e3",
        "uci": "d4e3"
      },
      {
        "move": "b3b4",
        "uci": "b3b4",
        "auto": true
      },
      {
        "move": "a5b4",
        "uci": "a5b4"
      }
    ]
  },
  {
    "id": "pro-l1-5pjnj",
    "name": "Pawn Endgame #52",
    "fen": "8/8/8/1K2k3/1P1p2p1/2P3P1/6P1/8 w - - 0 75",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2084 — Source: lichess.org/training/5PJnj",
    "steps": [
      {
        "move": "b5a4",
        "uci": "b5a4",
        "auto": true
      },
      {
        "move": "d4d3",
        "uci": "d4d3"
      },
      {
        "move": "a4b3",
        "uci": "a4b3",
        "auto": true
      },
      {
        "move": "e5e4",
        "uci": "e5e4"
      },
      {
        "move": "b4b5",
        "uci": "b4b5",
        "auto": true
      },
      {
        "move": "e4e3",
        "uci": "e4e3"
      },
      {
        "move": "b5b6",
        "uci": "b5b6",
        "auto": true
      },
      {
        "move": "d3d2",
        "uci": "d3d2"
      },
      {
        "move": "b3c2",
        "uci": "b3c2",
        "auto": true
      },
      {
        "move": "e3e2",
        "uci": "e3e2"
      }
    ]
  },
  {
    "id": "pro-l1-5x266",
    "name": "Pawn Endgame #53",
    "fen": "8/8/5k2/5Pp1/5pK1/5P2/5P2/8 w - - 3 60",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1841 — Source: lichess.org/training/5X266",
    "steps": [
      {
        "move": "g4h5",
        "uci": "g4h5",
        "auto": true
      },
      {
        "move": "f6f5",
        "uci": "f6f5"
      },
      {
        "move": "h5h6",
        "uci": "h5h6",
        "auto": true
      },
      {
        "move": "g5g4",
        "uci": "g5g4"
      },
      {
        "move": "f3g4",
        "uci": "f3g4",
        "auto": true
      },
      {
        "move": "f5g4",
        "uci": "f5g4"
      },
      {
        "move": "h6g6",
        "uci": "h6g6",
        "auto": true
      },
      {
        "move": "f4f3",
        "uci": "f4f3"
      }
    ]
  },
  {
    "id": "pro-l1-5dgau",
    "name": "Pawn Endgame #54",
    "fen": "8/8/5kpp/2p5/2p2PP1/2K4P/8/8 b - - 1 63",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2013 — Source: lichess.org/training/5dgau",
    "steps": [
      {
        "move": "h6h5",
        "uci": "h6h5",
        "auto": true
      },
      {
        "move": "c3c4",
        "uci": "c3c4"
      },
      {
        "move": "f6e6",
        "uci": "f6e6",
        "auto": true
      },
      {
        "move": "c4c5",
        "uci": "c4c5"
      },
      {
        "move": "h5g4",
        "uci": "h5g4",
        "auto": true
      },
      {
        "move": "h3g4",
        "uci": "h3g4"
      }
    ]
  },
  {
    "id": "pro-l1-5jopi",
    "name": "Pawn Endgame #55",
    "fen": "8/8/5p2/4k1p1/4P3/4KP2/8/8 w - - 22 64",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2067 — Source: lichess.org/training/5jOpI",
    "steps": [
      {
        "move": "e3d3",
        "uci": "e3d3",
        "auto": true
      },
      {
        "move": "e5f4",
        "uci": "e5f4"
      },
      {
        "move": "d3e2",
        "uci": "d3e2",
        "auto": true
      },
      {
        "move": "g5g4",
        "uci": "g5g4"
      },
      {
        "move": "f3g4",
        "uci": "f3g4",
        "auto": true
      },
      {
        "move": "f4e4",
        "uci": "f4e4"
      }
    ]
  },
  {
    "id": "pro-l1-5qztu",
    "name": "Pawn Endgame #56",
    "fen": "8/1p4p1/2p1p1P1/p3P3/2PPP3/1k6/3K4/8 b - - 1 39",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1732 — Source: lichess.org/training/5qztu",
    "steps": [
      {
        "move": "b3b2",
        "uci": "b3b2",
        "auto": true
      },
      {
        "move": "d4d5",
        "uci": "d4d5"
      },
      {
        "move": "a5a4",
        "uci": "a5a4",
        "auto": true
      },
      {
        "move": "d5d6",
        "uci": "d5d6"
      },
      {
        "move": "a4a3",
        "uci": "a4a3",
        "auto": true
      },
      {
        "move": "d6d7",
        "uci": "d6d7"
      }
    ]
  },
  {
    "id": "pro-l1-5xqwq",
    "name": "Pawn Endgame #57",
    "fen": "8/8/5pp1/8/3k2KP/8/5P2/8 b - - 0 67",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2059 — Source: lichess.org/training/5xQwq",
    "steps": [
      {
        "move": "d4e4",
        "uci": "d4e4",
        "auto": true
      },
      {
        "move": "f2f4",
        "uci": "f2f4"
      },
      {
        "move": "f6f5",
        "uci": "f6f5",
        "auto": true
      },
      {
        "move": "g4g5",
        "uci": "g4g5"
      },
      {
        "move": "e4e3",
        "uci": "e4e3",
        "auto": true
      },
      {
        "move": "g5g6",
        "uci": "g5g6"
      },
      {
        "move": "e3f4",
        "uci": "e3f4",
        "auto": true
      },
      {
        "move": "h4h5",
        "uci": "h4h5"
      },
      {
        "move": "f4e4",
        "uci": "f4e4",
        "auto": true
      },
      {
        "move": "h5h6",
        "uci": "h5h6"
      },
      {
        "move": "f5f4",
        "uci": "f5f4",
        "auto": true
      },
      {
        "move": "h6h7",
        "uci": "h6h7"
      }
    ]
  },
  {
    "id": "pro-l1-63njt",
    "name": "Pawn Endgame #58",
    "fen": "8/4k1p1/7p/4KP1P/8/8/8/8 w - - 5 51",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1930 — Source: lichess.org/training/63NJT",
    "steps": [
      {
        "move": "e5f4",
        "uci": "e5f4",
        "auto": true
      },
      {
        "move": "e7f6",
        "uci": "e7f6"
      },
      {
        "move": "f4g4",
        "uci": "f4g4",
        "auto": true
      },
      {
        "move": "f6e5",
        "uci": "f6e5"
      },
      {
        "move": "f5f6",
        "uci": "f5f6",
        "auto": true
      },
      {
        "move": "g7f6",
        "uci": "g7f6"
      }
    ]
  },
  {
    "id": "pro-l1-6ab0g",
    "name": "Pawn Endgame #59",
    "fen": "8/8/4kp2/6pp/4PKP1/7P/8/8 w - - 0 46",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1853 — Source: lichess.org/training/6AB0g",
    "steps": [
      {
        "move": "f4e3",
        "uci": "f4e3",
        "auto": true
      },
      {
        "move": "h5g4",
        "uci": "h5g4"
      },
      {
        "move": "h3g4",
        "uci": "h3g4",
        "auto": true
      },
      {
        "move": "e6e5",
        "uci": "e6e5"
      },
      {
        "move": "e3d3",
        "uci": "e3d3",
        "auto": true
      },
      {
        "move": "e5f4",
        "uci": "e5f4"
      }
    ]
  },
  {
    "id": "pro-l1-6gh7z",
    "name": "Pawn Endgame #60",
    "fen": "8/8/p6p/1k2p1p1/1P2P1P1/1K5P/8/8 b - - 3 44",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1979 — Source: lichess.org/training/6Gh7Z",
    "steps": [
      {
        "move": "b5b6",
        "uci": "b5b6",
        "auto": true
      },
      {
        "move": "b3a4",
        "uci": "b3a4"
      },
      {
        "move": "b6c7",
        "uci": "b6c7",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      },
      {
        "move": "c7b7",
        "uci": "c7b7",
        "auto": true
      },
      {
        "move": "b4b5",
        "uci": "b4b5"
      },
      {
        "move": "a6b5",
        "uci": "a6b5",
        "auto": true
      },
      {
        "move": "a5b5",
        "uci": "a5b5"
      },
      {
        "move": "b7c7",
        "uci": "b7c7",
        "auto": true
      },
      {
        "move": "b5c5",
        "uci": "b5c5"
      }
    ]
  },
  {
    "id": "pro-l1-6nzmv",
    "name": "Pawn Endgame #61",
    "fen": "8/p7/8/1np1kp2/P1P4p/4K2P/6P1/8 w - - 0 44",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1734 — Source: lichess.org/training/6Nzmv",
    "steps": [
      {
        "move": "a4b5",
        "uci": "a4b5",
        "auto": true
      },
      {
        "move": "f5f4",
        "uci": "f5f4"
      },
      {
        "move": "e3d3",
        "uci": "e3d3",
        "auto": true
      },
      {
        "move": "e5f5",
        "uci": "e5f5"
      }
    ]
  },
  {
    "id": "pro-l1-6uiwe",
    "name": "Pawn Endgame #62",
    "fen": "8/5k2/1p5p/p1pp1pPP/P4P2/1PP5/2K5/8 w - - 5 43",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2080 — Source: lichess.org/training/6UIWE",
    "steps": [
      {
        "move": "b3b4",
        "uci": "b3b4",
        "auto": true
      },
      {
        "move": "h6g5",
        "uci": "h6g5"
      },
      {
        "move": "b4c5",
        "uci": "b4c5",
        "auto": true
      },
      {
        "move": "b6c5",
        "uci": "b6c5"
      }
    ]
  },
  {
    "id": "pro-l1-6b2vn",
    "name": "Pawn Endgame #63",
    "fen": "8/8/4p1p1/3kP3/2p2PP1/3K4/8/8 w - - 0 49",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1836 — Source: lichess.org/training/6b2vn",
    "steps": [
      {
        "move": "d3c3",
        "uci": "d3c3",
        "auto": true
      },
      {
        "move": "d5e4",
        "uci": "d5e4"
      },
      {
        "move": "f4f5",
        "uci": "f4f5",
        "auto": true
      },
      {
        "move": "g6f5",
        "uci": "g6f5"
      },
      {
        "move": "g4f5",
        "uci": "g4f5",
        "auto": true
      },
      {
        "move": "e4f5",
        "uci": "e4f5"
      }
    ]
  },
  {
    "id": "pro-l1-6hoip",
    "name": "Pawn Endgame #64",
    "fen": "8/1pp5/3p1k2/p2Pp2p/P3K2P/1PP3P1/8/8 b - - 0 36",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2079 — Source: lichess.org/training/6hoIP",
    "steps": [
      {
        "move": "c7c6",
        "uci": "c7c6",
        "auto": true
      },
      {
        "move": "d5c6",
        "uci": "d5c6"
      },
      {
        "move": "b7c6",
        "uci": "b7c6",
        "auto": true
      },
      {
        "move": "b3b4",
        "uci": "b3b4"
      },
      {
        "move": "a5b4",
        "uci": "a5b4",
        "auto": true
      },
      {
        "move": "c3b4",
        "uci": "c3b4"
      }
    ]
  },
  {
    "id": "pro-l1-6ob5b",
    "name": "Pawn Endgame #65",
    "fen": "8/3k3p/4p1p1/3pP3/1ppP4/8/PP1K2PP/8 w - - 6 33",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1901 — Source: lichess.org/training/6oB5B",
    "steps": [
      {
        "move": "a2a3",
        "uci": "a2a3",
        "auto": true
      },
      {
        "move": "b4a3",
        "uci": "b4a3"
      },
      {
        "move": "b2a3",
        "uci": "b2a3",
        "auto": true
      },
      {
        "move": "d7c6",
        "uci": "d7c6"
      }
    ]
  },
  {
    "id": "pro-l1-6vijj",
    "name": "Pawn Endgame #66",
    "fen": "8/3k4/4pP2/8/1p1K4/1P6/8/8 b - - 1 59",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2030 — Source: lichess.org/training/6vIjj",
    "steps": [
      {
        "move": "d7d6",
        "uci": "d7d6",
        "auto": true
      },
      {
        "move": "d4e4",
        "uci": "d4e4"
      },
      {
        "move": "d6d7",
        "uci": "d6d7",
        "auto": true
      },
      {
        "move": "e4e5",
        "uci": "e4e5"
      }
    ]
  },
  {
    "id": "pro-l1-72u2a",
    "name": "Pawn Endgame #67",
    "fen": "4k3/8/1p3P2/3K3p/7P/8/8/8 w - - 1 47",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1734 — Source: lichess.org/training/72U2a",
    "steps": [
      {
        "move": "d5d6",
        "uci": "d5d6",
        "auto": true
      },
      {
        "move": "e8f7",
        "uci": "e8f7"
      },
      {
        "move": "d6d5",
        "uci": "d6d5",
        "auto": true
      },
      {
        "move": "f7f6",
        "uci": "f7f6"
      }
    ]
  },
  {
    "id": "pro-l1-78tvf",
    "name": "Pawn Endgame #68",
    "fen": "8/8/8/3k2pp/3P1p2/4K2P/6P1/8 w - - 0 45",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1953 — Source: lichess.org/training/78tvf",
    "steps": [
      {
        "move": "e3d3",
        "uci": "e3d3",
        "auto": true
      },
      {
        "move": "g5g4",
        "uci": "g5g4"
      },
      {
        "move": "h3g4",
        "uci": "h3g4",
        "auto": true
      },
      {
        "move": "h5g4",
        "uci": "h5g4"
      },
      {
        "move": "g2g3",
        "uci": "g2g3",
        "auto": true
      },
      {
        "move": "f4f3",
        "uci": "f4f3"
      }
    ]
  },
  {
    "id": "pro-l1-7fgdq",
    "name": "Pawn Endgame #69",
    "fen": "8/8/1p6/p2pPk2/2pPpP2/1PP3K1/P7/8 w - - 0 35",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1961 — Source: lichess.org/training/7FGDQ",
    "steps": [
      {
        "move": "g3f2",
        "uci": "g3f2",
        "auto": true
      },
      {
        "move": "c4b3",
        "uci": "c4b3"
      },
      {
        "move": "a2b3",
        "uci": "a2b3",
        "auto": true
      },
      {
        "move": "b6b5",
        "uci": "b6b5"
      }
    ]
  },
  {
    "id": "pro-l1-7lo6d",
    "name": "Pawn Endgame #70",
    "fen": "8/4k3/1p1pp2p/2p2P2/P1P1K2P/8/1P6/8 b - - 0 46",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1815 — Source: lichess.org/training/7Lo6d",
    "steps": [
      {
        "move": "e7f6",
        "uci": "e7f6",
        "auto": true
      },
      {
        "move": "f5e6",
        "uci": "f5e6"
      },
      {
        "move": "f6e6",
        "uci": "f6e6",
        "auto": true
      },
      {
        "move": "h4h5",
        "uci": "h4h5"
      }
    ]
  },
  {
    "id": "pro-l1-7rytj",
    "name": "Pawn Endgame #71",
    "fen": "6k1/pp6/2p2KP1/8/PP6/8/8/8 w - - 1 56",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1987 — Source: lichess.org/training/7RYtj",
    "steps": [
      {
        "move": "f6e7",
        "uci": "f6e7",
        "auto": true
      },
      {
        "move": "a7a5",
        "uci": "a7a5"
      },
      {
        "move": "b4a5",
        "uci": "b4a5",
        "auto": true
      },
      {
        "move": "c6c5",
        "uci": "c6c5"
      },
      {
        "move": "e7d6",
        "uci": "e7d6",
        "auto": true
      },
      {
        "move": "c5c4",
        "uci": "c5c4"
      },
      {
        "move": "d6c7",
        "uci": "d6c7",
        "auto": true
      },
      {
        "move": "c4c3",
        "uci": "c4c3"
      },
      {
        "move": "c7b7",
        "uci": "c7b7",
        "auto": true
      },
      {
        "move": "c3c2",
        "uci": "c3c2"
      },
      {
        "move": "a5a6",
        "uci": "a5a6",
        "auto": true
      },
      {
        "move": "c2c1q",
        "uci": "c2c1q"
      }
    ]
  },
  {
    "id": "pro-l1-7xogs",
    "name": "Pawn Endgame #72",
    "fen": "8/8/8/5pp1/8/3K1kP1/7P/8 w - - 0 58",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2018 — Source: lichess.org/training/7XOgS",
    "steps": [
      {
        "move": "d3d4",
        "uci": "d3d4",
        "auto": true
      },
      {
        "move": "f5f4",
        "uci": "f5f4"
      },
      {
        "move": "g3f4",
        "uci": "g3f4",
        "auto": true
      },
      {
        "move": "g5f4",
        "uci": "g5f4"
      }
    ]
  },
  {
    "id": "pro-l1-7f26v",
    "name": "Pawn Endgame #73",
    "fen": "8/5p2/1p1pp3/p2P1k1p/P4P2/1P2K1PP/8/8 b - - 1 37",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1934 — Source: lichess.org/training/7f26v",
    "steps": [
      {
        "move": "e6d5",
        "uci": "e6d5",
        "auto": true
      },
      {
        "move": "e3d4",
        "uci": "e3d4"
      },
      {
        "move": "h5h4",
        "uci": "h5h4",
        "auto": true
      },
      {
        "move": "g3h4",
        "uci": "g3h4"
      },
      {
        "move": "f5f4",
        "uci": "f5f4",
        "auto": true
      },
      {
        "move": "d4d5",
        "uci": "d4d5"
      }
    ]
  },
  {
    "id": "pro-l1-7kkab",
    "name": "Pawn Endgame #74",
    "fen": "8/6p1/3pk2p/p1p2p2/2P2P1P/1P1K2P1/P7/8 b - - 1 38",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2053 — Source: lichess.org/training/7kkab",
    "steps": [
      {
        "move": "d6d5",
        "uci": "d6d5",
        "auto": true
      },
      {
        "move": "c4d5",
        "uci": "c4d5"
      },
      {
        "move": "e6d5",
        "uci": "e6d5",
        "auto": true
      },
      {
        "move": "h4h5",
        "uci": "h4h5"
      }
    ]
  },
  {
    "id": "pro-l1-7qytw",
    "name": "Pawn Endgame #75",
    "fen": "8/p7/1p3p2/7p/PPkp3P/5PP1/3K4/8 b - - 1 41",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1720 — Source: lichess.org/training/7qytw",
    "steps": [
      {
        "move": "c4b4",
        "uci": "c4b4",
        "auto": true
      },
      {
        "move": "g3g4",
        "uci": "g3g4"
      },
      {
        "move": "h5g4",
        "uci": "h5g4",
        "auto": true
      },
      {
        "move": "f3g4",
        "uci": "f3g4"
      }
    ]
  },
  {
    "id": "pro-l1-7xp7u",
    "name": "Pawn Endgame #76",
    "fen": "8/8/6p1/p4p1p/1k3P1P/1P4P1/2K5/8 b - - 4 50",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1761 — Source: lichess.org/training/7xP7U",
    "steps": [
      {
        "move": "b4a3",
        "uci": "b4a3",
        "auto": true
      },
      {
        "move": "c2c3",
        "uci": "c2c3"
      },
      {
        "move": "a3a2",
        "uci": "a3a2",
        "auto": true
      },
      {
        "move": "b3b4",
        "uci": "b3b4"
      },
      {
        "move": "a5b4",
        "uci": "a5b4",
        "auto": true
      },
      {
        "move": "c3b4",
        "uci": "c3b4"
      }
    ]
  },
  {
    "id": "pro-l1-84bp8",
    "name": "Pawn Endgame #77",
    "fen": "8/2p2k2/1p6/8/2P1K1p1/6P1/7P/8 w - - 0 43",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2077 — Source: lichess.org/training/84bp8",
    "steps": [
      {
        "move": "e4d5",
        "uci": "e4d5",
        "auto": true
      },
      {
        "move": "f7e7",
        "uci": "f7e7"
      },
      {
        "move": "d5e5",
        "uci": "d5e5",
        "auto": true
      },
      {
        "move": "c7c6",
        "uci": "c7c6"
      },
      {
        "move": "e5f5",
        "uci": "e5f5",
        "auto": true
      },
      {
        "move": "b6b5",
        "uci": "b6b5"
      },
      {
        "move": "c4b5",
        "uci": "c4b5",
        "auto": true
      },
      {
        "move": "c6b5",
        "uci": "c6b5"
      }
    ]
  },
  {
    "id": "pro-l1-8apfi",
    "name": "Pawn Endgame #78",
    "fen": "8/7p/pp5K/2p4P/P1P3k1/8/2P5/8 w - - 0 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1859 — Source: lichess.org/training/8ApFI",
    "steps": [
      {
        "move": "c2c3",
        "uci": "c2c3",
        "auto": true
      },
      {
        "move": "a6a5",
        "uci": "a6a5"
      },
      {
        "move": "h6g7",
        "uci": "h6g7",
        "auto": true
      },
      {
        "move": "g4h5",
        "uci": "g4h5"
      }
    ]
  },
  {
    "id": "pro-l1-8grqn",
    "name": "Pawn Endgame #79",
    "fen": "8/5pp1/2Kpk3/p6p/4PP1P/P7/7P/8 w - - 6 37",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1865 — Source: lichess.org/training/8GRQN",
    "steps": [
      {
        "move": "c6b5",
        "uci": "c6b5",
        "auto": true
      },
      {
        "move": "f7f5",
        "uci": "f7f5"
      },
      {
        "move": "b5a5",
        "uci": "b5a5",
        "auto": true
      },
      {
        "move": "f5e4",
        "uci": "f5e4"
      }
    ]
  },
  {
    "id": "pro-l1-8moyv",
    "name": "Pawn Endgame #80",
    "fen": "8/8/8/p2p4/2p1k3/P1P1P3/4K3/8 w - - 2 50",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1813 — Source: lichess.org/training/8Moyv",
    "steps": [
      {
        "move": "e2d2",
        "uci": "e2d2",
        "auto": true
      },
      {
        "move": "e4f3",
        "uci": "e4f3"
      },
      {
        "move": "a3a4",
        "uci": "a3a4",
        "auto": true
      },
      {
        "move": "f3f2",
        "uci": "f3f2"
      }
    ]
  },
  {
    "id": "pro-l1-8u63q",
    "name": "Pawn Endgame #81",
    "fen": "8/4k3/p7/2pPp1pp/8/P2P1KPP/8/8 b - - 0 34",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1783 — Source: lichess.org/training/8U63q",
    "steps": [
      {
        "move": "e7d6",
        "uci": "e7d6",
        "auto": true
      },
      {
        "move": "f3e4",
        "uci": "f3e4"
      },
      {
        "move": "a6a5",
        "uci": "a6a5",
        "auto": true
      },
      {
        "move": "a3a4",
        "uci": "a3a4"
      },
      {
        "move": "d6d7",
        "uci": "d6d7",
        "auto": true
      },
      {
        "move": "e4e5",
        "uci": "e4e5"
      }
    ]
  },
  {
    "id": "pro-l1-8b7ko",
    "name": "Pawn Endgame #82",
    "fen": "8/8/p7/5p2/2P2p1k/P7/4K3/8 b - - 0 50",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1839 — Source: lichess.org/training/8b7ko",
    "steps": [
      {
        "move": "h4g4",
        "uci": "h4g4",
        "auto": true
      },
      {
        "move": "c4c5",
        "uci": "c4c5"
      },
      {
        "move": "g4g3",
        "uci": "g4g3",
        "auto": true
      },
      {
        "move": "e2f1",
        "uci": "e2f1"
      }
    ]
  },
  {
    "id": "pro-l1-8gpod",
    "name": "Pawn Endgame #83",
    "fen": "8/3k1p1p/3Pp3/1K2P1p1/6P1/7P/8/8 w - - 0 44",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1947 — Source: lichess.org/training/8gpoD",
    "steps": [
      {
        "move": "b5b6",
        "uci": "b5b6",
        "auto": true
      },
      {
        "move": "f7f6",
        "uci": "f7f6"
      },
      {
        "move": "e5f6",
        "uci": "e5f6",
        "auto": true
      },
      {
        "move": "d7d6",
        "uci": "d7d6"
      },
      {
        "move": "f6f7",
        "uci": "f6f7",
        "auto": true
      },
      {
        "move": "d6e7",
        "uci": "d6e7"
      }
    ]
  },
  {
    "id": "pro-l1-8nmpo",
    "name": "Pawn Endgame #84",
    "fen": "8/8/4p1p1/ppk1P3/4K1Pp/PP5P/8/8 w - - 3 43",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1811 — Source: lichess.org/training/8nMpO",
    "steps": [
      {
        "move": "g4g5",
        "uci": "g4g5",
        "auto": true
      },
      {
        "move": "a5a4",
        "uci": "a5a4"
      },
      {
        "move": "b3a4",
        "uci": "b3a4",
        "auto": true
      },
      {
        "move": "b5a4",
        "uci": "b5a4"
      },
      {
        "move": "e4d3",
        "uci": "e4d3",
        "auto": true
      },
      {
        "move": "c5d5",
        "uci": "c5d5"
      }
    ]
  },
  {
    "id": "pro-l1-8trox",
    "name": "Pawn Endgame #85",
    "fen": "8/1p6/6p1/p2Pk1PP/P1K2p2/8/8/8 b - - 0 41",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2043 — Source: lichess.org/training/8trOx",
    "steps": [
      {
        "move": "g6h5",
        "uci": "g6h5",
        "auto": true
      },
      {
        "move": "g5g6",
        "uci": "g5g6"
      },
      {
        "move": "f4f3",
        "uci": "f4f3",
        "auto": true
      },
      {
        "move": "c4d3",
        "uci": "c4d3"
      }
    ]
  },
  {
    "id": "pro-l1-8zs1e",
    "name": "Pawn Endgame #86",
    "fen": "8/8/ppp5/3k1p1p/3P1P1P/PP1K4/8/8 w - - 0 37",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1808 — Source: lichess.org/training/8zS1e",
    "steps": [
      {
        "move": "b3b4",
        "uci": "b3b4",
        "auto": true
      },
      {
        "move": "b6b5",
        "uci": "b6b5"
      },
      {
        "move": "d3c3",
        "uci": "d3c3",
        "auto": true
      },
      {
        "move": "d5e4",
        "uci": "d5e4"
      }
    ]
  },
  {
    "id": "pro-l1-963lj",
    "name": "Pawn Endgame #87",
    "fen": "8/8/3k1p2/1p1pp2p/7P/2PK2P1/1P4P1/8 b - - 1 28",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1974 — Source: lichess.org/training/963lj",
    "steps": [
      {
        "move": "d6c5",
        "uci": "d6c5",
        "auto": true
      },
      {
        "move": "g3g4",
        "uci": "g3g4"
      },
      {
        "move": "c5d6",
        "uci": "c5d6",
        "auto": true
      },
      {
        "move": "g4h5",
        "uci": "g4h5"
      }
    ]
  },
  {
    "id": "pro-l1-9df86",
    "name": "Pawn Endgame #88",
    "fen": "8/p7/1p6/1Pk4p/3p1P1P/3K4/1P6/8 w - - 1 46",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1855 — Source: lichess.org/training/9DF86",
    "steps": [
      {
        "move": "b2b4",
        "uci": "b2b4",
        "auto": true
      },
      {
        "move": "c5d5",
        "uci": "c5d5"
      },
      {
        "move": "f4f5",
        "uci": "f4f5",
        "auto": true
      },
      {
        "move": "d5e5",
        "uci": "d5e5"
      },
      {
        "move": "f5f6",
        "uci": "f5f6",
        "auto": true
      },
      {
        "move": "e5f6",
        "uci": "e5f6"
      }
    ]
  },
  {
    "id": "pro-l1-9jhrr",
    "name": "Pawn Endgame #89",
    "fen": "8/5k2/8/8/P1K2p2/8/8/8 b - - 0 59",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2091 — Source: lichess.org/training/9JhrR",
    "steps": [
      {
        "move": "f7f6",
        "uci": "f7f6",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      },
      {
        "move": "f6e5",
        "uci": "f6e5",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      },
      {
        "move": "f4f3",
        "uci": "f4f3",
        "auto": true
      },
      {
        "move": "c4d3",
        "uci": "c4d3"
      },
      {
        "move": "f3f2",
        "uci": "f3f2",
        "auto": true
      },
      {
        "move": "d3e2",
        "uci": "d3e2"
      },
      {
        "move": "f2f1q",
        "uci": "f2f1q",
        "auto": true
      },
      {
        "move": "e2f1",
        "uci": "e2f1"
      }
    ]
  },
  {
    "id": "pro-l1-9pivh",
    "name": "Pawn Endgame #90",
    "fen": "8/8/7p/5pp1/4k3/6PP/5P2/3K4 w - - 7 54",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1797 — Source: lichess.org/training/9PIVH",
    "steps": [
      {
        "move": "d1e1",
        "uci": "d1e1",
        "auto": true
      },
      {
        "move": "e4f3",
        "uci": "e4f3"
      },
      {
        "move": "e1f1",
        "uci": "e1f1",
        "auto": true
      },
      {
        "move": "h6h5",
        "uci": "h6h5"
      }
    ]
  },
  {
    "id": "pro-l1-9uuvb",
    "name": "Pawn Endgame #91",
    "fen": "8/8/1p2k2p/p1p3p1/P1P1KpP1/1P3P1P/8/8 w - - 0 36",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1961 — Source: lichess.org/training/9UuVB",
    "steps": [
      {
        "move": "h3h4",
        "uci": "h3h4",
        "auto": true
      },
      {
        "move": "g5h4",
        "uci": "g5h4"
      },
      {
        "move": "e4f4",
        "uci": "e4f4",
        "auto": true
      },
      {
        "move": "e6f6",
        "uci": "e6f6"
      },
      {
        "move": "f4e3",
        "uci": "f4e3",
        "auto": true
      },
      {
        "move": "f6g5",
        "uci": "f6g5"
      }
    ]
  },
  {
    "id": "pro-l1-9bcg1",
    "name": "Pawn Endgame #92",
    "fen": "8/8/5K2/6p1/6kp/6P1/7P/8 w - - 1 44",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1763 — Source: lichess.org/training/9bcg1",
    "steps": [
      {
        "move": "f6g6",
        "uci": "f6g6",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      },
      {
        "move": "g6f6",
        "uci": "g6f6",
        "auto": true
      },
      {
        "move": "g4f3",
        "uci": "g4f3"
      },
      {
        "move": "f6g5",
        "uci": "f6g5",
        "auto": true
      },
      {
        "move": "f3g2",
        "uci": "f3g2"
      },
      {
        "move": "g5f4",
        "uci": "g5f4",
        "auto": true
      },
      {
        "move": "g2h2",
        "uci": "g2h2"
      },
      {
        "move": "f4f3",
        "uci": "f4f3",
        "auto": true
      },
      {
        "move": "h2g1",
        "uci": "h2g1"
      },
      {
        "move": "g3g4",
        "uci": "g3g4",
        "auto": true
      },
      {
        "move": "h3h2",
        "uci": "h3h2"
      }
    ]
  },
  {
    "id": "pro-l1-9ijnl",
    "name": "Pawn Endgame #93",
    "fen": "8/8/6p1/7p/5k2/5P1P/5K2/8 w - - 0 52",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1750 — Source: lichess.org/training/9iJnL",
    "steps": [
      {
        "move": "f2g2",
        "uci": "f2g2",
        "auto": true
      },
      {
        "move": "h5h4",
        "uci": "h5h4"
      },
      {
        "move": "g2f2",
        "uci": "g2f2",
        "auto": true
      },
      {
        "move": "g6g5",
        "uci": "g6g5"
      },
      {
        "move": "f2g2",
        "uci": "f2g2",
        "auto": true
      },
      {
        "move": "f4e3",
        "uci": "f4e3"
      }
    ]
  },
  {
    "id": "pro-l1-9oq9z",
    "name": "Pawn Endgame #94",
    "fen": "8/8/4p3/5p2/4kPpK/6P1/7P/8 w - - 4 69",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1714 — Source: lichess.org/training/9oQ9Z",
    "steps": [
      {
        "move": "h2h3",
        "uci": "h2h3",
        "auto": true
      },
      {
        "move": "e4f3",
        "uci": "e4f3"
      },
      {
        "move": "h3g4",
        "uci": "h3g4",
        "auto": true
      },
      {
        "move": "f5g4",
        "uci": "f5g4"
      },
      {
        "move": "h4h5",
        "uci": "h4h5",
        "auto": true
      },
      {
        "move": "f3g3",
        "uci": "f3g3"
      },
      {
        "move": "f4f5",
        "uci": "f4f5",
        "auto": true
      },
      {
        "move": "e6f5",
        "uci": "e6f5"
      }
    ]
  },
  {
    "id": "pro-l1-9uyic",
    "name": "Pawn Endgame #95",
    "fen": "8/4k3/6Kp/8/5P2/8/8/8 b - - 1 51",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1760 — Source: lichess.org/training/9uYIC",
    "steps": [
      {
        "move": "e7e6",
        "uci": "e7e6",
        "auto": true
      },
      {
        "move": "f4f5",
        "uci": "f4f5"
      },
      {
        "move": "e6e7",
        "uci": "e6e7",
        "auto": true
      },
      {
        "move": "g6g7",
        "uci": "g6g7"
      },
      {
        "move": "h6h5",
        "uci": "h6h5",
        "auto": true
      },
      {
        "move": "f5f6",
        "uci": "f5f6"
      }
    ]
  },
  {
    "id": "pro-l1-9znc2",
    "name": "Pawn Endgame #96",
    "fen": "8/ppp5/8/PPP1p3/4Kpk1/8/7P/8 b - - 0 37",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1723 — Source: lichess.org/training/9zNc2",
    "steps": [
      {
        "move": "g4h3",
        "uci": "g4h3",
        "auto": true
      },
      {
        "move": "b5b6",
        "uci": "b5b6"
      },
      {
        "move": "a7b6",
        "uci": "a7b6",
        "auto": true
      },
      {
        "move": "c5c6",
        "uci": "c5c6"
      },
      {
        "move": "b7c6",
        "uci": "b7c6",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      },
      {
        "move": "h3g2",
        "uci": "h3g2",
        "auto": true
      },
      {
        "move": "a6a7",
        "uci": "a6a7"
      },
      {
        "move": "f4f3",
        "uci": "f4f3",
        "auto": true
      },
      {
        "move": "a7a8q",
        "uci": "a7a8q"
      }
    ]
  },
  {
    "id": "pro-l1-a6abn",
    "name": "Pawn Endgame #97",
    "fen": "8/8/5pp1/1p1k3p/3P1P1P/P2K4/8/8 w - - 0 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1894 — Source: lichess.org/training/A6Abn",
    "steps": [
      {
        "move": "d3c3",
        "uci": "d3c3",
        "auto": true
      },
      {
        "move": "d5e4",
        "uci": "d5e4"
      },
      {
        "move": "d4d5",
        "uci": "d4d5",
        "auto": true
      },
      {
        "move": "e4d5",
        "uci": "e4d5"
      }
    ]
  },
  {
    "id": "pro-l1-adgjg",
    "name": "Pawn Endgame #98",
    "fen": "8/8/1pppk3/p7/2PPK3/1P6/P7/8 b - - 4 44",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2035 — Source: lichess.org/training/ADGjG",
    "steps": [
      {
        "move": "d6d5",
        "uci": "d6d5",
        "auto": true
      },
      {
        "move": "c4d5",
        "uci": "c4d5"
      },
      {
        "move": "c6d5",
        "uci": "c6d5",
        "auto": true
      },
      {
        "move": "e4f4",
        "uci": "e4f4"
      },
      {
        "move": "e6f6",
        "uci": "e6f6",
        "auto": true
      },
      {
        "move": "a2a4",
        "uci": "a2a4"
      }
    ]
  },
  {
    "id": "pro-l1-ainie",
    "name": "Pawn Endgame #99",
    "fen": "2k5/K7/7p/P4pp1/5P2/6PP/8/8 w - - 0 60",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2094 — Source: lichess.org/training/AINiE",
    "steps": [
      {
        "move": "f4g5",
        "uci": "f4g5",
        "auto": true
      },
      {
        "move": "h6g5",
        "uci": "h6g5"
      },
      {
        "move": "h3h4",
        "uci": "h3h4",
        "auto": true
      },
      {
        "move": "f5f4",
        "uci": "f5f4"
      },
      {
        "move": "h4h5",
        "uci": "h4h5",
        "auto": true
      },
      {
        "move": "f4g3",
        "uci": "f4g3"
      },
      {
        "move": "h5h6",
        "uci": "h5h6",
        "auto": true
      },
      {
        "move": "g3g2",
        "uci": "g3g2"
      }
    ]
  },
  {
    "id": "pro-l1-ao8sr",
    "name": "Pawn Endgame #100",
    "fen": "8/8/8/3pk3/1p5P/5K2/2P5/8 w - - 0 52",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1926 — Source: lichess.org/training/AO8Sr",
    "steps": [
      {
        "move": "f3g4",
        "uci": "f3g4",
        "auto": true
      },
      {
        "move": "d5d4",
        "uci": "d5d4"
      },
      {
        "move": "g4f3",
        "uci": "g4f3",
        "auto": true
      },
      {
        "move": "d4d3",
        "uci": "d4d3"
      },
      {
        "move": "f3e3",
        "uci": "f3e3",
        "auto": true
      },
      {
        "move": "d3c2",
        "uci": "d3c2"
      },
      {
        "move": "e3d2",
        "uci": "e3d2",
        "auto": true
      },
      {
        "move": "b4b3",
        "uci": "b4b3"
      }
    ]
  },
  {
    "id": "pro-l1-ava0p",
    "name": "Pawn Endgame #101",
    "fen": "8/8/pp1k2pp/2p5/1PPK2PP/P7/8/8 w - - 0 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1735 — Source: lichess.org/training/AVA0p",
    "steps": [
      {
        "move": "d4e4",
        "uci": "d4e4",
        "auto": true
      },
      {
        "move": "c5b4",
        "uci": "c5b4"
      },
      {
        "move": "a3b4",
        "uci": "a3b4",
        "auto": true
      },
      {
        "move": "a6a5",
        "uci": "a6a5"
      }
    ]
  },
  {
    "id": "pro-l1-actlp",
    "name": "Pawn Endgame #102",
    "fen": "8/4p3/2pk4/p1p2P2/2P2K2/1P6/8/8 b - - 2 41",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1972 — Source: lichess.org/training/AcTLp",
    "steps": [
      {
        "move": "e7e5",
        "uci": "e7e5",
        "auto": true
      },
      {
        "move": "f4e4",
        "uci": "f4e4"
      },
      {
        "move": "d6d7",
        "uci": "d6d7",
        "auto": true
      },
      {
        "move": "e4e5",
        "uci": "e4e5"
      }
    ]
  },
  {
    "id": "pro-l1-ak3h2",
    "name": "Pawn Endgame #103",
    "fen": "8/8/2p1pk2/p1P1p3/2K1Pp1p/P4P2/6PP/8 b - - 0 32",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1993 — Source: lichess.org/training/Ak3H2",
    "steps": [
      {
        "move": "f6g5",
        "uci": "f6g5",
        "auto": true
      },
      {
        "move": "h2h3",
        "uci": "h2h3"
      },
      {
        "move": "g5f6",
        "uci": "g5f6",
        "auto": true
      },
      {
        "move": "c4b3",
        "uci": "c4b3"
      },
      {
        "move": "f6e7",
        "uci": "f6e7",
        "auto": true
      },
      {
        "move": "b3a4",
        "uci": "b3a4"
      },
      {
        "move": "e7d7",
        "uci": "e7d7",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      },
      {
        "move": "d7c7",
        "uci": "d7c7",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      }
    ]
  },
  {
    "id": "pro-l1-apuiy",
    "name": "Pawn Endgame #104",
    "fen": "8/8/1k6/1P6/2K2ppp/8/5PPP/8 w - - 0 38",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1830 — Source: lichess.org/training/ApuIy",
    "steps": [
      {
        "move": "c4b4",
        "uci": "c4b4",
        "auto": true
      },
      {
        "move": "g4g3",
        "uci": "g4g3"
      },
      {
        "move": "h2g3",
        "uci": "h2g3",
        "auto": true
      },
      {
        "move": "f4f3",
        "uci": "f4f3"
      },
      {
        "move": "g2f3",
        "uci": "g2f3",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      }
    ]
  },
  {
    "id": "pro-l1-avtll",
    "name": "Pawn Endgame #105",
    "fen": "8/8/2p2pp1/3k2p1/pP3P1P/P2K4/8/8 w - - 0 50",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1766 — Source: lichess.org/training/AvTLL",
    "steps": [
      {
        "move": "h4g5",
        "uci": "h4g5",
        "auto": true
      },
      {
        "move": "f6f5",
        "uci": "f6f5"
      },
      {
        "move": "d3c3",
        "uci": "d3c3",
        "auto": true
      },
      {
        "move": "d5e4",
        "uci": "d5e4"
      },
      {
        "move": "c3c4",
        "uci": "c3c4",
        "auto": true
      },
      {
        "move": "e4f4",
        "uci": "e4f4"
      }
    ]
  },
  {
    "id": "pro-l1-b0o11",
    "name": "Pawn Endgame #106",
    "fen": "8/6p1/5p1p/1K1k4/4pP2/4P3/6PP/8 b - - 0 55",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1922 — Source: lichess.org/training/B0O11",
    "steps": [
      {
        "move": "g7g5",
        "uci": "g7g5",
        "auto": true
      },
      {
        "move": "f4g5",
        "uci": "f4g5"
      },
      {
        "move": "h6g5",
        "uci": "h6g5",
        "auto": true
      },
      {
        "move": "g2g4",
        "uci": "g2g4"
      }
    ]
  },
  {
    "id": "pro-l1-b6fhs",
    "name": "Pawn Endgame #107",
    "fen": "8/8/2k5/5p1p/3KpPPP/8/8/8 b - - 0 50",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1726 — Source: lichess.org/training/B6FhS",
    "steps": [
      {
        "move": "h5g4",
        "uci": "h5g4",
        "auto": true
      },
      {
        "move": "h4h5",
        "uci": "h4h5"
      },
      {
        "move": "g4g3",
        "uci": "g4g3",
        "auto": true
      },
      {
        "move": "d4e3",
        "uci": "d4e3"
      },
      {
        "move": "g3g2",
        "uci": "g3g2",
        "auto": true
      },
      {
        "move": "e3f2",
        "uci": "e3f2"
      },
      {
        "move": "e4e3",
        "uci": "e4e3",
        "auto": true
      },
      {
        "move": "f2g2",
        "uci": "f2g2"
      },
      {
        "move": "e3e2",
        "uci": "e3e2",
        "auto": true
      },
      {
        "move": "g2f2",
        "uci": "g2f2"
      },
      {
        "move": "e2e1r",
        "uci": "e2e1r",
        "auto": true
      },
      {
        "move": "f2e1",
        "uci": "f2e1"
      }
    ]
  },
  {
    "id": "pro-l1-bbmq0",
    "name": "Pawn Endgame #108",
    "fen": "8/7p/pp2k1p1/1p3p2/1P1K1PP1/3P3P/P7/8 b - - 0 32",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1701 — Source: lichess.org/training/BBmQ0",
    "steps": [
      {
        "move": "f5g4",
        "uci": "f5g4",
        "auto": true
      },
      {
        "move": "h3g4",
        "uci": "h3g4"
      },
      {
        "move": "h7h5",
        "uci": "h7h5",
        "auto": true
      },
      {
        "move": "g4h5",
        "uci": "g4h5"
      }
    ]
  },
  {
    "id": "pro-l1-bjc2n",
    "name": "Pawn Endgame #109",
    "fen": "8/7p/pP2p1p1/1k1pP1P1/1P1Pp3/1K2P2P/8/8 b - - 0 51",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1935 — Source: lichess.org/training/BJC2N",
    "steps": [
      {
        "move": "b5b6",
        "uci": "b5b6",
        "auto": true
      },
      {
        "move": "b3a4",
        "uci": "b3a4"
      },
      {
        "move": "b6c6",
        "uci": "b6c6",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      },
      {
        "move": "c6b7",
        "uci": "c6b7",
        "auto": true
      },
      {
        "move": "b4b5",
        "uci": "b4b5"
      },
      {
        "move": "a6b5",
        "uci": "a6b5",
        "auto": true
      },
      {
        "move": "a5b5",
        "uci": "a5b5"
      }
    ]
  },
  {
    "id": "pro-l1-bosio",
    "name": "Pawn Endgame #110",
    "fen": "8/8/pKP5/P3k3/2P2p2/5pp1/5P1P/8 w - - 0 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1817 — Source: lichess.org/training/BOsiO",
    "steps": [
      {
        "move": "c6c7",
        "uci": "c6c7",
        "auto": true
      },
      {
        "move": "g3f2",
        "uci": "g3f2"
      },
      {
        "move": "c7c8q",
        "uci": "c7c8q",
        "auto": true
      },
      {
        "move": "f2f1q",
        "uci": "f2f1q"
      }
    ]
  },
  {
    "id": "pro-l1-btwvk",
    "name": "Pawn Endgame #111",
    "fen": "8/1p6/2p5/P4k2/5P2/5K2/8/8 b - - 0 50",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1887 — Source: lichess.org/training/BTwVK",
    "steps": [
      {
        "move": "f5e6",
        "uci": "f5e6",
        "auto": true
      },
      {
        "move": "f3e4",
        "uci": "f3e4"
      },
      {
        "move": "e6f6",
        "uci": "e6f6",
        "auto": true
      },
      {
        "move": "f4f5",
        "uci": "f4f5"
      }
    ]
  },
  {
    "id": "pro-l1-bznfd",
    "name": "Pawn Endgame #112",
    "fen": "8/8/2p1k3/1p1p2p1/pP1Pp1P1/P3PPK1/8/8 b - - 0 64",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1866 — Source: lichess.org/training/BZNfd",
    "steps": [
      {
        "move": "e6f6",
        "uci": "e6f6",
        "auto": true
      },
      {
        "move": "f3f4",
        "uci": "f3f4"
      },
      {
        "move": "f6g6",
        "uci": "f6g6",
        "auto": true
      },
      {
        "move": "f4g5",
        "uci": "f4g5"
      },
      {
        "move": "g6g5",
        "uci": "g6g5",
        "auto": true
      },
      {
        "move": "g3h3",
        "uci": "g3h3"
      }
    ]
  },
  {
    "id": "pro-l1-bgr38",
    "name": "Pawn Endgame #113",
    "fen": "6k1/5p1p/8/pp2pp2/2p5/2K3P1/PP3P1P/8 b - - 1 31",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1935 — Source: lichess.org/training/BgR38",
    "steps": [
      {
        "move": "f7f6",
        "uci": "f7f6",
        "auto": true
      },
      {
        "move": "a2a4",
        "uci": "a2a4"
      },
      {
        "move": "b5a4",
        "uci": "b5a4",
        "auto": true
      },
      {
        "move": "c3c4",
        "uci": "c3c4"
      },
      {
        "move": "a4a3",
        "uci": "a4a3",
        "auto": true
      },
      {
        "move": "b2a3",
        "uci": "b2a3"
      },
      {
        "move": "g8f7",
        "uci": "g8f7",
        "auto": true
      },
      {
        "move": "c4b5",
        "uci": "c4b5"
      },
      {
        "move": "f7e6",
        "uci": "f7e6",
        "auto": true
      },
      {
        "move": "b5a5",
        "uci": "b5a5"
      }
    ]
  },
  {
    "id": "pro-l1-bmhjd",
    "name": "Pawn Endgame #114",
    "fen": "8/5kp1/1p3p2/7P/P4K2/8/7P/8 w - - 1 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1928 — Source: lichess.org/training/BmHJD",
    "steps": [
      {
        "move": "h2h4",
        "uci": "h2h4",
        "auto": true
      },
      {
        "move": "f7e6",
        "uci": "f7e6"
      },
      {
        "move": "f4e4",
        "uci": "f4e4",
        "auto": true
      },
      {
        "move": "f6f5",
        "uci": "f6f5"
      },
      {
        "move": "e4f4",
        "uci": "e4f4",
        "auto": true
      },
      {
        "move": "e6f6",
        "uci": "e6f6"
      }
    ]
  },
  {
    "id": "pro-l1-bsm7j",
    "name": "Pawn Endgame #115",
    "fen": "6k1/2p3pp/2p5/p7/P3K2P/1P6/2P5/8 b - - 0 37",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2085 — Source: lichess.org/training/BsM7J",
    "steps": [
      {
        "move": "g8f7",
        "uci": "g8f7",
        "auto": true
      },
      {
        "move": "b3b4",
        "uci": "b3b4"
      },
      {
        "move": "a5b4",
        "uci": "a5b4",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      },
      {
        "move": "f7e6",
        "uci": "f7e6",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      },
      {
        "move": "e6d7",
        "uci": "e6d7",
        "auto": true
      },
      {
        "move": "a6a7",
        "uci": "a6a7"
      }
    ]
  },
  {
    "id": "pro-l1-byrvt",
    "name": "Pawn Endgame #116",
    "fen": "8/7p/5Kp1/4p3/4P1P1/4kP2/8/8 b - - 1 47",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1834 — Source: lichess.org/training/ByrVT",
    "steps": [
      {
        "move": "e3f4",
        "uci": "e3f4",
        "auto": true
      },
      {
        "move": "g4g5",
        "uci": "g4g5"
      },
      {
        "move": "f4f3",
        "uci": "f4f3",
        "auto": true
      },
      {
        "move": "f6e5",
        "uci": "f6e5"
      },
      {
        "move": "f3e3",
        "uci": "f3e3",
        "auto": true
      },
      {
        "move": "e5d5",
        "uci": "e5d5"
      }
    ]
  },
  {
    "id": "pro-l1-c5ubj",
    "name": "Pawn Endgame #117",
    "fen": "8/1p6/2k4p/p2pp1pP/6P1/3KPP2/PP6/8 b - - 0 35",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2048 — Source: lichess.org/training/C5UbJ",
    "steps": [
      {
        "move": "a5a4",
        "uci": "a5a4",
        "auto": true
      },
      {
        "move": "f3f4",
        "uci": "f3f4"
      },
      {
        "move": "e5f4",
        "uci": "e5f4",
        "auto": true
      },
      {
        "move": "e3f4",
        "uci": "e3f4"
      }
    ]
  },
  {
    "id": "pro-l1-ccq93",
    "name": "Pawn Endgame #118",
    "fen": "8/pp6/2p1k1p1/3p2P1/2PPK3/1P6/P7/8 w - - 0 38",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1997 — Source: lichess.org/training/CCQ93",
    "steps": [
      {
        "move": "e4f4",
        "uci": "e4f4",
        "auto": true
      },
      {
        "move": "d5c4",
        "uci": "d5c4"
      },
      {
        "move": "b3c4",
        "uci": "b3c4",
        "auto": true
      },
      {
        "move": "b7b5",
        "uci": "b7b5"
      },
      {
        "move": "c4b5",
        "uci": "c4b5",
        "auto": true
      },
      {
        "move": "c6b5",
        "uci": "c6b5"
      }
    ]
  },
  {
    "id": "pro-l1-cib7y",
    "name": "Pawn Endgame #119",
    "fen": "8/8/8/p1p5/P3kpK1/1P6/6P1/8 b - - 1 41",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1808 — Source: lichess.org/training/CIB7Y",
    "steps": [
      {
        "move": "e4e3",
        "uci": "e4e3",
        "auto": true
      },
      {
        "move": "g4f5",
        "uci": "g4f5"
      },
      {
        "move": "e3d3",
        "uci": "e3d3",
        "auto": true
      },
      {
        "move": "f5f4",
        "uci": "f5f4"
      },
      {
        "move": "d3c3",
        "uci": "d3c3",
        "auto": true
      },
      {
        "move": "g2g4",
        "uci": "g2g4"
      },
      {
        "move": "c3b3",
        "uci": "c3b3",
        "auto": true
      },
      {
        "move": "g4g5",
        "uci": "g4g5"
      },
      {
        "move": "b3b2",
        "uci": "b3b2",
        "auto": true
      },
      {
        "move": "g5g6",
        "uci": "g5g6"
      },
      {
        "move": "c5c4",
        "uci": "c5c4",
        "auto": true
      },
      {
        "move": "g6g7",
        "uci": "g6g7"
      }
    ]
  },
  {
    "id": "pro-l1-cornk",
    "name": "Pawn Endgame #120",
    "fen": "8/8/3p4/1kpP2p1/p3P3/P1K4P/8/8 b - - 0 48",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1945 — Source: lichess.org/training/COrNK",
    "steps": [
      {
        "move": "c5c4",
        "uci": "c5c4",
        "auto": true
      },
      {
        "move": "c3d4",
        "uci": "c3d4"
      },
      {
        "move": "c4c3",
        "uci": "c4c3",
        "auto": true
      },
      {
        "move": "d4c3",
        "uci": "d4c3"
      },
      {
        "move": "b5c5",
        "uci": "b5c5",
        "auto": true
      },
      {
        "move": "c3d3",
        "uci": "c3d3"
      }
    ]
  },
  {
    "id": "pro-l1-cuteh",
    "name": "Pawn Endgame #121",
    "fen": "8/1p1k4/8/1PP2p2/8/2K5/8/8 b - - 0 44",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1700 — Source: lichess.org/training/CUteH",
    "steps": [
      {
        "move": "d7c7",
        "uci": "d7c7",
        "auto": true
      },
      {
        "move": "c3d4",
        "uci": "c3d4"
      },
      {
        "move": "f5f4",
        "uci": "f5f4",
        "auto": true
      },
      {
        "move": "d4e4",
        "uci": "d4e4"
      }
    ]
  },
  {
    "id": "pro-l1-cbv5y",
    "name": "Pawn Endgame #122",
    "fen": "K1k5/8/P5p1/7p/7P/6P1/8/8 w - - 3 57",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1709 — Source: lichess.org/training/CbV5y",
    "steps": [
      {
        "move": "a6a7",
        "uci": "a6a7",
        "auto": true
      },
      {
        "move": "c8c7",
        "uci": "c8c7"
      },
      {
        "move": "g3g4",
        "uci": "g3g4",
        "auto": true
      },
      {
        "move": "h5g4",
        "uci": "h5g4"
      },
      {
        "move": "h4h5",
        "uci": "h4h5",
        "auto": true
      },
      {
        "move": "g4g3",
        "uci": "g4g3"
      },
      {
        "move": "h5h6",
        "uci": "h5h6",
        "auto": true
      },
      {
        "move": "g3g2",
        "uci": "g3g2"
      },
      {
        "move": "h6h7",
        "uci": "h6h7",
        "auto": true
      },
      {
        "move": "g2g1q",
        "uci": "g2g1q"
      },
      {
        "move": "h7h8q",
        "uci": "h7h8q",
        "auto": true
      },
      {
        "move": "g1g2",
        "uci": "g1g2"
      }
    ]
  },
  {
    "id": "pro-l1-cjmse",
    "name": "Pawn Endgame #123",
    "fen": "8/8/4k3/2K5/pP6/8/8/8 w - - 0 58",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1973 — Source: lichess.org/training/CjMsE",
    "steps": [
      {
        "move": "b4b5",
        "uci": "b4b5",
        "auto": true
      },
      {
        "move": "a4a3",
        "uci": "a4a3"
      },
      {
        "move": "b5b6",
        "uci": "b5b6",
        "auto": true
      },
      {
        "move": "e6d7",
        "uci": "e6d7"
      },
      {
        "move": "b6b7",
        "uci": "b6b7",
        "auto": true
      },
      {
        "move": "d7c7",
        "uci": "d7c7"
      },
      {
        "move": "b7b8r",
        "uci": "b7b8r",
        "auto": true
      },
      {
        "move": "c7b8",
        "uci": "c7b8"
      },
      {
        "move": "c5c4",
        "uci": "c5c4",
        "auto": true
      },
      {
        "move": "a3a2",
        "uci": "a3a2"
      }
    ]
  },
  {
    "id": "pro-l1-cqjqo",
    "name": "Pawn Endgame #124",
    "fen": "8/8/6kp/p1p3p1/P1P1p1P1/4P1KP/8/8 b - - 8 55",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1809 — Source: lichess.org/training/CqjqO",
    "steps": [
      {
        "move": "h6h5",
        "uci": "h6h5",
        "auto": true
      },
      {
        "move": "h3h4",
        "uci": "h3h4"
      },
      {
        "move": "h5g4",
        "uci": "h5g4",
        "auto": true
      },
      {
        "move": "g3g4",
        "uci": "g3g4"
      },
      {
        "move": "g5h4",
        "uci": "g5h4",
        "auto": true
      },
      {
        "move": "g4h4",
        "uci": "g4h4"
      }
    ]
  },
  {
    "id": "pro-l1-cwy19",
    "name": "Pawn Endgame #125",
    "fen": "8/8/4k2p/1p2ppp1/1P2PP2/4K1P1/7P/8 b - - 0 35",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2069 — Source: lichess.org/training/CwY19",
    "steps": [
      {
        "move": "g5g4",
        "uci": "g5g4",
        "auto": true
      },
      {
        "move": "f4e5",
        "uci": "f4e5"
      },
      {
        "move": "e6e5",
        "uci": "e6e5",
        "auto": true
      },
      {
        "move": "e4f5",
        "uci": "e4f5"
      }
    ]
  },
  {
    "id": "pro-l1-d475v",
    "name": "Pawn Endgame #126",
    "fen": "8/6p1/8/3KPPkp/p7/8/P7/8 b - - 1 48",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1865 — Source: lichess.org/training/D475v",
    "steps": [
      {
        "move": "g5f5",
        "uci": "g5f5",
        "auto": true
      },
      {
        "move": "e5e6",
        "uci": "e5e6"
      },
      {
        "move": "f5f6",
        "uci": "f5f6",
        "auto": true
      },
      {
        "move": "d5d6",
        "uci": "d5d6"
      },
      {
        "move": "h5h4",
        "uci": "h5h4",
        "auto": true
      },
      {
        "move": "e6e7",
        "uci": "e6e7"
      },
      {
        "move": "f6f7",
        "uci": "f6f7",
        "auto": true
      },
      {
        "move": "d6d7",
        "uci": "d6d7"
      }
    ]
  },
  {
    "id": "pro-l1-dbxfa",
    "name": "Pawn Endgame #127",
    "fen": "8/4k3/p1p5/2PpPK2/8/8/P7/8 b - - 0 45",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1852 — Source: lichess.org/training/DBXFa",
    "steps": [
      {
        "move": "d5d4",
        "uci": "d5d4",
        "auto": true
      },
      {
        "move": "f5e4",
        "uci": "f5e4"
      },
      {
        "move": "e7e6",
        "uci": "e7e6",
        "auto": true
      },
      {
        "move": "e4d4",
        "uci": "e4d4"
      },
      {
        "move": "e6f5",
        "uci": "e6f5",
        "auto": true
      },
      {
        "move": "a2a3",
        "uci": "a2a3"
      },
      {
        "move": "a6a5",
        "uci": "a6a5",
        "auto": true
      },
      {
        "move": "a3a4",
        "uci": "a3a4"
      }
    ]
  },
  {
    "id": "pro-l1-dj34j",
    "name": "Pawn Endgame #128",
    "fen": "8/6p1/5P2/1pp1k1P1/3p2K1/8/2P5/8 b - - 0 42",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1820 — Source: lichess.org/training/DJ34j",
    "steps": [
      {
        "move": "g7f6",
        "uci": "g7f6",
        "auto": true
      },
      {
        "move": "g5g6",
        "uci": "g5g6"
      },
      {
        "move": "e5e6",
        "uci": "e5e6",
        "auto": true
      },
      {
        "move": "g4h5",
        "uci": "g4h5"
      },
      {
        "move": "c5c4",
        "uci": "c5c4",
        "auto": true
      },
      {
        "move": "h5h6",
        "uci": "h5h6"
      }
    ]
  },
  {
    "id": "pro-l1-dpztj",
    "name": "Pawn Endgame #129",
    "fen": "8/8/4p1p1/2pk2bp/P4P1P/6P1/2K5/8 w - - 0 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1774 — Source: lichess.org/training/DPzTJ",
    "steps": [
      {
        "move": "h4g5",
        "uci": "h4g5",
        "auto": true
      },
      {
        "move": "d5c4",
        "uci": "d5c4"
      },
      {
        "move": "a4a5",
        "uci": "a4a5",
        "auto": true
      },
      {
        "move": "c4b5",
        "uci": "c4b5"
      },
      {
        "move": "c2c3",
        "uci": "c2c3",
        "auto": true
      },
      {
        "move": "b5a5",
        "uci": "b5a5"
      },
      {
        "move": "c3c4",
        "uci": "c3c4",
        "auto": true
      },
      {
        "move": "a5b6",
        "uci": "a5b6"
      }
    ]
  },
  {
    "id": "pro-l1-dwonv",
    "name": "Pawn Endgame #130",
    "fen": "8/8/8/2p2p2/3k4/6P1/3K1P2/8 w - - 4 51",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1872 — Source: lichess.org/training/DWonv",
    "steps": [
      {
        "move": "d2c2",
        "uci": "d2c2",
        "auto": true
      },
      {
        "move": "d4e4",
        "uci": "d4e4"
      },
      {
        "move": "c2d2",
        "uci": "c2d2",
        "auto": true
      },
      {
        "move": "e4f3",
        "uci": "e4f3"
      }
    ]
  },
  {
    "id": "pro-l1-dcozl",
    "name": "Pawn Endgame #131",
    "fen": "8/8/5k2/p1p3pp/2KpP2P/PP4P1/8/8 w - - 0 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1824 — Source: lichess.org/training/DcOZL",
    "steps": [
      {
        "move": "c4d3",
        "uci": "c4d3",
        "auto": true
      },
      {
        "move": "g5h4",
        "uci": "g5h4"
      },
      {
        "move": "g3h4",
        "uci": "g3h4",
        "auto": true
      },
      {
        "move": "f6e5",
        "uci": "f6e5"
      },
      {
        "move": "a3a4",
        "uci": "a3a4",
        "auto": true
      },
      {
        "move": "e5f4",
        "uci": "e5f4"
      }
    ]
  },
  {
    "id": "pro-l1-dj4bp",
    "name": "Pawn Endgame #132",
    "fen": "8/8/8/6Kp/6p1/3k4/6P1/8 b - - 2 59",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2044 — Source: lichess.org/training/Dj4bp",
    "steps": [
      {
        "move": "g4g3",
        "uci": "g4g3",
        "auto": true
      },
      {
        "move": "g5h5",
        "uci": "g5h5"
      },
      {
        "move": "d3e3",
        "uci": "d3e3",
        "auto": true
      },
      {
        "move": "h5g4",
        "uci": "h5g4"
      },
      {
        "move": "e3e4",
        "uci": "e3e4",
        "auto": true
      },
      {
        "move": "g4g3",
        "uci": "g4g3"
      }
    ]
  },
  {
    "id": "pro-l1-drj4x",
    "name": "Pawn Endgame #133",
    "fen": "8/p5p1/1p4p1/3k2Pp/1P1PpP1P/P3K3/8/8 b - - 0 37",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1735 — Source: lichess.org/training/DrJ4X",
    "steps": [
      {
        "move": "a7a6",
        "uci": "a7a6",
        "auto": true
      },
      {
        "move": "a3a4",
        "uci": "a3a4"
      },
      {
        "move": "b6b5",
        "uci": "b6b5",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      },
      {
        "move": "d5c4",
        "uci": "d5c4",
        "auto": true
      },
      {
        "move": "e3e4",
        "uci": "e3e4"
      },
      {
        "move": "c4b4",
        "uci": "c4b4",
        "auto": true
      },
      {
        "move": "d4d5",
        "uci": "d4d5"
      }
    ]
  },
  {
    "id": "pro-l1-dwrwd",
    "name": "Pawn Endgame #134",
    "fen": "8/8/8/1pp1k3/8/pPP5/P1K5/8 w - - 0 61",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2010 — Source: lichess.org/training/DwrWd",
    "steps": [
      {
        "move": "b3b4",
        "uci": "b3b4",
        "auto": true
      },
      {
        "move": "c5c4",
        "uci": "c5c4"
      },
      {
        "move": "c2d2",
        "uci": "c2d2",
        "auto": true
      },
      {
        "move": "e5f4",
        "uci": "e5f4"
      },
      {
        "move": "d2e2",
        "uci": "d2e2",
        "auto": true
      },
      {
        "move": "f4e4",
        "uci": "f4e4"
      }
    ]
  },
  {
    "id": "pro-l1-e2ldv",
    "name": "Pawn Endgame #135",
    "fen": "8/8/5p1p/k5p1/3p2P1/KP3P1P/8/8 b - - 0 35",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1719 — Source: lichess.org/training/E2ldv",
    "steps": [
      {
        "move": "a5b5",
        "uci": "a5b5",
        "auto": true
      },
      {
        "move": "a3b2",
        "uci": "a3b2"
      },
      {
        "move": "b5c5",
        "uci": "b5c5",
        "auto": true
      },
      {
        "move": "b2c2",
        "uci": "b2c2"
      }
    ]
  },
  {
    "id": "pro-l1-e8jpv",
    "name": "Pawn Endgame #136",
    "fen": "8/3k4/6K1/1p6/8/5P2/8/8 w - - 0 55",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1993 — Source: lichess.org/training/E8jpv",
    "steps": [
      {
        "move": "f3f4",
        "uci": "f3f4",
        "auto": true
      },
      {
        "move": "b5b4",
        "uci": "b5b4"
      },
      {
        "move": "f4f5",
        "uci": "f4f5",
        "auto": true
      },
      {
        "move": "b4b3",
        "uci": "b4b3"
      },
      {
        "move": "f5f6",
        "uci": "f5f6",
        "auto": true
      },
      {
        "move": "b3b2",
        "uci": "b3b2"
      },
      {
        "move": "f6f7",
        "uci": "f6f7",
        "auto": true
      },
      {
        "move": "b2b1q",
        "uci": "b2b1q"
      }
    ]
  },
  {
    "id": "pro-l1-effer",
    "name": "Pawn Endgame #137",
    "fen": "8/8/1pp5/4k3/PK6/8/2P5/8 b - - 0 52",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2036 — Source: lichess.org/training/EFFeR",
    "steps": [
      {
        "move": "e5d4",
        "uci": "e5d4",
        "auto": true
      },
      {
        "move": "c2c4",
        "uci": "c2c4"
      },
      {
        "move": "c6c5",
        "uci": "c6c5",
        "auto": true
      },
      {
        "move": "b4b5",
        "uci": "b4b5"
      },
      {
        "move": "d4c3",
        "uci": "d4c3",
        "auto": true
      },
      {
        "move": "b5b6",
        "uci": "b5b6"
      },
      {
        "move": "c3c4",
        "uci": "c3c4",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      },
      {
        "move": "c4b4",
        "uci": "c4b4",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      },
      {
        "move": "c5c4",
        "uci": "c5c4",
        "auto": true
      },
      {
        "move": "a6a7",
        "uci": "a6a7"
      },
      {
        "move": "c4c3",
        "uci": "c4c3",
        "auto": true
      },
      {
        "move": "a7a8q",
        "uci": "a7a8q"
      }
    ]
  },
  {
    "id": "pro-l1-elqpt",
    "name": "Pawn Endgame #138",
    "fen": "8/8/7p/3pk1PP/7K/8/8/8 b - - 0 45",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1722 — Source: lichess.org/training/ELqPt",
    "steps": [
      {
        "move": "h6g5",
        "uci": "h6g5",
        "auto": true
      },
      {
        "move": "h4g5",
        "uci": "h4g5"
      },
      {
        "move": "e5e6",
        "uci": "e5e6",
        "auto": true
      },
      {
        "move": "g5g6",
        "uci": "g5g6"
      },
      {
        "move": "d5d4",
        "uci": "d5d4",
        "auto": true
      },
      {
        "move": "h5h6",
        "uci": "h5h6"
      },
      {
        "move": "d4d3",
        "uci": "d4d3",
        "auto": true
      },
      {
        "move": "h6h7",
        "uci": "h6h7"
      },
      {
        "move": "d3d2",
        "uci": "d3d2",
        "auto": true
      },
      {
        "move": "h7h8q",
        "uci": "h7h8q"
      },
      {
        "move": "d2d1q",
        "uci": "d2d1q",
        "auto": true
      },
      {
        "move": "h8e8",
        "uci": "h8e8"
      }
    ]
  },
  {
    "id": "pro-l1-et1r4",
    "name": "Pawn Endgame #139",
    "fen": "8/5k2/6p1/5PKp/8/8/5P2/8 b - - 0 50",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1708 — Source: lichess.org/training/ET1r4",
    "steps": [
      {
        "move": "h5h4",
        "uci": "h5h4",
        "auto": true
      },
      {
        "move": "f5g6",
        "uci": "f5g6"
      },
      {
        "move": "f7g7",
        "uci": "f7g7",
        "auto": true
      },
      {
        "move": "g5h4",
        "uci": "g5h4"
      },
      {
        "move": "g7g6",
        "uci": "g7g6",
        "auto": true
      },
      {
        "move": "h4g4",
        "uci": "h4g4"
      },
      {
        "move": "g6f6",
        "uci": "g6f6",
        "auto": true
      },
      {
        "move": "g4f4",
        "uci": "g4f4"
      }
    ]
  },
  {
    "id": "pro-l1-ezfcg",
    "name": "Pawn Endgame #140",
    "fen": "8/5k1p/5p2/5p2/P1K5/1P6/8/8 b - - 0 50",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1782 — Source: lichess.org/training/EZfCg",
    "steps": [
      {
        "move": "f5f4",
        "uci": "f5f4",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      },
      {
        "move": "f4f3",
        "uci": "f4f3",
        "auto": true
      },
      {
        "move": "c4d3",
        "uci": "c4d3"
      },
      {
        "move": "f3f2",
        "uci": "f3f2",
        "auto": true
      },
      {
        "move": "d3e2",
        "uci": "d3e2"
      },
      {
        "move": "f2f1q",
        "uci": "f2f1q",
        "auto": true
      },
      {
        "move": "e2f1",
        "uci": "e2f1"
      }
    ]
  },
  {
    "id": "pro-l1-efvxl",
    "name": "Pawn Endgame #141",
    "fen": "8/2p5/1p1p4/5kp1/1PPP3p/5P1P/5K2/8 b - - 1 35",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2079 — Source: lichess.org/training/EfVXl",
    "steps": [
      {
        "move": "f5f4",
        "uci": "f5f4",
        "auto": true
      },
      {
        "move": "b4b5",
        "uci": "b4b5"
      },
      {
        "move": "f4f5",
        "uci": "f4f5",
        "auto": true
      },
      {
        "move": "f2e3",
        "uci": "f2e3"
      },
      {
        "move": "f5e6",
        "uci": "f5e6",
        "auto": true
      },
      {
        "move": "e3e4",
        "uci": "e3e4"
      },
      {
        "move": "d6d5",
        "uci": "d6d5",
        "auto": true
      },
      {
        "move": "c4d5",
        "uci": "c4d5"
      }
    ]
  },
  {
    "id": "pro-l1-elkpn",
    "name": "Pawn Endgame #142",
    "fen": "8/3k1p1p/3p4/1p1K4/6P1/P6P/8/8 b - - 0 49",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2037 — Source: lichess.org/training/ElKpn",
    "steps": [
      {
        "move": "h7h6",
        "uci": "h7h6",
        "auto": true
      },
      {
        "move": "h3h4",
        "uci": "h3h4"
      },
      {
        "move": "d7e7",
        "uci": "d7e7",
        "auto": true
      },
      {
        "move": "d5c6",
        "uci": "d5c6"
      },
      {
        "move": "f7f5",
        "uci": "f7f5",
        "auto": true
      },
      {
        "move": "g4f5",
        "uci": "g4f5"
      }
    ]
  },
  {
    "id": "pro-l1-erm9s",
    "name": "Pawn Endgame #143",
    "fen": "5K2/3k4/2p5/1p1p4/p2P4/P1P5/1P6/8 b - - 17 56",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1872 — Source: lichess.org/training/Erm9S",
    "steps": [
      {
        "move": "d7d6",
        "uci": "d7d6",
        "auto": true
      },
      {
        "move": "f8e8",
        "uci": "f8e8"
      },
      {
        "move": "d6e6",
        "uci": "d6e6",
        "auto": true
      },
      {
        "move": "e8d8",
        "uci": "e8d8"
      }
    ]
  },
  {
    "id": "pro-l1-ezc14",
    "name": "Pawn Endgame #144",
    "fen": "8/8/8/p1p2kp1/P1Pp4/3P1K1P/8/8 b - - 0 40",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1772 — Source: lichess.org/training/EzC14",
    "steps": [
      {
        "move": "f5g6",
        "uci": "f5g6",
        "auto": true
      },
      {
        "move": "f3e4",
        "uci": "f3e4"
      },
      {
        "move": "g6h5",
        "uci": "g6h5",
        "auto": true
      },
      {
        "move": "e4d5",
        "uci": "e4d5"
      },
      {
        "move": "g5g4",
        "uci": "g5g4",
        "auto": true
      },
      {
        "move": "h3g4",
        "uci": "h3g4"
      }
    ]
  },
  {
    "id": "pro-l1-f5wkt",
    "name": "Pawn Endgame #145",
    "fen": "8/7p/p7/3k1ppP/1P6/3K2P1/5P2/8 w - - 0 37",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1775 — Source: lichess.org/training/F5wkT",
    "steps": [
      {
        "move": "f2f4",
        "uci": "f2f4",
        "auto": true
      },
      {
        "move": "g5f4",
        "uci": "g5f4"
      },
      {
        "move": "g3f4",
        "uci": "g3f4",
        "auto": true
      },
      {
        "move": "h7h6",
        "uci": "h7h6"
      },
      {
        "move": "d3e3",
        "uci": "d3e3",
        "auto": true
      },
      {
        "move": "d5c4",
        "uci": "d5c4"
      }
    ]
  },
  {
    "id": "pro-l1-fcwtm",
    "name": "Pawn Endgame #146",
    "fen": "8/8/p1p2p2/1pPk1p1p/1P3P1P/P2K2P1/8/8 b - - 3 38",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1977 — Source: lichess.org/training/FCwTM",
    "steps": [
      {
        "move": "a6a5",
        "uci": "a6a5",
        "auto": true
      },
      {
        "move": "b4a5",
        "uci": "b4a5"
      },
      {
        "move": "d5c5",
        "uci": "d5c5",
        "auto": true
      },
      {
        "move": "d3c3",
        "uci": "d3c3"
      },
      {
        "move": "c5d6",
        "uci": "c5d6",
        "auto": true
      },
      {
        "move": "c3b4",
        "uci": "c3b4"
      },
      {
        "move": "c6c5",
        "uci": "c6c5",
        "auto": true
      },
      {
        "move": "b4b5",
        "uci": "b4b5"
      }
    ]
  },
  {
    "id": "pro-l1-fkfn9",
    "name": "Pawn Endgame #147",
    "fen": "8/8/1p1k3p/p4pp1/P1PK4/6PP/6P1/8 w - - 0 43",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2098 — Source: lichess.org/training/FKfn9",
    "steps": [
      {
        "move": "g3g4",
        "uci": "g3g4",
        "auto": true
      },
      {
        "move": "f5f4",
        "uci": "f5f4"
      },
      {
        "move": "d4d3",
        "uci": "d4d3",
        "auto": true
      },
      {
        "move": "d6e5",
        "uci": "d6e5"
      }
    ]
  },
  {
    "id": "pro-l1-frogb",
    "name": "Pawn Endgame #148",
    "fen": "8/7p/ppp5/4k1P1/1PP4P/4K3/8/8 b - - 0 35",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1938 — Source: lichess.org/training/FRoGb",
    "steps": [
      {
        "move": "a6a5",
        "uci": "a6a5",
        "auto": true
      },
      {
        "move": "c4c5",
        "uci": "c4c5"
      },
      {
        "move": "a5a4",
        "uci": "a5a4",
        "auto": true
      },
      {
        "move": "c5b6",
        "uci": "c5b6"
      }
    ]
  },
  {
    "id": "pro-l1-fxek3",
    "name": "Pawn Endgame #149",
    "fen": "8/p7/1ppk2pp/8/PPPPK3/8/7P/8 b - - 0 30",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2068 — Source: lichess.org/training/FXek3",
    "steps": [
      {
        "move": "a7a5",
        "uci": "a7a5",
        "auto": true
      },
      {
        "move": "c4c5",
        "uci": "c4c5"
      },
      {
        "move": "d6c7",
        "uci": "d6c7",
        "auto": true
      },
      {
        "move": "b4a5",
        "uci": "b4a5"
      }
    ]
  },
  {
    "id": "pro-l1-feffh",
    "name": "Pawn Endgame #150",
    "fen": "8/1p6/p7/8/k2p1P2/3K4/8/8 b - - 0 52",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1880 — Source: lichess.org/training/Feffh",
    "steps": [
      {
        "move": "b7b5",
        "uci": "b7b5",
        "auto": true
      },
      {
        "move": "f4f5",
        "uci": "f4f5"
      },
      {
        "move": "b5b4",
        "uci": "b5b4",
        "auto": true
      },
      {
        "move": "f5f6",
        "uci": "f5f6"
      },
      {
        "move": "b4b3",
        "uci": "b4b3",
        "auto": true
      },
      {
        "move": "f6f7",
        "uci": "f6f7"
      },
      {
        "move": "b3b2",
        "uci": "b3b2",
        "auto": true
      },
      {
        "move": "d3c2",
        "uci": "d3c2"
      },
      {
        "move": "d4d3",
        "uci": "d4d3",
        "auto": true
      },
      {
        "move": "c2b2",
        "uci": "c2b2"
      },
      {
        "move": "d3d2",
        "uci": "d3d2",
        "auto": true
      },
      {
        "move": "b2c2",
        "uci": "b2c2"
      },
      {
        "move": "d2d1q",
        "uci": "d2d1q",
        "auto": true
      },
      {
        "move": "c2d1",
        "uci": "c2d1"
      }
    ]
  },
  {
    "id": "pro-l1-flsyt",
    "name": "Pawn Endgame #151",
    "fen": "8/6p1/6k1/3pP1P1/2pK3P/1p6/1P6/8 b - - 0 36",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1824 — Source: lichess.org/training/FlSYT",
    "steps": [
      {
        "move": "g6f7",
        "uci": "g6f7",
        "auto": true
      },
      {
        "move": "h4h5",
        "uci": "h4h5"
      },
      {
        "move": "f7e6",
        "uci": "f7e6",
        "auto": true
      },
      {
        "move": "h5h6",
        "uci": "h5h6"
      },
      {
        "move": "g7h6",
        "uci": "g7h6",
        "auto": true
      },
      {
        "move": "g5h6",
        "uci": "g5h6"
      }
    ]
  },
  {
    "id": "pro-l1-fqgkg",
    "name": "Pawn Endgame #152",
    "fen": "8/p5p1/1p3k1p/2pPp3/2P1K1PP/8/P7/8 b - - 0 37",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1721 — Source: lichess.org/training/Fqgkg",
    "steps": [
      {
        "move": "g7g6",
        "uci": "g7g6",
        "auto": true
      },
      {
        "move": "g4g5",
        "uci": "g4g5"
      },
      {
        "move": "h6g5",
        "uci": "h6g5",
        "auto": true
      },
      {
        "move": "h4g5",
        "uci": "h4g5"
      },
      {
        "move": "f6e7",
        "uci": "f6e7",
        "auto": true
      },
      {
        "move": "e4e5",
        "uci": "e4e5"
      }
    ]
  },
  {
    "id": "pro-l1-fzmym",
    "name": "Pawn Endgame #153",
    "fen": "8/5p2/p2P1k1p/1pp1p1p1/2P5/1P2KP2/P4P1P/8 w - - 0 32",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1984 — Source: lichess.org/training/FzMYm",
    "steps": [
      {
        "move": "e3e4",
        "uci": "e3e4",
        "auto": true
      },
      {
        "move": "f6e6",
        "uci": "f6e6"
      },
      {
        "move": "d6d7",
        "uci": "d6d7",
        "auto": true
      },
      {
        "move": "f7f5",
        "uci": "f7f5"
      }
    ]
  },
  {
    "id": "pro-l1-g701i",
    "name": "Pawn Endgame #154",
    "fen": "8/8/8/1p1k1ppp/1P6/3K1PP1/7P/8 w - - 0 43",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1739 — Source: lichess.org/training/G701I",
    "steps": [
      {
        "move": "f3f4",
        "uci": "f3f4",
        "auto": true
      },
      {
        "move": "g5g4",
        "uci": "g5g4"
      },
      {
        "move": "d3c3",
        "uci": "d3c3",
        "auto": true
      },
      {
        "move": "d5e4",
        "uci": "d5e4"
      }
    ]
  },
  {
    "id": "pro-l1-gc1iz",
    "name": "Pawn Endgame #155",
    "fen": "8/8/8/p2k4/P1p3Pp/4K3/1P6/8 w - - 0 43",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1894 — Source: lichess.org/training/GC1Iz",
    "steps": [
      {
        "move": "g4g5",
        "uci": "g4g5",
        "auto": true
      },
      {
        "move": "d5e5",
        "uci": "d5e5"
      },
      {
        "move": "e3f3",
        "uci": "e3f3",
        "auto": true
      },
      {
        "move": "e5f5",
        "uci": "e5f5"
      }
    ]
  },
  {
    "id": "pro-l1-gi7ig",
    "name": "Pawn Endgame #156",
    "fen": "8/8/6k1/3p4/3PpKP1/1p6/1P6/8 w - - 1 56",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1779 — Source: lichess.org/training/GI7iG",
    "steps": [
      {
        "move": "f4g3",
        "uci": "f4g3",
        "auto": true
      },
      {
        "move": "g6g5",
        "uci": "g6g5"
      },
      {
        "move": "g3h3",
        "uci": "g3h3",
        "auto": true
      },
      {
        "move": "g5f4",
        "uci": "g5f4"
      }
    ]
  },
  {
    "id": "pro-l1-gpo8p",
    "name": "Pawn Endgame #157",
    "fen": "8/pp6/2p2k2/2P2ppp/1P2pP2/P1K1P2P/6P1/8 w - - 0 40",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1844 — Source: lichess.org/training/GPO8p",
    "steps": [
      {
        "move": "g2g3",
        "uci": "g2g3",
        "auto": true
      },
      {
        "move": "h5h4",
        "uci": "h5h4"
      },
      {
        "move": "f4g5",
        "uci": "f4g5",
        "auto": true
      },
      {
        "move": "f6g5",
        "uci": "f6g5"
      },
      {
        "move": "g3h4",
        "uci": "g3h4",
        "auto": true
      },
      {
        "move": "g5h4",
        "uci": "g5h4"
      }
    ]
  },
  {
    "id": "pro-l1-gvlla",
    "name": "Pawn Endgame #158",
    "fen": "8/8/5K2/5Pp1/6P1/kp6/8/8 w - - 0 56",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2080 — Source: lichess.org/training/GVlLA",
    "steps": [
      {
        "move": "f6g5",
        "uci": "f6g5",
        "auto": true
      },
      {
        "move": "b3b2",
        "uci": "b3b2"
      },
      {
        "move": "f5f6",
        "uci": "f5f6",
        "auto": true
      },
      {
        "move": "b2b1q",
        "uci": "b2b1q"
      },
      {
        "move": "f6f7",
        "uci": "f6f7",
        "auto": true
      },
      {
        "move": "b1b8",
        "uci": "b1b8"
      }
    ]
  },
  {
    "id": "pro-l1-gcwgv",
    "name": "Pawn Endgame #159",
    "fen": "8/8/8/6p1/7p/5PkP/4K1P1/8 w - - 4 53",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2082 — Source: lichess.org/training/GcWgv",
    "steps": [
      {
        "move": "e2e3",
        "uci": "e2e3",
        "auto": true
      },
      {
        "move": "g3g2",
        "uci": "g3g2"
      },
      {
        "move": "f3f4",
        "uci": "f3f4",
        "auto": true
      },
      {
        "move": "g5g4",
        "uci": "g5g4"
      },
      {
        "move": "f4f5",
        "uci": "f4f5",
        "auto": true
      },
      {
        "move": "g4h3",
        "uci": "g4h3"
      },
      {
        "move": "f5f6",
        "uci": "f5f6",
        "auto": true
      },
      {
        "move": "h3h2",
        "uci": "h3h2"
      },
      {
        "move": "f6f7",
        "uci": "f6f7",
        "auto": true
      },
      {
        "move": "h2h1q",
        "uci": "h2h1q"
      }
    ]
  },
  {
    "id": "pro-l1-givhf",
    "name": "Pawn Endgame #160",
    "fen": "8/6p1/7p/p6P/1k4P1/1P6/2K5/8 b - - 9 52",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1862 — Source: lichess.org/training/GivHF",
    "steps": [
      {
        "move": "b4a3",
        "uci": "b4a3",
        "auto": true
      },
      {
        "move": "c2c3",
        "uci": "c2c3"
      },
      {
        "move": "a3a2",
        "uci": "a3a2",
        "auto": true
      },
      {
        "move": "b3b4",
        "uci": "b3b4"
      },
      {
        "move": "a5b4",
        "uci": "a5b4",
        "auto": true
      },
      {
        "move": "c3b4",
        "uci": "c3b4"
      }
    ]
  },
  {
    "id": "pro-l1-gpicx",
    "name": "Pawn Endgame #161",
    "fen": "8/8/3k4/1P2p3/2K2pp1/8/5P1P/8 w - - 1 52",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2084 — Source: lichess.org/training/GpIcx",
    "steps": [
      {
        "move": "b5b6",
        "uci": "b5b6",
        "auto": true
      },
      {
        "move": "e5e4",
        "uci": "e5e4"
      },
      {
        "move": "b6b7",
        "uci": "b6b7",
        "auto": true
      },
      {
        "move": "d6c7",
        "uci": "d6c7"
      },
      {
        "move": "c4d4",
        "uci": "c4d4",
        "auto": true
      },
      {
        "move": "e4e3",
        "uci": "e4e3"
      }
    ]
  },
  {
    "id": "pro-l1-gviqb",
    "name": "Pawn Endgame #162",
    "fen": "8/8/p7/1p2k1pP/1P6/P4Kp1/8/8 b - - 3 39",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1778 — Source: lichess.org/training/GviQB",
    "steps": [
      {
        "move": "g5g4",
        "uci": "g5g4",
        "auto": true
      },
      {
        "move": "f3g3",
        "uci": "f3g3"
      },
      {
        "move": "e5f5",
        "uci": "e5f5",
        "auto": true
      },
      {
        "move": "h5h6",
        "uci": "h5h6"
      },
      {
        "move": "f5g6",
        "uci": "f5g6",
        "auto": true
      },
      {
        "move": "g3g4",
        "uci": "g3g4"
      }
    ]
  },
  {
    "id": "pro-l1-h2lyx",
    "name": "Pawn Endgame #163",
    "fen": "k7/8/2K5/1P1p4/5p2/7P/8/8 b - - 0 57",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1760 — Source: lichess.org/training/H2Lyx",
    "steps": [
      {
        "move": "f4f3",
        "uci": "f4f3",
        "auto": true
      },
      {
        "move": "c6c7",
        "uci": "c6c7"
      },
      {
        "move": "a8a7",
        "uci": "a8a7",
        "auto": true
      },
      {
        "move": "b5b6",
        "uci": "b5b6"
      },
      {
        "move": "a7a6",
        "uci": "a7a6",
        "auto": true
      },
      {
        "move": "b6b7",
        "uci": "b6b7"
      }
    ]
  },
  {
    "id": "pro-l1-h8xkc",
    "name": "Pawn Endgame #164",
    "fen": "8/1p6/p4p2/PP3Pp1/2Ppk2p/1K5P/6P1/8 w - - 0 47",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1959 — Source: lichess.org/training/H8XKc",
    "steps": [
      {
        "move": "b3c2",
        "uci": "b3c2",
        "auto": true
      },
      {
        "move": "d4d3",
        "uci": "d4d3"
      },
      {
        "move": "c2d2",
        "uci": "c2d2",
        "auto": true
      },
      {
        "move": "e4d4",
        "uci": "e4d4"
      },
      {
        "move": "b5a6",
        "uci": "b5a6",
        "auto": true
      },
      {
        "move": "b7a6",
        "uci": "b7a6"
      }
    ]
  },
  {
    "id": "pro-l1-he79q",
    "name": "Pawn Endgame #165",
    "fen": "8/8/8/5K2/5Ppp/6P1/5kP1/8 w - - 0 50",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1915 — Source: lichess.org/training/HE79Q",
    "steps": [
      {
        "move": "f5g5",
        "uci": "f5g5",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      },
      {
        "move": "g2h3",
        "uci": "g2h3",
        "auto": true
      },
      {
        "move": "g4h3",
        "uci": "g4h3"
      },
      {
        "move": "f4f5",
        "uci": "f4f5",
        "auto": true
      },
      {
        "move": "h3h2",
        "uci": "h3h2"
      }
    ]
  },
  {
    "id": "pro-l1-hkpct",
    "name": "Pawn Endgame #166",
    "fen": "8/8/8/6p1/7p/5PkP/4K1P1/8 w - - 6 55",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2014 — Source: lichess.org/training/HKPCt",
    "steps": [
      {
        "move": "e2e3",
        "uci": "e2e3",
        "auto": true
      },
      {
        "move": "g3g2",
        "uci": "g3g2"
      },
      {
        "move": "f3f4",
        "uci": "f3f4",
        "auto": true
      },
      {
        "move": "g5g4",
        "uci": "g5g4"
      },
      {
        "move": "f4f5",
        "uci": "f4f5",
        "auto": true
      },
      {
        "move": "g4h3",
        "uci": "g4h3"
      },
      {
        "move": "f5f6",
        "uci": "f5f6",
        "auto": true
      },
      {
        "move": "h3h2",
        "uci": "h3h2"
      },
      {
        "move": "f6f7",
        "uci": "f6f7",
        "auto": true
      },
      {
        "move": "h2h1q",
        "uci": "h2h1q"
      }
    ]
  },
  {
    "id": "pro-l1-hrvqm",
    "name": "Pawn Endgame #167",
    "fen": "8/p7/7p/2p3p1/1PP5/P1k2KP1/7P/8 b - - 0 40",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1974 — Source: lichess.org/training/HRVqm",
    "steps": [
      {
        "move": "c3c4",
        "uci": "c3c4",
        "auto": true
      },
      {
        "move": "b4c5",
        "uci": "b4c5"
      },
      {
        "move": "c4c5",
        "uci": "c4c5",
        "auto": true
      },
      {
        "move": "f3g4",
        "uci": "f3g4"
      }
    ]
  },
  {
    "id": "pro-l1-hxm3w",
    "name": "Pawn Endgame #168",
    "fen": "8/8/1p3p2/2kP1Kp1/6P1/8/8/8 b - - 2 50",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1772 — Source: lichess.org/training/HXm3w",
    "steps": [
      {
        "move": "b6b5",
        "uci": "b6b5",
        "auto": true
      },
      {
        "move": "f5e6",
        "uci": "f5e6"
      },
      {
        "move": "b5b4",
        "uci": "b5b4",
        "auto": true
      },
      {
        "move": "d5d6",
        "uci": "d5d6"
      },
      {
        "move": "b4b3",
        "uci": "b4b3",
        "auto": true
      },
      {
        "move": "d6d7",
        "uci": "d6d7"
      }
    ]
  },
  {
    "id": "pro-l1-hezpe",
    "name": "Pawn Endgame #169",
    "fen": "8/8/pp1k4/4p3/PP2P1p1/3K4/6P1/8 w - - 2 35",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1764 — Source: lichess.org/training/HezpE",
    "steps": [
      {
        "move": "d3e2",
        "uci": "d3e2",
        "auto": true
      },
      {
        "move": "a6a5",
        "uci": "a6a5"
      },
      {
        "move": "b4b5",
        "uci": "b4b5",
        "auto": true
      },
      {
        "move": "d6c5",
        "uci": "d6c5"
      }
    ]
  },
  {
    "id": "pro-l1-hllo7",
    "name": "Pawn Endgame #170",
    "fen": "8/8/1pp5/p4pK1/P3kP2/2P5/1P6/8 b - - 0 36",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1968 — Source: lichess.org/training/HlLO7",
    "steps": [
      {
        "move": "c6c5",
        "uci": "c6c5",
        "auto": true
      },
      {
        "move": "c3c4",
        "uci": "c3c4"
      },
      {
        "move": "e4d3",
        "uci": "e4d3",
        "auto": true
      },
      {
        "move": "g5f5",
        "uci": "g5f5"
      }
    ]
  },
  {
    "id": "pro-l1-hsiwc",
    "name": "Pawn Endgame #171",
    "fen": "8/8/5Kpk/5p2/5P2/6P1/8/8 b - - 4 63",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1740 — Source: lichess.org/training/HsIWc",
    "steps": [
      {
        "move": "h6h5",
        "uci": "h6h5",
        "auto": true
      },
      {
        "move": "f6g7",
        "uci": "f6g7"
      },
      {
        "move": "g6g5",
        "uci": "g6g5",
        "auto": true
      },
      {
        "move": "g7f6",
        "uci": "g7f6"
      },
      {
        "move": "g5f4",
        "uci": "g5f4",
        "auto": true
      },
      {
        "move": "g3f4",
        "uci": "g3f4"
      },
      {
        "move": "h5g4",
        "uci": "h5g4",
        "auto": true
      },
      {
        "move": "f6e5",
        "uci": "f6e5"
      }
    ]
  },
  {
    "id": "pro-l1-hznqr",
    "name": "Pawn Endgame #172",
    "fen": "8/5p2/4k1p1/7p/4K2P/6P1/5P2/8 b - - 1 46",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1913 — Source: lichess.org/training/HznQr",
    "steps": [
      {
        "move": "e6f6",
        "uci": "e6f6",
        "auto": true
      },
      {
        "move": "e4f4",
        "uci": "e4f4"
      },
      {
        "move": "g6g5",
        "uci": "g6g5",
        "auto": true
      },
      {
        "move": "h4g5",
        "uci": "h4g5"
      },
      {
        "move": "f6g6",
        "uci": "f6g6",
        "auto": true
      },
      {
        "move": "f2f3",
        "uci": "f2f3"
      }
    ]
  },
  {
    "id": "pro-l1-i5oqt",
    "name": "Pawn Endgame #173",
    "fen": "8/8/8/7k/5Kp1/4P3/8/8 w - - 2 50",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1957 — Source: lichess.org/training/I5oqt",
    "steps": [
      {
        "move": "e3e4",
        "uci": "e3e4",
        "auto": true
      },
      {
        "move": "h5h4",
        "uci": "h5h4"
      },
      {
        "move": "e4e5",
        "uci": "e4e5",
        "auto": true
      },
      {
        "move": "g4g3",
        "uci": "g4g3"
      },
      {
        "move": "f4e3",
        "uci": "f4e3",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      },
      {
        "move": "e5e6",
        "uci": "e5e6",
        "auto": true
      },
      {
        "move": "g3g2",
        "uci": "g3g2"
      },
      {
        "move": "e3f2",
        "uci": "e3f2",
        "auto": true
      },
      {
        "move": "h3h2",
        "uci": "h3h2"
      },
      {
        "move": "e6e7",
        "uci": "e6e7",
        "auto": true
      },
      {
        "move": "g2g1q",
        "uci": "g2g1q"
      }
    ]
  },
  {
    "id": "pro-l1-ib8kl",
    "name": "Pawn Endgame #174",
    "fen": "8/6k1/1p1p2p1/p2P2K1/P5pP/1P6/8/8 w - - 0 47",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1877 — Source: lichess.org/training/IB8Kl",
    "steps": [
      {
        "move": "g5g4",
        "uci": "g5g4",
        "auto": true
      },
      {
        "move": "g7h6",
        "uci": "g7h6"
      },
      {
        "move": "g4f3",
        "uci": "g4f3",
        "auto": true
      },
      {
        "move": "h6h5",
        "uci": "h6h5"
      },
      {
        "move": "f3g3",
        "uci": "f3g3",
        "auto": true
      },
      {
        "move": "g6g5",
        "uci": "g6g5"
      }
    ]
  },
  {
    "id": "pro-l1-ihg5h",
    "name": "Pawn Endgame #175",
    "fen": "8/8/8/p1p5/k7/3PK3/4P3/8 w - - 0 55",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1890 — Source: lichess.org/training/IHG5h",
    "steps": [
      {
        "move": "d3d4",
        "uci": "d3d4",
        "auto": true
      },
      {
        "move": "c5d4",
        "uci": "c5d4"
      },
      {
        "move": "e3d4",
        "uci": "e3d4",
        "auto": true
      },
      {
        "move": "a4b3",
        "uci": "a4b3"
      },
      {
        "move": "e2e4",
        "uci": "e2e4",
        "auto": true
      },
      {
        "move": "a5a4",
        "uci": "a5a4"
      },
      {
        "move": "e4e5",
        "uci": "e4e5",
        "auto": true
      },
      {
        "move": "a4a3",
        "uci": "a4a3"
      }
    ]
  },
  {
    "id": "pro-l1-iozri",
    "name": "Pawn Endgame #176",
    "fen": "6k1/8/3p2P1/pp1P2Kp/7P/8/1P6/8 b - - 2 55",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2030 — Source: lichess.org/training/IOZRi",
    "steps": [
      {
        "move": "g8g7",
        "uci": "g8g7",
        "auto": true
      },
      {
        "move": "g5h5",
        "uci": "g5h5"
      },
      {
        "move": "g7g8",
        "uci": "g7g8",
        "auto": true
      },
      {
        "move": "h5g5",
        "uci": "h5g5"
      }
    ]
  },
  {
    "id": "pro-l1-itawk",
    "name": "Pawn Endgame #177",
    "fen": "8/6p1/7p/8/7P/3kp1P1/5P2/4K3 b - - 3 56",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2039 — Source: lichess.org/training/ITaWk",
    "steps": [
      {
        "move": "e3e2",
        "uci": "e3e2",
        "auto": true
      },
      {
        "move": "h4h5",
        "uci": "h4h5"
      },
      {
        "move": "d3e4",
        "uci": "d3e4",
        "auto": true
      },
      {
        "move": "e1e2",
        "uci": "e1e2"
      }
    ]
  },
  {
    "id": "pro-l1-ibj6n",
    "name": "Pawn Endgame #178",
    "fen": "8/8/5kp1/5p1p/5P1K/6PP/8/8 b - - 0 51",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1714 — Source: lichess.org/training/IbJ6N",
    "steps": [
      {
        "move": "f6g7",
        "uci": "f6g7",
        "auto": true
      },
      {
        "move": "h4g5",
        "uci": "h4g5"
      },
      {
        "move": "g7h7",
        "uci": "g7h7",
        "auto": true
      },
      {
        "move": "g5f6",
        "uci": "g5f6"
      },
      {
        "move": "h5h4",
        "uci": "h5h4",
        "auto": true
      },
      {
        "move": "g3h4",
        "uci": "g3h4"
      }
    ]
  },
  {
    "id": "pro-l1-iiidd",
    "name": "Pawn Endgame #179",
    "fen": "8/5p2/4k1p1/7p/4KP1P/6P1/8/8 w - - 0 49",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1712 — Source: lichess.org/training/IiiDd",
    "steps": [
      {
        "move": "e4d4",
        "uci": "e4d4",
        "auto": true
      },
      {
        "move": "e6f5",
        "uci": "e6f5"
      },
      {
        "move": "d4e3",
        "uci": "d4e3",
        "auto": true
      },
      {
        "move": "f5g4",
        "uci": "f5g4"
      },
      {
        "move": "e3f2",
        "uci": "e3f2",
        "auto": true
      },
      {
        "move": "g4h3",
        "uci": "g4h3"
      },
      {
        "move": "f4f5",
        "uci": "f4f5",
        "auto": true
      },
      {
        "move": "g6f5",
        "uci": "g6f5"
      }
    ]
  },
  {
    "id": "pro-l1-ipqxy",
    "name": "Pawn Endgame #180",
    "fen": "8/5p1p/4pkp1/8/3P1K2/7P/5PP1/8 b - - 4 39",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2042 — Source: lichess.org/training/IpQXy",
    "steps": [
      {
        "move": "h7h5",
        "uci": "h7h5",
        "auto": true
      },
      {
        "move": "h3h4",
        "uci": "h3h4"
      },
      {
        "move": "f6g7",
        "uci": "f6g7",
        "auto": true
      },
      {
        "move": "f4e5",
        "uci": "f4e5"
      },
      {
        "move": "g7f8",
        "uci": "g7f8",
        "auto": true
      },
      {
        "move": "e5f6",
        "uci": "e5f6"
      }
    ]
  },
  {
    "id": "pro-l1-ivghf",
    "name": "Pawn Endgame #181",
    "fen": "8/8/8/4p3/P2p4/3k4/5K1P/8 w - - 0 47",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1734 — Source: lichess.org/training/IvgHF",
    "steps": [
      {
        "move": "f2e1",
        "uci": "f2e1",
        "auto": true
      },
      {
        "move": "d3c2",
        "uci": "d3c2"
      },
      {
        "move": "a4a5",
        "uci": "a4a5",
        "auto": true
      },
      {
        "move": "d4d3",
        "uci": "d4d3"
      },
      {
        "move": "a5a6",
        "uci": "a5a6",
        "auto": true
      },
      {
        "move": "d3d2",
        "uci": "d3d2"
      }
    ]
  },
  {
    "id": "pro-l1-j2uzz",
    "name": "Pawn Endgame #182",
    "fen": "8/p4p1p/1pk1p1p1/2p1P1P1/2P1KP1P/PP6/8/8 w - - 1 34",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1836 — Source: lichess.org/training/J2uzz",
    "steps": [
      {
        "move": "b3b4",
        "uci": "b3b4",
        "auto": true
      },
      {
        "move": "c5b4",
        "uci": "c5b4"
      },
      {
        "move": "a3b4",
        "uci": "a3b4",
        "auto": true
      },
      {
        "move": "a7a5",
        "uci": "a7a5"
      },
      {
        "move": "b4a5",
        "uci": "b4a5",
        "auto": true
      },
      {
        "move": "b6a5",
        "uci": "b6a5"
      }
    ]
  },
  {
    "id": "pro-l1-j8ato",
    "name": "Pawn Endgame #183",
    "fen": "8/1k6/8/P1p5/2Pp4/1K6/8/8 w - - 1 59",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1821 — Source: lichess.org/training/J8aTO",
    "steps": [
      {
        "move": "b3a4",
        "uci": "b3a4",
        "auto": true
      },
      {
        "move": "b7a6",
        "uci": "b7a6"
      },
      {
        "move": "a4a3",
        "uci": "a4a3",
        "auto": true
      },
      {
        "move": "a6a5",
        "uci": "a6a5"
      }
    ]
  },
  {
    "id": "pro-l1-jf8pt",
    "name": "Pawn Endgame #184",
    "fen": "8/8/3pp3/1k4p1/8/1PK2P2/6P1/8 w - - 0 46",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1905 — Source: lichess.org/training/JF8pt",
    "steps": [
      {
        "move": "g2g4",
        "uci": "g2g4",
        "auto": true
      },
      {
        "move": "e6e5",
        "uci": "e6e5"
      },
      {
        "move": "c3d3",
        "uci": "c3d3",
        "auto": true
      },
      {
        "move": "d6d5",
        "uci": "d6d5"
      }
    ]
  },
  {
    "id": "pro-l1-jlwgw",
    "name": "Pawn Endgame #185",
    "fen": "8/6p1/8/5pkp/8/4KPP1/7P/8 w - - 0 50",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2018 — Source: lichess.org/training/JLWgW",
    "steps": [
      {
        "move": "h2h3",
        "uci": "h2h3",
        "auto": true
      },
      {
        "move": "f5f4",
        "uci": "f5f4"
      },
      {
        "move": "e3f2",
        "uci": "e3f2",
        "auto": true
      },
      {
        "move": "f4g3",
        "uci": "f4g3"
      },
      {
        "move": "f2g3",
        "uci": "f2g3",
        "auto": true
      },
      {
        "move": "h5h4",
        "uci": "h5h4"
      }
    ]
  },
  {
    "id": "pro-l1-jqudw",
    "name": "Pawn Endgame #186",
    "fen": "8/5p2/2pk2p1/1p1p1PP1/1P3K2/2P5/1P6/8 b - - 2 43",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1952 — Source: lichess.org/training/JQudW",
    "steps": [
      {
        "move": "d6e7",
        "uci": "d6e7",
        "auto": true
      },
      {
        "move": "f5g6",
        "uci": "f5g6"
      },
      {
        "move": "f7g6",
        "uci": "f7g6",
        "auto": true
      },
      {
        "move": "f4e5",
        "uci": "f4e5"
      },
      {
        "move": "e7d7",
        "uci": "e7d7",
        "auto": true
      },
      {
        "move": "e5f6",
        "uci": "e5f6"
      }
    ]
  },
  {
    "id": "pro-l1-jxq2w",
    "name": "Pawn Endgame #187",
    "fen": "8/pp6/3kpppp/8/PP1PKPPP/8/8/8 w - - 0 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1881 — Source: lichess.org/training/JXQ2w",
    "steps": [
      {
        "move": "f4f5",
        "uci": "f4f5",
        "auto": true
      },
      {
        "move": "e6f5",
        "uci": "e6f5"
      },
      {
        "move": "g4f5",
        "uci": "g4f5",
        "auto": true
      },
      {
        "move": "g6g5",
        "uci": "g6g5"
      }
    ]
  },
  {
    "id": "pro-l1-jduby",
    "name": "Pawn Endgame #188",
    "fen": "8/p7/5p2/kPK3p1/5PP1/8/8/8 w - - 0 43",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2047 — Source: lichess.org/training/JdUBy",
    "steps": [
      {
        "move": "f4g5",
        "uci": "f4g5",
        "auto": true
      },
      {
        "move": "f6g5",
        "uci": "f6g5"
      },
      {
        "move": "c5c4",
        "uci": "c5c4",
        "auto": true
      },
      {
        "move": "a5a4",
        "uci": "a5a4"
      },
      {
        "move": "b5b6",
        "uci": "b5b6",
        "auto": true
      },
      {
        "move": "a7b6",
        "uci": "a7b6"
      }
    ]
  },
  {
    "id": "pro-l1-jjhpa",
    "name": "Pawn Endgame #189",
    "fen": "8/p7/8/3k2p1/1P1p4/3K2P1/P7/8 w - - 1 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2083 — Source: lichess.org/training/JjHpA",
    "steps": [
      {
        "move": "a2a4",
        "uci": "a2a4",
        "auto": true
      },
      {
        "move": "g5g4",
        "uci": "g5g4"
      },
      {
        "move": "a4a5",
        "uci": "a4a5",
        "auto": true
      },
      {
        "move": "a7a6",
        "uci": "a7a6"
      },
      {
        "move": "b4b5",
        "uci": "b4b5",
        "auto": true
      },
      {
        "move": "a6b5",
        "uci": "a6b5"
      },
      {
        "move": "a5a6",
        "uci": "a5a6",
        "auto": true
      },
      {
        "move": "d5c6",
        "uci": "d5c6"
      },
      {
        "move": "a6a7",
        "uci": "a6a7",
        "auto": true
      },
      {
        "move": "c6b7",
        "uci": "c6b7"
      },
      {
        "move": "a7a8q",
        "uci": "a7a8q",
        "auto": true
      },
      {
        "move": "b7a8",
        "uci": "b7a8"
      }
    ]
  },
  {
    "id": "pro-l1-jpodp",
    "name": "Pawn Endgame #190",
    "fen": "8/8/6k1/1P3p2/p7/2K5/8/8 b - - 0 53",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1754 — Source: lichess.org/training/Jpodp",
    "steps": [
      {
        "move": "a4a3",
        "uci": "a4a3",
        "auto": true
      },
      {
        "move": "b5b6",
        "uci": "b5b6"
      },
      {
        "move": "a3a2",
        "uci": "a3a2",
        "auto": true
      },
      {
        "move": "c3b2",
        "uci": "c3b2"
      },
      {
        "move": "f5f4",
        "uci": "f5f4",
        "auto": true
      },
      {
        "move": "b6b7",
        "uci": "b6b7"
      },
      {
        "move": "f4f3",
        "uci": "f4f3",
        "auto": true
      },
      {
        "move": "b7b8q",
        "uci": "b7b8q"
      },
      {
        "move": "a2a1q",
        "uci": "a2a1q",
        "auto": true
      },
      {
        "move": "b2a1",
        "uci": "b2a1"
      }
    ]
  },
  {
    "id": "pro-l1-jvqn9",
    "name": "Pawn Endgame #191",
    "fen": "8/1p6/p7/1PP1k3/P6p/4K3/8/8 b - - 0 47",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1849 — Source: lichess.org/training/Jvqn9",
    "steps": [
      {
        "move": "e5d5",
        "uci": "e5d5",
        "auto": true
      },
      {
        "move": "c5c6",
        "uci": "c5c6"
      },
      {
        "move": "b7c6",
        "uci": "b7c6",
        "auto": true
      },
      {
        "move": "b5a6",
        "uci": "b5a6"
      }
    ]
  },
  {
    "id": "pro-l1-k3nvi",
    "name": "Pawn Endgame #192",
    "fen": "8/5p2/2pk4/4p1pp/1P2P3/1KP2P2/7P/8 w - - 0 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2032 — Source: lichess.org/training/K3NvI",
    "steps": [
      {
        "move": "h2h3",
        "uci": "h2h3",
        "auto": true
      },
      {
        "move": "f7f5",
        "uci": "f7f5"
      },
      {
        "move": "e4f5",
        "uci": "e4f5",
        "auto": true
      },
      {
        "move": "e5e4",
        "uci": "e5e4"
      }
    ]
  },
  {
    "id": "pro-l1-k9p2v",
    "name": "Pawn Endgame #193",
    "fen": "8/8/3K4/8/3k4/7p/7P/8 w - - 4 60",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1862 — Source: lichess.org/training/K9p2v",
    "steps": [
      {
        "move": "d6e6",
        "uci": "d6e6",
        "auto": true
      },
      {
        "move": "d4e4",
        "uci": "d4e4"
      },
      {
        "move": "e6d6",
        "uci": "e6d6",
        "auto": true
      },
      {
        "move": "e4f3",
        "uci": "e4f3"
      },
      {
        "move": "d6d5",
        "uci": "d6d5",
        "auto": true
      },
      {
        "move": "f3g2",
        "uci": "f3g2"
      },
      {
        "move": "d5e4",
        "uci": "d5e4",
        "auto": true
      },
      {
        "move": "g2h2",
        "uci": "g2h2"
      },
      {
        "move": "e4f3",
        "uci": "e4f3",
        "auto": true
      },
      {
        "move": "h2g1",
        "uci": "h2g1"
      }
    ]
  },
  {
    "id": "pro-l1-kfvk2",
    "name": "Pawn Endgame #194",
    "fen": "8/1p1k1pp1/p6p/2pPK3/2P2P2/8/P4P1P/8 w - - 0 29",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2043 — Source: lichess.org/training/KFVk2",
    "steps": [
      {
        "move": "d5d6",
        "uci": "d5d6",
        "auto": true
      },
      {
        "move": "b7b5",
        "uci": "b7b5"
      },
      {
        "move": "c4b5",
        "uci": "c4b5",
        "auto": true
      },
      {
        "move": "a6b5",
        "uci": "a6b5"
      },
      {
        "move": "e5d5",
        "uci": "e5d5",
        "auto": true
      },
      {
        "move": "c5c4",
        "uci": "c5c4"
      }
    ]
  },
  {
    "id": "pro-l1-kmjzi",
    "name": "Pawn Endgame #195",
    "fen": "8/7p/4k3/p4p2/2PK4/7P/P7/8 w - - 0 45",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2094 — Source: lichess.org/training/KMJZI",
    "steps": [
      {
        "move": "a2a4",
        "uci": "a2a4",
        "auto": true
      },
      {
        "move": "e6d6",
        "uci": "e6d6"
      },
      {
        "move": "c4c5",
        "uci": "c4c5",
        "auto": true
      },
      {
        "move": "d6c6",
        "uci": "d6c6"
      }
    ]
  },
  {
    "id": "pro-l1-ktbzg",
    "name": "Pawn Endgame #196",
    "fen": "8/6p1/1ppk1p1p/p4P2/P1PPK3/6PP/8/8 w - - 2 60",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1903 — Source: lichess.org/training/KTBZg",
    "steps": [
      {
        "move": "d4d5",
        "uci": "d4d5",
        "auto": true
      },
      {
        "move": "c6d5",
        "uci": "c6d5"
      },
      {
        "move": "e4d4",
        "uci": "e4d4",
        "auto": true
      },
      {
        "move": "d5c4",
        "uci": "d5c4"
      }
    ]
  },
  {
    "id": "pro-l1-kaap1",
    "name": "Pawn Endgame #197",
    "fen": "8/8/8/5k1p/8/1p1K1PP1/8/8 b - - 0 67",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2025 — Source: lichess.org/training/KaAP1",
    "steps": [
      {
        "move": "h5h4",
        "uci": "h5h4",
        "auto": true
      },
      {
        "move": "g3h4",
        "uci": "g3h4"
      },
      {
        "move": "f5g6",
        "uci": "f5g6",
        "auto": true
      },
      {
        "move": "f3f4",
        "uci": "f3f4"
      },
      {
        "move": "g6f5",
        "uci": "g6f5",
        "auto": true
      },
      {
        "move": "h4h5",
        "uci": "h4h5"
      }
    ]
  },
  {
    "id": "pro-l1-kh7fs",
    "name": "Pawn Endgame #198",
    "fen": "8/1k4p1/7p/K2pp3/P7/5PPP/8/8 b - - 0 40",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2001 — Source: lichess.org/training/Kh7fs",
    "steps": [
      {
        "move": "g7g5",
        "uci": "g7g5",
        "auto": true
      },
      {
        "move": "a5b5",
        "uci": "a5b5"
      },
      {
        "move": "d5d4",
        "uci": "d5d4",
        "auto": true
      },
      {
        "move": "b5c4",
        "uci": "b5c4"
      },
      {
        "move": "b7b6",
        "uci": "b7b6",
        "auto": true
      },
      {
        "move": "f3f4",
        "uci": "f3f4"
      },
      {
        "move": "e5f4",
        "uci": "e5f4",
        "auto": true
      },
      {
        "move": "g3f4",
        "uci": "g3f4"
      }
    ]
  },
  {
    "id": "pro-l1-kmeou",
    "name": "Pawn Endgame #199",
    "fen": "8/8/pp3k2/3P1p1p/5K2/2P5/PP6/8 w - - 1 37",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1705 — Source: lichess.org/training/KmeOU",
    "steps": [
      {
        "move": "d5d6",
        "uci": "d5d6",
        "auto": true
      },
      {
        "move": "h5h4",
        "uci": "h5h4"
      },
      {
        "move": "d6d7",
        "uci": "d6d7",
        "auto": true
      },
      {
        "move": "f6e7",
        "uci": "f6e7"
      },
      {
        "move": "d7d8r",
        "uci": "d7d8r",
        "auto": true
      },
      {
        "move": "e7d8",
        "uci": "e7d8"
      }
    ]
  },
  {
    "id": "pro-l1-ktejr",
    "name": "Pawn Endgame #200",
    "fen": "8/8/4k3/p2pP1p1/1ppP1pP1/5P2/PP1K4/8 b - - 1 48",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1846 — Source: lichess.org/training/KtejR",
    "steps": [
      {
        "move": "a5a4",
        "uci": "a5a4",
        "auto": true
      },
      {
        "move": "a2a3",
        "uci": "a2a3"
      },
      {
        "move": "b4a3",
        "uci": "b4a3",
        "auto": true
      },
      {
        "move": "b2a3",
        "uci": "b2a3"
      },
      {
        "move": "e6d7",
        "uci": "e6d7",
        "auto": true
      },
      {
        "move": "d2c3",
        "uci": "d2c3"
      },
      {
        "move": "d7c6",
        "uci": "d7c6",
        "auto": true
      },
      {
        "move": "c3b4",
        "uci": "c3b4"
      },
      {
        "move": "c4c3",
        "uci": "c4c3",
        "auto": true
      },
      {
        "move": "b4c3",
        "uci": "b4c3"
      }
    ]
  }
];
