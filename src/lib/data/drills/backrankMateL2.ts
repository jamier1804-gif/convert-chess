import type { Drill } from '$lib/types';

export const backrankMateL2Drills: Drill[] = [
  {
    id: "br-l2-ch1",
    name: "Force It, Then Break It",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "3q2k1/1p4pp/p1b5/2p5/4p3/2P1P3/PP1r1QPP/5RK1 w - - 0 23",
    concept: "You already know the pattern. Now it’s about setup. Force the king into position, then remove the defender — and suddenly the back rank just collapses.",
    arrows: [
      { orig: "f2", dest: "f7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qf7+", text: "Queen to f7, check. Only move is Kh8 — you’re basically placing the king exactly where you want it." },
      { move: "Kh8", auto: true },
      { move: "Qf8+", text: "Queen to f8, another check. Now their queen has to take — and yeah, that’s the point." },
      { move: "Qxf8", auto: true },
      { move: "Rxf8#", text: "Rook takes on f8. Back rank mate. Clean and simple." },
    ]
  },

  {
    id: "br-l2-ch2",
    name: "Kick the Defender Out",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "1R3bk1/7p/2Qp1rp1/2p5/P1P1p3/8/q4PPP/1R4K1 b - - 3 35",
    concept: "Back rank mate is there — but something’s in the way. So you remove it. Force the king to move, then make the defender step onto a bad square. After that, it’s basically free.",
    arrows: [
      { orig: "a2", dest: "f2", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qxf2+", text: "Queen takes on f2, check. King has to move — no shortcuts here." },
      { move: "Kh1", auto: true },
      { move: "Qf1+", text: "Queen to f1, another check. The rook has to take — and now it’s overworked and doomed." },
      { move: "Rxf1", auto: true },
      { move: "Rxf1#", text: "Rook takes on f1. Back rank mate. The defense just fell apart." },
    ]
  },

  {
    id: "br-l2-ch3",
    name: "Set the Trap, Then Snap It",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "4r1k1/1pp3pp/2b5/p7/8/1P4P1/P1P1qQ1P/5RK1 w - - 0 32",
    concept: "Black thinks we will just autopilot into trading queens but they forgot about the back rank mate. First force the king into the corner.",
    arrows: [
      { orig: "f2", dest: "f7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qf7+", text: "Queen to f7, check. King has one move — straight into the corner." },
      { move: "Kh8", auto: true },
      { move: "Qf8+", text: "Queen to f8, check again. The rook has to take — and that’s exactly what you wanted." },
      { move: "Rxf8", auto: true },
      { move: "Rxf8#", text: "Rook takes on f8. Back rank mate. They walked right into it." },
    ]
  },

  {
    id: "br-l2-ch4",
    name: "Force, Block, Remove",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "3r2k1/6pp/p5r1/1p2p3/4P1Pb/1P1q1Q1P/P7/R4R1K w - - 0 28",
    concept: "This is the full sequence: force the king, force a block, then remove the blocker. Once you see it, it’s the same pattern every time.",
    arrows: [
      { orig: "f3", dest: "f7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qf7+", text: "Queen to f7, check. King goes to h8 — it has no choice." },
      { move: "Kh8", auto: true },
      { move: "Qf8+", text: "Queen to f8, check again. The rook has to step in — and now it’s just in the way." },
      { move: "Rxf8", auto: true },
      { move: "Rxf8#", text: "Rook takes on f8. That’s mate. Textbook finish." },
    ]
  },

  {
    id: "br-l2-ch5",
    name: "One Defender Too Many",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "2r3k1/pp4pp/4p3/3pP3/2q3rP/2PR4/2PK1Q2/5R2 w - - 2 25",
    concept: "The king is trapped and we would have mate on f8 if it wasnt for the rook. Lucky we know the backrank trick. Force the king, force a block, then remove the blocker. ",
    arrows: [
      { orig: "f2", dest: "f7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qf7+", text: "Queen to f7, check. King has one move — into the corner where it’s stuck." },
      { move: "Kh8", auto: true },
      { move: "Qf8+", text: "Queen to f8, check again. The rook has to take — it’s the only way to survive for one more move." },
      { move: "Rxf8", auto: true },
      { move: "Rxf8#", text: "Rook takes on f8. Back rank mate. The defender couldn’t hold it together." },
    ]
  }
];