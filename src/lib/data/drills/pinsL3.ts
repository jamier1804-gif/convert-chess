import type { Drill } from '$lib/types';

export const pinsL3Drills: Drill[] = [
  {
    id: "pn-l3-ch1",
    name: "Rook Endgame Squeeze",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "3Qr2k/ppr1P1p1/2q2p1p/8/8/8/P4PPP/3RR1K1 w - - 0 26",
    concept: 
      "We’re going to trade off the heavy hitter to make their back rank a total disaster zone. \n\n" +
      "Once the queen is gone, the rook slides in and creates a pin so deep their position is basically cooked. Don’t get fancy, just follow the trades.",
    arrows: [
      { orig: "d8", dest: "e8", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qxe8+", text: "Sacrifice the queen. It feels dramatic, but we’re just clearing the way for the real hero: the rook." },
      { move: "Qxe8", auto: true },
      { move: "Rd8", text: "Rook to d8. This is the pin that actually matters. Their rook is glued to the spot and yeah… this is cooked." },
      { move: "Rxe7", auto: true },
      { move: "Rxe8+", text: "Keep taking pieces. They’re too slow to stop the bleeding at this point." },
      { move: "Rxe8", auto: true },
      { move: "Rxe8+", text: "And one last time for good measure. The king is totally exposed and you’ve drained their entire board. This is free." },
    ]
  },

  {
    id: "pn-l3-ch2",
    name: "Pin and Drain",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "1k1r4/p5p1/2Rrp1pb/1p3p2/3P1P1P/P5P1/1PK3B1/3R4 b - - 0 30",
    concept: 
      "Sometimes you have to give up a little material to create a pin that’s so annoying your opponent just falls apart. \n\n" +
      "We’re going to force a trade that leaves their bishop frozen in place. They can't do anything about it.",
    arrows: [
      { orig: "d6", dest: "c6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Rxc6+", text: "Take the rook. It looks like a standard trade, but we’re actually just setting up a nightmare for their bishop." },
      { move: "Bxc6", auto: true },
      { move: "Rc8", text: "Rook to c8. Now the bishop is pinned to the king. Watch it sweat—it’s not going anywhere." },
      { move: "d5", auto: true },
      { move: "exd5", text: "Keep the pressure. The bishop is still legally required to stand there and do nothing while we clean up." },
      { move: "Rxd5", auto: true },
      { move: "Rxc6+", text: "Take the bishop. The pin paid dividends, the piece is gone, and the king is on the run. GG." },
    ]
  },

  {
    id: "pn-l3-ch3",
    name: "Pin and Plunder",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "6k1/5pbp/q1p3p1/2Pp4/1p3Q1P/4B3/5PP1/6K1 w - - 0 38",
    concept: 
      "This is where the queen and bishop team up to bully a king. We’re going to force their bishop into a hallway with no exit. \n\n" +
      "Once the pin is set, we just take our time. They're too slow to reorganize.",
    arrows: [
      { orig: "f4", dest: "b8", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qb8+", text: "Queen to b8. The bishop is forced to block, and suddenly it’s stuck to the king’s side." },
      { move: "Bf8", auto: true },
      { move: "Bh6", text: "Bishop to h6. We’re not even attacking yet; we’re just making sure that pin stays tight. This is cooked." },
      { move: "Qa1+", auto: true },
      { move: "Kh2", text: "Just a quick king move. We’ve got all day. Their bishop is still paralyzed and their queen has zero useful moves." },
      { move: "Qg7", auto: true },
      { move: "Bxg7", text: "Take the queen. The pin was the distraction, the material win is the reward. This is free." },
    ]
  },

  {
    id: "pn-l3-ch4",
    name: "Pin and Promotion",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r5k1/5ppp/4p3/p1Pp4/3P4/2P5/5PPP/1R4K1 w - - 1 27",
    concept: 
      "Pawns are small, but when they’re backed by a pin, they’re basically tanks. \n\n" +
      "We’re going to march this one home while their rook is glued to the king. Don’t get fancy, just push.",
    arrows: [
      { orig: "c5", dest: "c6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "c6", text: "Push the pawn. Their rook is now officially babysitting the king on the back rank." },
      { move: "Kf8", auto: true },
      { move: "c7", text: "Almost there. The rook is terrified of the promotion and has to rush back, but it's already too late." },
      { move: "Rc8", auto: true },
      { move: "Rb8", text: "Pin the rook against the king. Now it’s trapped on the back rank. They can’t do anything about it." },
      { move: "Ke8", auto: true },
      { move: "Rxc8+", text: "Take the rook. The pin was the secret ingredient to making this promotion work. GG." },
    ]
  }
];