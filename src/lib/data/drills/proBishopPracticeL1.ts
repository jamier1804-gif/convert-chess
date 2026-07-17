import type { Drill } from '$lib/types';

export const proPracticeL1Drills: Drill[] = [
  {
    "id": "pro-l1-00a5m",
    "name": "Pawn Endgame #1",
    "fen": "8/1p6/p1p2p2/P3b3/1PK3P1/2PBk3/8/8 b - - 3 60",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1965 — Source: lichess.org/training/00A5m",
    "steps": [
      {
        "move": "e3d2",
        "uci": "e3d2",
        "auto": true
      },
      {
        "move": "d3f5",
        "uci": "d3f5"
      },
      {
        "move": "e5c7",
        "uci": "e5c7",
        "auto": true
      },
      {
        "move": "f5c8",
        "uci": "f5c8"
      },
      {
        "move": "b7b6",
        "uci": "b7b6",
        "auto": true
      },
      {
        "move": "a5b6",
        "uci": "a5b6"
      },
      {
        "move": "c7b6",
        "uci": "c7b6",
        "auto": true
      },
      {
        "move": "c8a6",
        "uci": "c8a6"
      }
    ]
  },
  {
    "id": "pro-l1-06xme",
    "name": "Pawn Endgame #2",
    "fen": "8/7p/p2Bp1p1/1k2P3/2p1K1P1/2P4P/P4b2/8 w - - 0 36",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1737 — Source: lichess.org/training/06xmE",
    "steps": [
      {
        "move": "e4f3",
        "uci": "e4f3",
        "auto": true
      },
      {
        "move": "f2e1",
        "uci": "f2e1"
      },
      {
        "move": "f3e4",
        "uci": "f3e4",
        "auto": true
      },
      {
        "move": "e1c3",
        "uci": "e1c3"
      }
    ]
  },
  {
    "id": "pro-l1-0ct5f",
    "name": "Pawn Endgame #3",
    "fen": "8/8/4P2k/3K2p1/5b2/8/8/8 b - - 0 59",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1724 — Source: lichess.org/training/0Ct5F",
    "steps": [
      {
        "move": "h6g6",
        "uci": "h6g6",
        "auto": true
      },
      {
        "move": "d5c6",
        "uci": "d5c6"
      },
      {
        "move": "g6f6",
        "uci": "g6f6",
        "auto": true
      },
      {
        "move": "c6d7",
        "uci": "c6d7"
      },
      {
        "move": "g5g4",
        "uci": "g5g4",
        "auto": true
      },
      {
        "move": "e6e7",
        "uci": "e6e7"
      },
      {
        "move": "g4g3",
        "uci": "g4g3",
        "auto": true
      },
      {
        "move": "e7e8q",
        "uci": "e7e8q"
      }
    ]
  },
  {
    "id": "pro-l1-0jqxv",
    "name": "Pawn Endgame #4",
    "fen": "8/2P5/p7/P2K4/8/8/3kb3/8 b - - 0 56",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1803 — Source: lichess.org/training/0Jqxv",
    "steps": [
      {
        "move": "e2f3",
        "uci": "e2f3",
        "auto": true
      },
      {
        "move": "d5c5",
        "uci": "d5c5"
      },
      {
        "move": "f3b7",
        "uci": "f3b7",
        "auto": true
      },
      {
        "move": "c5b6",
        "uci": "c5b6"
      },
      {
        "move": "b7c8",
        "uci": "b7c8",
        "auto": true
      },
      {
        "move": "b6a7",
        "uci": "b6a7"
      },
      {
        "move": "d2e3",
        "uci": "d2e3",
        "auto": true
      },
      {
        "move": "a7b8",
        "uci": "a7b8"
      }
    ]
  },
  {
    "id": "pro-l1-0r69q",
    "name": "Pawn Endgame #5",
    "fen": "1k6/8/PP6/3b1p2/1K2p3/3pB3/8/8 b - - 0 60",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1846 — Source: lichess.org/training/0R69Q",
    "steps": [
      {
        "move": "b8a8",
        "uci": "b8a8",
        "auto": true
      },
      {
        "move": "b4c5",
        "uci": "b4c5"
      },
      {
        "move": "d3d2",
        "uci": "d3d2",
        "auto": true
      },
      {
        "move": "e3d2",
        "uci": "e3d2"
      },
      {
        "move": "e4e3",
        "uci": "e4e3",
        "auto": true
      },
      {
        "move": "d2e3",
        "uci": "d2e3"
      }
    ]
  },
  {
    "id": "pro-l1-0wdbw",
    "name": "Pawn Endgame #6",
    "fen": "8/8/8/3KBk1p/1p1p4/1PbP2P1/2P5/8 w - - 5 56",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1837 — Source: lichess.org/training/0WDbW",
    "steps": [
      {
        "move": "e5f4",
        "uci": "e5f4",
        "auto": true
      },
      {
        "move": "h5h4",
        "uci": "h5h4"
      },
      {
        "move": "f4d6",
        "uci": "f4d6",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      }
    ]
  },
  {
    "id": "pro-l1-0djtu",
    "name": "Pawn Endgame #7",
    "fen": "b6k/P7/8/1B6/3p1p2/8/5K2/8 b - - 0 47",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1917 — Source: lichess.org/training/0djtU",
    "steps": [
      {
        "move": "h8g7",
        "uci": "h8g7",
        "auto": true
      },
      {
        "move": "b5e2",
        "uci": "b5e2"
      },
      {
        "move": "d4d3",
        "uci": "d4d3",
        "auto": true
      },
      {
        "move": "e2d3",
        "uci": "e2d3"
      },
      {
        "move": "g7f6",
        "uci": "g7f6",
        "auto": true
      },
      {
        "move": "d3e2",
        "uci": "d3e2"
      }
    ]
  },
  {
    "id": "pro-l1-0khcp",
    "name": "Pawn Endgame #8",
    "fen": "8/8/p3KP2/Bpk4b/2p5/2P5/8/8 b - - 2 71",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1847 — Source: lichess.org/training/0kHCP",
    "steps": [
      {
        "move": "h5g6",
        "uci": "h5g6",
        "auto": true
      },
      {
        "move": "f6f7",
        "uci": "f6f7"
      },
      {
        "move": "g6f7",
        "uci": "g6f7",
        "auto": true
      },
      {
        "move": "e6f7",
        "uci": "e6f7"
      },
      {
        "move": "b5b4",
        "uci": "b5b4",
        "auto": true
      },
      {
        "move": "a5b4",
        "uci": "a5b4"
      }
    ]
  },
  {
    "id": "pro-l1-0rw2g",
    "name": "Pawn Endgame #9",
    "fen": "8/8/1p3p2/p2BPPb1/2P3K1/1k4p1/8/8 b - - 0 56",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2055 — Source: lichess.org/training/0rW2G",
    "steps": [
      {
        "move": "g5e3",
        "uci": "g5e3",
        "auto": true
      },
      {
        "move": "c4c5",
        "uci": "c4c5"
      },
      {
        "move": "b3c3",
        "uci": "b3c3",
        "auto": true
      },
      {
        "move": "c5c6",
        "uci": "c5c6"
      }
    ]
  },
  {
    "id": "pro-l1-0y3pp",
    "name": "Pawn Endgame #10",
    "fen": "1B6/8/8/3k1p1p/1p1bp3/1P4PP/6K1/8 b - - 11 51",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1859 — Source: lichess.org/training/0y3pp",
    "steps": [
      {
        "move": "e4e3",
        "uci": "e4e3",
        "auto": true
      },
      {
        "move": "g2f3",
        "uci": "g2f3"
      },
      {
        "move": "d4c5",
        "uci": "d4c5",
        "auto": true
      },
      {
        "move": "b8f4",
        "uci": "b8f4"
      }
    ]
  },
  {
    "id": "pro-l1-13wjb",
    "name": "Pawn Endgame #11",
    "fen": "8/5p2/4p3/1K2P1Bp/p2pkP1P/P7/8/8 w - - 0 46",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2005 — Source: lichess.org/training/13wjb",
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
        "move": "b5c4",
        "uci": "b5c4",
        "auto": true
      },
      {
        "move": "f5f4",
        "uci": "f5f4"
      },
      {
        "move": "g5f4",
        "uci": "g5f4",
        "auto": true
      },
      {
        "move": "e4f4",
        "uci": "e4f4"
      }
    ]
  },
  {
    "id": "pro-l1-1azyf",
    "name": "Pawn Endgame #12",
    "fen": "8/8/8/1K3k2/PP4pp/2P1B3/8/8 w - - 0 53",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1717 — Source: lichess.org/training/1AZyF",
    "steps": [
      {
        "move": "e3g1",
        "uci": "e3g1",
        "auto": true
      },
      {
        "move": "g4g3",
        "uci": "g4g3"
      },
      {
        "move": "a4a5",
        "uci": "a4a5",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      },
      {
        "move": "a5a6",
        "uci": "a5a6",
        "auto": true
      },
      {
        "move": "h3h2",
        "uci": "h3h2"
      }
    ]
  },
  {
    "id": "pro-l1-1guxh",
    "name": "Pawn Endgame #13",
    "fen": "8/8/3k2p1/p1p2p1p/2p1bP1P/P1P1K1P1/8/3B4 b - - 0 41",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1843 — Source: lichess.org/training/1GUxH",
    "steps": [
      {
        "move": "d6c6",
        "uci": "d6c6",
        "auto": true
      },
      {
        "move": "d1a4",
        "uci": "d1a4"
      },
      {
        "move": "c6d6",
        "uci": "c6d6",
        "auto": true
      },
      {
        "move": "a4e8",
        "uci": "a4e8"
      },
      {
        "move": "d6e7",
        "uci": "d6e7",
        "auto": true
      },
      {
        "move": "e8g6",
        "uci": "e8g6"
      }
    ]
  },
  {
    "id": "pro-l1-1mysb",
    "name": "Pawn Endgame #14",
    "fen": "8/2p5/1p1p4/P2P1p2/1BP2bk1/7p/8/7K b - - 1 61",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2031 — Source: lichess.org/training/1MySb",
    "steps": [
      {
        "move": "f4e3",
        "uci": "f4e3",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      },
      {
        "move": "b6b5",
        "uci": "b6b5",
        "auto": true
      },
      {
        "move": "c4c5",
        "uci": "c4c5"
      }
    ]
  },
  {
    "id": "pro-l1-1ustd",
    "name": "Pawn Endgame #15",
    "fen": "8/3B1b1K/p4k1P/2p1p3/1p2P3/P1P5/8/8 w - - 0 64",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1951 — Source: lichess.org/training/1USTD",
    "steps": [
      {
        "move": "c3b4",
        "uci": "c3b4",
        "auto": true
      },
      {
        "move": "c5c4",
        "uci": "c5c4"
      },
      {
        "move": "d7a4",
        "uci": "d7a4",
        "auto": true
      },
      {
        "move": "f7g6",
        "uci": "f7g6"
      },
      {
        "move": "h7g8",
        "uci": "h7g8",
        "auto": true
      },
      {
        "move": "g6e4",
        "uci": "g6e4"
      }
    ]
  },
  {
    "id": "pro-l1-1ciai",
    "name": "Pawn Endgame #16",
    "fen": "8/6p1/5b2/5P2/3pBkP1/2pK1P2/8/8 w - - 6 44",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1811 — Source: lichess.org/training/1cIai",
    "steps": [
      {
        "move": "d3c4",
        "uci": "d3c4",
        "auto": true
      },
      {
        "move": "f4e3",
        "uci": "f4e3"
      },
      {
        "move": "e4d3",
        "uci": "e4d3",
        "auto": true
      },
      {
        "move": "e3d2",
        "uci": "e3d2"
      },
      {
        "move": "f3f4",
        "uci": "f3f4",
        "auto": true
      },
      {
        "move": "c3c2",
        "uci": "c3c2"
      },
      {
        "move": "d3c2",
        "uci": "d3c2",
        "auto": true
      },
      {
        "move": "d2c2",
        "uci": "d2c2"
      }
    ]
  },
  {
    "id": "pro-l1-1hgvl",
    "name": "Pawn Endgame #17",
    "fen": "8/p1B4p/2p5/8/P1PPk3/4p3/3bK1PP/8 w - - 1 32",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1941 — Source: lichess.org/training/1hGVl",
    "steps": [
      {
        "move": "c7e5",
        "uci": "c7e5",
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
        "move": "e4e5",
        "uci": "e4e5"
      }
    ]
  },
  {
    "id": "pro-l1-1oeyv",
    "name": "Pawn Endgame #18",
    "fen": "8/p3b3/PB4k1/1P1P2p1/6K1/2p2P2/8/8 b - - 0 67",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1749 — Source: lichess.org/training/1oEYV",
    "steps": [
      {
        "move": "a7b6",
        "uci": "a7b6",
        "auto": true
      },
      {
        "move": "a6a7",
        "uci": "a6a7"
      },
      {
        "move": "c3c2",
        "uci": "c3c2",
        "auto": true
      },
      {
        "move": "a7a8q",
        "uci": "a7a8q"
      },
      {
        "move": "c2c1q",
        "uci": "c2c1q",
        "auto": true
      },
      {
        "move": "a8g8",
        "uci": "a8g8"
      }
    ]
  },
  {
    "id": "pro-l1-1undu",
    "name": "Pawn Endgame #19",
    "fen": "8/8/pp1k4/8/1Pb2K2/P3P1p1/6B1/8 b - - 1 57",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1952 — Source: lichess.org/training/1unDu",
    "steps": [
      {
        "move": "c4d5",
        "uci": "c4d5",
        "auto": true
      },
      {
        "move": "g2d5",
        "uci": "g2d5"
      },
      {
        "move": "d6d5",
        "uci": "d6d5",
        "auto": true
      },
      {
        "move": "f4g3",
        "uci": "f4g3"
      },
      {
        "move": "d5e4",
        "uci": "d5e4",
        "auto": true
      },
      {
        "move": "g3f2",
        "uci": "g3f2"
      },
      {
        "move": "e4d3",
        "uci": "e4d3",
        "auto": true
      },
      {
        "move": "f2f3",
        "uci": "f2f3"
      }
    ]
  },
  {
    "id": "pro-l1-21uwv",
    "name": "Pawn Endgame #20",
    "fen": "8/2p2pk1/8/1p1P2BP/p3B3/5P1b/8/4b1K1 b - - 0 41",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1927 — Source: lichess.org/training/21uwV",
    "steps": [
      {
        "move": "a4a3",
        "uci": "a4a3",
        "auto": true
      },
      {
        "move": "h5h6",
        "uci": "h5h6"
      },
      {
        "move": "g7f8",
        "uci": "g7f8",
        "auto": true
      },
      {
        "move": "g5f6",
        "uci": "g5f6"
      },
      {
        "move": "e1h4",
        "uci": "e1h4",
        "auto": true
      },
      {
        "move": "f6h4",
        "uci": "f6h4"
      }
    ]
  },
  {
    "id": "pro-l1-2bojs",
    "name": "Pawn Endgame #21",
    "fen": "8/1p6/3B3p/1PPk4/b7/P7/5K2/8 w - - 1 55",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2039 — Source: lichess.org/training/2BOjS",
    "steps": [
      {
        "move": "c5c6",
        "uci": "c5c6",
        "auto": true
      },
      {
        "move": "d5d6",
        "uci": "d5d6"
      },
      {
        "move": "c6b7",
        "uci": "c6b7",
        "auto": true
      },
      {
        "move": "d6c7",
        "uci": "d6c7"
      },
      {
        "move": "b7b8q",
        "uci": "b7b8q",
        "auto": true
      },
      {
        "move": "c7b8",
        "uci": "c7b8"
      }
    ]
  },
  {
    "id": "pro-l1-2gthf",
    "name": "Pawn Endgame #22",
    "fen": "8/8/8/p7/P2p4/1Bkp4/5K2/8 w - - 4 61",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2092 — Source: lichess.org/training/2GTHf",
    "steps": [
      {
        "move": "b3d5",
        "uci": "b3d5",
        "auto": true
      },
      {
        "move": "d3d2",
        "uci": "d3d2"
      },
      {
        "move": "f2e2",
        "uci": "f2e2",
        "auto": true
      },
      {
        "move": "c3c2",
        "uci": "c3c2"
      },
      {
        "move": "d5b3",
        "uci": "d5b3",
        "auto": true
      },
      {
        "move": "c2b3",
        "uci": "c2b3"
      }
    ]
  },
  {
    "id": "pro-l1-2ncsh",
    "name": "Pawn Endgame #23",
    "fen": "8/8/3KP3/5k2/7p/7P/1Bp3b1/8 b - - 0 58",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1817 — Source: lichess.org/training/2NcSH",
    "steps": [
      {
        "move": "f5g6",
        "uci": "f5g6",
        "auto": true
      },
      {
        "move": "e6e7",
        "uci": "e6e7"
      },
      {
        "move": "g6f7",
        "uci": "g6f7",
        "auto": true
      },
      {
        "move": "d6d7",
        "uci": "d6d7"
      },
      {
        "move": "g2c6",
        "uci": "g2c6",
        "auto": true
      },
      {
        "move": "d7c6",
        "uci": "d7c6"
      }
    ]
  },
  {
    "id": "pro-l1-2vstc",
    "name": "Pawn Endgame #24",
    "fen": "3b4/7p/7B/4P3/6k1/1p6/1P1K4/8 w - - 2 40",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1911 — Source: lichess.org/training/2VsTc",
    "steps": [
      {
        "move": "d2e3",
        "uci": "d2e3",
        "auto": true
      },
      {
        "move": "d8g5",
        "uci": "d8g5"
      },
      {
        "move": "h6g5",
        "uci": "h6g5",
        "auto": true
      },
      {
        "move": "g4g5",
        "uci": "g4g5"
      },
      {
        "move": "e3e4",
        "uci": "e3e4",
        "auto": true
      },
      {
        "move": "g5g6",
        "uci": "g5g6"
      }
    ]
  },
  {
    "id": "pro-l1-2ajzj",
    "name": "Pawn Endgame #25",
    "fen": "2k5/B4p2/6p1/1K1P4/5p1P/8/P6b/8 b - - 1 37",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1771 — Source: lichess.org/training/2aJZJ",
    "steps": [
      {
        "move": "h2g3",
        "uci": "h2g3",
        "auto": true
      },
      {
        "move": "b5c6",
        "uci": "b5c6"
      },
      {
        "move": "f4f3",
        "uci": "f4f3",
        "auto": true
      },
      {
        "move": "d5d6",
        "uci": "d5d6"
      },
      {
        "move": "g3d6",
        "uci": "g3d6",
        "auto": true
      },
      {
        "move": "c6d6",
        "uci": "c6d6"
      }
    ]
  },
  {
    "id": "pro-l1-2gysj",
    "name": "Pawn Endgame #26",
    "fen": "8/1pB2k2/4p3/1P2p3/4KbP1/8/6P1/8 b - - 1 45",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1994 — Source: lichess.org/training/2gysJ",
    "steps": [
      {
        "move": "f7f6",
        "uci": "f7f6",
        "auto": true
      },
      {
        "move": "c7e5",
        "uci": "c7e5"
      },
      {
        "move": "f4e5",
        "uci": "f4e5",
        "auto": true
      },
      {
        "move": "g4g5",
        "uci": "g4g5"
      },
      {
        "move": "f6g5",
        "uci": "f6g5",
        "auto": true
      },
      {
        "move": "e4e5",
        "uci": "e4e5"
      }
    ]
  },
  {
    "id": "pro-l1-2omnj",
    "name": "Pawn Endgame #27",
    "fen": "8/p5pp/1p2k1b1/4P3/1P1K4/P6B/8/8 b - - 1 40",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1750 — Source: lichess.org/training/2oMNj",
    "steps": [
      {
        "move": "g6f5",
        "uci": "g6f5",
        "auto": true
      },
      {
        "move": "h3f5",
        "uci": "h3f5"
      },
      {
        "move": "e6f5",
        "uci": "e6f5",
        "auto": true
      },
      {
        "move": "d4d5",
        "uci": "d4d5"
      },
      {
        "move": "h7h5",
        "uci": "h7h5",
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
    "id": "pro-l1-2xreq",
    "name": "Pawn Endgame #28",
    "fen": "8/p7/7p/5K1k/p7/2B5/1P2p1P1/3b4 b - - 1 58",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1799 — Source: lichess.org/training/2xReQ",
    "steps": [
      {
        "move": "h5h4",
        "uci": "h5h4",
        "auto": true
      },
      {
        "move": "c3e1",
        "uci": "c3e1"
      },
      {
        "move": "h4h5",
        "uci": "h4h5",
        "auto": true
      },
      {
        "move": "g2g4",
        "uci": "g2g4"
      }
    ]
  },
  {
    "id": "pro-l1-34htj",
    "name": "Pawn Endgame #29",
    "fen": "8/7p/2b2p2/2p3p1/1pP1P1P1/1Pk1KP1P/3p4/3B4 b - - 9 38",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1975 — Source: lichess.org/training/34htJ",
    "steps": [
      {
        "move": "c6a4",
        "uci": "c6a4",
        "auto": true
      },
      {
        "move": "b3a4",
        "uci": "b3a4"
      },
      {
        "move": "b4b3",
        "uci": "b4b3",
        "auto": true
      },
      {
        "move": "d1b3",
        "uci": "d1b3"
      },
      {
        "move": "c3b3",
        "uci": "c3b3",
        "auto": true
      },
      {
        "move": "e3d2",
        "uci": "e3d2"
      }
    ]
  },
  {
    "id": "pro-l1-3ar3q",
    "name": "Pawn Endgame #30",
    "fen": "8/8/5B2/8/2PK4/8/4pk2/8 w - - 0 52",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1907 — Source: lichess.org/training/3AR3q",
    "steps": [
      {
        "move": "c4c5",
        "uci": "c4c5",
        "auto": true
      },
      {
        "move": "f2g3",
        "uci": "f2g3"
      },
      {
        "move": "c5c6",
        "uci": "c5c6",
        "auto": true
      },
      {
        "move": "e2e1q",
        "uci": "e2e1q"
      }
    ]
  },
  {
    "id": "pro-l1-3fniv",
    "name": "Pawn Endgame #31",
    "fen": "8/1pp3p1/7p/PP5P/3bp1k1/8/3BK3/8 b - - 0 33",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1823 — Source: lichess.org/training/3FniV",
    "steps": [
      {
        "move": "g4h5",
        "uci": "g4h5",
        "auto": true
      },
      {
        "move": "d2e3",
        "uci": "d2e3"
      },
      {
        "move": "d4e5",
        "uci": "d4e5",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      },
      {
        "move": "b7a6",
        "uci": "b7a6",
        "auto": true
      },
      {
        "move": "b5a6",
        "uci": "b5a6"
      }
    ]
  },
  {
    "id": "pro-l1-3n1u1",
    "name": "Pawn Endgame #32",
    "fen": "8/pppk2p1/7p/2bb4/2P5/1P1B4/P5PP/4B2K b - - 0 26",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1814 — Source: lichess.org/training/3N1U1",
    "steps": [
      {
        "move": "d5c6",
        "uci": "d5c6",
        "auto": true
      },
      {
        "move": "b3b4",
        "uci": "b3b4"
      },
      {
        "move": "c5d4",
        "uci": "c5d4",
        "auto": true
      },
      {
        "move": "b4b5",
        "uci": "b4b5"
      }
    ]
  },
  {
    "id": "pro-l1-3tdhi",
    "name": "Pawn Endgame #33",
    "fen": "8/k5pp/8/1Kb5/2p5/2Bp4/4p1PP/8 b - - 1 48",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1883 — Source: lichess.org/training/3TDhi",
    "steps": [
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
        "move": "a7b7",
        "uci": "a7b7",
        "auto": true
      },
      {
        "move": "d4c3",
        "uci": "d4c3"
      }
    ]
  },
  {
    "id": "pro-l1-3aq0j",
    "name": "Pawn Endgame #34",
    "fen": "1b6/1k6/8/5Kpp/8/7P/5PP1/8 b - - 0 43",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2035 — Source: lichess.org/training/3aQ0j",
    "steps": [
      {
        "move": "b8f4",
        "uci": "b8f4",
        "auto": true
      },
      {
        "move": "h3h4",
        "uci": "h3h4"
      },
      {
        "move": "f4d2",
        "uci": "f4d2",
        "auto": true
      },
      {
        "move": "h4g5",
        "uci": "h4g5"
      }
    ]
  },
  {
    "id": "pro-l1-3fcsy",
    "name": "Pawn Endgame #35",
    "fen": "8/5p1p/2p1p3/p7/1kBK2PP/8/8/8 w - - 1 40",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2081 — Source: lichess.org/training/3fcsy",
    "steps": [
      {
        "move": "g4g5",
        "uci": "g4g5",
        "auto": true
      },
      {
        "move": "e6e5",
        "uci": "e6e5"
      },
      {
        "move": "d4d3",
        "uci": "d4d3",
        "auto": true
      },
      {
        "move": "e5e4",
        "uci": "e5e4"
      },
      {
        "move": "d3e3",
        "uci": "d3e3",
        "auto": true
      },
      {
        "move": "b4c4",
        "uci": "b4c4"
      }
    ]
  },
  {
    "id": "pro-l1-3o6oz",
    "name": "Pawn Endgame #36",
    "fen": "8/5p2/Pb1B4/5k1p/3p4/5K1P/8/8 b - - 2 44",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1932 — Source: lichess.org/training/3o6oz",
    "steps": [
      {
        "move": "f5e6",
        "uci": "f5e6",
        "auto": true
      },
      {
        "move": "d6b8",
        "uci": "d6b8"
      },
      {
        "move": "e6d5",
        "uci": "e6d5",
        "auto": true
      },
      {
        "move": "a6a7",
        "uci": "a6a7"
      },
      {
        "move": "b6a7",
        "uci": "b6a7",
        "auto": true
      },
      {
        "move": "b8a7",
        "uci": "b8a7"
      }
    ]
  },
  {
    "id": "pro-l1-3vikw",
    "name": "Pawn Endgame #37",
    "fen": "8/8/4Kp2/2p5/p1k5/4B3/3P4/8 w - - 0 50",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2096 — Source: lichess.org/training/3vikW",
    "steps": [
      {
        "move": "e6f6",
        "uci": "e6f6",
        "auto": true
      },
      {
        "move": "a4a3",
        "uci": "a4a3"
      },
      {
        "move": "e3f4",
        "uci": "e3f4",
        "auto": true
      },
      {
        "move": "c4d3",
        "uci": "c4d3"
      },
      {
        "move": "f6e6",
        "uci": "f6e6",
        "auto": true
      },
      {
        "move": "c5c4",
        "uci": "c5c4"
      }
    ]
  },
  {
    "id": "pro-l1-41urh",
    "name": "Pawn Endgame #38",
    "fen": "8/8/2k1p1p1/1p1pPpP1/1P3P2/pK4Bp/P7/8 w - - 4 59",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1831 — Source: lichess.org/training/41uRH",
    "steps": [
      {
        "move": "b3a3",
        "uci": "b3a3",
        "auto": true
      },
      {
        "move": "d5d4",
        "uci": "d5d4"
      },
      {
        "move": "a3b2",
        "uci": "a3b2",
        "auto": true
      },
      {
        "move": "c6d5",
        "uci": "c6d5"
      },
      {
        "move": "g3h2",
        "uci": "g3h2",
        "auto": true
      },
      {
        "move": "d5e4",
        "uci": "d5e4"
      }
    ]
  },
  {
    "id": "pro-l1-48mbk",
    "name": "Pawn Endgame #39",
    "fen": "2b5/8/1kp1p1p1/1p1p1pP1/1K1P1P2/2P1P3/4B3/8 b - - 8 51",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1753 — Source: lichess.org/training/48mbK",
    "steps": [
      {
        "move": "c8a6",
        "uci": "c8a6",
        "auto": true
      },
      {
        "move": "e2h5",
        "uci": "e2h5"
      },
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
        "move": "e6e5",
        "uci": "e6e5",
        "auto": true
      },
      {
        "move": "g6g7",
        "uci": "g6g7"
      }
    ]
  },
  {
    "id": "pro-l1-4frnt",
    "name": "Pawn Endgame #40",
    "fen": "8/6b1/2KPk3/1P6/8/8/8/8 b - - 2 53",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1856 — Source: lichess.org/training/4FRnt",
    "steps": [
      {
        "move": "g7d4",
        "uci": "g7d4",
        "auto": true
      },
      {
        "move": "d6d7",
        "uci": "d6d7"
      },
      {
        "move": "e6e7",
        "uci": "e6e7",
        "auto": true
      },
      {
        "move": "c6c7",
        "uci": "c6c7"
      },
      {
        "move": "d4b6",
        "uci": "d4b6",
        "auto": true
      },
      {
        "move": "c7b6",
        "uci": "c7b6"
      }
    ]
  },
  {
    "id": "pro-l1-4l0jv",
    "name": "Pawn Endgame #41",
    "fen": "8/1b3pk1/4p3/2K1P2p/5P2/8/P1B5/8 w - - 0 39",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2008 — Source: lichess.org/training/4L0jv",
    "steps": [
      {
        "move": "c2d1",
        "uci": "c2d1",
        "auto": true
      },
      {
        "move": "h5h4",
        "uci": "h5h4"
      },
      {
        "move": "d1g4",
        "uci": "d1g4",
        "auto": true
      },
      {
        "move": "b7g2",
        "uci": "b7g2"
      },
      {
        "move": "c5d4",
        "uci": "c5d4",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      },
      {
        "move": "g4h3",
        "uci": "g4h3",
        "auto": true
      },
      {
        "move": "g2h3",
        "uci": "g2h3"
      }
    ]
  },
  {
    "id": "pro-l1-4smsw",
    "name": "Pawn Endgame #42",
    "fen": "8/2b5/4k2p/1pB2p2/1P1Pp3/3bP2P/4BK2/8 w - - 2 39",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1811 — Source: lichess.org/training/4SmSw",
    "steps": [
      {
        "move": "e2d3",
        "uci": "e2d3",
        "auto": true
      },
      {
        "move": "e4d3",
        "uci": "e4d3"
      },
      {
        "move": "f2e1",
        "uci": "f2e1",
        "auto": true
      },
      {
        "move": "e6d5",
        "uci": "e6d5"
      }
    ]
  },
  {
    "id": "pro-l1-4zduv",
    "name": "Pawn Endgame #43",
    "fen": "8/p1p5/1p1k2b1/3Pp2p/1PB2P2/P3K1P1/8/8 b - - 3 38",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2076 — Source: lichess.org/training/4ZduV",
    "steps": [
      {
        "move": "g6f7",
        "uci": "g6f7",
        "auto": true
      },
      {
        "move": "f4e5",
        "uci": "f4e5"
      },
      {
        "move": "d6e5",
        "uci": "d6e5",
        "auto": true
      },
      {
        "move": "d5d6",
        "uci": "d5d6"
      },
      {
        "move": "f7c4",
        "uci": "f7c4",
        "auto": true
      },
      {
        "move": "d6d7",
        "uci": "d6d7"
      }
    ]
  },
  {
    "id": "pro-l1-4iliq",
    "name": "Pawn Endgame #44",
    "fen": "8/4k3/6pp/1BPKp3/1p2P3/2b3PP/8/8 b - - 3 43",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1981 — Source: lichess.org/training/4iLiq",
    "steps": [
      {
        "move": "g6g5",
        "uci": "g6g5",
        "auto": true
      },
      {
        "move": "c5c6",
        "uci": "c5c6"
      },
      {
        "move": "b4b3",
        "uci": "b4b3",
        "auto": true
      },
      {
        "move": "c6c7",
        "uci": "c6c7"
      },
      {
        "move": "b3b2",
        "uci": "b3b2",
        "auto": true
      },
      {
        "move": "c7c8q",
        "uci": "c7c8q"
      }
    ]
  },
  {
    "id": "pro-l1-4nub0",
    "name": "Pawn Endgame #45",
    "fen": "1k6/8/P1K5/1P2p3/3bP3/8/8/8 b - - 0 53",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1855 — Source: lichess.org/training/4nub0",
    "steps": [
      {
        "move": "b8a8",
        "uci": "b8a8",
        "auto": true
      },
      {
        "move": "b5b6",
        "uci": "b5b6"
      },
      {
        "move": "d4e3",
        "uci": "d4e3",
        "auto": true
      },
      {
        "move": "c6c7",
        "uci": "c6c7"
      },
      {
        "move": "e3b6",
        "uci": "e3b6",
        "auto": true
      },
      {
        "move": "c7b6",
        "uci": "c7b6"
      }
    ]
  },
  {
    "id": "pro-l1-4vtjj",
    "name": "Pawn Endgame #46",
    "fen": "8/7k/p3p3/Pp1pB3/1PpPbP1p/2P1P3/8/4K3 w - - 0 42",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2028 — Source: lichess.org/training/4vTJJ",
    "steps": [
      {
        "move": "e1f2",
        "uci": "e1f2",
        "auto": true
      },
      {
        "move": "h7g6",
        "uci": "h7g6"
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
    "id": "pro-l1-51vts",
    "name": "Pawn Endgame #47",
    "fen": "8/4k3/1p1p4/4b3/P1Pp4/P2K3p/5B1P/8 w - - 2 57",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1780 — Source: lichess.org/training/51VTs",
    "steps": [
      {
        "move": "f2d4",
        "uci": "f2d4",
        "auto": true
      },
      {
        "move": "e5h2",
        "uci": "e5h2"
      },
      {
        "move": "d3e4",
        "uci": "d3e4",
        "auto": true
      },
      {
        "move": "h2e5",
        "uci": "h2e5"
      }
    ]
  },
  {
    "id": "pro-l1-56aug",
    "name": "Pawn Endgame #48",
    "fen": "6k1/1p6/7p/P1P3p1/2bp1p1P/4p1P1/5P2/2B3K1 w - - 0 38",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1876 — Source: lichess.org/training/56auG",
    "steps": [
      {
        "move": "f2e3",
        "uci": "f2e3",
        "auto": true
      },
      {
        "move": "f4e3",
        "uci": "f4e3"
      },
      {
        "move": "h4g5",
        "uci": "h4g5",
        "auto": true
      },
      {
        "move": "h6g5",
        "uci": "h6g5"
      }
    ]
  },
  {
    "id": "pro-l1-5cb4a",
    "name": "Pawn Endgame #49",
    "fen": "8/7p/p1p1k1p1/2PpB3/P2P2Pb/2K4P/8/8 b - - 4 37",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1807 — Source: lichess.org/training/5CB4A",
    "steps": [
      {
        "move": "h4f6",
        "uci": "h4f6",
        "auto": true
      },
      {
        "move": "e5f6",
        "uci": "e5f6"
      },
      {
        "move": "e6f6",
        "uci": "e6f6",
        "auto": true
      },
      {
        "move": "c3b4",
        "uci": "c3b4"
      },
      {
        "move": "f6g5",
        "uci": "f6g5",
        "auto": true
      },
      {
        "move": "b4a5",
        "uci": "b4a5"
      }
    ]
  },
  {
    "id": "pro-l1-5hubo",
    "name": "Pawn Endgame #50",
    "fen": "8/3k2p1/1p3bP1/p1pKpP1p/2P5/1P4B1/P7/8 w - - 1 38",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2034 — Source: lichess.org/training/5HubO",
    "steps": [
      {
        "move": "g3e5",
        "uci": "g3e5",
        "auto": true
      },
      {
        "move": "f6e5",
        "uci": "f6e5"
      },
      {
        "move": "d5e5",
        "uci": "d5e5",
        "auto": true
      },
      {
        "move": "d7e7",
        "uci": "d7e7"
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
    "id": "pro-l1-5okum",
    "name": "Pawn Endgame #51",
    "fen": "8/p7/3k1b1p/PP2p1p1/2KpB1P1/2P4P/8/8 b - - 0 41",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1850 — Source: lichess.org/training/5OKum",
    "steps": [
      {
        "move": "f6d8",
        "uci": "f6d8",
        "auto": true
      },
      {
        "move": "b5b6",
        "uci": "b5b6"
      },
      {
        "move": "d8b6",
        "uci": "d8b6",
        "auto": true
      },
      {
        "move": "a5b6",
        "uci": "a5b6"
      }
    ]
  },
  {
    "id": "pro-l1-5vdvp",
    "name": "Pawn Endgame #52",
    "fen": "8/pK6/1p6/6p1/1P5p/P4kB1/5PbP/8 w - - 0 45",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1824 — Source: lichess.org/training/5VDvP",
    "steps": [
      {
        "move": "b7a7",
        "uci": "b7a7",
        "auto": true
      },
      {
        "move": "h4g3",
        "uci": "h4g3"
      },
      {
        "move": "f2g3",
        "uci": "f2g3",
        "auto": true
      },
      {
        "move": "b6b5",
        "uci": "b6b5"
      },
      {
        "move": "a7b6",
        "uci": "a7b6",
        "auto": true
      },
      {
        "move": "g2f1",
        "uci": "g2f1"
      }
    ]
  },
  {
    "id": "pro-l1-5cghd",
    "name": "Pawn Endgame #53",
    "fen": "8/8/p3pb2/3k4/1p1P2Pp/1P2KP2/PB6/8 w - - 0 38",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2052 — Source: lichess.org/training/5cGHd",
    "steps": [
      {
        "move": "e3f4",
        "uci": "e3f4",
        "auto": true
      },
      {
        "move": "f6g5",
        "uci": "f6g5"
      },
      {
        "move": "f4g5",
        "uci": "f4g5",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      }
    ]
  },
  {
    "id": "pro-l1-5ikm1",
    "name": "Pawn Endgame #54",
    "fen": "8/5p2/p1p5/P4k2/2b4p/4BK1P/5PP1/8 w - - 0 36",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1813 — Source: lichess.org/training/5iKm1",
    "steps": [
      {
        "move": "e3c5",
        "uci": "e3c5",
        "auto": true
      },
      {
        "move": "c4d5",
        "uci": "c4d5"
      },
      {
        "move": "f3e2",
        "uci": "f3e2",
        "auto": true
      },
      {
        "move": "d5g2",
        "uci": "d5g2"
      },
      {
        "move": "c5e7",
        "uci": "c5e7",
        "auto": true
      },
      {
        "move": "f7f6",
        "uci": "f7f6"
      }
    ]
  },
  {
    "id": "pro-l1-5obdx",
    "name": "Pawn Endgame #55",
    "fen": "8/8/8/P2K4/3P2pp/6k1/3Bp3/8 w - - 0 39",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2039 — Source: lichess.org/training/5oBDx",
    "steps": [
      {
        "move": "a5a6",
        "uci": "a5a6",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      },
      {
        "move": "d2e1",
        "uci": "d2e1",
        "auto": true
      },
      {
        "move": "g3f4",
        "uci": "g3f4"
      },
      {
        "move": "d5c4",
        "uci": "d5c4",
        "auto": true
      },
      {
        "move": "h3h2",
        "uci": "h3h2"
      }
    ]
  },
  {
    "id": "pro-l1-5u9fx",
    "name": "Pawn Endgame #56",
    "fen": "8/6p1/p4b2/P7/2k4p/5P1P/5K2/4B3 w - - 6 55",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1959 — Source: lichess.org/training/5u9FX",
    "steps": [
      {
        "move": "f3f4",
        "uci": "f3f4",
        "auto": true
      },
      {
        "move": "f6c3",
        "uci": "f6c3"
      },
      {
        "move": "e1c3",
        "uci": "e1c3",
        "auto": true
      },
      {
        "move": "c4c3",
        "uci": "c4c3"
      },
      {
        "move": "f4f5",
        "uci": "f4f5",
        "auto": true
      },
      {
        "move": "c3b4",
        "uci": "c3b4"
      },
      {
        "move": "f2f3",
        "uci": "f2f3",
        "auto": true
      },
      {
        "move": "b4a5",
        "uci": "b4a5"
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
    "id": "pro-l1-5zqil",
    "name": "Pawn Endgame #57",
    "fen": "8/3bk3/1p3pB1/p1p1p3/2P1PP2/PP2K3/8/8 b - - 2 46",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2005 — Source: lichess.org/training/5zqil",
    "steps": [
      {
        "move": "e7e6",
        "uci": "e7e6",
        "auto": true
      },
      {
        "move": "g6f5",
        "uci": "g6f5"
      },
      {
        "move": "e6e7",
        "uci": "e6e7",
        "auto": true
      },
      {
        "move": "f5d7",
        "uci": "f5d7"
      },
      {
        "move": "e7d7",
        "uci": "e7d7",
        "auto": true
      },
      {
        "move": "f4e5",
        "uci": "f4e5"
      }
    ]
  },
  {
    "id": "pro-l1-6617g",
    "name": "Pawn Endgame #58",
    "fen": "4B3/2k5/1p6/1K1p1b2/PP1P4/8/8/8 w - - 1 45",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1731 — Source: lichess.org/training/6617G",
    "steps": [
      {
        "move": "e8f7",
        "uci": "e8f7",
        "auto": true
      },
      {
        "move": "f5d3",
        "uci": "f5d3"
      }
    ]
  },
  {
    "id": "pro-l1-6ckva",
    "name": "Pawn Endgame #59",
    "fen": "1b6/1p6/3P1k2/1KP5/8/8/P7/8 b - - 4 54",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1987 — Source: lichess.org/training/6CkVA",
    "steps": [
      {
        "move": "f6e6",
        "uci": "f6e6",
        "auto": true
      },
      {
        "move": "b5b6",
        "uci": "b5b6"
      },
      {
        "move": "b8d6",
        "uci": "b8d6",
        "auto": true
      },
      {
        "move": "c5d6",
        "uci": "c5d6"
      },
      {
        "move": "e6d6",
        "uci": "e6d6",
        "auto": true
      },
      {
        "move": "a2a4",
        "uci": "a2a4"
      }
    ]
  },
  {
    "id": "pro-l1-6k9fn",
    "name": "Pawn Endgame #60",
    "fen": "8/8/2p2pk1/1pPb1p2/1P1P1P2/3B2K1/8/8 b - - 2 40",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2008 — Source: lichess.org/training/6K9fN",
    "steps": [
      {
        "move": "d5e4",
        "uci": "d5e4",
        "auto": true
      },
      {
        "move": "d3e4",
        "uci": "d3e4"
      },
      {
        "move": "f5e4",
        "uci": "f5e4",
        "auto": true
      },
      {
        "move": "d4d5",
        "uci": "d4d5"
      },
      {
        "move": "g6f7",
        "uci": "g6f7",
        "auto": true
      },
      {
        "move": "d5c6",
        "uci": "d5c6"
      }
    ]
  },
  {
    "id": "pro-l1-6rdju",
    "name": "Pawn Endgame #61",
    "fen": "4b3/6b1/p1p1p1k1/P2pP1B1/2pP1p1P/2P2B2/2P2K2/8 b - - 2 45",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2042 — Source: lichess.org/training/6Rdju",
    "steps": [
      {
        "move": "g7h6",
        "uci": "g7h6",
        "auto": true
      },
      {
        "move": "g5h6",
        "uci": "g5h6"
      },
      {
        "move": "g6h6",
        "uci": "g6h6",
        "auto": true
      },
      {
        "move": "f3g4",
        "uci": "f3g4"
      }
    ]
  },
  {
    "id": "pro-l1-6ypse",
    "name": "Pawn Endgame #62",
    "fen": "8/8/4p3/2p1Pp2/2P2P2/4KBk1/8/1b6 w - - 24 55",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1839 — Source: lichess.org/training/6YpsE",
    "steps": [
      {
        "move": "f3d5",
        "uci": "f3d5",
        "auto": true
      },
      {
        "move": "e6d5",
        "uci": "e6d5"
      },
      {
        "move": "c4d5",
        "uci": "c4d5",
        "auto": true
      },
      {
        "move": "b1a2",
        "uci": "b1a2"
      }
    ]
  },
  {
    "id": "pro-l1-6fdbn",
    "name": "Pawn Endgame #63",
    "fen": "8/k7/8/1KP3p1/3B1bP1/4p3/8/8 w - - 0 63",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1817 — Source: lichess.org/training/6fDBN",
    "steps": [
      {
        "move": "b5c4",
        "uci": "b5c4",
        "auto": true
      },
      {
        "move": "e3e2",
        "uci": "e3e2"
      },
      {
        "move": "d4f2",
        "uci": "d4f2",
        "auto": true
      },
      {
        "move": "f4d2",
        "uci": "f4d2"
      }
    ]
  },
  {
    "id": "pro-l1-6mxik",
    "name": "Pawn Endgame #64",
    "fen": "8/4pp1p/p2b4/1k3PP1/1P2K3/7P/3B4/8 b - - 0 43",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2052 — Source: lichess.org/training/6mxIK",
    "steps": [
      {
        "move": "d6b4",
        "uci": "d6b4",
        "auto": true
      },
      {
        "move": "d2b4",
        "uci": "d2b4"
      },
      {
        "move": "b5b4",
        "uci": "b5b4",
        "auto": true
      },
      {
        "move": "h3h4",
        "uci": "h3h4"
      }
    ]
  },
  {
    "id": "pro-l1-6vjce",
    "name": "Pawn Endgame #65",
    "fen": "8/5p1p/p1b1k1p1/2Pp4/1P3P2/1B3KPP/8/4B1b1 b - - 2 39",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2051 — Source: lichess.org/training/6vjce",
    "steps": [
      {
        "move": "f7f5",
        "uci": "f7f5",
        "auto": true
      },
      {
        "move": "e1f2",
        "uci": "e1f2"
      },
      {
        "move": "g1f2",
        "uci": "g1f2",
        "auto": true
      },
      {
        "move": "f3f2",
        "uci": "f3f2"
      }
    ]
  },
  {
    "id": "pro-l1-70gr8",
    "name": "Pawn Endgame #66",
    "fen": "8/8/1b4P1/5B2/6Pp/2p3k1/1pK5/8 b - - 0 66",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1825 — Source: lichess.org/training/70gR8",
    "steps": [
      {
        "move": "h4h3",
        "uci": "h4h3",
        "auto": true
      },
      {
        "move": "g6g7",
        "uci": "g6g7"
      },
      {
        "move": "h3h2",
        "uci": "h3h2",
        "auto": true
      },
      {
        "move": "f5e4",
        "uci": "f5e4"
      }
    ]
  },
  {
    "id": "pro-l1-75uyh",
    "name": "Pawn Endgame #67",
    "fen": "8/8/8/8/p1p1kP2/PbP1B3/3K4/8 w - - 5 74",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1788 — Source: lichess.org/training/75Uyh",
    "steps": [
      {
        "move": "d2e1",
        "uci": "d2e1",
        "auto": true
      },
      {
        "move": "e4e3",
        "uci": "e4e3"
      },
      {
        "move": "f4f5",
        "uci": "f4f5",
        "auto": true
      },
      {
        "move": "b3c2",
        "uci": "b3c2"
      },
      {
        "move": "f5f6",
        "uci": "f5f6",
        "auto": true
      },
      {
        "move": "c2g6",
        "uci": "c2g6"
      }
    ]
  },
  {
    "id": "pro-l1-7cy3o",
    "name": "Pawn Endgame #68",
    "fen": "8/8/8/P7/1Kp5/1b1k4/1P6/8 b - - 0 55",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1906 — Source: lichess.org/training/7CY3O",
    "steps": [
      {
        "move": "d3c2",
        "uci": "d3c2",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      },
      {
        "move": "c4c3",
        "uci": "c4c3",
        "auto": true
      },
      {
        "move": "b2c3",
        "uci": "b2c3"
      },
      {
        "move": "b3d5",
        "uci": "b3d5",
        "auto": true
      },
      {
        "move": "c3c4",
        "uci": "c3c4"
      }
    ]
  },
  {
    "id": "pro-l1-7iv8l",
    "name": "Pawn Endgame #69",
    "fen": "8/5p2/2pB4/1p2P1Kp/5Pb1/P5P1/5k2/8 b - - 13 45",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1835 — Source: lichess.org/training/7Iv8l",
    "steps": [
      {
        "move": "f2g3",
        "uci": "f2g3",
        "auto": true
      },
      {
        "move": "f4f5",
        "uci": "f4f5"
      },
      {
        "move": "g3f3",
        "uci": "g3f3",
        "auto": true
      },
      {
        "move": "e5e6",
        "uci": "e5e6"
      },
      {
        "move": "f7e6",
        "uci": "f7e6",
        "auto": true
      },
      {
        "move": "f5f6",
        "uci": "f5f6"
      }
    ]
  },
  {
    "id": "pro-l1-7phlz",
    "name": "Pawn Endgame #70",
    "fen": "2b5/3p4/3p3p/pBkPp1pP/K1P1P1P1/P7/8/8 b - - 10 42",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1783 — Source: lichess.org/training/7PHLZ",
    "steps": [
      {
        "move": "c5d4",
        "uci": "c5d4",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      },
      {
        "move": "d4e4",
        "uci": "d4e4",
        "auto": true
      },
      {
        "move": "a5b6",
        "uci": "a5b6"
      },
      {
        "move": "e4d4",
        "uci": "e4d4",
        "auto": true
      },
      {
        "move": "b6c7",
        "uci": "b6c7"
      }
    ]
  },
  {
    "id": "pro-l1-7wpxn",
    "name": "Pawn Endgame #71",
    "fen": "2b5/8/5p2/kp2pP1p/4P1pP/P3K1P1/8/5B2 b - - 1 44",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1973 — Source: lichess.org/training/7WpXn",
    "steps": [
      {
        "move": "c8b7",
        "uci": "c8b7",
        "auto": true
      },
      {
        "move": "f1e2",
        "uci": "f1e2"
      },
      {
        "move": "b7c6",
        "uci": "b7c6",
        "auto": true
      },
      {
        "move": "e2g4",
        "uci": "e2g4"
      }
    ]
  },
  {
    "id": "pro-l1-7bwes",
    "name": "Pawn Endgame #72",
    "fen": "8/7p/4p3/4K1P1/2b4P/2k5/8/8 b - - 2 48",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1904 — Source: lichess.org/training/7bWEs",
    "steps": [
      {
        "move": "c3d3",
        "uci": "c3d3",
        "auto": true
      },
      {
        "move": "h4h5",
        "uci": "h4h5"
      },
      {
        "move": "d3e3",
        "uci": "d3e3",
        "auto": true
      },
      {
        "move": "g5g6",
        "uci": "g5g6"
      },
      {
        "move": "h7g6",
        "uci": "h7g6",
        "auto": true
      },
      {
        "move": "h5h6",
        "uci": "h5h6"
      }
    ]
  },
  {
    "id": "pro-l1-7heoq",
    "name": "Pawn Endgame #73",
    "fen": "8/8/1p6/1KbB2p1/P4pP1/5P2/4k3/8 b - - 12 70",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1854 — Source: lichess.org/training/7hEoq",
    "steps": [
      {
        "move": "e2e3",
        "uci": "e2e3",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      },
      {
        "move": "e3d4",
        "uci": "e3d4",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      }
    ]
  },
  {
    "id": "pro-l1-7l04k",
    "name": "Pawn Endgame #74",
    "fen": "8/4k3/4p3/pp1pP1pB/3Pp3/PPK1P1P1/8/5b2 b - - 1 37",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1893 — Source: lichess.org/training/7l04k",
    "steps": [
      {
        "move": "f1g2",
        "uci": "f1g2",
        "auto": true
      },
      {
        "move": "h5e2",
        "uci": "h5e2"
      },
      {
        "move": "b5b4",
        "uci": "b5b4",
        "auto": true
      },
      {
        "move": "a3b4",
        "uci": "a3b4"
      }
    ]
  },
  {
    "id": "pro-l1-7qxtz",
    "name": "Pawn Endgame #75",
    "fen": "7k/8/8/2B5/K6p/6p1/P7/8 w - - 0 47",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1703 — Source: lichess.org/training/7qXTz",
    "steps": [
      {
        "move": "a4b3",
        "uci": "a4b3",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      },
      {
        "move": "c5d6",
        "uci": "c5d6",
        "auto": true
      },
      {
        "move": "h3h2",
        "uci": "h3h2"
      },
      {
        "move": "d6g3",
        "uci": "d6g3",
        "auto": true
      },
      {
        "move": "h2h1q",
        "uci": "h2h1q"
      }
    ]
  },
  {
    "id": "pro-l1-7wfd3",
    "name": "Pawn Endgame #76",
    "fen": "6k1/5p1p/6p1/3b2P1/p2P4/6P1/PP1p2PK/3B4 w - - 1 34",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2085 — Source: lichess.org/training/7wfD3",
    "steps": [
      {
        "move": "b2b3",
        "uci": "b2b3",
        "auto": true
      },
      {
        "move": "d5b3",
        "uci": "d5b3"
      },
      {
        "move": "a2b3",
        "uci": "a2b3",
        "auto": true
      },
      {
        "move": "a4a3",
        "uci": "a4a3"
      }
    ]
  },
  {
    "id": "pro-l1-84urw",
    "name": "Pawn Endgame #77",
    "fen": "8/7p/1pk3p1/p4p2/P1KB4/bP3P2/6PP/8 b - - 9 34",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1984 — Source: lichess.org/training/84URw",
    "steps": [
      {
        "move": "a3c5",
        "uci": "a3c5",
        "auto": true
      },
      {
        "move": "d4c5",
        "uci": "d4c5"
      },
      {
        "move": "b6c5",
        "uci": "b6c5",
        "auto": true
      },
      {
        "move": "f3f4",
        "uci": "f3f4"
      },
      {
        "move": "c6d6",
        "uci": "c6d6",
        "auto": true
      },
      {
        "move": "c4b5",
        "uci": "c4b5"
      }
    ]
  },
  {
    "id": "pro-l1-8adr9",
    "name": "Pawn Endgame #78",
    "fen": "8/3k1pp1/1K2p2p/1P3b2/8/1P3P2/5P1P/8 b - - 4 33",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1839 — Source: lichess.org/training/8AdR9",
    "steps": [
      {
        "move": "d7c8",
        "uci": "d7c8",
        "auto": true
      },
      {
        "move": "b6a7",
        "uci": "b6a7"
      },
      {
        "move": "f5d3",
        "uci": "f5d3",
        "auto": true
      },
      {
        "move": "b5b6",
        "uci": "b5b6"
      },
      {
        "move": "d3a6",
        "uci": "d3a6",
        "auto": true
      },
      {
        "move": "a7a6",
        "uci": "a7a6"
      }
    ]
  },
  {
    "id": "pro-l1-8iakd",
    "name": "Pawn Endgame #79",
    "fen": "8/8/6K1/3Bp3/p2b1k2/5P2/P7/8 w - - 6 43",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1729 — Source: lichess.org/training/8IAkD",
    "steps": [
      {
        "move": "g6f6",
        "uci": "g6f6",
        "auto": true
      },
      {
        "move": "e5e4",
        "uci": "e5e4"
      },
      {
        "move": "f6e6",
        "uci": "f6e6",
        "auto": true
      },
      {
        "move": "e4e3",
        "uci": "e4e3"
      },
      {
        "move": "d5c4",
        "uci": "d5c4",
        "auto": true
      },
      {
        "move": "f4f3",
        "uci": "f4f3"
      }
    ]
  },
  {
    "id": "pro-l1-8pei7",
    "name": "Pawn Endgame #80",
    "fen": "1k6/6p1/8/p1p2PPP/3b4/3B4/3pK3/8 b - - 1 51",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2065 — Source: lichess.org/training/8PEi7",
    "steps": [
      {
        "move": "d4c3",
        "uci": "d4c3",
        "auto": true
      },
      {
        "move": "f5f6",
        "uci": "f5f6"
      },
      {
        "move": "g7f6",
        "uci": "g7f6",
        "auto": true
      },
      {
        "move": "g5g6",
        "uci": "g5g6"
      }
    ]
  },
  {
    "id": "pro-l1-8tdus",
    "name": "Pawn Endgame #81",
    "fen": "8/p7/1p6/PPbK4/6kN/8/8/8 b - - 0 43",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1791 — Source: lichess.org/training/8TDuS",
    "steps": [
      {
        "move": "g4h4",
        "uci": "g4h4",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      },
      {
        "move": "h4g5",
        "uci": "h4g5",
        "auto": true
      },
      {
        "move": "d5c6",
        "uci": "d5c6"
      },
      {
        "move": "g5f5",
        "uci": "g5f5",
        "auto": true
      },
      {
        "move": "c6b7",
        "uci": "c6b7"
      }
    ]
  },
  {
    "id": "pro-l1-8bbjd",
    "name": "Pawn Endgame #82",
    "fen": "5b2/2B5/p3k3/2p1p3/2P1Kp2/P4P2/8/8 b - - 2 54",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1729 — Source: lichess.org/training/8bBjd",
    "steps": [
      {
        "move": "f8d6",
        "uci": "f8d6",
        "auto": true
      },
      {
        "move": "c7d6",
        "uci": "c7d6"
      },
      {
        "move": "e6d6",
        "uci": "e6d6",
        "auto": true
      },
      {
        "move": "e4f5",
        "uci": "e4f5"
      },
      {
        "move": "e5e4",
        "uci": "e5e4",
        "auto": true
      },
      {
        "move": "f5e4",
        "uci": "f5e4"
      }
    ]
  },
  {
    "id": "pro-l1-8i4uk",
    "name": "Pawn Endgame #83",
    "fen": "1b6/1k6/8/1P6/4K3/6p1/8/6B1 w - - 12 65",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1770 — Source: lichess.org/training/8i4Uk",
    "steps": [
      {
        "move": "e4d5",
        "uci": "e4d5",
        "auto": true
      },
      {
        "move": "b8a7",
        "uci": "b8a7"
      },
      {
        "move": "d5e4",
        "uci": "d5e4",
        "auto": true
      },
      {
        "move": "a7g1",
        "uci": "a7g1"
      },
      {
        "move": "e4f4",
        "uci": "e4f4",
        "auto": true
      },
      {
        "move": "g1f2",
        "uci": "g1f2"
      }
    ]
  },
  {
    "id": "pro-l1-8mkic",
    "name": "Pawn Endgame #84",
    "fen": "4B3/2k5/p3p2p/1pKbP1p1/1P2p1P1/P3P2P/8/8 b - - 0 47",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1985 — Source: lichess.org/training/8mkiC",
    "steps": [
      {
        "move": "d5c4",
        "uci": "d5c4",
        "auto": true
      },
      {
        "move": "a3a4",
        "uci": "a3a4"
      },
      {
        "move": "c4f1",
        "uci": "c4f1",
        "auto": true
      },
      {
        "move": "a4b5",
        "uci": "a4b5"
      },
      {
        "move": "a6b5",
        "uci": "a6b5",
        "auto": true
      },
      {
        "move": "e8b5",
        "uci": "e8b5"
      },
      {
        "move": "f1h3",
        "uci": "f1h3",
        "auto": true
      },
      {
        "move": "b5e2",
        "uci": "b5e2"
      }
    ]
  },
  {
    "id": "pro-l1-8tirq",
    "name": "Pawn Endgame #85",
    "fen": "8/5b2/6p1/ppk2pP1/2Pp1P2/PP1K1B2/8/8 w - - 0 40",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1994 — Source: lichess.org/training/8tIRQ",
    "steps": [
      {
        "move": "c4b5",
        "uci": "c4b5",
        "auto": true
      },
      {
        "move": "f7b3",
        "uci": "f7b3"
      },
      {
        "move": "b5b6",
        "uci": "b5b6",
        "auto": true
      },
      {
        "move": "b3c4",
        "uci": "b3c4"
      },
      {
        "move": "d3c2",
        "uci": "d3c2",
        "auto": true
      },
      {
        "move": "c5b6",
        "uci": "c5b6"
      }
    ]
  },
  {
    "id": "pro-l1-8yzly",
    "name": "Pawn Endgame #86",
    "fen": "4k3/5p2/4pP1p/3p2pP/6P1/p1P1KP2/7B/8 w - - 0 52",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1908 — Source: lichess.org/training/8yZlY",
    "steps": [
      {
        "move": "c3c4",
        "uci": "c3c4",
        "auto": true
      },
      {
        "move": "d5d4",
        "uci": "d5d4"
      },
      {
        "move": "e3d4",
        "uci": "e3d4",
        "auto": true
      },
      {
        "move": "a3a2",
        "uci": "a3a2"
      }
    ]
  },
  {
    "id": "pro-l1-95zqc",
    "name": "Pawn Endgame #87",
    "fen": "5b2/8/8/1p1kP1B1/p2Pp3/2p1P3/P1K2P2/8 w - - 4 46",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2050 — Source: lichess.org/training/95ZqC",
    "steps": [
      {
        "move": "g5d8",
        "uci": "g5d8",
        "auto": true
      },
      {
        "move": "b5b4",
        "uci": "b5b4"
      },
      {
        "move": "e5e6",
        "uci": "e5e6",
        "auto": true
      },
      {
        "move": "d5e6",
        "uci": "d5e6"
      }
    ]
  },
  {
    "id": "pro-l1-9alo7",
    "name": "Pawn Endgame #88",
    "fen": "3b4/8/5pK1/4p3/7P/Bp3P2/2k5/8 b - - 4 62",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1954 — Source: lichess.org/training/9AlO7",
    "steps": [
      {
        "move": "b3b2",
        "uci": "b3b2",
        "auto": true
      },
      {
        "move": "a3b2",
        "uci": "a3b2"
      },
      {
        "move": "f6f5",
        "uci": "f6f5",
        "auto": true
      },
      {
        "move": "h4h5",
        "uci": "h4h5"
      }
    ]
  },
  {
    "id": "pro-l1-9fekb",
    "name": "Pawn Endgame #89",
    "fen": "8/1p6/p5p1/2B3K1/1Pk2P2/P7/2b5/8 w - - 7 46",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1992 — Source: lichess.org/training/9FEkB",
    "steps": [
      {
        "move": "a3a4",
        "uci": "a3a4",
        "auto": true
      },
      {
        "move": "a6a5",
        "uci": "a6a5"
      },
      {
        "move": "c5f8",
        "uci": "c5f8",
        "auto": true
      },
      {
        "move": "a5b4",
        "uci": "a5b4"
      }
    ]
  },
  {
    "id": "pro-l1-9lusr",
    "name": "Pawn Endgame #90",
    "fen": "8/P7/8/1PK5/8/1k6/6b1/8 b - - 0 57",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1988 — Source: lichess.org/training/9LUSR",
    "steps": [
      {
        "move": "b3a4",
        "uci": "b3a4",
        "auto": true
      },
      {
        "move": "c5b6",
        "uci": "c5b6"
      },
      {
        "move": "a4b4",
        "uci": "a4b4",
        "auto": true
      },
      {
        "move": "b6a6",
        "uci": "b6a6"
      },
      {
        "move": "b4c5",
        "uci": "b4c5",
        "auto": true
      },
      {
        "move": "b5b6",
        "uci": "b5b6"
      }
    ]
  },
  {
    "id": "pro-l1-9tcoc",
    "name": "Pawn Endgame #91",
    "fen": "6b1/6B1/3K1Pk1/8/3p4/8/8/8 w - - 0 60",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1891 — Source: lichess.org/training/9TCoc",
    "steps": [
      {
        "move": "f6f7",
        "uci": "f6f7",
        "auto": true
      },
      {
        "move": "g6g7",
        "uci": "g6g7"
      },
      {
        "move": "f7g8q",
        "uci": "f7g8q",
        "auto": true
      },
      {
        "move": "g7g8",
        "uci": "g7g8"
      },
      {
        "move": "d6c5",
        "uci": "d6c5",
        "auto": true
      },
      {
        "move": "d4d3",
        "uci": "d4d3"
      },
      {
        "move": "c5d4",
        "uci": "c5d4",
        "auto": true
      },
      {
        "move": "d3d2",
        "uci": "d3d2"
      }
    ]
  },
  {
    "id": "pro-l1-9a5pf",
    "name": "Pawn Endgame #92",
    "fen": "8/1p4p1/pBp1b3/7p/PPk4P/5P2/6P1/6K1 w - - 1 33",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1924 — Source: lichess.org/training/9a5Pf",
    "steps": [
      {
        "move": "b6c5",
        "uci": "b6c5",
        "auto": true
      },
      {
        "move": "a6a5",
        "uci": "a6a5"
      },
      {
        "move": "c5f8",
        "uci": "c5f8",
        "auto": true
      },
      {
        "move": "a5b4",
        "uci": "a5b4"
      }
    ]
  },
  {
    "id": "pro-l1-9gzsv",
    "name": "Pawn Endgame #93",
    "fen": "4B3/8/1p3kp1/p1p5/P3PPK1/1P6/3b4/8 b - - 0 44",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1926 — Source: lichess.org/training/9gZsV",
    "steps": [
      {
        "move": "d2c1",
        "uci": "d2c1",
        "auto": true
      },
      {
        "move": "e4e5",
        "uci": "e4e5"
      },
      {
        "move": "f6g7",
        "uci": "f6g7",
        "auto": true
      },
      {
        "move": "g4g5",
        "uci": "g4g5"
      },
      {
        "move": "c1d2",
        "uci": "c1d2",
        "auto": true
      },
      {
        "move": "e8g6",
        "uci": "e8g6"
      }
    ]
  },
  {
    "id": "pro-l1-9mv6a",
    "name": "Pawn Endgame #94",
    "fen": "3b4/6p1/4P2p/5K2/Bk4P1/7P/8/8 b - - 0 51",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2093 — Source: lichess.org/training/9mv6a",
    "steps": [
      {
        "move": "b4a4",
        "uci": "b4a4",
        "auto": true
      },
      {
        "move": "f5g6",
        "uci": "f5g6"
      },
      {
        "move": "a4b5",
        "uci": "a4b5",
        "auto": true
      },
      {
        "move": "g6f7",
        "uci": "g6f7"
      }
    ]
  },
  {
    "id": "pro-l1-9sbmr",
    "name": "Pawn Endgame #95",
    "fen": "8/2p5/4p3/PK4kP/4P3/4bP2/8/8 b - - 6 44",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1910 — Source: lichess.org/training/9sBMr",
    "steps": [
      {
        "move": "c7c5",
        "uci": "c7c5",
        "auto": true
      },
      {
        "move": "b5c4",
        "uci": "b5c4"
      },
      {
        "move": "e3f4",
        "uci": "e3f4",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      },
      {
        "move": "f4b8",
        "uci": "f4b8",
        "auto": true
      },
      {
        "move": "c4c5",
        "uci": "c4c5"
      }
    ]
  },
  {
    "id": "pro-l1-9ysob",
    "name": "Pawn Endgame #96",
    "fen": "8/8/8/2p1k1p1/p1PbP1K1/B5PP/8/8 w - - 2 46",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1996 — Source: lichess.org/training/9ysob",
    "steps": [
      {
        "move": "g4g5",
        "uci": "g4g5",
        "auto": true
      },
      {
        "move": "e5e4",
        "uci": "e5e4"
      },
      {
        "move": "g3g4",
        "uci": "g3g4",
        "auto": true
      },
      {
        "move": "e4d3",
        "uci": "e4d3"
      },
      {
        "move": "a3c5",
        "uci": "a3c5",
        "auto": true
      },
      {
        "move": "d4c5",
        "uci": "d4c5"
      }
    ]
  },
  {
    "id": "pro-l1-a5rtp",
    "name": "Pawn Endgame #97",
    "fen": "5B2/8/4p3/1k1bKp2/7P/P7/8/8 b - - 4 68",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2051 — Source: lichess.org/training/A5RTP",
    "steps": [
      {
        "move": "b5a4",
        "uci": "b5a4",
        "auto": true
      },
      {
        "move": "h4h5",
        "uci": "h4h5"
      },
      {
        "move": "f5f4",
        "uci": "f5f4",
        "auto": true
      },
      {
        "move": "h5h6",
        "uci": "h5h6"
      },
      {
        "move": "f4f3",
        "uci": "f4f3",
        "auto": true
      },
      {
        "move": "f8c5",
        "uci": "f8c5"
      }
    ]
  },
  {
    "id": "pro-l1-abqny",
    "name": "Pawn Endgame #98",
    "fen": "8/6k1/3P4/1p2P3/p6b/1B6/4K2P/8 w - - 0 42",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1879 — Source: lichess.org/training/ABQny",
    "steps": [
      {
        "move": "e5e6",
        "uci": "e5e6",
        "auto": true
      },
      {
        "move": "a4b3",
        "uci": "a4b3"
      },
      {
        "move": "e6e7",
        "uci": "e6e7",
        "auto": true
      },
      {
        "move": "g7f7",
        "uci": "g7f7"
      }
    ]
  },
  {
    "id": "pro-l1-ahxbu",
    "name": "Pawn Endgame #99",
    "fen": "8/3b1k2/6p1/2B1ppP1/4P2P/6K1/8/8 w - - 0 51",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1749 — Source: lichess.org/training/AHXbU",
    "steps": [
      {
        "move": "g3f3",
        "uci": "g3f3",
        "auto": true
      },
      {
        "move": "d7c6",
        "uci": "d7c6"
      },
      {
        "move": "f3e3",
        "uci": "f3e3",
        "auto": true
      },
      {
        "move": "c6e4",
        "uci": "c6e4"
      }
    ]
  },
  {
    "id": "pro-l1-alo1v",
    "name": "Pawn Endgame #100",
    "fen": "1b1B4/1p6/1Pp1k3/2Pp4/3P1Pp1/4K3/8/8 b - - 1 47",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2028 — Source: lichess.org/training/ALo1V",
    "steps": [
      {
        "move": "e6d7",
        "uci": "e6d7",
        "auto": true
      },
      {
        "move": "d8c7",
        "uci": "d8c7"
      },
      {
        "move": "b8c7",
        "uci": "b8c7",
        "auto": true
      },
      {
        "move": "b6c7",
        "uci": "b6c7"
      }
    ]
  },
  {
    "id": "pro-l1-attv1",
    "name": "Pawn Endgame #101",
    "fen": "8/4p3/p3p3/2k1b2p/2P3pP/3K4/P1p2PP1/2B5 b - - 5 40",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1747 — Source: lichess.org/training/ATTv1",
    "steps": [
      {
        "move": "e5d4",
        "uci": "e5d4",
        "auto": true
      },
      {
        "move": "c1a3",
        "uci": "c1a3"
      },
      {
        "move": "c5b6",
        "uci": "c5b6",
        "auto": true
      },
      {
        "move": "d3d4",
        "uci": "d3d4"
      }
    ]
  },
  {
    "id": "pro-l1-azrac",
    "name": "Pawn Endgame #102",
    "fen": "8/2K5/8/2P1p1k1/P3Pp2/2b2B1p/8/8 w - - 0 44",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1899 — Source: lichess.org/training/AZRac",
    "steps": [
      {
        "move": "c7d6",
        "uci": "c7d6",
        "auto": true
      },
      {
        "move": "g5h4",
        "uci": "g5h4"
      },
      {
        "move": "c5c6",
        "uci": "c5c6",
        "auto": true
      },
      {
        "move": "c3a5",
        "uci": "c3a5"
      },
      {
        "move": "c6c7",
        "uci": "c6c7",
        "auto": true
      },
      {
        "move": "a5c7",
        "uci": "a5c7"
      },
      {
        "move": "d6c7",
        "uci": "d6c7",
        "auto": true
      },
      {
        "move": "h4g3",
        "uci": "h4g3"
      },
      {
        "move": "a4a5",
        "uci": "a4a5",
        "auto": true
      },
      {
        "move": "g3f3",
        "uci": "g3f3"
      }
    ]
  },
  {
    "id": "pro-l1-aeukj",
    "name": "Pawn Endgame #103",
    "fen": "8/1Bk3p1/p7/1p4p1/1P1K4/P5Pb/8/8 w - - 2 50",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1708 — Source: lichess.org/training/AeUKJ",
    "steps": [
      {
        "move": "b7a6",
        "uci": "b7a6",
        "auto": true
      },
      {
        "move": "c7b6",
        "uci": "c7b6"
      },
      {
        "move": "a3a4",
        "uci": "a3a4",
        "auto": true
      },
      {
        "move": "b6a6",
        "uci": "b6a6"
      }
    ]
  },
  {
    "id": "pro-l1-ajk9g",
    "name": "Pawn Endgame #104",
    "fen": "2B5/k7/P4p2/6p1/4b1P1/4K3/8/8 b - - 4 53",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1908 — Source: lichess.org/training/Ajk9G",
    "steps": [
      {
        "move": "e4a8",
        "uci": "e4a8",
        "auto": true
      },
      {
        "move": "c8b7",
        "uci": "c8b7"
      },
      {
        "move": "a8b7",
        "uci": "a8b7",
        "auto": true
      },
      {
        "move": "a6b7",
        "uci": "a6b7"
      },
      {
        "move": "a7b7",
        "uci": "a7b7",
        "auto": true
      },
      {
        "move": "e3e4",
        "uci": "e3e4"
      },
      {
        "move": "b7b6",
        "uci": "b7b6",
        "auto": true
      },
      {
        "move": "e4f5",
        "uci": "e4f5"
      }
    ]
  },
  {
    "id": "pro-l1-aqymt",
    "name": "Pawn Endgame #105",
    "fen": "8/ppp5/4K3/4pPk1/2P1P3/1P6/Pb4P1/8 b - - 2 47",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1975 — Source: lichess.org/training/AqYmT",
    "steps": [
      {
        "move": "b2a3",
        "uci": "b2a3",
        "auto": true
      },
      {
        "move": "e6e5",
        "uci": "e6e5"
      },
      {
        "move": "a3d6",
        "uci": "a3d6",
        "auto": true
      },
      {
        "move": "e5e6",
        "uci": "e5e6"
      }
    ]
  },
  {
    "id": "pro-l1-avrag",
    "name": "Pawn Endgame #106",
    "fen": "8/5p1p/8/5Pb1/6P1/3K1k1P/7B/8 w - - 9 48",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2027 — Source: lichess.org/training/AvRaG",
    "steps": [
      {
        "move": "d3d4",
        "uci": "d3d4",
        "auto": true
      },
      {
        "move": "f3g2",
        "uci": "f3g2"
      },
      {
        "move": "h3h4",
        "uci": "h3h4",
        "auto": true
      },
      {
        "move": "g5h4",
        "uci": "g5h4"
      }
    ]
  },
  {
    "id": "pro-l1-b2gjf",
    "name": "Pawn Endgame #107",
    "fen": "8/b7/8/3P4/1p1k4/8/7K/7B w - - 1 61",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1846 — Source: lichess.org/training/B2gJf",
    "steps": [
      {
        "move": "d5d6",
        "uci": "d5d6",
        "auto": true
      },
      {
        "move": "b4b3",
        "uci": "b4b3"
      },
      {
        "move": "h1g2",
        "uci": "h1g2",
        "auto": true
      },
      {
        "move": "b3b2",
        "uci": "b3b2"
      }
    ]
  },
  {
    "id": "pro-l1-b8pkk",
    "name": "Pawn Endgame #108",
    "fen": "3B4/1p1k4/p7/P7/3b4/6KP/8/8 w - - 5 50",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1748 — Source: lichess.org/training/B8pkK",
    "steps": [
      {
        "move": "d8b6",
        "uci": "d8b6",
        "auto": true
      },
      {
        "move": "d4b6",
        "uci": "d4b6"
      },
      {
        "move": "a5b6",
        "uci": "a5b6",
        "auto": true
      },
      {
        "move": "a6a5",
        "uci": "a6a5"
      },
      {
        "move": "g3f2",
        "uci": "g3f2",
        "auto": true
      },
      {
        "move": "a5a4",
        "uci": "a5a4"
      }
    ]
  },
  {
    "id": "pro-l1-becko",
    "name": "Pawn Endgame #109",
    "fen": "8/8/8/4kP2/1p4Kp/1P4b1/8/6B1 w - - 5 51",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1992 — Source: lichess.org/training/BEckO",
    "steps": [
      {
        "move": "g4g5",
        "uci": "g4g5",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      },
      {
        "move": "f5f6",
        "uci": "f5f6",
        "auto": true
      },
      {
        "move": "e5e6",
        "uci": "e5e6"
      },
      {
        "move": "f6f7",
        "uci": "f6f7",
        "auto": true
      },
      {
        "move": "e6f7",
        "uci": "e6f7"
      },
      {
        "move": "g5g4",
        "uci": "g5g4",
        "auto": true
      },
      {
        "move": "h3h2",
        "uci": "h3h2"
      },
      {
        "move": "g1h2",
        "uci": "g1h2",
        "auto": true
      },
      {
        "move": "g3h2",
        "uci": "g3h2"
      }
    ]
  },
  {
    "id": "pro-l1-bluh6",
    "name": "Pawn Endgame #110",
    "fen": "6B1/1b4pp/1b6/pPk5/P3pPPB/3p4/3K4/8 b - - 2 35",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1920 — Source: lichess.org/training/BLUh6",
    "steps": [
      {
        "move": "h7h6",
        "uci": "h7h6",
        "auto": true
      },
      {
        "move": "h4f2",
        "uci": "h4f2"
      },
      {
        "move": "c5d6",
        "uci": "c5d6",
        "auto": true
      },
      {
        "move": "f2b6",
        "uci": "f2b6"
      }
    ]
  },
  {
    "id": "pro-l1-bsgqy",
    "name": "Pawn Endgame #111",
    "fen": "8/4p2k/p2p1p1p/Pp1P1P2/1P6/2b1K2P/4B1P1/8 w - - 2 44",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1964 — Source: lichess.org/training/BSGqY",
    "steps": [
      {
        "move": "e2b5",
        "uci": "e2b5",
        "auto": true
      },
      {
        "move": "a6b5",
        "uci": "a6b5"
      },
      {
        "move": "e3d3",
        "uci": "e3d3",
        "auto": true
      },
      {
        "move": "c3b4",
        "uci": "c3b4"
      },
      {
        "move": "a5a6",
        "uci": "a5a6",
        "auto": true
      },
      {
        "move": "b4c5",
        "uci": "b4c5"
      }
    ]
  },
  {
    "id": "pro-l1-bycv8",
    "name": "Pawn Endgame #112",
    "fen": "8/5k2/1p1p1B2/1P3K1p/2P2P1P/8/5b2/8 w - - 3 49",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1974 — Source: lichess.org/training/BYcv8",
    "steps": [
      {
        "move": "f5g5",
        "uci": "f5g5",
        "auto": true
      },
      {
        "move": "f2h4",
        "uci": "f2h4"
      },
      {
        "move": "g5h5",
        "uci": "g5h5",
        "auto": true
      },
      {
        "move": "h4f6",
        "uci": "h4f6"
      }
    ]
  },
  {
    "id": "pro-l1-bf3qm",
    "name": "Pawn Endgame #113",
    "fen": "8/8/2p2k2/p1P1p2p/PPB5/2P1K3/2b5/8 b - - 0 40",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1728 — Source: lichess.org/training/Bf3qm",
    "steps": [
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
        "move": "b4c3",
        "uci": "b4c3",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      }
    ]
  },
  {
    "id": "pro-l1-bl60b",
    "name": "Pawn Endgame #114",
    "fen": "8/8/7p/4pB2/5p2/1pp1kP2/6PP/2K5 w - - 2 67",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2089 — Source: lichess.org/training/Bl60B",
    "steps": [
      {
        "move": "f5e6",
        "uci": "f5e6",
        "auto": true
      },
      {
        "move": "b3b2",
        "uci": "b3b2"
      },
      {
        "move": "c1c2",
        "uci": "c1c2",
        "auto": true
      },
      {
        "move": "e3f2",
        "uci": "e3f2"
      }
    ]
  },
  {
    "id": "pro-l1-bsugv",
    "name": "Pawn Endgame #115",
    "fen": "8/8/1pk3p1/p1b3P1/P2K1B2/1P6/8/8 w - - 1 45",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2094 — Source: lichess.org/training/BsuGv",
    "steps": [
      {
        "move": "d4e5",
        "uci": "d4e5",
        "auto": true
      },
      {
        "move": "c5d6",
        "uci": "c5d6"
      },
      {
        "move": "e5e4",
        "uci": "e5e4",
        "auto": true
      },
      {
        "move": "d6f4",
        "uci": "d6f4"
      },
      {
        "move": "e4f4",
        "uci": "e4f4",
        "auto": true
      },
      {
        "move": "c6d5",
        "uci": "c6d5"
      },
      {
        "move": "f4e3",
        "uci": "f4e3",
        "auto": true
      },
      {
        "move": "d5e5",
        "uci": "d5e5"
      }
    ]
  },
  {
    "id": "pro-l1-bxqbs",
    "name": "Pawn Endgame #116",
    "fen": "4k3/p7/1p1BP3/1P6/P5Kp/8/5b2/8 b - - 5 53",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2069 — Source: lichess.org/training/BxqBs",
    "steps": [
      {
        "move": "f2c5",
        "uci": "f2c5",
        "auto": true
      },
      {
        "move": "d6c5",
        "uci": "d6c5"
      },
      {
        "move": "b6c5",
        "uci": "b6c5",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      }
    ]
  },
  {
    "id": "pro-l1-c4dva",
    "name": "Pawn Endgame #117",
    "fen": "8/p5k1/8/1P1P4/P1b1PK2/8/8/8 b - - 0 53",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2093 — Source: lichess.org/training/C4dvA",
    "steps": [
      {
        "move": "g7f7",
        "uci": "g7f7",
        "auto": true
      },
      {
        "move": "f4e5",
        "uci": "f4e5"
      },
      {
        "move": "f7e7",
        "uci": "f7e7",
        "auto": true
      },
      {
        "move": "e5d4",
        "uci": "e5d4"
      },
      {
        "move": "c4b3",
        "uci": "c4b3",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      }
    ]
  },
  {
    "id": "pro-l1-caqkh",
    "name": "Pawn Endgame #118",
    "fen": "8/8/8/p2KB2p/6p1/2P1kp2/PP5P/8 w - - 4 40",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1963 — Source: lichess.org/training/CAQkh",
    "steps": [
      {
        "move": "e5g3",
        "uci": "e5g3",
        "auto": true
      },
      {
        "move": "f3f2",
        "uci": "f3f2"
      },
      {
        "move": "g3f2",
        "uci": "g3f2",
        "auto": true
      },
      {
        "move": "e3f2",
        "uci": "e3f2"
      },
      {
        "move": "c3c4",
        "uci": "c3c4",
        "auto": true
      },
      {
        "move": "h5h4",
        "uci": "h5h4"
      }
    ]
  },
  {
    "id": "pro-l1-cgybo",
    "name": "Pawn Endgame #119",
    "fen": "8/7p/1p2bkp1/1Pp1p3/2P1Pp2/2K2P1P/4B1P1/8 w - - 4 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1867 — Source: lichess.org/training/CGyBo",
    "steps": [
      {
        "move": "e2d3",
        "uci": "e2d3",
        "auto": true
      },
      {
        "move": "f6g5",
        "uci": "f6g5"
      },
      {
        "move": "c3d2",
        "uci": "c3d2",
        "auto": true
      },
      {
        "move": "g5h4",
        "uci": "g5h4"
      },
      {
        "move": "d2e1",
        "uci": "d2e1",
        "auto": true
      },
      {
        "move": "h4g3",
        "uci": "h4g3"
      }
    ]
  },
  {
    "id": "pro-l1-cncz4",
    "name": "Pawn Endgame #120",
    "fen": "8/8/1b6/1P3Bp1/4p3/3k1p1P/5P2/5K2 w - - 3 52",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2050 — Source: lichess.org/training/CNcz4",
    "steps": [
      {
        "move": "f5d7",
        "uci": "f5d7",
        "auto": true
      },
      {
        "move": "b6f2",
        "uci": "b6f2"
      },
      {
        "move": "f1f2",
        "uci": "f1f2",
        "auto": true
      },
      {
        "move": "e4e3",
        "uci": "e4e3"
      },
      {
        "move": "f2f3",
        "uci": "f2f3",
        "auto": true
      },
      {
        "move": "e3e2",
        "uci": "e3e2"
      },
      {
        "move": "d7f5",
        "uci": "d7f5",
        "auto": true
      },
      {
        "move": "d3d2",
        "uci": "d3d2"
      }
    ]
  },
  {
    "id": "pro-l1-cvcoe",
    "name": "Pawn Endgame #121",
    "fen": "8/2k5/8/pn6/1p3K2/1P6/4Bp2/8 w - - 2 53",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1796 — Source: lichess.org/training/CVcOE",
    "steps": [
      {
        "move": "e2b5",
        "uci": "e2b5",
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
        "move": "b4b3",
        "uci": "b4b3"
      },
      {
        "move": "b5d3",
        "uci": "b5d3",
        "auto": true
      },
      {
        "move": "b3b2",
        "uci": "b3b2"
      }
    ]
  },
  {
    "id": "pro-l1-caowy",
    "name": "Pawn Endgame #122",
    "fen": "8/8/2p3b1/pk1p2Bp/1P1P1P1P/2P5/3K4/8 w - - 0 72",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1753 — Source: lichess.org/training/CaoWY",
    "steps": [
      {
        "move": "g5d8",
        "uci": "g5d8",
        "auto": true
      },
      {
        "move": "a5a4",
        "uci": "a5a4"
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
    "id": "pro-l1-cic0y",
    "name": "Pawn Endgame #123",
    "fen": "6k1/8/5PPK/7p/8/8/4b3/8 b - - 2 60",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1922 — Source: lichess.org/training/Cic0y",
    "steps": [
      {
        "move": "e2g4",
        "uci": "e2g4",
        "auto": true
      },
      {
        "move": "f6f7",
        "uci": "f6f7"
      },
      {
        "move": "g8f8",
        "uci": "g8f8",
        "auto": true
      },
      {
        "move": "g6g7",
        "uci": "g6g7"
      },
      {
        "move": "f8f7",
        "uci": "f8f7",
        "auto": true
      },
      {
        "move": "h6h7",
        "uci": "h6h7"
      }
    ]
  },
  {
    "id": "pro-l1-cqxmx",
    "name": "Pawn Endgame #124",
    "fen": "8/4k3/8/5bP1/1pP4P/8/3K2P1/8 w - - 2 37",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1980 — Source: lichess.org/training/Cqxmx",
    "steps": [
      {
        "move": "h4h5",
        "uci": "h4h5",
        "auto": true
      },
      {
        "move": "f5g4",
        "uci": "f5g4"
      },
      {
        "move": "d2d3",
        "uci": "d2d3",
        "auto": true
      },
      {
        "move": "g4h5",
        "uci": "g4h5"
      }
    ]
  },
  {
    "id": "pro-l1-cymzt",
    "name": "Pawn Endgame #125",
    "fen": "3k4/5B2/6p1/2K3P1/8/7b/8/8 b - - 0 66",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2050 — Source: lichess.org/training/CyMzT",
    "steps": [
      {
        "move": "h3f5",
        "uci": "h3f5",
        "auto": true
      },
      {
        "move": "c5d6",
        "uci": "c5d6"
      },
      {
        "move": "f5d7",
        "uci": "f5d7",
        "auto": true
      },
      {
        "move": "f7g6",
        "uci": "f7g6"
      },
      {
        "move": "d7g4",
        "uci": "d7g4",
        "auto": true
      },
      {
        "move": "g6f7",
        "uci": "g6f7"
      }
    ]
  },
  {
    "id": "pro-l1-d608w",
    "name": "Pawn Endgame #126",
    "fen": "8/p6K/8/1P2p3/2B2pP1/2b2k1P/8/8 w - - 0 37",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1850 — Source: lichess.org/training/D608w",
    "steps": [
      {
        "move": "g4g5",
        "uci": "g4g5",
        "auto": true
      },
      {
        "move": "e5e4",
        "uci": "e5e4"
      },
      {
        "move": "c4d5",
        "uci": "c4d5",
        "auto": true
      },
      {
        "move": "f3e3",
        "uci": "f3e3"
      }
    ]
  },
  {
    "id": "pro-l1-dgdi5",
    "name": "Pawn Endgame #127",
    "fen": "8/3k4/3P3p/p2KP1p1/P4pP1/7P/1b4P1/8 b - - 4 43",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1751 — Source: lichess.org/training/DGDI5",
    "steps": [
      {
        "move": "b2a3",
        "uci": "b2a3",
        "auto": true
      },
      {
        "move": "e5e6",
        "uci": "e5e6"
      },
      {
        "move": "d7d8",
        "uci": "d7d8",
        "auto": true
      },
      {
        "move": "d5c6",
        "uci": "d5c6"
      },
      {
        "move": "a3b4",
        "uci": "a3b4",
        "auto": true
      },
      {
        "move": "e6e7",
        "uci": "e6e7"
      }
    ]
  },
  {
    "id": "pro-l1-djzdh",
    "name": "Pawn Endgame #128",
    "fen": "4b3/2p5/5k2/1P1K1p1p/5Pp1/6P1/7P/5B2 b - - 12 43",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1726 — Source: lichess.org/training/DJZdh",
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
        "move": "e8d7",
        "uci": "e8d7",
        "auto": true
      },
      {
        "move": "h4h5",
        "uci": "h4h5"
      },
      {
        "move": "f6g7",
        "uci": "f6g7",
        "auto": true
      },
      {
        "move": "d5e5",
        "uci": "d5e5"
      }
    ]
  },
  {
    "id": "pro-l1-dqmmn",
    "name": "Pawn Endgame #129",
    "fen": "2B5/p5p1/4P3/1P1K4/8/2b3k1/8/8 b - - 0 43",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1725 — Source: lichess.org/training/DQMmN",
    "steps": [
      {
        "move": "c3f6",
        "uci": "c3f6",
        "auto": true
      },
      {
        "move": "d5d6",
        "uci": "d5d6"
      },
      {
        "move": "g3f4",
        "uci": "g3f4",
        "auto": true
      },
      {
        "move": "e6e7",
        "uci": "e6e7"
      },
      {
        "move": "f6e7",
        "uci": "f6e7",
        "auto": true
      },
      {
        "move": "d6e7",
        "uci": "d6e7"
      }
    ]
  },
  {
    "id": "pro-l1-dwdga",
    "name": "Pawn Endgame #130",
    "fen": "8/p1pb1B2/2p2k2/2Pp4/1P1P2p1/P3K1P1/8/8 w - - 2 44",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1716 — Source: lichess.org/training/DWdGa",
    "steps": [
      {
        "move": "f7g8",
        "uci": "f7g8",
        "auto": true
      },
      {
        "move": "f6g7",
        "uci": "f6g7"
      },
      {
        "move": "g8d5",
        "uci": "g8d5",
        "auto": true
      },
      {
        "move": "c6d5",
        "uci": "c6d5"
      }
    ]
  },
  {
    "id": "pro-l1-ddgcy",
    "name": "Pawn Endgame #131",
    "fen": "8/6b1/8/1p3kPK/3p4/1P6/3B4/8 w - - 4 51",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1789 — Source: lichess.org/training/DdgCY",
    "steps": [
      {
        "move": "g5g6",
        "uci": "g5g6",
        "auto": true
      },
      {
        "move": "f5e4",
        "uci": "f5e4"
      },
      {
        "move": "h5g4",
        "uci": "h5g4",
        "auto": true
      },
      {
        "move": "e4d3",
        "uci": "e4d3"
      }
    ]
  },
  {
    "id": "pro-l1-djz7u",
    "name": "Pawn Endgame #132",
    "fen": "8/8/2Bp3p/p2PpKpP/P2k2P1/5P2/3b4/8 w - - 24 61",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1916 — Source: lichess.org/training/DjZ7U",
    "steps": [
      {
        "move": "f5g6",
        "uci": "f5g6",
        "auto": true
      },
      {
        "move": "d4e3",
        "uci": "d4e3"
      },
      {
        "move": "g6h6",
        "uci": "g6h6",
        "auto": true
      },
      {
        "move": "e3f3",
        "uci": "e3f3"
      },
      {
        "move": "h6g6",
        "uci": "h6g6",
        "auto": true
      },
      {
        "move": "f3g4",
        "uci": "f3g4"
      }
    ]
  },
  {
    "id": "pro-l1-donsh",
    "name": "Pawn Endgame #133",
    "fen": "8/5ppk/2p5/8/6pP/4B1P1/Pb3K2/8 b - - 2 45",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1950 — Source: lichess.org/training/DonSh",
    "steps": [
      {
        "move": "h7g6",
        "uci": "h7g6",
        "auto": true
      },
      {
        "move": "a2a4",
        "uci": "a2a4"
      },
      {
        "move": "b2c3",
        "uci": "b2c3",
        "auto": true
      },
      {
        "move": "e3b6",
        "uci": "e3b6"
      },
      {
        "move": "g6f5",
        "uci": "g6f5",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      }
    ]
  },
  {
    "id": "pro-l1-dxag7",
    "name": "Pawn Endgame #134",
    "fen": "8/8/1P3k2/2P2p2/p1K1bPp1/P5P1/7P/8 b - - 0 42",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1906 — Source: lichess.org/training/DxAG7",
    "steps": [
      {
        "move": "f6e6",
        "uci": "f6e6",
        "auto": true
      },
      {
        "move": "c4b5",
        "uci": "c4b5"
      },
      {
        "move": "e6d7",
        "uci": "e6d7",
        "auto": true
      },
      {
        "move": "b5a4",
        "uci": "b5a4"
      }
    ]
  },
  {
    "id": "pro-l1-e44st",
    "name": "Pawn Endgame #135",
    "fen": "8/5B2/p4Kp1/1b3p1k/1P3P1P/8/8/8 b - - 27 68",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1808 — Source: lichess.org/training/E44ST",
    "steps": [
      {
        "move": "h5h4",
        "uci": "h5h4",
        "auto": true
      },
      {
        "move": "f7g6",
        "uci": "f7g6"
      },
      {
        "move": "h4g4",
        "uci": "h4g4",
        "auto": true
      },
      {
        "move": "f6e5",
        "uci": "f6e5"
      }
    ]
  },
  {
    "id": "pro-l1-eaahq",
    "name": "Pawn Endgame #136",
    "fen": "2b5/5kb1/1p1p2p1/1PpP1pP1/K1Pp1P2/3P1B2/3B4/8 b - - 1 41",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1720 — Source: lichess.org/training/EAaHQ",
    "steps": [
      {
        "move": "f7e7",
        "uci": "f7e7",
        "auto": true
      },
      {
        "move": "d2a5",
        "uci": "d2a5"
      },
      {
        "move": "b6a5",
        "uci": "b6a5",
        "auto": true
      },
      {
        "move": "a4a5",
        "uci": "a4a5"
      },
      {
        "move": "g7e5",
        "uci": "g7e5",
        "auto": true
      },
      {
        "move": "f4e5",
        "uci": "f4e5"
      }
    ]
  },
  {
    "id": "pro-l1-egtzj",
    "name": "Pawn Endgame #137",
    "fen": "8/8/KP1b4/P2k4/8/8/8/8 b - - 0 62",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1957 — Source: lichess.org/training/EGTZJ",
    "steps": [
      {
        "move": "d5c5",
        "uci": "d5c5",
        "auto": true
      },
      {
        "move": "a6b7",
        "uci": "a6b7"
      },
      {
        "move": "d6g3",
        "uci": "d6g3",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      },
      {
        "move": "g3f2",
        "uci": "g3f2",
        "auto": true
      },
      {
        "move": "a6a7",
        "uci": "a6a7"
      }
    ]
  },
  {
    "id": "pro-l1-eny78",
    "name": "Pawn Endgame #138",
    "fen": "8/8/1p2b3/8/1P1k4/6K1/8/7B w - - 2 53",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2018 — Source: lichess.org/training/ENy78",
    "steps": [
      {
        "move": "g3f4",
        "uci": "g3f4",
        "auto": true
      },
      {
        "move": "e6d5",
        "uci": "e6d5"
      },
      {
        "move": "h1f3",
        "uci": "h1f3",
        "auto": true
      },
      {
        "move": "d5f3",
        "uci": "d5f3"
      }
    ]
  },
  {
    "id": "pro-l1-ewt3x",
    "name": "Pawn Endgame #139",
    "fen": "3B4/1p6/1P6/1P3p2/3K2kP/8/8/2b5 w - - 9 53",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2024 — Source: lichess.org/training/EWT3x",
    "steps": [
      {
        "move": "d4d5",
        "uci": "d4d5",
        "auto": true
      },
      {
        "move": "f5f4",
        "uci": "f5f4"
      },
      {
        "move": "d8f6",
        "uci": "d8f6",
        "auto": true
      },
      {
        "move": "c1e3",
        "uci": "c1e3"
      }
    ]
  },
  {
    "id": "pro-l1-ectcx",
    "name": "Pawn Endgame #140",
    "fen": "8/5pp1/4p2p/2kbPPP1/7P/3B4/pK6/8 b - - 0 40",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1780 — Source: lichess.org/training/EcTcX",
    "steps": [
      {
        "move": "c5d4",
        "uci": "c5d4",
        "auto": true
      },
      {
        "move": "f5f6",
        "uci": "f5f6"
      },
      {
        "move": "g7f6",
        "uci": "g7f6",
        "auto": true
      },
      {
        "move": "g5h6",
        "uci": "g5h6"
      },
      {
        "move": "d4d3",
        "uci": "d4d3",
        "auto": true
      },
      {
        "move": "h6h7",
        "uci": "h6h7"
      }
    ]
  },
  {
    "id": "pro-l1-ek6a3",
    "name": "Pawn Endgame #141",
    "fen": "8/4p3/8/1kP4p/4PKbP/Bp6/8/8 w - - 5 58",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1956 — Source: lichess.org/training/Ek6A3",
    "steps": [
      {
        "move": "f4e5",
        "uci": "f4e5",
        "auto": true
      },
      {
        "move": "b5c4",
        "uci": "b5c4"
      },
      {
        "move": "a3b2",
        "uci": "a3b2",
        "auto": true
      },
      {
        "move": "c4d3",
        "uci": "c4d3"
      }
    ]
  },
  {
    "id": "pro-l1-ercse",
    "name": "Pawn Endgame #142",
    "fen": "8/2b5/2bk4/5p1p/7P/1K3BB1/P7/8 b - - 1 50",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1798 — Source: lichess.org/training/ErcSe",
    "steps": [
      {
        "move": "d6d7",
        "uci": "d6d7",
        "auto": true
      },
      {
        "move": "f3c6",
        "uci": "f3c6"
      },
      {
        "move": "d7c6",
        "uci": "d7c6",
        "auto": true
      },
      {
        "move": "g3c7",
        "uci": "g3c7"
      }
    ]
  },
  {
    "id": "pro-l1-ezwa9",
    "name": "Pawn Endgame #143",
    "fen": "8/6b1/8/5PP1/8/kp1B4/2pK4/8 w - - 1 53",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1903 — Source: lichess.org/training/EzWa9",
    "steps": [
      {
        "move": "f5f6",
        "uci": "f5f6",
        "auto": true
      },
      {
        "move": "a3b2",
        "uci": "a3b2"
      },
      {
        "move": "f6g7",
        "uci": "f6g7",
        "auto": true
      },
      {
        "move": "c2c1q",
        "uci": "c2c1q"
      }
    ]
  },
  {
    "id": "pro-l1-f5rrj",
    "name": "Pawn Endgame #144",
    "fen": "8/8/4p3/1b2P2p/5B2/P1K2kP1/8/8 w - - 2 59",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2092 — Source: lichess.org/training/F5rrJ",
    "steps": [
      {
        "move": "c3b4",
        "uci": "c3b4",
        "auto": true
      },
      {
        "move": "b5e2",
        "uci": "b5e2"
      },
      {
        "move": "b4c5",
        "uci": "b4c5",
        "auto": true
      },
      {
        "move": "h5h4",
        "uci": "h5h4"
      },
      {
        "move": "c5d6",
        "uci": "c5d6",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      }
    ]
  },
  {
    "id": "pro-l1-fdhar",
    "name": "Pawn Endgame #145",
    "fen": "8/6pp/k2b4/2p2p2/2Pp1P2/1P3K1P/3B1P2/8 w - - 1 33",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1935 — Source: lichess.org/training/FDHAR",
    "steps": [
      {
        "move": "f3g3",
        "uci": "f3g3",
        "auto": true
      },
      {
        "move": "g7g5",
        "uci": "g7g5"
      },
      {
        "move": "g3f3",
        "uci": "g3f3",
        "auto": true
      },
      {
        "move": "d6f4",
        "uci": "d6f4"
      }
    ]
  },
  {
    "id": "pro-l1-flyfh",
    "name": "Pawn Endgame #146",
    "fen": "8/8/p7/3pk1K1/2p5/3B2P1/P7/8 w - - 0 58",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1947 — Source: lichess.org/training/FLYfH",
    "steps": [
      {
        "move": "d3c2",
        "uci": "d3c2",
        "auto": true
      },
      {
        "move": "d5d4",
        "uci": "d5d4"
      },
      {
        "move": "c2f5",
        "uci": "c2f5",
        "auto": true
      },
      {
        "move": "d4d3",
        "uci": "d4d3"
      },
      {
        "move": "g3g4",
        "uci": "g3g4",
        "auto": true
      },
      {
        "move": "e5d4",
        "uci": "e5d4"
      },
      {
        "move": "g5f6",
        "uci": "g5f6",
        "auto": true
      },
      {
        "move": "c4c3",
        "uci": "c4c3"
      },
      {
        "move": "g4g5",
        "uci": "g4g5",
        "auto": true
      },
      {
        "move": "c3c2",
        "uci": "c3c2"
      },
      {
        "move": "g5g6",
        "uci": "g5g6",
        "auto": true
      },
      {
        "move": "c2c1q",
        "uci": "c2c1q"
      }
    ]
  },
  {
    "id": "pro-l1-frykk",
    "name": "Pawn Endgame #147",
    "fen": "5b2/3k1p2/5p2/1PPK1P1p/5P1P/6P1/8/8 b - - 0 36",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1867 — Source: lichess.org/training/FRYKk",
    "steps": [
      {
        "move": "f8e7",
        "uci": "f8e7",
        "auto": true
      },
      {
        "move": "b5b6",
        "uci": "b5b6"
      },
      {
        "move": "e7f8",
        "uci": "e7f8",
        "auto": true
      },
      {
        "move": "c5c6",
        "uci": "c5c6"
      }
    ]
  },
  {
    "id": "pro-l1-fybz9",
    "name": "Pawn Endgame #148",
    "fen": "2b5/1p4k1/1Pp5/2PpPPK1/3P4/8/8/8 b - - 2 56",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2072 — Source: lichess.org/training/FYBz9",
    "steps": [
      {
        "move": "c8d7",
        "uci": "c8d7",
        "auto": true
      },
      {
        "move": "e5e6",
        "uci": "e5e6"
      },
      {
        "move": "d7c8",
        "uci": "d7c8",
        "auto": true
      },
      {
        "move": "f5f6",
        "uci": "f5f6"
      },
      {
        "move": "g7f8",
        "uci": "g7f8",
        "auto": true
      },
      {
        "move": "g5f5",
        "uci": "g5f5"
      }
    ]
  },
  {
    "id": "pro-l1-fcsak",
    "name": "Pawn Endgame #149",
    "fen": "3b4/2p5/1p5P/1P6/PK6/4kp2/8/4B3 b - - 0 46",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2090 — Source: lichess.org/training/FcSAk",
    "steps": [
      {
        "move": "e3e2",
        "uci": "e3e2",
        "auto": true
      },
      {
        "move": "h6h7",
        "uci": "h6h7"
      },
      {
        "move": "d8e7",
        "uci": "d8e7",
        "auto": true
      },
      {
        "move": "b4c4",
        "uci": "b4c4"
      },
      {
        "move": "e7f6",
        "uci": "e7f6",
        "auto": true
      },
      {
        "move": "e1c3",
        "uci": "e1c3"
      },
      {
        "move": "f3f2",
        "uci": "f3f2",
        "auto": true
      },
      {
        "move": "c3f6",
        "uci": "c3f6"
      },
      {
        "move": "f2f1q",
        "uci": "f2f1q",
        "auto": true
      },
      {
        "move": "h7h8q",
        "uci": "h7h8q"
      }
    ]
  },
  {
    "id": "pro-l1-fi5xl",
    "name": "Pawn Endgame #150",
    "fen": "8/1K6/8/P1p5/4Pkp1/1P6/5b1p/7B b - - 0 50",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2076 — Source: lichess.org/training/Fi5Xl",
    "steps": [
      {
        "move": "f4g3",
        "uci": "f4g3",
        "auto": true
      },
      {
        "move": "e4e5",
        "uci": "e4e5"
      },
      {
        "move": "c5c4",
        "uci": "c5c4",
        "auto": true
      },
      {
        "move": "b3c4",
        "uci": "b3c4"
      },
      {
        "move": "g3h3",
        "uci": "g3h3",
        "auto": true
      },
      {
        "move": "e5e6",
        "uci": "e5e6"
      }
    ]
  },
  {
    "id": "pro-l1-fpjvm",
    "name": "Pawn Endgame #151",
    "fen": "8/8/2b3p1/2P1pk1p/2K4P/6P1/4B3/8 w - - 2 48",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2003 — Source: lichess.org/training/Fpjvm",
    "steps": [
      {
        "move": "c4d3",
        "uci": "c4d3",
        "auto": true
      },
      {
        "move": "c6b5",
        "uci": "c6b5"
      },
      {
        "move": "d3e3",
        "uci": "d3e3",
        "auto": true
      },
      {
        "move": "b5e2",
        "uci": "b5e2"
      },
      {
        "move": "e3e2",
        "uci": "e3e2",
        "auto": true
      },
      {
        "move": "f5e6",
        "uci": "f5e6"
      },
      {
        "move": "c5c6",
        "uci": "c5c6",
        "auto": true
      },
      {
        "move": "e6d6",
        "uci": "e6d6"
      }
    ]
  },
  {
    "id": "pro-l1-fuwkx",
    "name": "Pawn Endgame #152",
    "fen": "b7/4kp1p/4p1p1/1P6/2PKP3/5P1P/6P1/8 b - - 6 42",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1988 — Source: lichess.org/training/FuwkX",
    "steps": [
      {
        "move": "e7d6",
        "uci": "e7d6",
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
        "move": "d4e5",
        "uci": "d4e5"
      }
    ]
  },
  {
    "id": "pro-l1-g0dz2",
    "name": "Pawn Endgame #153",
    "fen": "4k3/2b1P3/p1P4p/2BK1p2/P4pp1/7P/6P1/8 w - - 0 44",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2050 — Source: lichess.org/training/G0dZ2",
    "steps": [
      {
        "move": "d5d4",
        "uci": "d5d4",
        "auto": true
      },
      {
        "move": "f4f3",
        "uci": "f4f3"
      },
      {
        "move": "d4d5",
        "uci": "d4d5",
        "auto": true
      },
      {
        "move": "f3g2",
        "uci": "f3g2"
      },
      {
        "move": "h3g4",
        "uci": "h3g4",
        "auto": true
      },
      {
        "move": "f5g4",
        "uci": "f5g4"
      }
    ]
  },
  {
    "id": "pro-l1-g6gac",
    "name": "Pawn Endgame #154",
    "fen": "8/8/4p3/PP1b4/3P4/3KpkB1/8/8 b - - 0 47",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1799 — Source: lichess.org/training/G6GAc",
    "steps": [
      {
        "move": "f3g3",
        "uci": "f3g3",
        "auto": true
      },
      {
        "move": "d3e3",
        "uci": "d3e3"
      },
      {
        "move": "d5c4",
        "uci": "d5c4",
        "auto": true
      },
      {
        "move": "b5b6",
        "uci": "b5b6"
      },
      {
        "move": "c4a6",
        "uci": "c4a6",
        "auto": true
      },
      {
        "move": "e3e4",
        "uci": "e3e4"
      }
    ]
  },
  {
    "id": "pro-l1-gdxvu",
    "name": "Pawn Endgame #155",
    "fen": "3b4/1p1k1p2/1p6/3KP2P/PP3P2/8/8/8 b - - 0 34",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1735 — Source: lichess.org/training/GDXVu",
    "steps": [
      {
        "move": "d8e7",
        "uci": "d8e7",
        "auto": true
      },
      {
        "move": "h5h6",
        "uci": "h5h6"
      },
      {
        "move": "e7f8",
        "uci": "e7f8",
        "auto": true
      },
      {
        "move": "h6h7",
        "uci": "h6h7"
      },
      {
        "move": "f8g7",
        "uci": "f8g7",
        "auto": true
      },
      {
        "move": "f4f5",
        "uci": "f4f5"
      },
      {
        "move": "f7f6",
        "uci": "f7f6",
        "auto": true
      },
      {
        "move": "e5e6",
        "uci": "e5e6"
      }
    ]
  },
  {
    "id": "pro-l1-gjreh",
    "name": "Pawn Endgame #156",
    "fen": "8/2k2ppp/p1B1p3/PPK5/8/7P/4b1P1/8 b - - 1 45",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1749 — Source: lichess.org/training/GJreH",
    "steps": [
      {
        "move": "a6b5",
        "uci": "a6b5",
        "auto": true
      },
      {
        "move": "a5a6",
        "uci": "a5a6"
      },
      {
        "move": "c7b8",
        "uci": "c7b8",
        "auto": true
      },
      {
        "move": "c5b6",
        "uci": "c5b6"
      }
    ]
  },
  {
    "id": "pro-l1-gocv3",
    "name": "Pawn Endgame #157",
    "fen": "8/7p/8/3k4/1p1Pp3/1P5P/4K3/B1b5 w - - 0 45",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1984 — Source: lichess.org/training/GOcV3",
    "steps": [
      {
        "move": "e2d1",
        "uci": "e2d1",
        "auto": true
      },
      {
        "move": "c1e3",
        "uci": "c1e3"
      },
      {
        "move": "a1b2",
        "uci": "a1b2",
        "auto": true
      },
      {
        "move": "e3d4",
        "uci": "e3d4"
      },
      {
        "move": "b2c1",
        "uci": "b2c1",
        "auto": true
      },
      {
        "move": "e4e3",
        "uci": "e4e3"
      }
    ]
  },
  {
    "id": "pro-l1-gvg7z",
    "name": "Pawn Endgame #158",
    "fen": "2k5/2p5/7P/pp4P1/8/P1b2p2/5P2/6K1 b - - 0 31",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1952 — Source: lichess.org/training/GVG7Z",
    "steps": [
      {
        "move": "b5b4",
        "uci": "b5b4",
        "auto": true
      },
      {
        "move": "g5g6",
        "uci": "g5g6"
      },
      {
        "move": "c3d2",
        "uci": "c3d2",
        "auto": true
      },
      {
        "move": "g6g7",
        "uci": "g6g7"
      },
      {
        "move": "d2h6",
        "uci": "d2h6",
        "auto": true
      },
      {
        "move": "g7g8q",
        "uci": "g7g8q"
      }
    ]
  },
  {
    "id": "pro-l1-gahh6",
    "name": "Pawn Endgame #159",
    "fen": "8/8/8/1p1p1k1p/1PbPpP2/P1K2p1P/5P2/4B3 w - - 3 53",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2020 — Source: lichess.org/training/GaHH6",
    "steps": [
      {
        "move": "e1d2",
        "uci": "e1d2",
        "auto": true
      },
      {
        "move": "h5h4",
        "uci": "h5h4"
      },
      {
        "move": "a3a4",
        "uci": "a3a4",
        "auto": true
      },
      {
        "move": "b5a4",
        "uci": "b5a4"
      }
    ]
  },
  {
    "id": "pro-l1-ggesr",
    "name": "Pawn Endgame #160",
    "fen": "8/p5bp/6p1/3k2P1/1p3B2/4K2P/PP6/8 w - - 0 37",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2012 — Source: lichess.org/training/Ggesr",
    "steps": [
      {
        "move": "b2b3",
        "uci": "b2b3",
        "auto": true
      },
      {
        "move": "g7e5",
        "uci": "g7e5"
      },
      {
        "move": "e3f3",
        "uci": "e3f3",
        "auto": true
      },
      {
        "move": "e5f4",
        "uci": "e5f4"
      }
    ]
  },
  {
    "id": "pro-l1-gn5fl",
    "name": "Pawn Endgame #161",
    "fen": "8/2b5/3p4/3P2PP/p1k5/P7/8/1K6 b - - 0 60",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1740 — Source: lichess.org/training/Gn5FL",
    "steps": [
      {
        "move": "c7b6",
        "uci": "c7b6",
        "auto": true
      },
      {
        "move": "g5g6",
        "uci": "g5g6"
      },
      {
        "move": "b6d4",
        "uci": "b6d4",
        "auto": true
      },
      {
        "move": "h5h6",
        "uci": "h5h6"
      },
      {
        "move": "d4e3",
        "uci": "d4e3",
        "auto": true
      },
      {
        "move": "g6g7",
        "uci": "g6g7"
      }
    ]
  },
  {
    "id": "pro-l1-guqeg",
    "name": "Pawn Endgame #162",
    "fen": "8/8/1p1p3p/p1bP1PkP/P1P3B1/1P2p3/4K3/8 w - - 3 47",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1706 — Source: lichess.org/training/GuQEg",
    "steps": [
      {
        "move": "e2f3",
        "uci": "e2f3",
        "auto": true
      },
      {
        "move": "e3e2",
        "uci": "e3e2"
      },
      {
        "move": "f3e2",
        "uci": "f3e2",
        "auto": true
      },
      {
        "move": "g5g4",
        "uci": "g5g4"
      },
      {
        "move": "f5f6",
        "uci": "f5f6",
        "auto": true
      },
      {
        "move": "c5d4",
        "uci": "c5d4"
      },
      {
        "move": "f6f7",
        "uci": "f6f7",
        "auto": true
      },
      {
        "move": "d4g7",
        "uci": "d4g7"
      }
    ]
  },
  {
    "id": "pro-l1-h29m1",
    "name": "Pawn Endgame #163",
    "fen": "8/1B6/8/8/3k1p2/3pp3/3K4/8 w - - 0 60",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1878 — Source: lichess.org/training/H29M1",
    "steps": [
      {
        "move": "d2e1",
        "uci": "d2e1",
        "auto": true
      },
      {
        "move": "d4c3",
        "uci": "d4c3"
      },
      {
        "move": "e1d1",
        "uci": "e1d1",
        "auto": true
      },
      {
        "move": "e3e2",
        "uci": "e3e2"
      }
    ]
  },
  {
    "id": "pro-l1-h7wcw",
    "name": "Pawn Endgame #164",
    "fen": "8/8/4b3/pk1pP1p1/1ppP1pP1/P1P2B2/1P2K3/8 w - - 1 41",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1827 — Source: lichess.org/training/H7Wcw",
    "steps": [
      {
        "move": "e2d2",
        "uci": "e2d2",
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
        "move": "b5a4",
        "uci": "b5a4"
      }
    ]
  },
  {
    "id": "pro-l1-hddc3",
    "name": "Pawn Endgame #165",
    "fen": "8/8/2K1k1p1/P4p1p/2b1pB1P/6P1/5P2/8 b - - 0 40",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2035 — Source: lichess.org/training/HDdc3",
    "steps": [
      {
        "move": "c4a6",
        "uci": "c4a6",
        "auto": true
      },
      {
        "move": "c6b6",
        "uci": "c6b6"
      },
      {
        "move": "a6c4",
        "uci": "a6c4",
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
        "move": "b6b7",
        "uci": "b6b7"
      },
      {
        "move": "c4d5",
        "uci": "c4d5",
        "auto": true
      },
      {
        "move": "b7b8",
        "uci": "b7b8"
      }
    ]
  },
  {
    "id": "pro-l1-hj4eo",
    "name": "Pawn Endgame #166",
    "fen": "8/8/8/8/3kp3/4pKp1/6B1/8 w - - 0 56",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2033 — Source: lichess.org/training/HJ4Eo",
    "steps": [
      {
        "move": "f3g3",
        "uci": "f3g3",
        "auto": true
      },
      {
        "move": "d4d3",
        "uci": "d4d3"
      },
      {
        "move": "g2f1",
        "uci": "g2f1",
        "auto": true
      },
      {
        "move": "e3e2",
        "uci": "e3e2"
      },
      {
        "move": "f1e2",
        "uci": "f1e2",
        "auto": true
      },
      {
        "move": "d3e2",
        "uci": "d3e2"
      }
    ]
  },
  {
    "id": "pro-l1-hprhs",
    "name": "Pawn Endgame #167",
    "fen": "8/5k2/p5pK/4P3/PP2bPP1/8/8/8 b - - 0 48",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1862 — Source: lichess.org/training/HPrhS",
    "steps": [
      {
        "move": "e4c2",
        "uci": "e4c2",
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
        "move": "a4b5",
        "uci": "a4b5"
      }
    ]
  },
  {
    "id": "pro-l1-hvpz8",
    "name": "Pawn Endgame #168",
    "fen": "8/8/4KBp1/7p/5k1P/8/p7/8 w - - 3 73",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2000 — Source: lichess.org/training/HVpZ8",
    "steps": [
      {
        "move": "e6f7",
        "uci": "e6f7",
        "auto": true
      },
      {
        "move": "f4f5",
        "uci": "f4f5"
      },
      {
        "move": "f6d4",
        "uci": "f6d4",
        "auto": true
      },
      {
        "move": "g6g5",
        "uci": "g6g5"
      },
      {
        "move": "h4g5",
        "uci": "h4g5",
        "auto": true
      },
      {
        "move": "f5g5",
        "uci": "f5g5"
      }
    ]
  },
  {
    "id": "pro-l1-hcoxc",
    "name": "Pawn Endgame #169",
    "fen": "8/8/1p6/p2B4/2Pk4/PP4p1/5b2/5K2 w - - 1 51",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1865 — Source: lichess.org/training/HcOxC",
    "steps": [
      {
        "move": "b3b4",
        "uci": "b3b4",
        "auto": true
      },
      {
        "move": "a5b4",
        "uci": "a5b4"
      },
      {
        "move": "a3b4",
        "uci": "a3b4",
        "auto": true
      },
      {
        "move": "b6b5",
        "uci": "b6b5"
      },
      {
        "move": "f1g2",
        "uci": "f1g2",
        "auto": true
      },
      {
        "move": "b5c4",
        "uci": "b5c4"
      }
    ]
  },
  {
    "id": "pro-l1-hjbfg",
    "name": "Pawn Endgame #170",
    "fen": "8/8/3p1p2/p2PpPp1/P1PkP1P1/1K2b3/8/5B2 w - - 1 50",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2043 — Source: lichess.org/training/HjbFG",
    "steps": [
      {
        "move": "f1g2",
        "uci": "f1g2",
        "auto": true
      },
      {
        "move": "d4d3",
        "uci": "d4d3"
      },
      {
        "move": "c4c5",
        "uci": "c4c5",
        "auto": true
      },
      {
        "move": "e3c5",
        "uci": "e3c5"
      }
    ]
  },
  {
    "id": "pro-l1-hpq2e",
    "name": "Pawn Endgame #171",
    "fen": "8/3k4/1ppb1p2/p3p1p1/PPK1P1Pp/2P1BP1P/8/8 b - - 2 37",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2060 — Source: lichess.org/training/HpQ2E",
    "steps": [
      {
        "move": "d7c7",
        "uci": "d7c7",
        "auto": true
      },
      {
        "move": "b4a5",
        "uci": "b4a5"
      },
      {
        "move": "b6a5",
        "uci": "b6a5",
        "auto": true
      },
      {
        "move": "e3c5",
        "uci": "e3c5"
      }
    ]
  },
  {
    "id": "pro-l1-hvyal",
    "name": "Pawn Endgame #172",
    "fen": "8/8/1p3P2/2b3P1/8/8/1k4K1/8 b - - 0 56",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1738 — Source: lichess.org/training/HvyaL",
    "steps": [
      {
        "move": "b2c3",
        "uci": "b2c3",
        "auto": true
      },
      {
        "move": "g5g6",
        "uci": "g5g6"
      },
      {
        "move": "c5d4",
        "uci": "c5d4",
        "auto": true
      },
      {
        "move": "g6g7",
        "uci": "g6g7"
      },
      {
        "move": "d4f6",
        "uci": "d4f6",
        "auto": true
      },
      {
        "move": "g7g8q",
        "uci": "g7g8q"
      }
    ]
  },
  {
    "id": "pro-l1-i1skk",
    "name": "Pawn Endgame #173",
    "fen": "8/1p6/p7/3p1kpp/8/P1P1BPKP/1P2b3/8 w - - 3 42",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2068 — Source: lichess.org/training/I1SKK",
    "steps": [
      {
        "move": "f3f4",
        "uci": "f3f4",
        "auto": true
      },
      {
        "move": "g5f4",
        "uci": "g5f4"
      },
      {
        "move": "e3f4",
        "uci": "e3f4",
        "auto": true
      },
      {
        "move": "h5h4",
        "uci": "h5h4"
      },
      {
        "move": "g3f2",
        "uci": "g3f2",
        "auto": true
      },
      {
        "move": "f5f4",
        "uci": "f5f4"
      }
    ]
  },
  {
    "id": "pro-l1-i7glc",
    "name": "Pawn Endgame #174",
    "fen": "8/3B4/5p1p/p1P1k1p1/1p4P1/1P2K2b/P7/8 b - - 1 45",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1894 — Source: lichess.org/training/I7gLC",
    "steps": [
      {
        "move": "h6h5",
        "uci": "h6h5",
        "auto": true
      },
      {
        "move": "c5c6",
        "uci": "c5c6"
      },
      {
        "move": "h3g4",
        "uci": "h3g4",
        "auto": true
      },
      {
        "move": "d7g4",
        "uci": "d7g4"
      }
    ]
  },
  {
    "id": "pro-l1-icvn4",
    "name": "Pawn Endgame #175",
    "fen": "8/8/5p1p/2p2Pp1/1pk3P1/4K3/3B3P/8 w - - 2 39",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1836 — Source: lichess.org/training/ICVn4",
    "steps": [
      {
        "move": "d2c1",
        "uci": "d2c1",
        "auto": true
      },
      {
        "move": "c4c3",
        "uci": "c4c3"
      },
      {
        "move": "e3e4",
        "uci": "e3e4",
        "auto": true
      },
      {
        "move": "c3c2",
        "uci": "c3c2"
      }
    ]
  },
  {
    "id": "pro-l1-ikvzf",
    "name": "Pawn Endgame #176",
    "fen": "8/8/8/3bp2B/4k2P/3pP3/3K4/8 b - - 3 51",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1945 — Source: lichess.org/training/IKvZF",
    "steps": [
      {
        "move": "d5c4",
        "uci": "d5c4",
        "auto": true
      },
      {
        "move": "h5g6",
        "uci": "h5g6"
      },
      {
        "move": "e4f3",
        "uci": "e4f3",
        "auto": true
      },
      {
        "move": "h4h5",
        "uci": "h4h5"
      }
    ]
  },
  {
    "id": "pro-l1-iqk90",
    "name": "Pawn Endgame #177",
    "fen": "8/2p5/1p1p4/pP1P2p1/P1P1PkPb/3P3P/6K1/8 b - - 5 43",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2086 — Source: lichess.org/training/IQK90",
    "steps": [
      {
        "move": "f4e3",
        "uci": "f4e3",
        "auto": true
      },
      {
        "move": "e4e5",
        "uci": "e4e5"
      },
      {
        "move": "d6e5",
        "uci": "d6e5",
        "auto": true
      },
      {
        "move": "c4c5",
        "uci": "c4c5"
      }
    ]
  },
  {
    "id": "pro-l1-ivprv",
    "name": "Pawn Endgame #178",
    "fen": "8/6p1/1p1bpp1p/1k6/p2PP3/3K1P1P/1P1B2P1/8 w - - 0 44",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1840 — Source: lichess.org/training/IVpRv",
    "steps": [
      {
        "move": "d3c3",
        "uci": "d3c3",
        "auto": true
      },
      {
        "move": "d6b4",
        "uci": "d6b4"
      },
      {
        "move": "c3c2",
        "uci": "c3c2",
        "auto": true
      },
      {
        "move": "b4d2",
        "uci": "b4d2"
      },
      {
        "move": "c2d2",
        "uci": "c2d2",
        "auto": true
      },
      {
        "move": "b5c4",
        "uci": "b5c4"
      },
      {
        "move": "d4d5",
        "uci": "d4d5",
        "auto": true
      },
      {
        "move": "e6d5",
        "uci": "e6d5"
      }
    ]
  },
  {
    "id": "pro-l1-icqow",
    "name": "Pawn Endgame #179",
    "fen": "8/1p1b4/p1p2k1p/P1Pp1ppK/1P1P1PP1/3B3P/8/8 b - - 1 39",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1886 — Source: lichess.org/training/IcqOw",
    "steps": [
      {
        "move": "f6g7",
        "uci": "f6g7",
        "auto": true
      },
      {
        "move": "f4g5",
        "uci": "f4g5"
      },
      {
        "move": "d7e8",
        "uci": "d7e8",
        "auto": true
      },
      {
        "move": "h5h4",
        "uci": "h5h4"
      }
    ]
  },
  {
    "id": "pro-l1-ijkh6",
    "name": "Pawn Endgame #180",
    "fen": "8/8/4Bk1p/2bP1p2/1pP3pP/pP3KP1/P7/8 w - - 0 56",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1818 — Source: lichess.org/training/Ijkh6",
    "steps": [
      {
        "move": "f3f4",
        "uci": "f3f4",
        "auto": true
      },
      {
        "move": "c5d6",
        "uci": "c5d6"
      },
      {
        "move": "f4e3",
        "uci": "f4e3",
        "auto": true
      },
      {
        "move": "d6g3",
        "uci": "d6g3"
      }
    ]
  },
  {
    "id": "pro-l1-iqq3h",
    "name": "Pawn Endgame #181",
    "fen": "8/6K1/1p3p2/p3kP2/4B3/1P3P1p/P6P/6b1 w - - 1 39",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1908 — Source: lichess.org/training/IqQ3h",
    "steps": [
      {
        "move": "e4c6",
        "uci": "e4c6",
        "auto": true
      },
      {
        "move": "g1h2",
        "uci": "g1h2"
      },
      {
        "move": "f3f4",
        "uci": "f3f4",
        "auto": true
      },
      {
        "move": "h2f4",
        "uci": "h2f4"
      }
    ]
  },
  {
    "id": "pro-l1-ixxy7",
    "name": "Pawn Endgame #182",
    "fen": "8/p2B4/k7/2p2p2/6p1/8/7P/6K1 b - - 1 53",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1808 — Source: lichess.org/training/IxxY7",
    "steps": [
      {
        "move": "f5f4",
        "uci": "f5f4",
        "auto": true
      },
      {
        "move": "d7g4",
        "uci": "d7g4"
      },
      {
        "move": "a6b5",
        "uci": "a6b5",
        "auto": true
      },
      {
        "move": "h2h4",
        "uci": "h2h4"
      }
    ]
  },
  {
    "id": "pro-l1-j58ut",
    "name": "Pawn Endgame #183",
    "fen": "8/2k5/2P5/p2KP3/P2P4/2b3p1/6P1/8 w - - 1 42",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1828 — Source: lichess.org/training/J58Ut",
    "steps": [
      {
        "move": "e5e6",
        "uci": "e5e6",
        "auto": true
      },
      {
        "move": "c3b4",
        "uci": "c3b4"
      },
      {
        "move": "d5e4",
        "uci": "d5e4",
        "auto": true
      },
      {
        "move": "c7c6",
        "uci": "c7c6"
      }
    ]
  },
  {
    "id": "pro-l1-jbsps",
    "name": "Pawn Endgame #184",
    "fen": "8/p5bk/1p5p/1P6/6p1/3p2PP/P2B1PK1/8 b - - 0 33",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2090 — Source: lichess.org/training/JBSps",
    "steps": [
      {
        "move": "h6h5",
        "uci": "h6h5",
        "auto": true
      },
      {
        "move": "h3g4",
        "uci": "h3g4"
      },
      {
        "move": "h5g4",
        "uci": "h5g4",
        "auto": true
      },
      {
        "move": "f2f3",
        "uci": "f2f3"
      }
    ]
  },
  {
    "id": "pro-l1-jhbte",
    "name": "Pawn Endgame #185",
    "fen": "2b5/8/3k4/1B1Pp1p1/2K1PpPp/1P3P2/6P1/8 w - - 3 44",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1963 — Source: lichess.org/training/JHbte",
    "steps": [
      {
        "move": "b5c6",
        "uci": "b5c6",
        "auto": true
      },
      {
        "move": "c8g4",
        "uci": "c8g4"
      },
      {
        "move": "f3g4",
        "uci": "f3g4",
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
    "id": "pro-l1-jnvwp",
    "name": "Pawn Endgame #186",
    "fen": "5b2/8/4p2P/p5B1/P3k3/2p5/4K3/8 b - - 2 44",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2039 — Source: lichess.org/training/JNvWP",
    "steps": [
      {
        "move": "e6e5",
        "uci": "e6e5",
        "auto": true
      },
      {
        "move": "h6h7",
        "uci": "h6h7"
      },
      {
        "move": "f8g7",
        "uci": "f8g7",
        "auto": true
      },
      {
        "move": "g5d8",
        "uci": "g5d8"
      },
      {
        "move": "e4d5",
        "uci": "e4d5",
        "auto": true
      },
      {
        "move": "d8a5",
        "uci": "d8a5"
      }
    ]
  },
  {
    "id": "pro-l1-jutca",
    "name": "Pawn Endgame #187",
    "fen": "8/8/5k2/p1p5/P1P2PKp/1P1p3B/8/4b3 w - - 0 57",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1886 — Source: lichess.org/training/JUTCA",
    "steps": [
      {
        "move": "h3f1",
        "uci": "h3f1",
        "auto": true
      },
      {
        "move": "d3d2",
        "uci": "d3d2"
      },
      {
        "move": "f1e2",
        "uci": "f1e2",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      },
      {
        "move": "g4h3",
        "uci": "g4h3",
        "auto": true
      },
      {
        "move": "f6f5",
        "uci": "f6f5"
      },
      {
        "move": "e2g4",
        "uci": "e2g4",
        "auto": true
      },
      {
        "move": "f5f4",
        "uci": "f5f4"
      }
    ]
  },
  {
    "id": "pro-l1-jaal7",
    "name": "Pawn Endgame #188",
    "fen": "4b3/6p1/5k1p/P7/4B3/2P5/5K2/8 b - - 0 43",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1837 — Source: lichess.org/training/Jaal7",
    "steps": [
      {
        "move": "e8b5",
        "uci": "e8b5",
        "auto": true
      },
      {
        "move": "e4b7",
        "uci": "e4b7"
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
    "id": "pro-l1-jhiaw",
    "name": "Pawn Endgame #189",
    "fen": "8/2p2pb1/1p2k1pp/1P1pP3/3B1P2/5P2/1P2K2P/8 b - - 2 32",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2003 — Source: lichess.org/training/JhIAW",
    "steps": [
      {
        "move": "e6f5",
        "uci": "e6f5",
        "auto": true
      },
      {
        "move": "e5e6",
        "uci": "e5e6"
      },
      {
        "move": "g7f8",
        "uci": "g7f8",
        "auto": true
      },
      {
        "move": "d4g7",
        "uci": "d4g7"
      },
      {
        "move": "f5e6",
        "uci": "f5e6",
        "auto": true
      },
      {
        "move": "g7f8",
        "uci": "g7f8"
      }
    ]
  },
  {
    "id": "pro-l1-jp8uh",
    "name": "Pawn Endgame #190",
    "fen": "8/8/3pK3/p1pP4/2P5/1p6/2k1B3/8 w - - 0 68",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1753 — Source: lichess.org/training/Jp8UH",
    "steps": [
      {
        "move": "e2g4",
        "uci": "e2g4",
        "auto": true
      },
      {
        "move": "a5a4",
        "uci": "a5a4"
      },
      {
        "move": "e6d6",
        "uci": "e6d6",
        "auto": true
      },
      {
        "move": "a4a3",
        "uci": "a4a3"
      },
      {
        "move": "d6c5",
        "uci": "d6c5",
        "auto": true
      },
      {
        "move": "a3a2",
        "uci": "a3a2"
      },
      {
        "move": "d5d6",
        "uci": "d5d6",
        "auto": true
      },
      {
        "move": "a2a1q",
        "uci": "a2a1q"
      }
    ]
  },
  {
    "id": "pro-l1-jwhij",
    "name": "Pawn Endgame #191",
    "fen": "8/7p/8/p3k1PP/1p4BK/1P6/b7/8 w - - 0 68",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1714 — Source: lichess.org/training/JwhIj",
    "steps": [
      {
        "move": "g5g6",
        "uci": "g5g6",
        "auto": true
      },
      {
        "move": "h7g6",
        "uci": "h7g6"
      },
      {
        "move": "h5h6",
        "uci": "h5h6",
        "auto": true
      },
      {
        "move": "e5f6",
        "uci": "e5f6"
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
    "id": "pro-l1-k3wmm",
    "name": "Pawn Endgame #192",
    "fen": "8/3B4/4p3/p2pK3/Pk1P4/8/8/3b4 w - - 19 65",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1927 — Source: lichess.org/training/K3wMm",
    "steps": [
      {
        "move": "e5e6",
        "uci": "e5e6",
        "auto": true
      },
      {
        "move": "d1g4",
        "uci": "d1g4"
      },
      {
        "move": "e6d6",
        "uci": "e6d6",
        "auto": true
      },
      {
        "move": "g4d7",
        "uci": "g4d7"
      }
    ]
  },
  {
    "id": "pro-l1-k9tmh",
    "name": "Pawn Endgame #193",
    "fen": "8/8/1P1k2p1/P1pn4/2B5/1K2p3/6P1/8 w - - 0 44",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1943 — Source: lichess.org/training/K9TMH",
    "steps": [
      {
        "move": "c4d5",
        "uci": "c4d5",
        "auto": true
      },
      {
        "move": "e3e2",
        "uci": "e3e2"
      },
      {
        "move": "b6b7",
        "uci": "b6b7",
        "auto": true
      },
      {
        "move": "d6c7",
        "uci": "d6c7"
      }
    ]
  },
  {
    "id": "pro-l1-kgedb",
    "name": "Pawn Endgame #194",
    "fen": "8/4B3/8/1p3k2/p1p3p1/2P3K1/1P6/8 w - - 0 50",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1938 — Source: lichess.org/training/KGEDb",
    "steps": [
      {
        "move": "e7d8",
        "uci": "e7d8",
        "auto": true
      },
      {
        "move": "b5b4",
        "uci": "b5b4"
      },
      {
        "move": "c3b4",
        "uci": "c3b4",
        "auto": true
      },
      {
        "move": "c4c3",
        "uci": "c4c3"
      },
      {
        "move": "b2c3",
        "uci": "b2c3",
        "auto": true
      },
      {
        "move": "a4a3",
        "uci": "a4a3"
      }
    ]
  },
  {
    "id": "pro-l1-kmmps",
    "name": "Pawn Endgame #195",
    "fen": "8/p1P5/bp6/4Pk1p/1P1p1P2/6KP/P2P4/8 b - - 0 38",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1986 — Source: lichess.org/training/KMMPs",
    "steps": [
      {
        "move": "b6b5",
        "uci": "b6b5",
        "auto": true
      },
      {
        "move": "g3h4",
        "uci": "g3h4"
      },
      {
        "move": "a6c8",
        "uci": "a6c8",
        "auto": true
      },
      {
        "move": "h4h5",
        "uci": "h4h5"
      }
    ]
  },
  {
    "id": "pro-l1-ktg03",
    "name": "Pawn Endgame #196",
    "fen": "8/4B3/8/2pBk3/2Kb4/1p6/8/8 w - - 0 68",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1863 — Source: lichess.org/training/KTg03",
    "steps": [
      {
        "move": "e7d8",
        "uci": "e7d8",
        "auto": true
      },
      {
        "move": "b3b2",
        "uci": "b3b2"
      },
      {
        "move": "d8c7",
        "uci": "d8c7",
        "auto": true
      },
      {
        "move": "e5f5",
        "uci": "e5f5"
      },
      {
        "move": "d5g8",
        "uci": "d5g8",
        "auto": true
      },
      {
        "move": "f5g6",
        "uci": "f5g6"
      }
    ]
  },
  {
    "id": "pro-l1-kdb5c",
    "name": "Pawn Endgame #197",
    "fen": "8/1b3p2/4pkpp/p1p5/2B5/PPP1KP2/6PP/8 b - - 0 28",
    "orientation": "white",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1736 — Source: lichess.org/training/KdB5c",
    "steps": [
      {
        "move": "b7d5",
        "uci": "b7d5",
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
        "move": "b3b4",
        "uci": "b3b4"
      }
    ]
  },
  {
    "id": "pro-l1-kjakv",
    "name": "Pawn Endgame #198",
    "fen": "8/2b5/8/p2B4/P4p2/1P2k2K/8/8 w - - 19 70",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 2068 — Source: lichess.org/training/KjAKV",
    "steps": [
      {
        "move": "d5g2",
        "uci": "d5g2",
        "auto": true
      },
      {
        "move": "f4f3",
        "uci": "f4f3"
      },
      {
        "move": "g2f1",
        "uci": "g2f1",
        "auto": true
      },
      {
        "move": "e3f2",
        "uci": "e3f2"
      },
      {
        "move": "f1d3",
        "uci": "f1d3",
        "auto": true
      },
      {
        "move": "f2g1",
        "uci": "f2g1"
      },
      {
        "move": "b3b4",
        "uci": "b3b4",
        "auto": true
      },
      {
        "move": "a5b4",
        "uci": "a5b4"
      },
      {
        "move": "h3g4",
        "uci": "h3g4",
        "auto": true
      },
      {
        "move": "f3f2",
        "uci": "f3f2"
      }
    ]
  },
  {
    "id": "pro-l1-kqlmc",
    "name": "Pawn Endgame #199",
    "fen": "8/5p2/p3kP2/1pB5/2P4p/1P6/P4P2/1K6 w - - 0 40",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1896 — Source: lichess.org/training/KqLmC",
    "steps": [
      {
        "move": "c4b5",
        "uci": "c4b5",
        "auto": true
      },
      {
        "move": "h4h3",
        "uci": "h4h3"
      },
      {
        "move": "b5a6",
        "uci": "b5a6",
        "auto": true
      },
      {
        "move": "h3h2",
        "uci": "h3h2"
      },
      {
        "move": "a6a7",
        "uci": "a6a7",
        "auto": true
      },
      {
        "move": "h2h1q",
        "uci": "h2h1q"
      }
    ]
  },
  {
    "id": "pro-l1-kzyxw",
    "name": "Pawn Endgame #200",
    "fen": "8/8/4p1p1/p1p1k1p1/4BpP1/pPP4P/P3K3/8 w - - 4 50",
    "orientation": "black",
    "failMessage": "Not quite. Find the best continuation.",
    "concept": "Rating: 1799 — Source: lichess.org/training/KzYxW",
    "steps": [
      {
        "move": "e2d3",
        "uci": "e2d3",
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
        "move": "c5c4",
        "uci": "c5c4"
      },
      {
        "move": "d3c4",
        "uci": "d3c4",
        "auto": true
      },
      {
        "move": "e5e4",
        "uci": "e5e4"
      }
    ]
  }
];
