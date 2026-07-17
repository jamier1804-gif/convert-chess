import type { Drill } from '$lib/types';

export const arabianMateL4Drills: Drill[] = [
  {
    id: "am-l4-ch1",
    name: "Sacrifice to Clear the Path",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "1r4k1/5Rpp/b3p3/p3N2N/8/1rn5/1P3PPP/KR6 b - - 2 29",
    concept:
      "Sometimes you don’t attack the king directly — you remove what’s in the way.\n\n" +
      "One clean sacrifice clears the path, and then the mate is immediate. Don’t hesitate when it’s this forcing.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Ra3+", text: "Rook to a3, check. This is the key idea — you’re forcing the pawn to capture and clearing the path in one go." },
      { move: "bxa3", auto: true },
      { move: "Rxb1#", text: "Rook to b1. That’s mate. No defenders left, king’s trapped — simple finish." },
    ]
  },

  {
    id: "am-l4-ch2",
    name: "Knight Forces, Rook Finishes",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r4rk1/p5pp/2p5/1p1N4/P7/1B4q1/1P1P3R/R1Bb1K2 w - - 0 24",
    concept:
      "In this position it looks like our king is totally cooked - but one knight block and discovered check later the Arabian mate appears to save the day." ,
    arrows: [],
    squares: [],
    steps: [
      { move: "Nf6+", text: "Knight to f6, check. This forces the king into the corner — it has no better option." },
      { move: "Kh8", auto: true },
      { move: "Rxh7#", text: "Rook to h7. Checkmate. Knight covers the escape, rook finishes. Clean." },
    ]
  },

  {
    id: "am-l4-ch3",
    name: "Sacrifice, Then Instant Mate",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "5r1k/1p3p2/1p2nN1p/pP2N3/P5R1/7P/4rPP1/6K1 w - - 6 33",
    concept:
      "This one’s direct. Sacrifice to remove the defender, then deliver mate immediately.\n\n" +
      "No extra moves, no complications — just calculation.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Nxf7+", text: "Knight takes on f7, check. This forces the rook to recapture — there’s no alternative." },
      { move: "Rxf7", auto: true },
      { move: "Rg8#", text: "Rook to g8. That’s mate. King’s stuck in the corner — nothing to do." },
    ]
  },

  {
    id: "am-l4-ch4",
    name: "Push, Trap, Finish",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "4k3/1R6/3p3K/3PpN1n/4Pn2/2N4P/1PP5/6r1 b - - 8 39",
    concept:
      "You don’t rush mate here — you force the king step by step.\n\n" +
      "Rook pushes it up, knight locks it in, then rook finishes. Simple sequence if you stay calm.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Rg6+", text: "Rook to g6, check. You’re pushing the king toward the corner — it’s running out of space fast." },
      { move: "Kh7", auto: true },
      { move: "Nf6+", text: "Knight to f6, check. Now the king is basically trapped — one square left." },
      { move: "Kh8", auto: true },
      { move: "Rg8#", text: "Rook to g8. Checkmate. Knight covers the escape, rook delivers the finish. \n\n" +
      "Click the eye symbol below and go back through the course again with no hints to test your skills!" },
    ]
  }
];