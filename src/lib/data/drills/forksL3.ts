import type { Drill } from '$lib/types';

export const forksL3Drills: Drill[] = [
  {
    id: "fk-l3-ch1",
    name: "Royal Fork Finish",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r1b1kb1r/ppp2ppp/2n5/1N1qP2n/5B2/8/PPP1PPPP/R3KBNR w KQkq - 0 7",
    concept:
      "A royal fork is when you fork the Queen and King. This is peak knight activity. We’re jumping into c7 and ruining Black’s day before they even finish developing. \n\n" +
      "A royal fork on move 7? Yeah, this is cooked. They’re too slow to handle this kind of pressure.",
    arrows: [
      { orig: "b5", dest: "c7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nxc7+", text: "Knight to c7. It’s a check, it’s a fork, and the queen is staring into the abyss. They can’t do anything about it." },
      { move: "Kd7", auto: true },
      { move: "Nxd5", text: "Scoop up the queen. This is free." },
      { move: "Nxf4", auto: true },
      { move: "Nxf4", text: "Take the knight back. You’re up a queen and the game just started. Honestly, they should probably just resign." },
    ]
  },

  {
    id: "fk-l3-ch2",
    name: "Royal Fork Strikes",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "2kr4/ppp2ppp/8/4P2q/3BQPb1/2N2nP1/PPP3BP/R4K1R b - - 0 19",
    concept:
      "White’s queen thinks she’s safe in the center. She’s not. One little knight jump and the whole house of cards falls down. \n\n" +
      "Don't get fancy, just take the material and let the position collapse on its own.",
    arrows: [
      { orig: "f3", dest: "d2", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nd2+", text: "Knight to d2. A simple check that forces the king to step out into the cold while we eyeball the queen." },
      { move: "Kf2", auto: true },
      { move: "Nxe4+", text: "Knight takes the queen. Another check, because why not? This is just brutal efficiency." },
      { move: "Bxe4", auto: true },
      { move: "Rxd4", text: "Finish the job by taking the bishop. You just traded a knight for a queen and a bishop. Absolute robbery." },
    ]
  },

  {
    id: "fk-l3-ch3",
    name: "The Royal Fork Strike",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "4k1r1/pp3pb1/2bpq2p/3N4/2r1P3/4BN2/PPP3Q1/2K3R1 w - - 4 23",
    concept:
      "Black’s king and queen are standing way too close for comfort. In chess, that’s basically an invitation for a knight to ruin your life. \n\n" +
      "They’re too slow to see this coming, and now it's too late to fix it.",
    arrows: [
      { orig: "d5", dest: "c7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nc7+", text: "Knight to c7. It’s a royal fork. The king has to run, and he has to leave the queen behind. It’s tragic, really." },
      { move: "Kd7", auto: true },
      { move: "Nxe6", text: "Boom. Knight takes the queen. This is free real estate." },
      { move: "Bxb2+", auto: true },
      { move: "Kxb2", text: "Take the bishop. The fork paid off and now you're up a full queen. This is cooked." },
    ]
  },

  {
    id: "fk-l3-ch4",
    name: "The Royal Fork Strikes",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r1b1r1k1/5q2/2p2p2/p1Np1Np1/3Ppbp1/P1Q2P1P/1PP3K1/3RR3 w - - 0 36",
    concept:
      "This one is hiding in plain sight. Black is trying to create chaos on the kingside, but they completely ignored the fact that their queen is one square away from a disaster. \n\n" +
      "One check and it's all over. They can't do anything about it.",
    arrows: [
      { orig: "f5", dest: "h6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nh6+", text: "Knight jumps with check. It’s the ultimate 'I got you' move. The king moves, the queen falls." },
      { move: "Kg7", auto: true },
      { move: "Nxf7", text: "Boom. Knight takes the queen. Just like that, their entire attack is dead. This is free." },
      { move: "gxf3+", auto: true },
      { move: "Kf2", text: "Step the king to safety. You’ve got a queen, they’ve got a headache. GG." },
    ]
  }
];