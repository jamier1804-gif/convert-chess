import type { Drill } from '$lib/types';

export const discoveredAttackL2Drills: Drill[] = [
  {
    id: "da-l2-ch1",
    name: "Fork and Checkmate",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "1k2r3/1pp4p/p7/4N3/5P2/4Q1Pn/7q/5K2 w - - 4 40",
    concept:
      "This knight jump is essentially an eviction notice. You check the king and fork the rook at the same time. \n\n" +
      "While the king is busy running for its life, you’re busy setting up a mating net. Black loses the exchange, but honestly, that’s the least of their problems. **They can't do anything about it**.",
    arrows: [
      { orig: "e5", dest: "d7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nd7+", text: "Knight to d7. It’s a check, a fork, and the beginning of the end. Black is about to have a very bad time." },
      { move: "Ka8", auto: true },
      { move: "Qxe8+", text: "Queen takes the rook with check. We're just herding the king into a corner now. **Don't get fancy**." },
      { move: "Ka7", auto: true },
      { move: "Qb8#", text: "And that’s mate. Quick, clean, and entirely their fault." },
    ]
  },

  {
    id: "da-l2-ch2",
    name: "The Knight Fork Demolition",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r1b2rk1/pp2bppp/3p1n2/3q4/4N3/3B1N1P/PPP3P1/1R1QK2R w K - 1 16",
    concept:
      "Discovered attacks are great, but discovered attacks that also come with a fork? That’s just being mean. \n\n" +
      "The knight moves to check the king, and suddenly the bishop on e7 realizes it has nowhere to hide. **This is cooked**.",
    arrows: [
      { orig: "e4", dest: "f6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nxf6+", text: "Nxf6. You’re hitting the king and the bishop at the same time. Efficiency is key." },
      { move: "Bxf6", auto: true },
      { move: "Bxh7+", text: "Pick up the pawn with check. The king has to bail, and now their queen is looking very lonely." },
      { move: "Kxh7", auto: true },
      { move: "Qxd5", text: "Snatch the queen. The discovery did the work, and the knight did the heavy lifting. **This is free**." },
    ]
  },

  {
    id: "da-l2-ch3",
    name: "The Clearance Sacrifice",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "2r1kb1r/p1q1pppp/1p1p4/1P6/2n5/P1N5/1BP2PPP/R1Q1K1NR b KQk - 12 19",
    concept:
      "Your knight is basically playing a game of 'distract and delete.' It jumps in, removes the queen's only bodyguard, and attacks the queen directly. \n\n" +
      "White has to take it, but that just opens the door for your own queen to finish the job. **Don't get fancy**, just take the material.",
    arrows: [
      { orig: "c4", dest: "b2", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nxb2", text: "Knight takes on b2. You’re deleting the defender and threatening the queen. They have no choice but to engage." },
      { move: "Qxb2", auto: true },
      { move: "Qxc3+", text: "Queen takes back. That’s forced. Now you slide your queen in for the real punch." },
      { move: "Qxc3", auto: true },
      { move: "Rxc3", text: "Recapture with the rook. You just traded a knight for a queen and a whole lot of dignity. GGs." },
    ]
  },

  {
    id: "da-l2-ch4",
    name: "The Quiet Fork",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "6k1/p4r1p/2Q1Nqp1/2B5/8/1P2P1P1/P2r1n1P/2R2RK1 b - - 0 29",
    concept:
      "Double attacks are the chess equivalent of a 'two-for-one' deal. Your knight checks the king, but its real job was just to get out of the way so your queen could see the f1 square. \n\n" +
      "Once the king moves, the whole position is **cooked**.",
    arrows: [
      { orig: "f2", dest: "h3", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nh3+", text: "Knight to h3. It’s check, but more importantly, it clears the lane for your queen. The king is cornered." },
      { move: "Kh1", auto: true },
      { move: "Qxf1+", text: "Queen takes f1. Forced recapture incoming." },
      { move: "Rxf1", auto: true },
      { move: "Rxf1#", text: "And the rook finishes it. A classic back-rank delivery. **They’re too slow** to stop this." },
    ]
  },

  {
    id: "da-l2-ch5",
    name: "The Fork That Forks",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "r2qr1k1/p1p1b1p1/1pN2p1p/7P/3PQ1P1/4P3/PP3P2/R3K1R1 b Q - 1 19",
    concept:
      "Your bishop is about to pull a disappearing act. By stepping to b4 with check, it forces the king to move and reveals your rook’s direct line to White’s queen. \n\n" +
      "It’s simple, it’s brutal, and **this is free**.",
    arrows: [
      { orig: "c8", dest: "b4", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bb4+", text: "Bishop to b4. Check. The king has to shuffle over, and now your rook is staring a hole through their queen." },
      { move: "Ke2", auto: true },
      { move: "Rxe4", text: "Rook takes queen. They can take back, but the damage is already done. **They can't do anything about it**." },
      { move: "Nxd8", auto: true },
      { move: "Rxd8", text: "Recapture on d8. The dust has settled, you've got the material, and they've got a headache." },
    ]
  }
];