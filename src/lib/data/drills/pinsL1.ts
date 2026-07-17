import type { Drill } from '$lib/types';

export const pinsL1Drills: Drill[] = [
  {
    id: "pn-l1-ch1",
    name: "Knight Fork Through the Pin",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r7/pp1qn1kp/3pb1p1/2p1p1Q1/2P5/3P1pNP/PP3P2/R4RK1 w - - 2 18",
    concept:
      "Black’s bishop on e6 is basically a statue right now because it's pinned to the king. It’s physically not allowed to move. \n\n" +
      "Since that bishop is busy doing nothing, you’re free to hop your knight around and cause problems. They can’t do anything about it.",
    arrows: [
      { orig: "g3", dest: "h5", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nh5+", text: "Knight to h5 with check. The king has to move, but that bishop on e6 is still just spectating." },
      { move: "Kg8", auto: true },
      { move: "Nf6+", text: "Another check. Black’s position is falling apart, and that pinned bishop is still frozen. This is cooked." },
      { move: "Kf7", auto: true },
      { move: "Nxd7", text: "Finally, just take the queen. The pin held the whole time and now you're up massive material. Easy." },
    ]
  },

  {
    id: "pn-l1-ch2",
    name: "The Fork That Wins",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "8/R4pkp/6p1/3n2P1/3N4/p4K1P/1r3P2/8 w - - 0 34",
    concept:
      "A pinned piece is essentially a sitting duck. It’s stuck to the king, which means it can’t actually defend anything else. \n\n" +
      "We’re going to use that to lock them onto the back rank. Don't get fancy, just follow the logic.",
    arrows: [
      { orig: "d4", dest: "e6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Ne6+", text: "Knight to e6. It’s a check, and the king is already running out of places to hide." },
      { move: "Kh8", auto: true },
      { move: "Ra8+", text: "Rook to a8. This pins their rook to the king—if it moves, the game ends. This is free." },
      { move: "Rb8", auto: true },
      { move: "Rxb8#", text: "Take the rook. That’s mate. The pin turned their defender into a target." },
    ]
  },

  {
    id: "pn-l1-ch3",
    name: "Pinned and Punished",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "Q7/pppkR2p/8/3b4/6q1/2P5/PP3PPP/RN4K1 b - - 0 17",
    concept:
      "When a piece is in an absolute pin, it’s not a piece anymore—it’s just a decorative obstacle. \n\n" +
      "That rook on e7 is pinned to the white king. It can’t move, which means you can just take it. No escape.",
    arrows: [
      { orig: "d5", dest: "e7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Kxe7", text: "Just take the rook with the king. It's pinned, so it can't even fight back. This is free." },
      { move: "f3", auto: true },
      { move: "Bxf3", text: "Bishop takes. The pin on the long diagonal is still doing the heavy lifting here." },
      { move: "Kf2", auto: true },
      { move: "Qxg2+", text: "Queen takes with check. The king is in full panic mode now." },
      { move: "Ke3", auto: true },
      { move: "Qe2+", text: "Check again. The pin at the start set the whole collapse in motion. GG." },
    ]
  },

  {
    id: "pn-l1-ch4",
    name: "King Exposed, Game Over",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "3r1rk1/3Q1pbp/1p4p1/p2B4/8/2q4P/P4PP1/1R1R2K1 w - - 2 23",
    concept:
      "Black’s rook on d8 is glued to the king. Since it’s pinned, it can’t actually move to defend anything else. \n\n" +
      "Watch how fast this falls apart once we ignore the 'defended' rook and just take it. They’re too slow.",
    arrows: [
      { orig: "d5", dest: "f7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bxf7+", text: "Bishop takes with check. The king is forced to move, and suddenly that rook is looking very lonely." },
      { move: "Kh8", auto: true },
      { move: "Qxd8", text: "Take the rook. It was pinned, so it couldn't actually protect itself. This is cooked." },
      { move: "Rxd8", auto: true },
      { move: "Rxd8+", text: "Recapture with check. You've won the exchange and the king is basically a spectator now." },
    ]
  },

  {
    id: "pn-l1-ch5",
    name: "Pinned and Punished",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "1B1k4/p4ppp/2p3q1/2P5/8/7Q/PP3PPP/4n1K1 b - - 0 23",
    concept:
      "A pinned piece isn’t a defender—it’s a hostage. \n\n" +
      "We’re going to force their queen into a pin. Once she’s stuck to the king, she can’t do anything about the coming mate. It’s brutal.",
    arrows: [
      { orig: "e1", dest: "f3", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nf3+", text: "Knight to f3. This forces the queen to block, putting herself right into a pin." },
      { move: "Qxf3", auto: true },
      { move: "Qb1+", text: "Queen check. Since their queen is pinned to the king, she’s completely paralyzed. This is free." },
      { move: "Qd1+", auto: true },
      { move: "Qxd1#", text: "Take the queen for mate. The pin made the most powerful piece on the board totally useless." },
    ]
  }
];