import type { Drill } from '$lib/types';

export const pinsL4Drills: Drill[] = [
  {
    id: "pn-l4-ch1",
    name: "Trade Down to Victory",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "8/5ppk/8/5q1p/2Q5/7P/2Pr1PP1/5BK1 w - - 1 33",
    concept: 
      "Sometimes you have to use your bishop as bait to force a liquidation. We're pinning the queen to the king so they can't ignore us. \n\n" + 
      "Black can struggle all they want, but we’re simplifying into a winning endgame and they can't do anything about it.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Bd3", text: "Bishop to d3. This is the pin. Black’s queen is officially glued to the king, and now we just wait for the fireworks." },
      { move: "Rd1+", auto: true },
      { move: "Kh2", text: "Don't panic about the check. Just step the king away. The trap is already set, and Black is basically just helping us finish the game now." },
      { move: "Rxd3", auto: true },
      { move: "Qxd3", text: "Queen takes rook. Just like that—you're up the exchange and your queen is untouchable. This is free." },
      { move: "Qxd3", auto: true },
      { move: "cxd3", text: "Recapture with the pawn. It’s a boring endgame for them, but a very easy win for us. This is cooked." },
    ]
  },

  {
    id: "pn-l4-ch2",
    name: "Pinned and Punished",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "1r4k1/p1p3p1/2p5/2Pp4/3P3q/3B1Prb/PP1R2NQ/1R5K b - - 4 29",
    concept: 
      "White’s king looks safe until you realize their defenders are actually just targets. \n\n" + 
      "We’re going to blow open the kingside and use a pin to make sure their queen can’t participate in the defense. They're too slow to stop this.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Bxg2+", text: "Sacrifice the bishop. It feels dramatic, but it’s the only way to peel back the defense. They have to take." },
      { move: "Rxg2", auto: true },
      { move: "Rh3", text: "Rook to h3. Now the queen is under attack and the pressure is getting weird. The pin is doing the heavy lifting here." },
      { move: "Bf5", auto: true },
      { move: "Rxh2+", text: "Rook takes on h2. Check again—and White's king is officially cooked. Game over." },
    ]
  },

  {
    id: "pn-l4-ch3",
    name: "The Back Rank Execution",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "5q1k/pr4pp/2p4B/4Q3/7P/2P5/P1PK4/4R3 b - - 6 30",
    concept: 
      "The 7th rank is basically a playground for your rooks. We’re going to use it to bully the king and force a queen trade that they absolutely do not want. \n\n" + 
      "Don't get fancy, just follow the forcing moves.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Rd7+", text: "Check from the rook. We’re taking control of the 7th rank and making the king very uncomfortable." },
      { move: "Ke2", auto: true },
      { move: "Re7", text: "Rook to e7. This is the pin. The queen is stuck between her king and a very angry rook. She has to sacrifice herself now." },
      { move: "Qxe7", auto: true },
      { move: "Qxe7+", text: "Take the queen. We’ve turned our positional advantage into massive material. This is free." },
    ]
  },

  {
    id: "pn-l4-ch4",
    name: "The Quiet Knockout",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "3r2k1/2QPqp1p/p5p1/1p6/8/7P/6P1/2R3K1 w - - 0 38",
    concept: 
      "White has a monster of a back rank threat here. We’re going to force their queen off the board so our rook can deliver the final blow. \n\n" + 
      "Simple, direct, and completely unstoppable. They can't do anything about it.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Qxd8+", text: "Trade queens. It feels like a simplification, but we’re actually just removing the only thing guarding their back rank." },
      { move: "Qxd8", auto: true },
      { move: "Rc8", text: "Rook to the 8th rank. The king is boxed in by his own pawns. This is why you always watch your back rank. It’s cooked." },
      { move: "Kf8", auto: true },
      { move: "Rxd8+", text: "Take the queen. Mate is coming and there’s literally nothing they can do about it." },
    ]
  },

  {
    id: "pn-l4-ch5",
    name: "The Knight Fork Finish",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "3b4/5kp1/7p/1B1q4/3BNp2/5P2/PP4PP/1K6 w - - 1 32",
    concept: 
      "This is a beautiful setup. We’re using the bishop to pin the queen to the king, and then using a knight jump to finish the job. \n\n" + 
      "It’s a royal fork hidden behind a sacrifice. This is free material.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Bc4", text: "Bishop to c4. We’re pinning the queen. She’s forced to take our bishop, but that’s exactly what we want." },
      { move: "Qxc4", auto: true },
      { move: "Nd6+", text: "The knight jumps in. It’s a royal fork. The king moves, the queen dies, and we go home happy." },
      { move: "Ke6", auto: true },
      { move: "Nxc4", text: "Pick up the queen. The trap worked perfectly. They’re too slow to handle this kind of coordination." },
    ]
  }
];