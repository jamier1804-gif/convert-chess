import type { Drill } from '$lib/types';

export const arabianMateL3Drills: Drill[] = [
  {
    id: "am-l3-ch1",
    name: "Force the Corner, Then Collapse",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "4r1k1/1p3p2/5P1p/p1P5/P4bPn/6NP/1Q3PRK/8 b - - 0 35",
    concept: "This is a full forcing sequence. You don’t rush mate — you build it.\n\n" +
      "First push the king into the corner, then remove every defender one by one. It’s all forced if you stay precise.",
    arrows: [
      { orig: "h4", dest: "f3", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nf3+", text: "Knight to f3, check. This is step one — force the king into the corner. It has only one square." },
      { move: "Kh1", auto: true },
      { move: "Re1+", text: "Rook to e1, check. Now you’re piling on pressure — something has to block." },
      { move: "Nf1", auto: true },
      { move: "Rxf1+", text: "Rook takes on f1, check. Defender gone, king stuck — this is getting ugly fast." },
      { move: "Rg1", auto: true },
      { move: "Rxg1#", text: "Rook takes on g1. That’s mate. Clean finish once everything was forced." },
    ]
  },

  {
    id: "am-l3-ch2",
    name: "Squeeze, Then Snap",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r2r1bk1/pp3pp1/2n1b3/4pn2/4N3/1N4R1/PPP1B2P/2K3R1 w - - 8 22",
    concept: "You’re squeezing the king step by step.\n\n" +
      "Knight forces it in, rook cuts off space, then you remove the last blocker and it’s over. Let's utilise the pinned pawn to give a brutal check.",
    arrows: [
      { orig: "e4", dest: "f6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nf6+", text: "Knight to f6, check. This forces the king into the corner — exactly where you want it." },
      { move: "Kh8", auto: true },
      { move: "Rh3+", text: "Rook to h3, check. Now you’re tightening the net — no escape squares left." },
      { move: "Nh6", auto: true },
      { move: "Rxh6+", text: "Rook takes on h6, check. You’re removing the last defender — this is the key moment." },
      { move: "gxh6", auto: true },
      { move: "Rg8#", text: "Rook to g8. Checkmate. Knight covers everything — king is completely trapped." },
    ]
  },

  {
    id: "am-l3-ch3",
    name: "Herd, Chase, Finish",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "4Q3/pp6/8/5p2/1nP5/1P1k4/P6r/3KR3 b - - 0 43",
    concept: "This one’s about control. You keep checking until the king runs out of squares.\n\n" +
      "Each move pushes it closer to the corner — and once it’s there, it’s done.",
    arrows: [
      { orig: "h2", dest: "d2", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Rd2+", text: "Rook to d2, check. Start the chase — you’re herding the king step by step." },
      { move: "Kc1", auto: true },
      { move: "Nxa2+", text: "Knight to a2, check. Keep the pressure — the king is getting pushed exactly where you want it." },
      { move: "Kb1", auto: true },
      { move: "Nc3+", text: "Knight to c3, check. Now the king is basically out of squares." },
      { move: "Ka1", auto: true },
      { move: "Ra2#", text: "Rook to a2. That’s mate. Knight locks it down, rook delivers." },
    ]
  },

  {
    id: "am-l3-ch4",
    name: "Force Everything, Then Mate",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "3r2k1/Q4p1p/1p2B1p1/8/3r3n/P5PP/2P1RPRK/8 b - - 0 35",
    concept: "This is pure forcing play.\n\n" +
      "Every move gives check, every move removes a defender. If you follow the sequence, the position just collapses.",
    arrows: [
      { orig: "h4", dest: "f3", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nf3+", text: "Knight to f3, check. Force the king into the corner — no choices." },
      { move: "Kh1", auto: true },
      { move: "Rd1+", text: "Rook to d1, check. Now you’re targeting the rook on e1 — it’s overloaded." },
      { move: "Re1", auto: true },
      { move: "Rxe1+", text: "Rook takes on e1, check. Another defender gone — this is basically over." },
      { move: "Rg1", auto: true },
      { move: "Rxg1#", text: "Rook takes on g1. Checkmate. Everything was forced from the start." },
    ]
  }
];