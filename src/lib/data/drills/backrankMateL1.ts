import type { Drill } from '$lib/types';

export const backrankMateL1Drills: Drill[] = [
  {
    id: "br-l1-ch4",
    name: "Force the Block, Then Finish",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "3r4/p1k3q1/1p2p2p/2p1n1p1/2P1N3/P3R1Q1/1P3PPP/6K1 b - - 2 29",
    concept:
      "**Back rank mate** is all about a trapped king and a heavy piece ready to invade.\n\n" +
      "Here, the king has zero escape squares. One clean check forces everything — don’t overthink it.",
    arrows: [
      { orig: "d8", dest: "d1", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Rd1+", text: "Rook to d1 with check. This forces a block — they literally can’t do anything else." },
      { move: "Re1", auto: true },
      { move: "Rxe1#", text: "Rook takes on e1. That’s mate. Back rank collapse." },
    ]
  },

  {
    id: "br-l1-ch5",
    name: "One Check, It Falls Apart",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "Q4bk1/5ppp/2p2n2/p1Pp4/8/1r2PN2/5PPP/B5K1 b - - 0 26",
    concept:
      "Same again, everything is already in place — you just need to deliver the check and let the position collapse on its own.",
    arrows: [
      { orig: "b3", dest: "b1", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Rb1+", text: "Rook to b1 with check. The king is boxed in, so they’re forced to block." },
      { move: "Ne1", auto: true },
      { move: "Rxe1#", text: "Rook takes on e1. That’s mate. The block didn’t help — it just delayed the inevitable." },
    ]
  },
  {
    id: "br-l1-ch1",
    name: "Clear the File, Instant Mate",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "1Q2q1k1/1pp1rppp/p2p4/8/8/2P5/PP1n1PPP/4R1K1 w - - 2 23",
    concept:
    "Whenever the king is stuck behind its own pawns on the backrank, always check if the backrank mate is possible.\n\n" +
      "No escape squares, no help coming. You just need to clear the e-file. After that, yeah… this just wins.",
    arrows: [
      { orig: "b8", dest: "e8", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qxe8+", text: "Queen takes on e8 with check. This is forcing — the rook has no choice but to take back." },
      { move: "Rxe8", auto: true },
      { move: "Rxe8#", text: "Rook takes on e8. Clean back rank mate. King’s stuck, nothing to do." },
    ]
  },

  {
    id: "br-l1-ch2",
    name: "Open It Up, Then Mate",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "q4r1k/1p3Qpp/1n6/3P2pP/2PP2P1/1P6/2K5/5R2 w - - 0 30",
    concept:
      "Right now the path isn’t clear — so you fix that first. Sometimes you’ve just got to throw in a sacrifice and open the door yourself.",
    arrows: [
      { orig: "f7", dest: "f8", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qxf8+", text: "Queen takes on f8 with check. Forced move — they have to recapture." },
      { move: "Qxf8", auto: true },
      { move: "Rxf8#", text: "Rook to f8. That’s mate. Back rank is wide open and the king is completely stuck." },
    ]
  },

  {
    id: "br-l1-ch3",
    name: "Drag the King In",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "r4rk1/5qpp/p1p1p3/3pB3/6Q1/4R3/PPP2PPP/R5K1 b - - 5 18",
    concept:
      "**Back rank mate** doesn’t always happen instantly — sometimes you have to force it.\n\n" +
      "White’s king is already cramped. Your job is simple: check the king, and force it into the corner. Once its there you are ready to strike.",
    arrows: [
      { orig: "f7", dest: "f2", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qxf2+", text: "Queen takes on f2 with check. The king has one move. No choices here." },
      { move: "Kh1", auto: true },
      { move: "Qf1+", text: "Sacrifice the Queen on f1, white's only option is to take back and you can see your rook ready to deliver the final blow" },
      { move: "Rxf1", auto: true },
      { move: "Rxf1#", text: "Rook takes on f1. Back rank mate. The king never escaped — it was doomed the whole time." },
    ]
  },

  
];