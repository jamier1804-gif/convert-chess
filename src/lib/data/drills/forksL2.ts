import type { Drill } from '$lib/types';

export const forksL2Drills: Drill[] = [
  {
    id: "fk-l2-ch1",
    name: "The Pawn Fork Trap",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r6r/2kb1ppp/2pb1q1n/Pp6/4P3/2NB4/1PP1QPPP/R3R1K1 w - - 4 16",
    concept: 
      "Even the smallest piece on the board can be a bully. \n\n" +
      "You’re pushing that pawn to e5 and suddenly the bishop and queen are both having a mid-life crisis. They have to pick who survives, and spoilers: it’s not going to be both of them.",
    arrows: [
      { orig: "e4", dest: "e5", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "e5", text: "Shove the pawn to e5. The queen and bishop are now forked and they can’t do anything about it." },
      { move: "Bxe5", auto: true },
      { move: "Qxe5+", text: "This is free. Take the piece with check—don’t get fancy, just win the material." },
      { move: "Qxe5", auto: true },
      { move: "Rxe5", text: "Finish the trade. You’ve successfully bullied a queen with a pawn. Life is good." },
    ]
  },

  {
    id: "fk-l2-ch2",
    name: "Pawn Fork Breakthrough",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "2r2k1r/pp4p1/3q1nQ1/4p1Pp/3p3P/2P5/PP6/R1K2R2 w - - 0 26",
    concept: 
      "Pawns are the sneakiest pieces in the game because people always forget they can fork too. \n\n" +
      "You’re going to step forward and suddenly their high-value pieces are in a panic. It’s a quiet move, but Black is basically cooked after this.",
    arrows: [
      { orig: "g5", dest: "f6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "gxf6", text: "Just take the pawn. It’s a discovered fork on the queen and rook. They’re too slow to respond to both." },
      { move: "gxf6", auto: true },
      { move: "Rxf6+", text: "Rook takes with check. The queen is still hanging and their king is completely exposed." },
      { move: "Qxf6", auto: true },
      { move: "Qxf6+", text: "Take the queen. The pawn started this mess and the queen finished it. Clean work." },
    ]
  },

  {
    id: "fk-l2-ch3",
    name: "Pawn Fork Double Check",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "8/8/1p1rp3/p1p1k1pp/N1P1P3/1P2KPP1/P6P/8 w - - 3 34",
    concept: 
      "This is essentially just bullying the king with your pawns. \n\n" +
      "By chaining these pushes together with check, you’re forcing the king to move exactly where you want him. Once he’s in position, the final fork is just free material.",
    arrows: [
      { orig: "f3", dest: "f4", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "f4+", text: "Push f4 with check. You're telling the king he’s not allowed to stand there anymore." },
      { move: "Kf6", auto: true },
      { move: "e5+", text: "Another one. This forks the king and the rook. They literally can't do anything about it." },
      { move: "Ke7", auto: true },
      { move: "exd6+", text: "Take the rook. That’s how you squeeze an endgame for every bit of value it has." },
    ]
  },

  {
    id: "fk-l2-ch4",
    name: "The Exchange Sequence",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "2r1k2r/1b1p1p1p/3q1bp1/p2Pp3/2P1QP2/1P1B4/P5PP/2R1R2K w k - 2 21",
    concept: 
      " 3 attackers, 2 defenders. You know what to do." ,
      
    arrows: [
      { orig: "f4", dest: "e5", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "fxe5", text: "Take on e5. We’re forcing a sequence of trades that ends with their king being extremely uncomfortable." },
      { move: "Bxe5", auto: true },
      { move: "Qxe5+", text: "Take the bishop with check. They’re forced to take, which is exactly what we planned." },
      { move: "Qxe5", auto: true },
      { move: "Rxe5+", text: "Recapture with the rook. You’ve liquidated the position and now you’re just up material. Easy win." },
    ]
  }
];