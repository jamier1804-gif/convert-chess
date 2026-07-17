import type { Drill } from '$lib/types';

export const greekGiftL1Drills: Drill[] = [
  {
    id: "gg-l1-ch1",
    name: "The Back Rank Ambush",
    failMessage: "Bishop takes on h2 with check \u2014 the king is forced to capture and walks into a back rank massacre.",
    orientation: "black",
    fen: "2kr3r/pppqn1pp/2nbp3/8/1PP5/P3PN2/5PPP/RNBQ1RK1 b - - 0 11",
    concept:
      "**The Greek Gift** usually targets h7, but here you're flipping the script \u2014 bishop sacrifice on h2 rips open the king's escape squares on the back rank.\n\n" +
      "King captures. Queen swoops in. Rooks finish it. Same pattern, opposite side of the board.",
    arrows: [
      { orig: "c6", dest: "h2", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bxh2+", text: "Bishop takes on h2 with check. The king is trapped \u2014 it has to take." },
      { move: "Kxh2", auto: true },
      { move: "Qxd1", text: "Queen takes the rook on d1. You're trading material but the back rank is collapsing." },
      { move: "Rxd1", auto: true },
      { move: "Rxd1", text: "Rook to d1. Checkmate is next move. Game over." },
    ]
  },

  {
    id: "gg-l1-ch2",
    name: "Greek Gift in the Fire",
    failMessage: "Bishop takes on h7 with check \u2014 the king is forced out and your attack crashes through.",
    orientation: "white",
    fen: "r1bqrbk1/1pp2ppp/8/p1P5/8/2pBP1Q1/PP3PPP/2KR3R w - - 0 16",
    concept:
      "**The Greek Gift** is a bishop sacrifice on h7 that rips open the king's pawn shield \u2014 the king is dragged out where your pieces are waiting.\n\n" +
      "Knight jumps in with check. Queen joins the hunt. But here's the twist \u2014 Black's throwing counterplay at you. Stay focused. The attack is faster.",
    arrows: [
      { orig: "d3", dest: "h7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bxh7+", text: "Bishop takes on h7. Check. The pawn shield crumbles \u2014 king has to move." },
      { move: "Kxh7", auto: true },
      { move: "Rxd8", text: "Rook takes on d8. The back rank is yours \u2014 Black's rook is gone. Counterplay's too slow." },
      { move: "cxb2+", auto: true },
      { move: "Kxb2", text: "King to b2. That pawn check doesn't matter \u2014 your attack is already winning. Just like that." },
    ]
  },

  {
    id: "gg-l1-ch3",
    name: "Greek Gift Breakthrough",
    failMessage: "Bishop takes on h7 with check \u2014 the pawn shield cracks and the king is forced into the open.",
    orientation: "white",
    fen: "5rk1/pp3ppp/3p4/8/1P3P2/1R1BqQKP/2P3P1/4r3 w - - 5 29",
    concept:
      "**The Greek Gift** is a bishop sacrifice on h7 that rips open the king's pawn shield \u2014 the king is dragged out where your pieces are waiting.\n\n" +
      "You follow up with a rook on the third rank, clearing the decks for your queen to finish the job. Cooked.",
    arrows: [
      { orig: "d3", dest: "h7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bxh7+", text: "Bishop takes on h7. Check. The pawn shield is gone \u2014 king has to capture." },
      { move: "Kxh7", auto: true },
      { move: "Rxe3", text: "Rook takes on e3. Just like that \u2014 you're clearing the back rank and removing Black's last defender." },
      { move: "Rxe3", auto: true },
      { move: "Qxe3", text: "Queen takes on e3. Mate is coming. That's the Greek Gift." },
    ]
  },

  {
    id: "gg-l1-ch4",
    name: "Greek Gift with a Twist",
    failMessage: "Bishop takes on h7 with check \u2014 the king is forced to capture, and your attack is rolling.",
    orientation: "white",
    fen: "rnb2rk1/pp3ppp/2pb4/4q3/4B3/8/PPPP1PPP/R1BQR1K1 w - - 2 12",
    concept:
      "**The Greek Gift** is a bishop sacrifice on h7 that rips open the king's pawn shield \u2014 but this time there's a wrinkle. The king takes your bishop, you don't have a knight jump. Instead, you've got a rook that punches through and forces Black's pieces to make bad choices.\n\n" +
      "One sacrifice. One forcing sequence. The queen finishes it.",
    arrows: [
      { orig: "e4", dest: "h7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bxh7+", text: "Bishop takes on h7. Check. The pawn shield cracks \u2014 king has to take." },
      { move: "Kxh7", auto: true },
      { move: "Rxe5", text: "Rook smashes through on e5. That queen on e5 is pinned \u2014 Black has to recapture and it's going to hurt." },
      { move: "Bxe5", auto: true },
      { move: "Qh5+", text: "Queen to h5 with check. The king retreats to g8 \u2014 nowhere left to run." },
      { move: "Kg8", auto: true },
      { move: "Qxe5", text: "Queen takes on e5. Cooked. The attack won, the material advantage won \u2014 game over." },
    ]
  },

  {
    id: "gg-l1-ch5",
    name: "The Sacrificial Breakthrough",
    failMessage: "Bishop takes on h2 with check \u2014 the king is forced to capture, and the rook gets loose on the sixth rank.",
    orientation: "black",
    fen: "5B2/2p1p2p/r2bR3/p2B1kp1/8/5P2/5P1P/6K1 b - - 3 33",
    concept:
      "**The Greek Gift** isn't always about the queen delivering mate \u2014 sometimes it's about clearing the king's escape squares so your pieces can pour through.\n\n" +
      "Bishop sacrifices on h2. King takes. Rook invades the sixth rank. The exposed king has nowhere to hide.",
    arrows: [
      { orig: "d6", dest: "h2", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bxh2+", text: "Bishop takes on h2 with check. The king is forced to recapture \u2014 that's the whole point." },
      { move: "Kxh2", auto: true },
      { move: "Rxe6", text: "Rook to the sixth rank. The king's in the open and your pieces are flooding in." },
      { move: "Bxe6+", auto: true },
      { move: "Kxe6", text: "Take the bishop. King is cooked. That's how the Greek Gift wins." },
    ]
  }
];
