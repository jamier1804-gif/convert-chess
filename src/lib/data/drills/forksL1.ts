import type { Drill } from '$lib/types';

export const forksL1Drills: Drill[] = [
  {
    id: "fk-l1-ch1",
    name: "Knight Fork Checkmate",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "B2k4/p1pn1q1p/3p1n2/8/6b1/2NP4/PPP2KPP/R1B1R3 b - - 2 17",
    concept:
      "A fork is usually about grabbing a free piece, but sometimes it’s just the start of a sequence that leaves your opponent with zero options.\n\n" +
      "The Knight forks the King and Knight, and the Knight or Rook cannot capture as there is a discovered attack on the king.",
    arrows: [
      { orig: "f6", dest: "e4", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Ne4+", text: "Knight to e4 with check. The king has to shuffle out of the way, and now you’re the one calling the shots." },
      { move: "Kg1", auto: true },
      { move: "Qf2+", text: "Queen to f2. Another check. The king is running out of room to breathe." },
      { move: "Kh1", auto: true },
      { move: "Qxe1#", text: "Queen takes on e1. They were too slow to stop the mate. GG." },
    ]
  },

  {
    id: "fk-l1-ch2",
    name: "Knight Forks the Queen",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "2rr2k1/1pq3pp/1n2pp2/pP6/P1pN4/4P3/1Q3PPP/R1R3K1 w - - 0 23",
    concept:
      "Knights are basically designed to be annoying. They jump onto a square and suddenly two pieces are crying for help at the same time.\n\n" +
      "They can only save one of them. Here we have juicy Rook and Queen fork.",
    arrows: [
      { orig: "d4", dest: "e6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nxe6", text: "Land the knight on e6. The queen and rook are both under fire—this is free." },
      { move: "Qe5", auto: true },
      { move: "Qxe5", text: "Don't overthink it. Take the queen and keep the pressure on." },
      { move: "fxe5", auto: true },
      { move: "Nxd8", text: "Now grab the rook. You just cleared the board and it was honestly pretty simple." },
    ]
  },

  {
    id: "fk-l1-ch3",
    name: "Knight Fork Royalty",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "2kr3r/pp6/2q4b/2pNp2p/1PPnP1p1/P1Q5/3RBPP1/3R2K1 w - - 2 24",
    concept:
      "This is the classic family fork. You’re checking the king and staring down the queen simultaneously. \n\n" +
      "It’s a bad day to be Black. Your knight is about to do some serious damage, and all they can do is watch.",
    arrows: [
      { orig: "d5", dest: "e7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Ne7+", text: "Knight to e7. Check! The king has to bail, which leaves the queen totally unprotected." },
      { move: "Kc7", auto: true },
      { move: "Nxc6", text: "Boom. Take the queen. Yeah… this is cooked." },
      { move: "Nxe2+", auto: true },
      { move: "Rxe2", text: "Recapture the piece. You’re up massive material now. Don't get fancy, just finish the game." },
    ]
  },

  {
    id: "fk-l1-ch4",
    name: "The Knight Fork Trap",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r3r1kb/1pp2p2/2qp2pB/P2N4/2n1P3/5Q1P/2P2PP1/4R1K1 w - - 2 27",
    concept:
      "Sometimes a fork isn't the final goal; it's just the bait to open the door for the rest of your army.\n\n" +
      "Force them to trade their best defender for your knight. Once that's gone, their king is basically just spectating his own defeat.",
    arrows: [
      { orig: "d5", dest: "f6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nf6+", text: "Knight to f6. They have to take it—there's literally no other legal move for them." },
      { move: "Bxf6", auto: true },
      { move: "Qxf6", text: "Now your queen is in the house and Black's defense is falling apart." },
      { move: "d5", auto: true },
      { move: "Qg7#", text: "Queen to g7. That’s mate. They were too slow to defend the back rank." },
    ]
  },


];