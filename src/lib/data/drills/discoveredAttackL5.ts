import type { Drill } from '$lib/types';

export const discoveredAttackL5Drills: Drill[] = [
  {
    id: "da-l5-ch1",
    name: "The Rook Raid",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r3rk2/1p3pp1/2pp3q/p3pR2/P1B1P3/2PP1P2/1PK1Q3/6b1 w - - 2 28",
    concept:
      "This rook is about to have a field day. We’re using a series of discovered checks to bounce the king around until his defenses are totally stripped. \n\n" +
      "It looks like a wild brawl, but every move is forcing. They’re too slow to reorganize, and by the end, their queen is just collateral damage.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Rxf7+", text: "Smash through on f7. The king is forced to move, and we’re just getting warmed up." },
      { move: "Kg8", auto: true },
      { move: "Rf6+", text: "Swing the rook back for the discovered check from the bishop. We're herding him exactly where we want him." },
      { move: "Kh7", auto: true },
      { move: "Rxh6+", text: "Take the queen. The discovery did the hard work, and now the position is officially cooked." },
    ]
  },

  {
    id: "da-l5-ch2",
    name: "The Quiet Knight Removal",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "2r3k1/ppr2pp1/7p/3p2q1/2nN4/PPR1P2P/2Q2PP1/2R3K1 b - - 0 26",
    concept:
      "Sometimes you have to remove a single screw to make the whole machine fall apart. \n\n" +
      "We’re going to delete White's key defender, which sets off a chain reaction that leaves their back rank wide open. This is clean, professional-grade robbery.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Nxe3", text: "Knight takes e3. It looks small, but we’re deleting the only thing holding White's center together. They have to recapture." },
      { move: "fxe3", auto: true },
      { move: "Rxc3", text: "Rook slides in. The queen is forced to deal with this, which leaves the back rank totally unguarded. This is free real estate." },
      { move: "Qxc3", auto: true },
      { move: "Rxc3", text: "Take the queen back. You’ve liquidated the board and now you’re up the exchange. GGs." },
    ]
  },

  {
    id: "da-l5-ch3",
    name: "Sacrifice and Squeeze",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "r1bq1rk1/1pp2pp1/pb1p1n1p/4p3/NPBnP3/P2PBN1P/2P2PP1/R2Q1RK1 b - - 4 12",
    concept:
      "This is a high-level masterclass in making your opponent's pieces trip over each other. \n\n" +
      "We trade off the defenders, clear the light squares, and then drop a pawn move that leaves White's knight with absolutely nowhere to go. This is free material if you stay patient.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Nxf3+", text: "Knight to f3. It’s check, and it forces the queen to step into the line of fire. Standard procedure." },
      { move: "Qxf3", auto: true },
      { move: "Bxe3", text: "Trade off the bishop. We're removing every piece that could possibly help that knight on a4." },
      { move: "Qxe3", auto: true },
      { move: "b5", text: "The killing blow. The knight is trapped against its own army. It’s cooked." },
    ]
  },

  {
    id: "da-l5-ch4",
    name: "The Quiet Demolition",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "r5k1/ppp2p1p/2nb1qpB/4r3/5Q2/2PB3P/PP3PP1/4RRK1 b - - 1 16",
    concept:
      "You don't always need a flashy mate to win. Sometimes the most brutal thing you can do is just simplify the life out of them. \n\n" +
      "We’re going to trade everything down into an endgame where Black's pieces are monsters and White is just trying to survive. They're too slow for this.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Qxf4", text: "Trade the queens. We're happy to go into the endgame when our position is this much better." },
      { move: "Bxf4", auto: true },
      { move: "Rxe1", text: "Trade the rooks. We're clearing the board to make room for our bishop to dominate." },
      { move: "Rxe1", auto: true },
      { move: "Bxf4", text: "Take the bishop back. You’ve simplified into a crushing material advantage. The rest is just cleanup." },
    ]
  },

  {
    id: "da-l5-ch5",
    name: "The Queen Sac Breakthrough",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "4Q3/4qppk/2p2b1p/1p2pP2/2r1B3/5P1P/6P1/5R1K w - - 4 34",
    concept:
      "This is a 'trust the process' moment. Giving up the queen looks like a disaster, but the discovered check that follows is so powerful it doesn't even matter. \n\n" +
      "We're clearing the path for a pawn promotion that Black literally can't stop. This is pure geometry.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Qxe7", text: "Sacrifice the queen. It’s a bait-and-switch—Black has to take it, but they're walking right into the trap." },
      { move: "Bxe7", auto: true },
      { move: "f6+", text: "Pawn to f6 with a discovered check from the bishop. The king is in the open and the promotion square is looking very real." },
      { move: "Rxe4", auto: true },
      { move: "fxe7", text: "Take the rook. You've got a pawn on the doorstep and they're down a rook. Game over." },
    ]
  }
];