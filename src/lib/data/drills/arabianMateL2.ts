import type { Drill } from '$lib/types';

export const arabianMateL2Drills: Drill[] = [
  {
    id: "am-l2-ch1",
    name: "Clear the Corner, Then Crush",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "r5k1/5pp1/r1p2p1p/q7/1B1P3P/1PnQ1PP1/P1R4R/K7 b - - 0 33",
    concept: "This is basically a demolition job. The king is stuck on the back rank — you just need to rip away the defenders.\n\n" +
      "Sacrifice, recapture, repeat. Once the pieces disappear, the mate just shows up.",
    arrows: [
      { orig: "a5", dest: "a2", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qxa2+", text: "Queen takes on a2, check. You’re forcing the rook to take — no choice, no tricks." },
      { move: "Rxa2", auto: true },
      { move: "Rxa2+", text: "Rook takes on a2, check. Same idea — keep forcing, keep removing defenders." },
      { move: "Rxa2", auto: true },
      { move: "Rxa2#", text: "Rook takes on a2 again. That’s mate. King’s stuck in the corner with zero squares." },
    ]
  },

  {
    id: "am-l2-ch2",
    name: "Force, Remove, Repeat",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "3r2k1/Q4p1p/1p2B1p1/8/3r3n/P5PP/2P1RPRK/8 b - - 0 35",
    concept: "Same story, just longer. Force the king into the corner, then start removing everything protecting it.\n\n" +
      "One forcing move at a time — don’t rush it, it’s completely winning.",
    arrows: [
      { orig: "h4", dest: "f3", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nf3+", text: "Knight to f3, check. This is step one — force the king into the corner where it gets stuck." },
      { move: "Kh1", auto: true },
      { move: "Rd1+", text: "Rook to d1, check. Now you’re targeting the defender on e1 — it’s not surviving this." },
      { move: "Re1", auto: true },
      { move: "Rxe1+", text: "Rook takes on e1, check. Another defender gone. The position is starting to fall apart." },
      { move: "Rg1", auto: true },
      { move: "Rxg1#", text: "Rook takes on g1. That’s mate. Knight covers the escape, rook finishes it." },
    ]
  },

  {
    id: "am-l2-ch3",
    name: "Push, Cut Off, Finish",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "8/2r2prk/1q2p1p1/p2pP1PN/3P1R2/7P/PPp4K/8 w - - 0 33",
    concept: "Classic Arabian flow: knight forces the king, rook cuts it off, then the final blow.\n\n" +
      "Each move has a job — don’t skip steps.",
    arrows: [
     
    ],
    squares: [],
    steps: [
      { move: "Nf6+", text: "Knight to f6, check. You’re forcing the king into the corner — it has nowhere else to go." },
      { move: "Kh8", auto: true },
      { move: "Rh4+", text: "Rook to h4, check. This cuts off the escape — the king is getting boxed in fast." },
      { move: "Rh7", auto: true },
      { move: "Rxh7#", text: "Rook takes on h7. Checkmate. Knight seals the escape, rook finishes the job." },
    ]
  },

  {
    id: "am-l2-ch4",
    name: "Herd the King, Then Mate",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "8/8/k1p5/2PpN3/p7/P1q5/1R6/6K1 w - - 0 66",
    concept: "This one’s all about control. Use the rook to push the king where you want, then let the knight take over.\n\n" +
      "Once the king hits the corner, it’s over.",
    arrows: [
      { orig: "b2", dest: "b6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Rb6+", text: "Rook to b6, check. You’re herding the king up the board — it’s getting pushed into a bad corner." },
      { move: "Ka7", auto: true },
      { move: "Nxc6+", text: "Knight takes on c6, check. Now the king is completely boxed in." },
      { move: "Ka8", auto: true },
      { move: "Rb8#", text: "Rook to b8. That’s mate. Knight covers the escape squares — king’s done." },
    ]
  }
];