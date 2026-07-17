import type { Drill, Square } from '$lib/types';

export const smotheredMateL1Drills: Drill[] = [
  {
    id: "sm-l1-ch1",
    name: "The Classic Smother",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "6rk/6pp/8/4N3/8/8/8/6K1 w - - 0 1",
    concept:
      "The knight is the only piece that can jump over others, which makes it perfect for smothered mates.\n\n" +
      "When a king is completely boxed in by its own pieces, it has nowhere to run. One clean jump and it’s over — they can’t do anything about it.",
    arrows: [
      { orig: "e5", dest: "f7", brush: "g" },
    ],
    steps: [
      {
        move: "Nf7#",
        text: "Knight to f7. The king is completely boxed in by its own pieces — this is just mate."
      }
    ]
  },

  {
    id: "sm-l1-ch2",
    name: "The Opening Trap",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r1bqkb1r/pp1pnppp/2n5/1N2p3/4P3/8/PPP2PPP/RNBQKB1R w KQkq - 0 1",
    concept:
      "This is what happens when you don't respect the knight. Black thinks they're developing normally, but they’ve accidentally built a tomb for their own king. \n\n" +
      "Look at d6. It’s a hole in their defense and the king is already suffocating behind all their pieces. This is cooked.",
    arrows: [
      { orig: "b5", dest: "d6", brush: "g" },
    ],
    steps: [
      { move: "Nd6#", text: "Knight to d6. It’s mate. The king is literally surrounded by his own friends and none of them can help. Brutal." },
    ]
  },

  {
    id: "sm-l1-ch3",
    name: "The Ghost Pin",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r1bqkb1r/pp1npppp/2p2n2/8/3PN3/8/PPP1QPPP/R1B1KBNR w KQkq - 0 1",
    concept:
      "Black thinks they’re safe because the e7 pawn is 'guarding' d6. They’re wrong. \n\n" +
      "The queen on e2 is staring right through that pawn. Since the pawn is pinned to the king, it’s basically just a decorative piece. This is cooked.",
    arrows: [
      { orig: "e4", dest: "d6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nd6#", text: "Nd6 checkmate. The pawn wants to capture, but it’s pinned. They can’t do anything about it." },
    ]
  },

  {
    id: "sm-l1-ch4",
    name: "The Traffic Jam",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "3nrnqr/R5bk/3p3p/2pPpbpP/1pP2pN1/1p3P2/1P2P1K1/RQ6 w - - 0 1",
    concept:
      "Black has so many pieces protecting the king that they’ve actually become the problem. It’s a literal wall of their own teammates. \n\nOne knight check on f6 and the whole thing collapses because the king has zero air. They can’t do anything about it.",
    arrows: [
      { orig: "g4", dest: "f6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nf6#", text: "Knight to f6. It’s a smothered mate in the middle of a crowd. The pawn blocks the escape square and the rook pins the bishop to the king," },
    ]
  },
];