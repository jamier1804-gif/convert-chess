import type { Drill, Square } from '$lib/types';

export const smotheredMateL3Drills: Drill[] = [
  {
    id: "sm-l3-ch1",
    name: "The Five-Move Masterclass",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r4k2/p4p1p/1pN1b1p1/8/3B1Q2/7P/P4PPK/8 w - - 0 1",
    concept:
      "This is a full five-course meal of a tactic. We’re not just jumping in; we’re orchestrating a whole dance to make sure Black’s king ends up exactly where he’s most miserable. \n\n" +
      "It’s a long sequence, but every move is forcing. They’re too slow to stop the inevitable.",
    arrows: [
      { orig: "f4", dest: "d6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qd6+", text: "Kick things off with a check. The king is evicted from f8 and has to scramble to g8." },
      { move: "Kg8", auto: true },
      { move: "Ne7+", text: "Bring the knight into the mix. This sets up the double-check we need to finish the job." },
      { move: "Kf8", auto: true },
      { move: "Nxg6+", text: "Double check. This is the big brain move—since both the knight and queen are attacking, they can't just take your queen. The king is forced back to the corner." },
      { move: "Kg8", auto: true },
      { move: "Qf8+", text: "The trademark sacrifice. Shove the queen onto f8 to lock the door. The rook is forced to trap its own king." },
      { move: "Rxf8", auto: true },
      { move: "Ne7#", text: "Ne7# and it’s a wrap. The king is smothered by his own army. This is cooked." },
    ]
  },

  {
    id: "sm-l3-ch2",
    name: "The Long Scenic Route",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r4r1k/ppp2qpp/1b1p4/3NnP1Q/1PB1PR2/8/P6P/R6K w - - 0 1",
    concept:
      "This looks like we’re losing, but we’re actually just setting up a masterpiece. It starts with a massive queen sacrifice just to open up the h-file. \n\n" +
      "Once the h-file is clear, we use the rook to herd the king into the corner. By the time the knight arrives, the position is cooked.",
    arrows: [
      { orig: "h5", dest: "h7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Qxh7+", text: "Sacrifice the queen. It looks like a total misclick, but it’s the only way to peel open the defense. They have to take." },
      { move: "Kxh7", auto: true },
      { move: "Rh4+", text: "The rook swings over with check. The king is already starting to realize this was a trap." },
      { move: "Qh5", auto: true },
      { move: "Rxh5+", text: "Take the queen back. The king is forced back to g8, and now the trap is set." },
      { move: "Kg8", auto: true },
      { move: "Nf6#", text: "Knight to f6. It’s a double check and a smothered mate at the same time. They can’t do anything about it." },
    ]
  },

  {
    id: "sm-l3-ch3",
    name: "The Knight's Dance",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r1k4r/ppp1bq1p/2n1N3/6B1/3p2Q1/8/PPP2PPP/R5K1 w - - 0 1",
    concept:
      "Your knight on e6 is basically a one-man wrecking crew here. This is the classic shuffle that leads into a smothered mate. \n\n" +
      "It feels like you’re playing with your food, but every move is forcing. Once you start the cycle, they’re too slow to stop the sequence.",
    arrows: [
      { orig: "e6", dest: "c5", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nc5+", text: "Jump the knight to c5. This reveals a discovered check from the queen, forcing the king to move." },
      { move: "Kb8", auto: true },
      { move: "Nd7+", text: "Bring the knight back to d7. We’re just herding the king now—don't get fancy." },
      { move: "Kc8", auto: true },
      { move: "Nb6+", text: "Double check. Since both the knight and queen are attacking, they can't block. The king is forced back into the corner for the finale. This is cooked." },
      { move: "Kb8", auto: true },
      { move: "Qc8+", text: "Shove the queen into c8. The rook is forced to capture, which officially seals the king's coffin." },
      { move: "Rxc8", auto: true },
      { move: "Nd7#", text: "Knight to d7. That’s a wrap. The king is smothered and they can't do anything about it." },
    ]
  },

  {
    id: "sm-l3-ch4",
    name: "The Long Way to GGs",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "1r4k1/5ppp/p2Nbn2/2Pp4/3P4/qB2R2P/P5P1/K3Q3 w - - 0 1",
    concept:
      "Black thinks that bishop on e6 is a solid wall. It's actually just a speed bump. \n\n" +
      "We're going to sacrifice an entire rook just to clear the path. It looks like a lot of steps, but once you start the dance, this is cooked.",
    arrows: [
      { orig: "e3", dest: "e6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Rxe6", text: "Smash the bishop on e6. We need that square clear so our queen can get to work." },
      { move: "fxe6", auto: true },
      { move: "Qxe6+", text: "Queen takes back. The king is already looking for an exit, but he’s too slow." },
      { move: "Kh8", auto: true },
      { move: "Nf7+", text: "Knight to f7. Start the classic smothered shuffle. They literally can't do anything about the script we're writing." },
      { move: "Kg8", auto: true },
      { move: "Nh6+", text: "Nh6 double check. The most annoying move in the game. The king is forced back into his little corner coffin." },
      { move: "Kh8", auto: true },
      { move: "Qg8+", text: "The grand finale. Shove the queen in his face. The rook has to capture and block the king's last breath." },
      { move: "Rxg8", auto: true },
      { move: "Nf7#", text: "Nf7# Smothered. Six moves later and they’re still wondering what happened. This is free." },
    ]
  },

  {
    id: "sm-l3-ch5",
    name: "The Long Eviction",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r4k1r/p1p2ppp/1bN1bq2/8/Q3P3/2P5/P4PPP/R4RK1 w - - 0 1",
    concept:
      "Black’s queen is actually doing a decent job defending right now, which is annoying. We need to bully her off her post before we can start the festivities. \n\n" +
      "Once the queen is out of the way, we’re going to run a 7-move sequence that is completely forcing. By move three, they’ll realize it’s already cooked.",
    arrows: [
      { orig: "e4", dest: "e5", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "e5", text: "Push the pawn and kick the queen. We need her to move so we can take control of the diagonals." },
      { move: "Qg5", auto: true },
      { move: "h4", text: "Keep harassing her. We’re just clearing the runway for our own pieces. This is free real estate." },
      { move: "Qg4", auto: true },
      { move: "Qa3+", text: "Now that the queen is out of the picture, we deliver the check. The king is forced to g8, right where we want him." },
      { move: "Kg8", auto: true },
      { move: "Ne7+", text: "Enter the knight. We’re setting up the classic smothered shuffle now." },
      { move: "Kf8", auto: true },
      { move: "Ng6+", text: "Double check. Since both the knight and queen are attacking, they have no time to capture anything. The king has to retreat." },
      { move: "Kg8", auto: true },
      { move: "Qf8+", text: "The grand finale. Sacrifice the queen on f8. It forces the rook to block the king’s last exit. They can’t do anything about it." },
      { move: "Rxf8", auto: true },
      { move: "Ne7#", text: "Knight to e7. Smothered mate. It took seven moves, but the king is finally out of air. GGs." },
    ]
  },
];