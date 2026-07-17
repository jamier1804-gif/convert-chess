// src/lib/data/drills/kingPawnL2.ts
import type { Drill } from '$lib/types';

export const kingPawnL2Drills: Drill[] = [
  {
    id: "kp-l2-01",
    name: "In Your Face",
    orientation: "white",
    failMessage: "You rushed it or stepped wrong. The king has to do the dirty work first.",
    fen: "8/2k5/8/8/2PK4/8/8/8 w - - 0 1",
    concept: [
      "Black’s king is perfectly placed to stop your pawn. If you push now, it’s just a draw.",
      "So we don’t push. We use opposition — step right in front of them with one square between and force them to move.",
      "If you hesitate, they land on c6 and your pawn is completely stuck. Don’t allow that."
    ],
    arrows: [
      { orig: "d4", dest: "c5", brush: "g" }
    ],
    squares: [
      { square: "c6", brush: "r" }
    ],
    steps: [
      {
        move: "Kc5",
        text: "Get in their face. One square between kings — now they have to move, not you.",
        arrows: [{ orig: "d4", dest: "c5", brush: "g" }],
        squares: [{ square: "c6", brush: "b" }]
      },
      { move: "Kb7" },
      {
        move: "Kd6",
        text: "They go left, you go right. This is the outflank — you’re taking the important squares.",
        arrows: [{ orig: "c5", dest: "d6", brush: "g" }],
        squares: []
      },
      { move: "Kb8" },
      {
        move: "c5",
        text: "Now it’s safe. Your king is doing the job, so the pawn can finally move.",
        arrows: [{ orig: "c4", dest: "c5", brush: "g" }]
      },
      { move: "Kb7" },
      {
        move: "c6+",
        text: "Push with check. Keep forcing their king backward.",
        arrows: [{ orig: "c5", dest: "c6", brush: "g" }]
      },
      { move: "Kb6" },
      {
        move: "Kd7",
        text: "Full control. Your king now locks down the promotion square.",
        arrows: [{ orig: "d6", dest: "d7", brush: "g" }],
        squares: [{ square: "c8", brush: "g" }]
      },
      { move: "Kc5" },
      {
        move: "c7",
        text: "One step away. They can’t get close anymore.",
        arrows: [{ orig: "c6", dest: "c7", brush: "g" }],
        squares: []
      },
      { move: "Kd4" },
      {
        move: "c8=Q",
        text: "Queen. You won this with your king, not the pawn.",
        arrows: [{ orig: "c7", dest: "c8", brush: "g" }]
      }
    ]
  },

  {
    id: "kp-l2-02",
    name: "The Sidestep Shuffle",
    orientation: "white",
    failMessage: "You lost the opposition. Once that happens, everything falls apart.",
    fen: "8/4k3/8/8/2P1K3/8/8/8 w - - 0 1",
    concept: [
      "The kings are slightly off, and if you push now, Black just blocks everything.",
      "So we play the sidestep shuffle: step up, take opposition, then mirror them side to side.",
      "Keep matching them until they run out of space and are forced backward — that’s when you break through."
    ],
    arrows: [
      { orig: "e4", dest: "e5", brush: "g" }
    ],
    squares: [
      { square: "d5", brush: "r" }
    ],
    steps: [
      {
        move: "Ke5",
        text: "Step up and take opposition. One square between kings — classic setup.",
        arrows: [{ orig: "e4", dest: "e5", brush: "g" }],
        squares: [{ square: "e6", brush: "b" }]
      },
      { move: "Kd7" },
      {
        move: "Kd5",
        text: "They slide left, you slide left. Stay glued to them.",
        arrows: [{ orig: "e5", dest: "d5", brush: "g" }],
        squares: [{ square: "d6", brush: "b" }]
      },
      { move: "Kc7" },
      {
        move: "Kc5",
        text: "Keep shuffling. You’re slowly pushing them toward the edge.",
        arrows: [{ orig: "d5", dest: "c5", brush: "g" }],
        squares: [{ square: "c6", brush: "b" }]
      },
      { move: "Kd7" },
      {
        move: "Kb6",
        text: "There it is — they step back. Now you outflank and take over.",
        arrows: [{ orig: "c5", dest: "b6", brush: "g" }],
        squares: []
      },
      { move: "Kc8" },
      {
        move: "c5",
        text: "Path is clear. Pawn starts running.",
        arrows: [{ orig: "c4", dest: "c5", brush: "g" }]
      },
      { move: "Kd7" },
      {
        move: "c6+",
        text: "Push with check. Keep them uncomfortable.",
        arrows: [{ orig: "c5", dest: "c6", brush: "g" }]
      },
      { move: "Kc8" },
      {
        move: "c7",
        text: "Keep going. They’re running out of moves.",
        arrows: [{ orig: "c6", dest: "c7", brush: "g" }]
      },
      { move: "Kd7" },
      {
        move: "Kb7",
        text: "Perfect square. Your king blocks everything — they can’t touch c8.",
        arrows: [{ orig: "b6", dest: "b7", brush: "g" }],
        squares: [{ square: "c8", brush: "g" }]
      },
      { move: "Ke7" },
      {
        move: "c8=Q",
        text: "Queen. You basically walked their king off the board.",
        arrows: [{ orig: "c7", dest: "c8", brush: "g" }],
        squares: []
      }
    ]
  },

  {
    id: "kp-l2-03",
    name: "The Bodycheck",
    orientation: "white",
    failMessage: "You pushed and lost the race. This one is about the king, not the pawn.",
    fen: "8/2p5/6K1/8/8/5k2/P7/8 w - - 0 1",
    concept: [
      "It looks like a race, but pushing your pawn immediately loses.",
      "If you go a4, their king catches your pawn while theirs runs freely. Not good.",
      "Instead, use your king like a blocker — cut their king off while moving toward their pawn at the same time."
    ],
    arrows: [
      { orig: "g6", dest: "f5", brush: "g" }
    ],
    squares: [
      { square: "e4", brush: "r" }, { square: "d4", brush: "r" }
    ],
    steps: [
      {
        move: "Kf5",
        text: "Step in front of their king. You’re cutting off the path — they can’t cross anymore.",
        arrows: [{ orig: "g6", dest: "f5", brush: "g" }],
        squares: [{ square: "e4", brush: "b" }]
      },
      { move: "c5" },
      {
        move: "Ke5",
        text: "Keep going. This move both blocks their king and heads toward the pawn.",
        arrows: [{ orig: "f5", dest: "e5", brush: "g" }],
        squares: [{ square: "d4", brush: "b" }]
      },
      { move: "c4" },
      {
        move: "Kd4",
        text: "Stay on track. You’re now inside the square — the pawn is not escaping.",
        arrows: [{ orig: "e5", dest: "d4", brush: "g" }],
        squares: [{ square: "c3", brush: "g" }]
      },
      { move: "c3" },
      {
        move: "Kxc3",
        text: "Got it. Pawn gone, game over. Your king did everything here.",
        arrows: [{ orig: "d4", dest: "c3", brush: "g" }],
        squares: []
      }
    ]
  },
  
  {
    id: "kp-l2-04",
    name: "The Cross-Country Shoulder",
    orientation: "white",
    failMessage: "You ran straight at it and lost the race. You have to slow them down on the way.",
    fen: "8/8/7k/8/1p6/7K/2P5/8 w - - 0 1",
    concept: [
      "This is a long-distance race to the queenside, and both kings start on the wrong side of the board.",
      "If you just run straight at the pawn, Black gets there in time. That’s not good enough.",
      "So we shoulder them the whole way — use opposition repeatedly to force their king onto the long route while you take the direct one."
    ],
    arrows: [
      { orig: "h3", dest: "h4", brush: "g" }
    ],
    squares: [{ square: "g6", brush: "r" }, { square: "f5", brush: "r" }],
    steps: [
      {
        move: "Kh4",
        text: "Start by getting in the way. Take opposition so they have to step back.",
        arrows: [{ orig: "h3", dest: "h4", brush: "g" }],
        squares: [{ square: "h5", brush: "b" }]
      },
      { move: "Kg7" },
      {
        move: "Kg5",
        text: "Keep moving left while blocking their path. You’re running and defending at the same time.",
        arrows: [{ orig: "h4", dest: "g5", brush: "g" }],
        squares: [{ square: "g6", brush: "b" }]
      },
      { move: "Kf7" },
      {
        move: "Kf5",
        text: "Same idea. Stay in front, keep them pushed back.",
        arrows: [{ orig: "g5", dest: "f5", brush: "g" }],
        squares: [{ square: "f6", brush: "b" }]
      },
      { move: "Ke7" },
      {
        move: "Ke5",
        text: "Opposition again. They keep getting redirected the long way.",
        arrows: [{ orig: "f5", dest: "e5", brush: "g" }],
        squares: [{ square: "e6", brush: "b" }]
      },
      { move: "Kd7" },
      {
        move: "Kd5",
        text: "Still escorting them away. Look how far off course they are now.",
        arrows: [{ orig: "e5", dest: "d5", brush: "g" }],
        squares: [{ square: "d6", brush: "b" }]
      },
      { move: "Kc7" },
      {
        move: "Kc5",
        text: "And we arrive first. Their king is nowhere near the pawn anymore.",
        arrows: [{ orig: "d5", dest: "c5", brush: "g" }],
        squares: []
      },
      { move: "Kd7" },
      {
        move: "Kxb4",
        text: "Free pawn. All that shouldering paid off.",
        arrows: [{ orig: "c5", dest: "b4", brush: "g" }]
      }
    ]
  },

  {
    id: "kp-l2-05",
    name: "The Long Range Trebuchet",
    orientation: "white",
    failMessage: "You took a detour and lost the race. In these positions, every tempo matters.",
    fen: "k7/8/1p6/1P6/8/8/7K/8 w - - 0 1",
    concept: [
      "Both kings are far away, so this is pure calculation — who gets to the key square first?",
      "The answer is simple: shortest path wins. No side quests.",
      "Even one wasted move and the whole thing collapses."
    ],
    arrows: [
      { orig: "h2", dest: "g3", brush: "g" }
    ],
    squares: [
      
    ],
    steps: [
      {
        move: "Kg3",
        text: "Take the diagonal. This is the fastest route — anything else is too slow.",
        arrows: [{ orig: "h2", dest: "g3", brush: "g" }],
        squares: []
      },
      { move: "Kb7" },
      {
        move: "Kf4",
        text: "Keep the line. No drifting.",
        arrows: [{ orig: "g3", dest: "f4", brush: "g" }]
      },
      { move: "Kc7" },
      {
        move: "Ke5",
        text: "Perfect square. You cut their king off from the center.",
        arrows: [{ orig: "f4", dest: "e5", brush: "g" }],
        squares: [{ square: "d6", brush: "b" }, { square: "e6", brush: "b" }, { square: "f6", brush: "b" }]
      },
      { move: "Kd7" },
      {
        move: "Kd5",
        text: "They step aside, you step forward. Stay efficient.",
        arrows: [{ orig: "e5", dest: "d5", brush: "g" }]
      },
      { move: "Kc7" },
      {
        move: "Ke6",
        text: "Only move that keeps control. Don’t let them back into the center.",
        arrows: [{ orig: "d5", dest: "e6", brush: "g" }],
        squares: [{ square: "c6", brush: "r" }, { square: "d6", brush: "r" }]
      },
      { move: "Kb8" },
      { move: "Kd7", text: "Box them in.", arrows: [{ orig: "e6", dest: "d7", brush: "g" }] },
      { move: "Kb7" },
      { move: "Kd6", text: "Just waiting for the moment.", arrows: [{ orig: "d7", dest: "d6", brush: "g" }] },
      { move: "Ka7" },
      { move: "Kc6", text: "Now you break through and attack the pawn.", arrows: [{ orig: "d6", dest: "c6", brush: "g" }] },
      { move: "Ka8" },
      {
        move: "Kxb6",
        text: "Pawn falls. The race was decided right at the start.",
        arrows: [{ orig: "c6", dest: "b6", brush: "g" }],
        squares: []
      }
    ]
  },

  {
    id: "kp-l2-06",
    name: "The Gandalf Wall",
    orientation: "white",
    failMessage: "You let them slip past. Once the king gets through, it’s over.",
    fen: "8/8/8/4p3/4k3/8/8/4K3 w - - 0 1",
    concept: [
      "You’re defending, and your job is simple: do not let their king through.",
      "Take opposition whenever possible, but the key rule is what happens when the pawn moves.",
      "When the pawn pushes, you step straight back. No sideways moves — ever."
    ],
    arrows: [
      { orig: "e1", dest: "e2", brush: "g" }
    ],
    squares: [{ square: "d3", brush: "r" }, { square: "f3", brush: "r" }],
    steps: [
      {
        move: "Ke2",
        text: "Step up and block. You are the wall now.",
        arrows: [{ orig: "e1", dest: "e2", brush: "g" }],
        squares: [{ square: "e3", brush: "b" }]
      },
      { move: "Kd4" },
      {
        move: "Kd2",
        text: "Match them. Wherever they go, you go.",
        arrows: [{ orig: "e2", dest: "d2", brush: "g" }],
        squares: [{ square: "d3", brush: "b" }]
      },
      { move: "e4" },
      {
        move: "Ke2",
        text: "Pawn pushes — step back in front of it immediately.",
        arrows: [{ orig: "d2", dest: "e2", brush: "g" }],
        squares: []
      },
      { move: "e3" },
      {
        move: "Ke1",
        text: "Golden rule: pawn moves, you step straight back. Sideways loses on the spot.",
        arrows: [{ orig: "e2", dest: "e1", brush: "g" }],
        squares: [{ square: "d1", brush: "r" }, { square: "f1", brush: "r" }]
      },
      { move: "Kd3" },
      {
        move: "Kd1",
        text: "Opposition again. Still holding.",
        arrows: [{ orig: "e1", dest: "d1", brush: "g" }],
        squares: [{ square: "d2", brush: "b" }]
      },
      { move: "Kc3" },
      {
        move: "Ke2",
        text: "They drifted — now you attack the pawn.",
        arrows: [{ orig: "d1", dest: "e2", brush: "g" }],
        squares: []
      },
      { move: "Kd4" },
      {
        move: "Ke1",
        text: "They come back, you reset. Stay patient.",
        arrows: [{ orig: "e2", dest: "e1", brush: "g" }]
      },
      { move: "Kd3" },
      {
        move: "Kd1",
        text: "Same position again. They can’t make progress — this is just a draw.",
        arrows: [{ orig: "e1", dest: "d1", brush: "g" }]
      }
    ]
  },

  {
    id: "kp-l2-07",
    name: "Holding the Line",
    orientation: "white",
    failMessage: "You stepped sideways and broke the wall. That’s all it takes to lose.",
    fen: "8/8/8/5kp1/8/8/8/6K1 w - - 0 1",
    concept: [
      "Black is advancing with king and pawn together. If you drift, you get rolled.",
      "You must stay directly in front of the pawn and follow the golden rule.",
      "When the pawn pushes, step straight back. If you do it right, they run out of moves and stalemate you."
    ],
    arrows: [
      { orig: "g1", dest: "f1", brush: "g" }
    ],
    steps: [
      {
        move: "Kf1",
        text: "Get closer and prepare to block.",
        arrows: [{ orig: "g1", dest: "f1", brush: "g" }],
        squares: []
      },
      { move: "g4" },
      {
        move: "Kg1",
        text: "Pawn pushes, you step back into its path. Stay in front.",
        arrows: [{ orig: "f1", dest: "g1", brush: "g" }]
      },
      { move: "g3" },
      {
        move: "Kg2",
        text: "Block again. Don’t let it pass.",
        arrows: [{ orig: "g1", dest: "g2", brush: "g" }]
      },
      { move: "Kf4" },
      {
        move: "Kg1",
        text: "King steps up — you step straight back. No sideways moves here.",
        arrows: [{ orig: "g2", dest: "g1", brush: "g" }],
        squares: [{ square: "f1", brush: "r" }, { square: "h1", brush: "r" }]
      },
      { move: "Kf3" },
      {
        move: "Kf1",
        text: "Take opposition. Still holding the line.",
        arrows: [{ orig: "g1", dest: "f1", brush: "g" }],
        squares: [{ square: "f2", brush: "b" }]
      },
      { move: "g2+" },
      {
        move: "Kg1",
        text: "Step in front again. Still no breakthrough.",
        arrows: [{ orig: "f1", dest: "g1", brush: "g" }],
        squares: []
      },
      {
        move: "Kg3",
        text: "And that’s stalemate. No moves, not in check — game over. They did all that work for nothing.",
      }
    ]
  }
];