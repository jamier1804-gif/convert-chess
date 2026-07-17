// src/lib/data/drills/bishopEndgamesL2.ts
import type { Drill } from '$lib/types';

export const bishopL2Drills: Drill[] = [
  {
    id: "bp-l2-ch6",
    name: "The Bishop Trade Gambit",
    failMessage: "You tried to hold both pawns and lost the win! The secret is to sacrifice the f-pawn to queen the c-pawn.",
    orientation: "white",
    fen: "8/2k1b3/2P5/3K1P1B/8/8/8/8 w - - 0 1",
    concept:
      "You have two pawns and Black has a Bishop trying to blockade them. The instinct is to protect both pawns — resist it.\n\n" +
      "The winning plan is the Bait and Switch: use the f-pawn as bait to lure Black's Bishop out of position, then queen the c-pawn while Black is busy eating the decoy.",
    arrows: [
      { orig: "h5", dest: "f3", brush: "g" }
    ],
    squares: [
      { square: "c6", brush: "g" }, { square: "f5", brush: "b" } // Highlight the real goal vs the bait
    ],
    steps: [
      { 
        move: "Bf3", 
        text: "Plant the Bishop on f3 to guard the c-pawn. That pawn is our real trump card — keep it safe while we use the f-pawn as a weapon.",
        squares: [{ square: "c6", brush: "g" }]
      },
      { move: "Bh4" },
      { move: "Ke6", text: "March the King up to support the f-pawn's advance. We are tightening the net." },
      { move: "Kd8" },
      { move: "f6", text: "Start pushing the f-pawn. Black's Bishop has to scramble to contain it." },
      { move: "Bg5" },
      { 
        move: "f7", 
        text: "Keep pushing! Black cannot take the pawn yet — if they do, the c-pawn queens in two moves.",
        squares: [{ square: "c7", brush: "g" }, { square: "c8", brush: "g" }]
      },
      { move: "Bh6" },
      { move: "Kf6", text: "The King escorts the f-pawn to its destination. Black is running out of options." },
      { move: "Bf8" },
      { move: "Kg6", text: "Black has set up a blockade on the f-pawn. Don't panic — we have a trick up our sleeve." },
      { move: "Ke7" },
      { 
        move: "Kh7", 
        text: "The key move! Step to h7. If Black takes the f-pawn now, the c-pawn queens. Black is completely stuck.",
        squares: [{ square: "f8", brush: "r" }] // Highlight the bait square
      },
      { move: "Kd8" },
      { move: "Kg8", text: "Keep the pressure on. Black's King is being pushed away from the c-pawn." },
      { move: "Ke7" },
      { 
        move: "c7", 
        text: "The c-pawn runs! Black cannot stop both promotion threats at once. One of them is going to queen. Game over!",
        squares: [{ square: "c8", brush: "g" }]
      }
    ]
  },

  {
    id: "bp-l2-ch7",
    name: "Block Every Door",
    failMessage: "You let White's King slip through! You have to block every entry point.",
    orientation: "black",
    fen: "8/2bB4/2P5/6k1/4K3/5P2/8/8 w - - 0 1",
    concept:
      "White has three ways to break through: between the pawns, around the f-pawn, or around the c-pawn. Your job is to shut down every single one.\n\n" +
      "The red squares show the 'doors' White wants to walk through. Stand guard!",
    squares: [
      { square: "d5", brush: "r" }, { square: "f5", brush: "r" }, { square: "b5", brush: "r" } // The Doors
    ],
    steps: [
      { move: "Kd5", auto: true },
      { 
        move: "Kf6", 
        text: "Step to f6 immediately! This blocks the King from entering between the pawns and covers the f-pawn route.",
        squares: [{ square: "d5", brush: "r" }, { square: "f5", brush: "r" }]
      },
      { move: "Bg4" },
      { 
        move: "Bg3", 
        text: "Park your Bishop on g3 to stay on the key diagonal. Do NOT leave the diagonal or White crashes through.",
        squares: [{ square: "e1", brush: "g" }, { square: "f2", brush: "g" }, { square: "g3", brush: "g" }, { square: "h4", brush: "g" }]
      },
      { move: "Kc5" },
      { move: "Bc7", text: "White tries to swing around the c-pawn. Move the Bishop to c7 to keep watching both pawns." },
      { move: "Kb5" },
      { 
        move: "Ke7", 
        text: "White is heading for the queenside. Bring your King over to cover the c-pawn's promotion square.",
        squares: [{ square: "c8", brush: "g" }]
      },
      { move: "Ka6" },
      { move: "Kd8", text: "Step to d8 to directly oppose the c-pawn. White cannot queen while you stand guard." },
      { move: "Kb7" },
      { move: "Bg3", text: "Reposition the Bishop to g3. White has tried every entry point and failed. Draw! 🤝", squares: [] }
    ]
  },

  {
    id: "bp-l2-ch8",
    name: "Shut Every Gate",
    failMessage: "You let White's King slip through! Block the queenside entry with your King.",
    orientation: "black",
    fen: "8/8/3kB3/3P4/7b/5K2/6P1/8 w - - 0 1",
    concept:
      "White has pawns on the d and g files. Your King is already blocking the d-pawn. Your job is to keep it there and use your Bishop to neutralize the g-pawn.\n\n" +
      "The blue squares show the blockade line you must never abandon.",
    squares: [
      { square: "d6", brush: "b" }, { square: "c7", brush: "b" }, { square: "e7", brush: "b" }
    ],
    steps: [
      { move: "Kf4", auto: true },
      { 
        move: "Bf6", 
        text: "Park the Bishop on f6 to keep White's King from advancing on the kingside.",
        squares: [{ square: "g5", brush: "r" }]
      },
      { move: "g4" },
      { move: "Bb2", text: "White pushes the g-pawn. Slide back to b2 to keep watching both pawns." },
      { move: "g5" },
      { move: "Ke7", text: "White's g-pawn is getting dangerous. Bring the King toward the center to stay flexible." },
      { move: "Ke4" },
      { 
        move: "Kd6", 
        text: "White heads for the queenside. Step back to d6 to stay glued to the d-pawn. Never abandon this square!",
        squares: [{ square: "d6", brush: "g" }]
      },
      { move: "Kd3" },
      { move: "Bc1", text: "Keep the diagonal active while White maneuvers." },
      { move: "g6" },
      { 
        move: "Bh6", 
        text: "Hit it with Bh6! Parking right in front of the pawn stops White's King from advancing.",
        squares: [{ square: "g7", brush: "r" }]
      },
      { move: "Kc4" },
      { move: "Bg7", text: "Slide the Bishop to g7 to maintain the barrier." },
      { move: "Kb5" },
      { 
        move: "Kc7", 
        text: "Critical! White is sneaking around the queenside. You MUST step to c7 to deny entry.",
        squares: [{ square: "b6", brush: "r" }, { square: "b7", brush: "r" }]
      },
      { move: "Kc5" },
      { move: "Bf8+", text: "Check! Drive the King back. Both pawns are permanently contained. Draw! 🤝", squares: [] }
    ]
  },

  {
    id: "bp-l2-ch9",
    name: "The Pendulum Defense",
    failMessage: "You got pushed off the diagonal! Keep swinging the Bishop.",
    orientation: "black",
    fen: "8/4k1b1/8/4PP1B/4K3/8/8/8 w - - 0 1",
    concept:
      "White has connected pawns. The key is that your Bishop ties White's King to defending the e-pawn.\n\n" +
      "As long as you keep swinging the Bishop like a pendulum between g7 and h8, White cannot advance without losing a pawn.",
    arrows: [
      { orig: "g7", dest: "h8", brush: "g" }
    ],
    squares: [
      { square: "g7", brush: "b" }, { square: "h8", brush: "b" } // The Pendulum squares
    ],
    steps: [
      { move: "e6", auto: true },
      { 
        move: "Bh8", 
        text: "Pull the Bishop back to h8 and wait. We are forcing White to commit.",
        squares: [{ square: "e5", brush: "r" }]
      },
      { move: "Bf7" },
      { move: "Bg7", text: "White pressures you. Swing back to g7." },
      { move: "Kf4" },
      { move: "Bh8", text: "White advances. Pull back to h8. The pendulum continues." },
      { move: "Kg5" },
      { move: "Bg7", text: "Keep swinging. The defense holds as long as you stay active." },
      { move: "Kg6" },
      { move: "Bh8", text: "White reaches g6. Pull back to h8 and dare them to push." },
      { move: "Kh7" },
      { 
        move: "Bf6", 
        text: "White overreaches! Strike with Bf6 to attack the e-pawn. The draw is secured. 🤝",
        squares: [{ square: "e5", brush: "r" }]
      }
    ]
  },

  {
    id: "bp-l2-ch10",
    name: "The Knight Pawn Breakthrough",
    failMessage: "You let Black's Bishop find a safe diagonal! Cut off its retreat.",
    orientation: "white",
    fen: "8/b1k5/8/1PP5/2K5/8/2B5/8 w - - 0 1",
    concept:
      "Black's Bishop cannot find a safe diagonal here — the pawns cut it off. The plan: march both pawns forward with check, force the King into the corner, and promote.",
    arrows: [
      { orig: "c2", dest: "e4", brush: "g" }
    ],
    squares: [
      { square: "b6", brush: "g" }, { square: "c6", brush: "g" } // The breakthrough squares
    ],
    steps: [
      { 
        move: "Be4", 
        text: "Post the Bishop on e4 to control the diagonal and cut off Black's retreat. This makes the win possible.",
        squares: [{ square: "h1", brush: "b" }, { square: "g2", brush: "b" }, { square: "f3", brush: "b" }, { square: "e4", brush: "b" }]
      },
      { move: "Bb8" },
      { move: "b6+", text: "Push the b-pawn with check! Drive the King toward the corner." },
      { move: "Kd7" },
      { move: "c6+", text: "The c-pawn follows! Black's King is being herded." },
      { move: "Kc8" },
      { move: "Bf5+", text: "Bishop check! Force him further back." },
      { move: "Kd8" },
      { 
        move: "Bd7", 
        text: "Plant the Bishop on d7. The King is now trapped in a cage on the back rank.",
        squares: [{ square: "c8", brush: "r" }, { square: "e8", brush: "r" }]
      },
      { move: "Bh2" },
      { move: "Kb5", text: "The King joins the attack to support the b-pawn." },
      { move: "Bg1" },
      { move: "Ka6", text: "Keep marching. Black's Bishop has nowhere to hide." },
      { move: "Bf2" },
      { move: "Ka7", text: "Escort the b-pawn home." },
      { move: "Bg3" },
      { move: "b7", text: "One step from a Queen." },
      { move: "Bc7" },
      { move: "b8=Q+", text: "Promote with check! Black must give up the Bishop." },
      { move: "Bxb8+" },
      { 
        move: "Kxb8", 
        text: "Take the Bishop. The c-pawn queens next. The Knight/Bishop pawn combo is unstoppable!",
        squares: [{ square: "c7", brush: "g" }, { square: "c8", brush: "g" }]
      }
    ]
  },

  {
    id: "bp-l2-ch11",
    name: "One Square Makes All the Difference",
    failMessage: "You let White's King reach e6! You have to prevent that square.",
    orientation: "white",
    fen: "8/4b1k1/8/4PP1B/4K3/8/8/8 w - - 0 1",
    concept:
      "This looks like the Pendulum Defense, but Black's King is on g7 instead of e7. That one square changes everything.\n\n" +
      "White's King can march straight to e6 to guard f6, allowing the breakthrough.",
    arrows: [
      { orig: "e4", dest: "d5", brush: "g" }
    ],
    squares: [
      { square: "e6", brush: "g" } // The target square
    ],
    steps: [
      { move: "Kd5", text: "March the King toward e6. Once we own it, the f-pawn is clear for takeoff." },
      { move: "Bd8" },
      { 
        move: "Ke6", 
        text: "We made it! The King now guards f6. Black's Bishop cannot stop the march.",
        squares: [{ square: "f6", brush: "g" }]
      },
      { move: "Bh4" },
      { 
        move: "f6+", 
        text: "Push the f-pawn with check! Black couldn't get back in time. One square changed the whole result.",
        squares: []
      }
    ]
  },

  {
    id: "bp-l2-ch12",
    name: "Sixth Rank Crush",
    failMessage: "You pushed the wrong pawn! Use the Bishop to cut off the King first.",
    orientation: "white",
    fen: "5k2/8/4PPb1/4K3/8/8/5B2/8 w - - 0 1",
    concept:
      "Connected pawns on the 6th rank usually win. Black is using their Bishop to guard f7. If you just push a pawn, you blunder the win.\n\n" +
      "The secret: use a Bishop check first to cut off the King's retreat.",
    arrows: [
      { orig: "f2", dest: "c5", brush: "g" }
    ],
    steps: [
      { 
        move: "Bc5+", 
        text: "Bishop check first! This forces the King to commit to a square before the pawns move.",
        squares: [{ square: "e8", brush: "r" }]
      },
      { move: "Ke8" },
      { move: "Bb4", text: "Reposition to b4. Black's Bishop is being squeezed off its defensive diagonal." },
      { move: "Bh5" },
      { move: "Kf5", text: "March the King up. Black is running out of air." },
      { move: "Be2" },
      { 
        move: "f7+", 
        text: "Push the f-pawn! Black's Bishop was forced away and now the wall breaks.",
        squares: [{ square: "f8", brush: "g" }]
      },
      { move: "Kd8" },
      { move: "f8=Q+", text: "Queen! Connected pawns on the 6th rank are a crush." }
    ]
  },

  {
    id: "bp-l2-ch13",
    name: "The Wrong Color Escape",
    failMessage: "You stepped to a8 and lost! You must go to c8.",
    orientation: "black",
    fen: "1k6/8/PPb5/K7/8/8/1B6/8 w - - 0 1",
    concept:
      "White has connected passed pawns, but the a-pawn is a rook pawn and the Bishop is the wrong color to escort it.\n\n" +
      "If you capture the b-pawn, White is forced to recapture with the a-pawn, leaving them with a cursed winless position.",
    squares: [
      { square: "a8", brush: "r" } // The death square
    ],
    steps: [
      { move: "Be5+", auto: true },
      { 
        move: "Kc8", 
        text: "Step to c8! Avoid a8 at all costs—it lets White's King march in and force the b-pawn through.",
        squares: [{ square: "c8", brush: "g" }]
      },
      { move: "Kb4" },
      { move: "Bg2", text: "White's King marches up. Keep the diagonal active." },
      { 
        move: "b7+", 
        text: "White pushes with check. Take it! This is the trick.",
        squares: [{ square: "b7", brush: "r" }]
      },
      { move: "Bxb7", text: "Force the recapture with the a-pawn." },
      { move: "axb7+" },
      { 
        move: "Kxb7", 
        text: "Take the pawn! White has only a rook pawn and a Bishop that cannot control a8. Draw! 🤝",
        squares: [{ square: "a8", brush: "r" }]
      }
    ]
  },

  {
    id: "bp-l2-ch14",
    name: "The Dominating King",
    failMessage: "You let White dominate! Get your King to c6 and Bishop to e6.",
    orientation: "white",
    fen: "8/2k5/8/3b4/1K6/8/2PP4/2B5 w - - 0 1",
    concept:
      "This position is won for White only because it is White's turn. White's King is going to dominate the board and eventually trap Black's Bishop.\n\n" +
      "The goal: never let Black's King reach c6 while the Bishop is safe.",
    arrows: [
      { orig: "c2", dest: "c4", brush: "g" }
    ],
    squares: [
      { square: "c6", brush: "b" } // The square we must deny Black
    ],
    steps: [
      { move: "c4", text: "Push the c-pawn immediately to seize space." },
      { move: "Be6" },
      { 
        move: "Kc5", 
        text: "March the King to c5 to dominate the center. Do NOT play d4 here — it lets Black slip to c6.",
        squares: [{ square: "c6", brush: "r" }]
      },
      { move: "Bc8" },
      { move: "d4", text: "Now d4 is safe. Black's King is denied c6." },
      { move: "Ba6" },
      { move: "d5", text: "Push the d-pawn. The phalanx is advancing." },
      { move: "Kc8" },
      { move: "Bf4", text: "Restrict the Black King further." },
      { move: "Kd8" },
      { move: "Kb4", text: "Step back to support the c-pawn's advance to b6." },
      { move: "Kd7" },
      { move: "Bg3", text: "Wait! Do NOT play c5 here — it allows a blockade. Patience." },
      { move: "Bc8" },
      { move: "Kb5", text: "The King reaches b5. Black's King is stuck." },
      { move: "Bb7" },
      { 
        move: "Kb6", 
        text: "The decisive square. White threatens both the c5 push and attacking the Bishop.",
        squares: [{ square: "b6", brush: "g" }]
      },
      { move: "Kc8" },
      { 
        move: "Ka7", 
        text: "March to a7 to trap the Bishop. The win is yours.",
        squares: [{ square: "b7", brush: "r" }]
      }
    ]
  },

  {
    id: "bp-l2-ch15",
    name: "One Tempo, Total Salvation",
    failMessage: "You wasted your move! Rush to c6.",
    orientation: "black",
    fen: "8/2k5/8/3b4/1K6/8/2PP4/2B5 b - - 0 1",
    concept:
      "Same position as before, but it's your turn. One move is all you need to set up the perfect blockade.\n\n" +
      "The King and Bishop work together to form a wall on c6 and e6.",
    arrows: [
      { orig: "c7", dest: "c6", brush: "g" }
    ],
    squares: [
      { square: "c6", brush: "g" }, { square: "e6", brush: "g" } // The Blockade squares
    ],
    steps: [
      { 
        move: "Kc6", 
        text: "Rush the King to c6 immediately! This is the only square that saves the game.",
        squares: [{ square: "c6", brush: "g" }]
      },
      { move: "c4" },
      { move: "Be6", text: "Park on e6. You now have the ideal setup to stop the phalanx." },
      { move: "d3" },
      { move: "Bf7", text: "White maneuvers. Shuffle to f7 to stay on the key diagonal." },
      { move: "Bf4" },
      { move: "Be6", text: "Mirror the Bishop. Keep the blockade alive." },
      { move: "d4" },
      { move: "Bf7", text: "White pushes d4. Shuffle back. Draw! 🤝", squares: [] }
    ]
  },

  {
    id: "bp-l2-ch16",
    name: "The Ideal Setup",
    failMessage: "You let White's King reach d5!",
    orientation: "black",
    fen: "8/8/5k2/bB6/6K1/4P3/5P2/8 w - - 0 1",
    concept:
      "White cannot win if you deny them the d5 and e5 entry squares. Your Bishop acts as the primary gatekeeper.",
    squares: [
      { square: "d5", brush: "r" }, { square: "e5", brush: "r" } // Entry points to guard
    ],
    steps: [
      { move: "Kf4", auto: true },
      { 
        move: "Be1", 
        text: "Stop the King with Be1! Now if he advances, he hangs the e-pawn.",
        squares: [{ square: "e3", brush: "r" }]
      },
      { move: "f3" },
      { move: "Bd2", text: "White pushes f3. Step to d2! Now the King cannot enter without losing a pawn." },
      { move: "Ke4" },
      { move: "Bc1", text: "Stay active. Maintain pressure on e3." },
      { move: "Kd4" },
      { move: "Ke6", text: "Bring the King in to reinforce the blockade." },
      { move: "Ke4" },
      { move: "Kf6", text: "Mirror the King." },
      { move: "f4" },
      { move: "Bd2", text: "White finally pushes f4. Slide back to d2." },
      { move: "Kf3" },
      { move: "Bb4", text: "Deny White's King the e4 square." },
      { move: "Kg4" },
      { move: "Bc5", text: "Stay mobile. Keep both pawns under pressure." },
      { move: "e4" },
      { 
        move: "Bd6", 
        text: "The perfect square! You've held every entry point. Draw! 🤝",
        squares: [{ square: "d6", brush: "g" }]
      }
    ]
  }
];