import type { Drill } from '$lib/types';

export const pinsL2Drills: Drill[] = [
  {
    id: "pn-l2-ch1",
    name: "The Relative Pin Squeeze",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "2kr2nr/pppq1p1p/2np4/8/3PPb1P/1QP2P2/PP1NK3/R4B1R w - - 1 14",
    concept: 
      "Relative pins are pure psychological warfare. Legally, they *can* move the piece, but doing so means they lose their queen—and most people aren't ready for that kind of heartbreak. \n\n" +
      "The piece is essentially paralyzed while you decide how to cash in. This is cooked.",
    arrows: [
      { orig: "f1", dest: "h3", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bh3", text: "Bishop to h3. Now their bishop is glued to the queen. If it moves, the game is basically over. They can't do anything about it." },
      { move: "f5", auto: true },
      { move: "Bxf5", text: "Take the pawn. They’re trying to block, but the pin is still there. Don't let up." },
      { move: "Qxf5", auto: true },
      { move: "exf5", text: "And we take the queen. You turned a simple diagonal pressure into a massive material win. This is free." },
    ]
  },

  {
    id: "pn-l2-ch2",
    name: "The Relative Pin Trap",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "1r2k2r/1p3pp1/1q2Pb1p/p7/P2P2PP/1B2Q3/1P6/R4RK1 b k - 0 27",
    concept: 
      "In a relative pin, you’re putting your opponent in a spot where every choice they make is wrong. \n\n" +
      "The bishop on d4 is technically free to move, but the queen hiding behind it is the real prize. Time to squeeze the life out of the position.",
    arrows: [
      { orig: "f6", dest: "d4", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bxd4", text: "Bishop takes on d4. This is free because moving the queen away just leaves the bishop hanging for nothing anyway." },
      { move: "exf7+", auto: true },
      { move: "Kf8", text: "King to f8. We have to deal with the check first, but White's queen is still in a nightmare scenario." },
      { move: "Qxd4", auto: true },
      { move: "Qxd4+", text: "Take the queen back with check. The pin completely collapsed their center and now they’re just too slow to recover." },
    ]
  },

  {
    id: "pn-l2-ch3",
    name: "The Relative Pin Squeeze",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "2R2bk1/1p3r1p/p5p1/3pq3/8/1PQ1PP2/P3BP2/4K3 b - - 9 40",
    concept: 
      "White's rook is currently the only thing holding their position together. We're going to force a trade that leaves them paralyzed. \n\n" +
      "Don't get fancy. Simplify the board and then use a pin to finish them off. They're too slow to stop this sequence.",
    arrows: [
      { orig: "e5", dest: "c3", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qxc3+", text: "Queen takes with check. This forces the trade. They have to recapture with the rook, which is exactly where we want it." },
      { move: "Rxc3", auto: true },
      { move: "Bb4", text: "Bishop to b4. Now the rook is pinned to the king. It can't move, and it's about to be deleted. This is free." },
      { move: "Kf1", auto: true },
      { move: "Bxc3", text: "Take the rook. The pin paid off. The game is officially cooked." },
    ]
  },

  {
    id: "pn-l2-ch4",
    name: "Pile on the Pinned",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r6r/ppk3pp/2pb4/4P3/8/6PQ/PP3PKP/R1Bq4 w - - 0 25",
    concept: 
      "When a piece is pinned, it becomes a target. Here, the queen is stuck trying to defend the back rank, so we’re just going to keep poking it until something breaks. \n\n" +
      "Use the pawn to force the issue. They can't do anything about it.",
    arrows: [
      { orig: "e5", dest: "d6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "exd6+", text: "Pawn takes with check. The queen is forced to take it back because she’s glued to the defense of that d8 rook." },
      { move: "Qxd6", auto: true },
      { move: "Bf4", text: "Bring in the bishop. When a piece is pinned, you just pile on the attackers. The queen has nowhere to run." },
      { move: "Qxf4", auto: true },
      { move: "gxf4", text: "Take back with the pawn. Game over. The pinned piece couldn't handle the heat. This is free." },
    ]
  }
];