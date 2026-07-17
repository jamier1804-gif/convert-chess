import type { Drill } from '$lib/types';

export const greekGiftL4Drills: Drill[] = [
  {
    id: "gg-l4-ch1",
    name: "Greek Gift Endgame Execution",
    failMessage: "Bishop takes on h7 with check \u2014 king is forced into the open and the mating net closes.",
    orientation: "white",
    fen: "r5k1/5pbn/2p2q1p/1p2r1p1/pP6/P1NB1Q2/2P3PP/1R3R1K w - - 2 24",
    concept: "",
    arrows: [],
    squares: [],
    steps: [
      { move: "Bxh7+", text: "Bishop takes on h7. Check. The king has nowhere else to go." },
      { move: "Kxh7", auto: true },
      { move: "Qxf6", text: "Queen takes on f6. The bishop has to recapture \u2014 no choice. Now the rook moves in." },
      { move: "Bxf6", auto: true },
      { move: "Rxf6", text: "Rook to f6. The king is pinned, the back rank is collapsing. That's the finish." },
    ]
  },

  {
    id: "gg-l4-ch2",
    name: "The Greek Gift Payoff",
    failMessage: "Bishop takes on h7 with check \u2014 the king is forced to capture and the real attack begins.",
    orientation: "white",
    fen: "r4rk1/1b2bppp/p3pn2/1p2n1B1/3q4/2NB4/PPPQ1RPP/3R2K1 w - - 0 18",
    concept: "",
    arrows: [],
    squares: [],
    steps: [
      { move: "Bxh7+", text: "Bishop takes on h7. Check. The king has to take \u2014 there's no escape." },
      { move: "Nxh7", auto: true },
      { move: "Qxd4", text: "Queen takes the queen on d4. You're up material and Black's king is still exposed. Cooked." },
      { move: "Bxg5", auto: true },
      { move: "Qxe5", text: "Queen takes on e5. That's it \u2014 the king is trapped and you've cleaned up. Game over." },
    ]
  },

  {
    id: "gg-l4-ch3",
    name: "The Quiet Killer",
    failMessage: "Bishop takes on h2 with check \u2014 the king is trapped on h1 and White's knight on g6 becomes your hunting ground.",
    orientation: "black",
    fen: "rn2k2r/ppq2ppp/2pbpnN1/8/3P4/2N1B3/PPP1BPPP/R2Q1RK1 b kq - 0 11",
    concept: "",
    arrows: [],
    squares: [],
    steps: [
      { move: "Bxh2+", text: "Bishop takes on h2. Check. The king has one square \u2014 h1 \u2014 and it's a coffin." },
      { move: "Kh1", auto: true },
      { move: "hxg6", text: "Pawn takes on g6. You're clearing the escape routes and threatening the knight that's supposed to defend." },
      { move: "g3", auto: true },
      { move: "Bxg3+", text: "Bishop takes on g3 with check. The king can't move. The knight can't help. Game over." },
    ]
  },

  {
    id: "gg-l4-ch4",
    name: "The Gift With a Twist",
    failMessage: "Bishop takes on h7 with check \u2014 the king is forced into the open and your pieces are waiting to finish it.",
    orientation: "white",
    fen: "r2q1rk1/1b3ppp/p1n1p3/1pbpP3/5P2/3B1N2/PBP3PP/R2Q1R1K w - - 1 15",
    concept: "",
    arrows: [],
    squares: [],
    steps: [
      { move: "Bxh7+", text: "Bishop takes on h7. Check. The king's pawn shield collapses \u2014 he's got to capture." },
      { move: "Kxh7", auto: true },
      { move: "Ng5+", text: "Knight to g5 with check. Black's queen has to step in and block \u2014 that's exactly what you want." },
      { move: "Qxg5", auto: true },
      { move: "fxg5", text: "Pawn takes on g5. The queen is gone and the king is mated. That's the Greek Gift with a finish." },
    ]
  }
];
