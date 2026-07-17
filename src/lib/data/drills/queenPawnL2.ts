// src/lib/data/drills/queenPawnL2.ts
import type { Drill } from '$lib/types';

export const queenPawnL2Drills: Drill[] = [
  {
    id: "qp-l2-ch12",
    name: "The Bishop's Pawn Curse",
    failMessage: "You did the zigzag, but you've hit the stalemate wall! Without the King nearby, the Bishop's pawn is a drawing machine.",
    orientation: "white",
    fen: "6QK/8/8/8/8/8/4kp2/8 w - - 0 1",
    concept: [
      "Welcome to the Bishop's pawn. This is the cousin of the Rook pawn draw. Even though it's not on the edge of the board, Black has a special resource: the stalemate trick in the corner.",
      "If you force their King to h1, you cannot move your King to help because taking the pawn or pinning it results in an immediate stalemate.",
      "Since your King starts on h8, you're outside the 'Winning Zone' and can't break the cycle."
    ],
    arrows: [
      { orig: "e2", dest: "h1", brush: "r" }
    ],
    squares: [
      { square: "h1", brush: "r" } // Highlight the stalemate target
    ],
    steps: [
      { move: "Qe6+", text: "Start the checks. We'll follow the standard zigzag to see where it breaks.", squares: [] },
      { move: "Kd2" },
      { move: "Qd5+", text: "Keep pushing. Qd5+." },
      { move: "Ke2" },
      { move: "Qe4+", text: "Drive them toward the pawn." },
      { move: "Kd2" },
      { move: "Qf3", text: "Attack the pawn directly." },
      { move: "Ke1" },
      { move: "Qe3+", text: "Force the first block." },
      { move: "Kf1", text: "They block the pawn. You get one free King move, but you need many more than that!" },
      { move: "Kg7", text: "One step closer for the King. Now the cycle repeats." },
      { move: "Kg2" },
      { move: "Qg5+", text: "Check on g5." },
      { move: "Kh2" },
      { move: "Qh4+", text: "Check on h4." },
      { move: "Kg2" },
      { move: "Qg4+", text: "The classic nudge." },
      { move: "Kh2" },
      { move: "Qf3", text: "Attack the pawn again." },
      { move: "Kg1" },
      { move: "Qg3+", text: "The final nudge. Surely we win now?" },
      { move: "Kh1", text: "STALEMATE! Because it's a Bishop's pawn, Black can hide in the corner. If you move your King now, it's a draw. The 'Curse' has claimed another victim.", squares: [{ square: "h1", brush: "r" }] }
    ]
  },

  {
    id: "qp-l2-ch13",
    name: "The Wrong Side of the Track",
    failMessage: "Don't overthink the zigzag! Since their King is on the 'wrong side' (the center), you can ignore the stalemate trap and go for the King's throat.",
    orientation: "white",
    fen: "6Q1/8/8/8/4K3/8/4kp2/8 w - - 0 1",
    concept: [
      "Welcome to 'Wrong Side' theory. Because the Black King is on the e-file instead of the g-file, they have to step onto f1 to defend the pawn.",
      "This blocks the pawn's promotion and gives you a free turn. In this specific setup, your King is so close that you don't even need to force a block—you can just walk in and deliver mate the moment they promote."
    ],
    arrows: [
      { orig: "e2", dest: "f1", brush: "g" },
      { orig: "e4", dest: "e3", brush: "g" }
    ],
    // Paint the two sides of the pawn to visually explain the theory
    squares: [
      { square: "e2", brush: "r" }, { square: "d2", brush: "r" }, { square: "c2", brush: "r" }, // Wrong side
      { square: "g2", brush: "g" }, { square: "h2", brush: "g" }  // Right side (corner side)
    ],
    steps: [
      { 
        move: "Qa2+", 
        text: "Step 1: Check from a2. This forces the King to make a choice.",
        squares: []
      },
      { 
        move: "Ke1", 
        text: "Black moves to e1. They are ready to promote, but your King is already loitering nearby." 
      },
      { 
        move: "Ke3", 
        text: "The winning move! Ignore the pawn. By stepping to e3, you've created a mating net on d2. Black is doomed whether they promote or not.",
        squares: [{ square: "d2", brush: "r" }]
      },
      { 
        move: "f1=Q", 
        text: "Black gets their Queen, but it's just a front-row seat to their own defeat." 
      },
      { 
        move: "Qd2#", 
        text: "Checkmate on d2. When the defending King is on the wrong side, the 'Winning Zone' for your King is massive.",
        squares: []
      }
    ]
  },

  {
    id: "qp-l2-ch14",
    name: "The Center King Gift",
    failMessage: "Don't rush the mate! Use the zigzag to force them to block the pawn, then use that extra turn to sprint your King toward g3.",
    orientation: "white",
    fen: "6Q1/8/8/7K/8/8/4kp2/8 w - - 3 2",
    concept: [
      "Your King starts on h5, which looks far away. However, because the Black King is in the center (the 'wrong side'), they'll eventually have to block their own pawn to defend it.",
      "This gives you the vital extra tempo needed to reach g3. Once you arrive at g3, the Bishop pawn's stalemate trap is broken because you'll have a mating net ready the moment they promote."
    ],
    arrows: [
      { orig: "h5", dest: "g4", brush: "g" },
      { orig: "g4", dest: "g3", brush: "g" }
    ],
    squares: [
      { square: "g3", brush: "g" } // The target square
    ],
    steps: [
      { move: "Qg2", text: "Pin the pawn immediately. Black must now move their King to defend it.", squares: [] },
      { move: "Ke1" },
      { move: "Qe4+", text: "Check on e4 to start guiding the King toward the block." },
      { move: "Kd2" },
      { move: "Qf3", text: "Attack the pawn." },
      { move: "Ke1" },
      { move: "Qe3+", text: "The mandatory block. Black must step in front of the pawn." },
      { move: "Kf1", text: "Success! The pawn is blocked. This is the 'Gift'—a free turn for your King.", squares: [{ square: "f1", brush: "r" }] },
      { move: "Kg4", text: "March! Your King moves to g4. Now we do it one more time.", squares: [] },
      { move: "Kg2" },
      { move: "Qe2", text: "Pin the pawn again." },
      { move: "Kg1" },
      { move: "Kg3", text: "The final approach. You've reached the winning square. Even if they promote, they are walking into a mate.", squares: [{ square: "h2", brush: "r" }] },
      { move: "f1=Q", text: "Black promotes, but it's all over." },
      { move: "Qh2#", text: "Checkmate on h2. The 'Wrong Side' King position made this win possible.", squares: [] }
    ]
  },

  {
    id: "qp-l2-ch15",
    name: "The Queenside Squeeze",
    failMessage: "Don't get discouraged by the distance! Since the mate happens on d2, your King is much closer than it looks.",
    orientation: "white",
    fen: "6Q1/8/8/8/1K6/8/4kp2/8 w - - 3 2",
    concept: [
      "When the defending King is on the 'wrong side' (center-side), the game changes. You don't need to march all the way to the kingside corner.",
      "Your objective is the c3 square. From there, your King supports a lightning-fast checkmate on d2 the moment Black promotes. Distance is an illusion here—you are already in the strike zone!"
    ],
    arrows: [
      { orig: "b4", dest: "c3", brush: "g" }
    ],
    squares: [
      { square: "c3", brush: "g" } // Target square
    ],
    steps: [
      { 
        move: "Qg2", 
        text: "Pin the pawn. This freezes Black's progress and forces their King to make a move.",
        squares: [] 
      },
      { 
        move: "Ke1", 
        text: "Black moves to e1, preparing to promote on the very next turn." 
      },
      { 
        move: "Kc3", 
        text: "The winning move! Ignore the promotion threat. By reaching c3, you are perfectly positioned to deliver mate on d2.",
        squares: [{ square: "d2", brush: "r" }]
      },
      { 
        move: "f1=Q", 
        text: "Black gets their Queen, but it can't move fast enough to save the King." 
      },
      { 
        move: "Qd2#", 
        text: "Checkmate! This is why the 'wrong side' is so dangerous for the defender—the winning zone is massive.",
        squares: []
      }
    ]
  },

  {
    id: "qp-l2-ch16",
    name: "The Corner Guard",
    failMessage: "If you let their King reach the corner, you'll lose the win! Use your Queen to block the path to the Kingside.",
    orientation: "white",
    fen: "8/Q7/8/8/1K6/8/4kp2/8 w - - 0 1",
    concept: [
      "This is a high-stakes geometry lesson. Your King is on b4, which is in the 'Winning Zone' only if the Black King stays on the center-side (the wrong side).",
      "If you let Black run to the corner, your King is too far away to stop the stalemate draw. Your mission: use the Queen to act like a bouncer at a club—nobody gets past f1 to the corner!"
    ],
    arrows: [
      { orig: "a7", dest: "g5", brush: "g" }
    ],
    // Highlight the dangerous path to the corner
    squares: [
      { square: "f1", brush: "r" }, { square: "g1", brush: "r" }, { square: "h1", brush: "r" }
    ],
    steps: [
      { 
        move: "Qe7+", 
        text: "Start with a check. You need to keep the King under observation.",
        squares: [] 
      },
      { 
        move: "Kf1", 
        text: "Black tries to run toward the corner. This is the critical moment!" 
      },
      { 
        move: "Qg5", 
        text: "The winning move! By placing the Queen on g5, you physically block the King from reaching the corner. Now they are stuck in the center.",
        // Show the Queen's wall
        squares: [{ square: "g1", brush: "r" }, { square: "g2", brush: "r" }] 
      },
      { 
        move: "Ke1", 
        text: "Black is forced back toward the pawn. They're stuck on the 'Wrong Side'." 
      },
      { 
        move: "Kc3", 
        text: "The King arrives! Since Black is trapped on the center files, you only need to reach c3 to support a mate.",
        squares: [{ square: "d2", brush: "r" }]
      },
      { 
        move: "f1=Q", 
        text: "They promote, but since you blocked their path to the corner, they have no stalemate shield." 
      },
      { 
        move: "Qd2#", 
        text: "Checkmate on d2. You successfully guarded the corner and forced the center-side win.",
        squares: []
      }
    ]
  },

  {
    id: "qp-l2-ch17",
    name: "The Shrinking Zone",
    failMessage: "Close, but no cigar! Because their King is on the 'Right Side' (near the corner), your King on e4 is actually just outside the winning zone.",
    orientation: "white",
    fen: "8/Q7/8/8/4K3/8/5pk1/8 w - - 0 1",
    concept: [
      "This is a tough lesson in proximity. When the defender is on the center-side, e4 is a winning square. But now that the King is on the corner-side (the 'Right Side'), the winning zone narrows significantly.",
      "You aren't close enough to control the promotion square or set up a mate on h2, meaning Black can promote with check and force a draw. Every inch counts!"
    ],
    arrows: [
      { orig: "e4", dest: "f3", brush: "r" }
    ],
    // Visually show the "Right Side" safety zone
    squares: [
      { square: "g2", brush: "g" }, { square: "h2", brush: "g" }, { square: "g1", brush: "g" }, { square: "h1", brush: "g" }
    ],
    steps: [
      { 
        move: "Qa2", 
        text: "You try to pin the pawn, which is usually the right move.",
        squares: [] 
      },
      { 
        move: "Kg1", 
        text: "Black ignores you and prepares to promote. They aren't blocking themselves this time." 
      },
      { 
        move: "Kf3", 
        text: "You rush the King in, desperate to help." 
      },
      { 
        move: "f1=Q+", 
        text: "DISASTER! Because your King is on f3, Black promotes WITH CHECK. This tempo-hit breaks your mating net and guarantees the draw.",
        squares: [{ square: "f3", brush: "r" }] // Highlight the checked King
      }
    ]
  },

  {
    id: "qp-l2-ch18",
    name: "The d3 Strike",
    failMessage: "So close! Remember, on d3 you are perfectly placed to lunge at the pawn the moment they step into the corner.",
    orientation: "white",
    fen: "1Q6/8/8/8/8/3K4/5pk1/8 w - - 0 1",
    concept: [
      "We've moved your King from e4 to d3. It might look further away, but for a Bishop's pawn on the 'Right Side', d3 is a gold-medal square.",
      "Because you can reach e2 in a single move, you can ignore the zigzag and pounce the second Black ducks into the h1 corner. The 'Winning Zone' is all about these specific paths to the pawn."
    ],
    arrows: [
      { orig: "d3", dest: "e2", brush: "g" }
    ],
    squares: [
      { square: "e2", brush: "g" } // Target square
    ],
    steps: [
      { 
        move: "Qg8+", 
        text: "Launch the check from g8. You're forcing them to decide: the open air or the corner.",
        squares: [] 
      },
      { 
        move: "Kh1", 
        text: "Black chooses the corner. In many positions, this would be a stalemate trap, but your King is ready.",
        squares: [{ square: "h1", brush: "r" }]
      },
      { 
        move: "Ke2", 
        text: "The winning blow! By occupying e2, you attack the pawn and prevent promotion. Black is paralyzed and the pawn falls next turn.",
        squares: []
      }
    ]
  },

  {
    id: "qp-l2-ch19",
    name: "The Kingside Sprint",
    failMessage: "Keep the pressure on! Your King on h4 is a monster because it can reach g3 faster than Black can find safety.",
    orientation: "white",
    fen: "8/Q7/8/8/7K/8/5pk1/8 w - - 0 1",
    concept: [
      "This is the final test of 'Right Side' theory. Previously, a King on e4 failed because it was too far from the h2/g3 mating net. However, starting on h4 puts you in the prime 'Winning Zone.'",
      "By using your Queen to pin the pawn and corral the Black King, you buy exactly enough time to sprint your King to g3, sealing the game."
    ],
    arrows: [
      { orig: "h4", dest: "g3", brush: "g" }
    ],
    squares: [
      { square: "g3", brush: "g" }
    ],
    steps: [
      { 
        move: "Qa2", 
        text: "Pin the pawn immediately. This is the only way to slow Black down while your King begins the approach.",
        squares: [] 
      },
      { 
        move: "Kf3", 
        text: "Black tries to stay active by moving the King toward the center." 
      },
      { 
        move: "Qc4", 
        text: "Check! You need to drive the King back toward the pawn to keep the promotion square under your control." 
      },
      { 
        move: "Kg2", 
        text: "Black moves back. Now the zigzag resumes." 
      },
      { 
        move: "Qe2", 
        text: "Pin the pawn again. This forces Black to step onto the g-file." 
      },
      { 
        move: "Kg1", 
        text: "Black is one step from a Queen, but you've reached the destination." 
      },
      { 
        move: "Kg3", 
        text: "The winning move! By reaching g3, you've created a mating net. If Black promotes, it's a 1-move checkmate. The 'Right Side' defense has been broken.",
        squares: [{ square: "h2", brush: "r" }]
      }
    ]
  }
];