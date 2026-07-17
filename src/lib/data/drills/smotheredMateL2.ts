import type { Drill, Square } from '$lib/types';

export const smotheredMateL2Drills: Drill[] = [
  {
    id: "sm-l2-ch1",
    name: "The Full Sequence",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "1q3r1k/6pp/8/6N1/8/1Q6/5PPP/6K1 w - - 0 1",
    concept:
      "This is the 'Greatest Hits' of smothered mates. It’s a multi-step dance where you force the king into a corner and then lock the door yourself. \n\n" +
      "It looks like a lot of work, but the moves are all forcing—they can’t do anything about it.",
    arrows: [
      { orig: "g5", dest: "f7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nf7+", text: "Start with the check. The knight is protected by the queen, so the king is forced to move." },
      { move: "Kg8", auto: true },
      { move: "Nh6+", text: "Double check. This is the big brain move. They can't block both pieces at once, so the king has to go back to the corner." },
      { move: "Kh8", auto: true },
      { move: "Qg8+", text: "Sacrifice the queen. It feels like you're throwing, but the rook is forced to capture and block the king's last exit." },
      { move: "Rxg8", auto: true },
      { move: "Nf7#", text: "Knight to f7. The king is smothered by his own team. Bro's cooked." },
    ]
  },

  {
    id: "sm-l2-ch2",
    name: "The Bait",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "3q2kr/pp1r1p1p/6pQ/5N1n/2P5/BP6/P4PPP/5RK1 w - - 0 1",
    concept:
      "The knight on h5 is guarding g7 like his life depends on it. Spoilers: it does. \n\n" +
      "We’re going to force that knight to become a wall instead of a defender. It looks like we're throwing the queen away, but actually, this is cooked.",
    arrows: [
      { orig: "h6", dest: "g7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qg7+", text: "Shove the queen right in their face. They have to take it with the knight, which is exactly what we want." },
      { move: "Nxg7", auto: true },
      { move: "Nh6#", text: "Knight to h6. The defender became the coffin lid. The bishop blocks the escape square. GGs." },
    ]
  },

  {
    id: "sm-l2-ch3",
    name: "Two Moves to Glory",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "3rr2k/1pp2Qpp/pb6/2q3N1/6b1/1BP5/PP4PP/R4R1K w - - 0 1",
    concept:
      "We don't need the whole long sequence here. The queen is already staring at the king and the knight is perfectly placed. \n\n" +
      "Don’t get fancy. Just force the rook to block the king's exit and let the knight finish it. They’re too slow to stop this.",
    arrows: [
      { orig: "f7", dest: "g8", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qg8+", text: "Shove the queen into g8. The king can't take because our bishop on b3 is a sniper. The rook is forced to take and trap his own king." },
      { move: "Rxg8", auto: true },
      { move: "Nf7#", text: "Knight to f7. Smothered. That’s game. They can’t do anything about it." },
    ]
  },

  {
    id: "sm-l2-ch4",
    name: "Forced Claustrophobia",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "3rr1kb/1q3p1p/5PpQ/1p1P4/p5N1/B6P/3R1PP1/3R3K w - - 0 1",
    concept:
      "Black has a lot of defenders, but in a second, they’re going to be obstacles. \n\n" +
      "We need to force that rook on e8 to move to f8 so the king has literally zero squares left. Once the door is locked from the outside, the knight finishes the job.",
    arrows: [
      { orig: "h6", dest: "f8", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qf8+", text: "Throw the queen at f8. It looks like a massive blunder, but it’s actually just a very aggressive way to lock the door. The rook has to take." },
      { move: "Rxf8", auto: true },
      { move: "Nh6#", text: "Knight to h6. Smothered mate. The king is trapped by his own army and they can't do anything about it." },
    ]
  },

  {
    id: "sm-l2-ch5",
    name: "The Self-Smother",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "4nrkn/r2q1p1p/3p2pQ/NppPp2N/1P2P2P/2P3P1/5P2/R3K2R w - - 0 1",
    concept:
      "Black’s king is technically 'safe' behind a wall of pieces, but that wall is about to become a coffin. \n\nWe’re going to bait them into clogging their own escape squares. Once they take the bait, the position is cooked.",
    arrows: [
      { orig: "h6", dest: "g7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qg7+", text: "Offer the queen on g7. They’re forced to take with the knight, which officially seals the king's fate." },
      { move: "Nxg7", auto: true },
      { move: "Nf6#", text: "Knight to f6. Smothered mate. The king is trapped by his own guys and they can't do anything about it. This is free." },
    ]
  },

  {
    id: "sm-l2-ch6",
    name: "The Triple Threat",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "1kr1qb1r/ppN4p/3Q2p1/5p2/3np3/5bP1/PP3P1P/R1B2RKB w - - 0 1",
    concept:
      "This is the full sequence. It starts with a double check—the most annoying move in chess because the king *has* to move. \n\n" +
      "Once you force him into the corner, you lock the door with a queen sacrifice and let the knight finish it. They can’t do anything about it.",
    arrows: [
      { orig: "c7", dest: "a6", brush: "g" },
      { orig: "d6", dest: "b8", brush: "g" }
    ],
    squares: [],
    steps: [
      { move: "Na6+", text: "Double check. Both the knight and queen are attacking, so Black has no choice—the king has to hide in the corner." },
      { move: "Ka8", auto: true },
      { move: "Qb8+", text: "Sacrifice the queen on b8. It looks crazy, but the rook is forced to capture and trap its own king. This is cooked." },
      { move: "Rxb8", auto: true },
      { move: "Nc7#", text: "Knight to c7. That's a textbook smothered mate. The king is completely boxed in by his own pieces. This is free." }
    ]
  },
];