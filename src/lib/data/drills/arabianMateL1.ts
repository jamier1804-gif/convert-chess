import type { Drill } from '$lib/types';

export const arabianMateL1Drills: Drill[] = [
  {
    id: "am-l1-ch1",
    name: "Sacrifice, Then Snap Mate",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r1b4k/pp2r2p/4PNpR/3B4/8/5n2/PPPq4/1K5R w - - 0 28",
    concept:
      "**Arabian mate** is all about teamwork: the rook delivers mate while the knight locks down the escape squares.\n\n" +
      "Here you’ve got extra firepower. One rook sacrifices itself to drag the defender away, then the other rook finishes the job. Clean and a little brutal.",
    arrows: [
      { orig: "h6", dest: "h7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Rxh7+", text: "Rook takes on h7, check. This is forcing — you’re dragging the rook onto h7 whether it likes it or not." },
      { move: "Rxh7", auto: true },
      { move: "Rxh7#", text: "Second rook takes on h7. That’s mate. Knight covers the escape, king’s boxed in — nothing to do." },
    ]
  },

  {
    id: "am-l1-ch2",
    name: "Same Idea, Different Angle",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "7k/1pr4r/2p2Np1/2np1nP1/5P2/qpN1P3/P1P4R/1K5R w - - 0 31",
    concept:
      "**Arabian mate** shows up again — rook and knight working together to trap the king in the corner.\n\n" +
      "The only problem is that rook on h7. So… remove it. Force the recapture, then finish. This is basically free once you see it.",
    arrows: [
      { orig: "h1", dest: "h7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Rxh7+", text: "Rook takes on h7, check. You’re not hesitating — just removing the defender straight away." },
      { move: "Rxh7", auto: true },
      { move: "Rxh7#", text: "Rook takes on h7 again. Checkmate. Knight shuts the door, rook delivers the finish." },
    ]
  },

  {
    id: "am-l1-ch3",
    name: "Force the King, Then Finish",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "6k1/5ppp/8/p3n3/P3N3/5PP1/2r4P/R4BK1 b - - 2 24",
    concept:
      "**Arabian mate** doesn’t always start with the rook — sometimes the knight does the setup.\n\n" +
      "Here the knight forces the king into the corner, and then the rook comes in to finish. Two-step plan, no rush.",
    arrows: [
      { orig: "e5", dest: "f3", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nxf3+", text: "Knight takes on f3, check. This is all about forcing — the king has one square and you’re sending it there." },
      { move: "Kh1", auto: true },
      { move: "Rxh2#", text: "Rook takes on h2. That’s mate. Knight covers the escape, rook cleans it up." },
    ]
  },

  {
    id: "am-l1-ch4",
    name: "Knight First, Rook Ends It",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "2R1R3/pp3ppk/8/6r1/8/5P1P/P2n1P1K/8 b - - 5 27",
    concept:
      "The rook and knight working together to trap the king.\n\n" +
      "Everything is already in place — you just need to start with a forcing move and let the pattern play out.",
    arrows: [
      { orig: "d2", dest: "f3", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nxf3+", text: "Knight takes on f3, check. Simple and forcing — the king has to step into the corner." },
      { move: "Kh1", auto: true },
      { move: "Rg1#", text: "Rook to g1. Checkmate. Knight seals the squares, rook finishes the job." },
    ]
  }
];