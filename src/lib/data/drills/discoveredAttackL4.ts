import type { Drill } from '$lib/types';

export const discoveredAttackL4Drills: Drill[] = [
  {
    id: "da-l4-ch1",
    name: "The Pawn Breakthrough",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "1k5r/p1r4p/Bp1p1p1p/PQp5/2PqP3/3b3P/1P3RP1/4R1K1 w - - 0 31",
    concept: 
      "One pawn trade sets off a chain reaction. We're cracking open the b-file and using the discovered pressure to force the king into a corner. \n\n" +
      "Once the lines are open, White's heavy hitters are ready to pounce. They're too slow to stop the domino effect.",
    arrows: [
      { orig: "a5", dest: "b6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "axb6", text: "Smash through on b6. We're testing the structural integrity of their defense, and it’s about to fail." },
      { move: "Rg7", auto: true },
      { move: "bxa7+", text: "Push it again with check. The king is forced into the corner, and now the board is wide open for our queen." },
      { move: "Ka8", auto: true },
      { move: "Qc6+", text: "Queen slides in. The king has no squares and no air left. This is free." },
    ]
  },

  {
    id: "da-l4-ch2",
    name: "The Double Check Squeeze",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "r5k1/1b3p2/5Q2/pB1p3p/P5q1/1NP1pPb1/1P6/R4RK1 b - - 0 26",
    concept:
      "Double check is essentially the cheat code of chess. The king *must* move because you can't block two lines at once. \n\n" +
      "We’re going to herd the king exactly where we want him using a series of lethal double checks. This is cooked.",
    arrows: [
      { orig: "g3", dest: "f2", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bf2+", text: "Start the sequence with a double check. The king has exactly one legal square, and he's not going to like it." },
      { move: "Kh2", auto: true },
      { move: "Qg3+", text: "Do it again. Another double check, another forced move. We're herding him like he’s on a leash." },
      { move: "Kh1", auto: true },
      { move: "Qh3#", text: "And that's mate. He ran as far as he could, but it still wasn't enough. GG." },
    ]
  },

  {
    id: "da-l4-ch3",
    name: "The King's Last Stand",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "r4rk1/p1qN3p/2p3p1/3p1n2/8/2PB4/PPQ3Pb/2B1RR1K b - - 1 23",
    concept: 
      "The knight and bishop combo is terrifying when they coordinate like this. We're delivering a double check that forces the king into the open. \n\n" +
      "Once he's exposed, we scoop up the material and deliver the knockout blow. Don't get fancy, just follow the forcing moves.",
    arrows: [
      { orig: "f5", dest: "g3", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Ng3+", text: "Knight to g3. It’s a double check, so the king is legally required to move. He’s already in trouble." },
      { move: "Kxh2", auto: true },
      { move: "Nxf1+", text: "Pick up the rook while delivering yet another check. We're just being efficient at this point." },
      { move: "Kg1", auto: true },
      { move: "Qh2#", text: "Finish the job. They never had a chance once the knight jumped in. This is free." },
    ]
  },

  {
    id: "da-l4-ch4",
    name: "The Royal Squeeze Play",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "r1b2rk1/pppp1ppp/8/8/1KBbP3/3Q2N1/PPq4P/R1B4R b - - 1 15",
    concept:
      "We're flushing the king out into the open using a humble pawn, then closing the net with a crushing double check. \n\n" +
      "By the time the bishop joins the party, the king has no friends left to save him. This is free real estate.",
    arrows: [
      { orig: "a6", dest: "a5", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "a5+", text: "Flush him out. He thinks he's finding safety on a3, but he's actually just walking into a trap." },
      { move: "Ka3", auto: true },
      { move: "Bc5+", text: "The bishop delivers the double check. It's too much for White to handle, and their position is officially cooked." },
      { move: "b4", auto: true },
      { move: "axb4#", text: "Pawn takes for mate. Even the smallest piece gets the glory in this one. GGs." },
    ]
  }
];