import type { Drill } from '$lib/types';

export const discoveredAttackL1Drills: Drill[] = [
  {
    id: "da-l1-ch1",
    name: "The Line Opener",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "8/8/2p4k/R1B2q2/6p1/6P1/6KP/8 w - - 0 1",
    concept:
      "Think of your bishop as a door. Right now, it's closed, blocking your rook's view of the black queen.\n\n" +
      "Step the bishop away with check. Since Black has to deal with their king being under fire, they don't have time to save the queen. By the time they fix the king, the queen is **cooked**.",
    arrows: [
      { orig: "c5", dest: "e3", brush: "g" },
      { orig: "a5", dest: "f5", brush: "b" }
    ],
    squares: [
      { square: "f5", brush: "y" }
    ],
    steps: [
      {
        move: "Be3+",
        text: "The bishop moves out of the way with check. The king has to react, and suddenly your rook is staring right at that queen.",
      },
      {
        move: "Kg6",
        auto: true
      },
      {
        move: "Rxf5",
        text: "Rook takes the queen. **This is free**. Discovered attacks are just efficient like that.",
        squares: [
          { square: "f5", brush: "g" }
        ]
      }
    ]
  },

  {
    id: "da-l1-ch2",
    name: "The Double Threat",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "r2r2k1/1q3p1p/1p4p1/3b4/pP6/P4P2/3QB1PP/1R3RK1 b - - 0 1",
    concept:
      "You don't always need a check to make a discovery ruin someone's day. Your bishop is currently blocking your own rook from hitting the white queen.\n\n" +
      "Move the bishop to e4. Now you've created a double threat: the rook is revealed against the queen, and the bishop is hitting the rook on b1. **They can't do anything about it**—one of those pieces is going down.",
    arrows: [
      { orig: "d5", dest: "e4", brush: "g" },
      { orig: "d8", dest: "d2", brush: "b" },
      { orig: "e4", dest: "b1", brush: "b" }
    ],
    squares: [
      { square: "d2", brush: "y" },
      { square: "b1", brush: "y" }
    ],
    steps: [
      {
        move: "Be4",
        text: "Bishop to e4. You're attacking the rook and revealing an attack on the queen. White's position is falling apart.",
      },
      {
        move: "fxe4",
        auto: true
      },
      {
        move: "Rxd2",
        text: "Take the queen. They took your bishop, but the d-file is wide open now. **They're too slow** to stop the rest of your pieces.",
        squares: [
          { square: "d2", brush: "g" }
        ]
      }
    ]
  },

  {
    id: "da-l1-ch3",
    name: "The Clearing Sacrifice",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r5k1/5pp1/7p/8/4NP2/6P1/5KBP/8 w - - 0 1",
    concept:
      "Your bishop really wants that rook on a8, but your knight is just standing there being an obstacle.\n\n" +
      "The solution is simple: throw the knight at the king with check. Black is forced to capture or move the king, which buys you the time you need to snatch that rook. **Don't get fancy**, just take the exchange.",
    arrows: [
      { orig: "e4", dest: "f6", brush: "g" },
      { orig: "g2", dest: "a8", brush: "b" }
    ],
    squares: [
      { square: "a8", brush: "y" }
    ],
    steps: [
      {
        move: "Nf6+",
        text: "Knight to f6 check. They're busy with the king while your bishop finally gets a clear view of the target.",
      },
      {
        move: "gxf6",
        auto: true
      },
      {
        move: "Bxa8",
        text: "Snatch the rook. You lost a knight, but a rook is a much better prize. **This is free material** in the long run.",
        squares: [
          { square: "a8", brush: "g" }
        ]
      }
    ]
  },

  {
    id: "da-l1-ch4",
    name: "Promote or Lose",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "r5k1/3q1p1p/p2p1bp1/P7/1P2P3/2pP1N1P/5PP1/R2Q2K1 b - - 0 1",
    concept:
      "Sometimes your own pawn is the only thing protecting your opponent. The bishop on f6 is dying to hit the rook on a1, but your c3 pawn is in the way.\n\n" +
      "Push it to c2. Suddenly you're threatening to promote to a queen, and you're revealing the bishop's line. White has to choose their poison, and honestly, **this is cooked** for them.",
    arrows: [
      { orig: "c3", dest: "c2", brush: "g" },
      { orig: "f6", dest: "a1", brush: "b" }
    ],
    squares: [
      { square: "a1", brush: "y" }
    ],
    steps: [
      {
        move: "c2",
        text: "Push the pawn. They have to take it or you're getting a queen. Either way, that diagonal is opening up.",
      },
      {
        move: "Qxc2",
        auto: true
      },
      {
        move: "Bxa1",
        text: "Bishop takes the rook. They dealt with the pawn, but now they're down a rook. **Yeah... this just wins**.",
        squares: [
          { square: "a1", brush: "g" }
        ]
      }
    ]
  }
];