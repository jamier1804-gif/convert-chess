import type { Drill } from '$lib/types';

export const forksL4Drills: Drill[] = [
  {
    id: "fk-l4-ch1",
    name: "Decoy and Discovery",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "2r5/1p4pp/p3p1k1/n1N5/P7/4P3/1P1K2PP/2R5 b - - 8 26",
    concept:
      "Sometimes you have to give something up just to make the geometry work. You’re trading a rook to bait their other rook onto a square where your knight can ruin their whole day. \n\n" +
      "It’s a forced sequence—they take the bait, you land the fork, and then this is free.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Rxc5", text: "Smash the knight. You’re basically forcing them to trade rooks so your knight can get into position." },
      { move: "Rxc5", auto: true },
      { move: "Nb3+", text: "Knight to b3 with check. This is the fork that makes the whole trade worth it. The king has to move, and the rook is cooked." },
      { move: "Kc3", auto: true },
      { move: "Nxc5", text: "Take the rook. You’re up a full piece now and they can’t do anything about it." },
    ]
  },

  {
    id: "fk-l4-ch2",
    name: "Sacrifice and Skewer",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "8/7n/p5Rp/3R4/4p2k/4q2P/PP4P1/6K1 w - - 1 41",
    concept:
      "This one is actually kind of mean. You're pretending to be scared by hiding your king, but you're really just waiting for them to get overconfident and check you. \n\n" +
      "Once they take the bait, the queen is totally undefended. Don’t get fancy, just set the trap.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Kh2", text: "Step the king aside. It looks like you're just running, but you're actually inviting them to check you." },
      { move: "Qf4+", auto: true },
      { move: "g3+", text: "The 'gotcha' move. Block with the pawn and give a check of your own. The queen is forced to take it, but she has no backup." },
      { move: "Qxg3+", auto: true },
      { move: "Rxg3", text: "Rook takes queen. Just like that, they traded their most powerful piece for a pawn. Absolute tragedy." },
    ]
  },

  {
    id: "fk-l4-ch3",
    name: "The Royal Flush",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "r6r/2pqkp2/3p1pnp/p1bPp3/4P3/2P2QP1/NPKRNP1P/1R6 b - - 3 20",
    concept:
      "White’s king is stuck in a corner and honestly looks a bit claustrophobic. We’re just going to keep checking them until something falls off the board. \n\n" +
      "They’re too slow to reorganize their defense, so just keep the pressure on until you find the fork.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Qa4+", text: "Start with the check. We’re just seeing how they respond—either way, that rook on a2 is looking very lonely." },
      { move: "b3", auto: true },
      { move: "Qxa2+", text: "Take the knight with check. We’re slowly dismantling their position and they can't do anything about it." },
      { move: "Rb2", auto: true },
      { move: "Qa3", text: "One more check to seal the deal. The rook on b2 is hanging and the king is out of air. This is cooked." },
    ]
  },

  {
    id: "fk-l4-ch4",
    name: "Back Rank Squeeze",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "3rr1k1/1R3ppp/8/2p5/q1Qp1B2/6P1/P1R2P1P/6K1 b - - 4 28",
    concept:
      "The back rank is a disaster zone for White. We’re going to use a rook check to shove the king into a bad spot, then the queen slides in to pick up the loose change on b7. \n\n" +
      "It’s a two-step fork—check the king, then fork the king and the rook. Simple and brutal.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Re1+", text: "Rook to e1. This forces the king up to g2, which is exactly where we need him for the next move." },
      { move: "Kg2", auto: true },
      { move: "Qc6+", text: "There’s the fork. You're attacking the king and the rook on b7 at the same time. They have to save the king, which means the rook is free." },
      { move: "f3", auto: true },
      { move: "Qxb7", text: "Take the rook. You just won material and their position is falling apart. GG." },
    ]
  },

  {
    id: "fk-l4-ch5",
    name: "Rook Sacrifice, Bishop Dominance",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "2R2b2/5k1p/6p1/3p1p2/1r1Bp3/4P1P1/5PKP/8 w - - 2 37",
    concept:
      "This is a classic 'remove the defender' situation. You’re trading your rook for their bishop, but the real prize is the fork that comes right after. \n\n" +
      "It’s basic math—give up a little now to win a lot later. They’re too slow to stop the sequence.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Rxf8+", text: "Sacrifice the rook for the bishop. It feels expensive, but we’re just setting the stage." },
      { move: "Kxf8", auto: true },
      { move: "Bc5+", text: "Bishop to c5. That’s the fork. The king and rook are both under fire, and the king has to move." },
      { move: "Kf7", auto: true },
      { move: "Bxb4", text: "Take the rook. You ended up winning a whole piece in the trade. This is free." },
    ]
  }
];