// src/lib/data/drills/queenPawnL1.ts
import type { Drill } from '$lib/types';

export const queenPawnL1Drills: Drill[] = [
  {
    id: "qp-l1-ch2",
    name: "The Ultimate Blockade",
    failMessage: "Don't make life hard! If you can park the Queen directly in front of the pawn, the game is basically over.",
    orientation: "white",
    fen: "6KQ/8/8/8/8/1k6/p7/8 w - - 0 1",
    concept:
      "We're starting with the most important rule: The Blockade. If your Queen can reach the promotion square safely, do it immediately.\n\n" + 
      "Once the Queen is 'in front' of the pawn, Black is paralyzed. You can take your sweet time bringing your King over to finish the job.",
    arrows: [
      { orig: "h8", dest: "a1", brush: "g" }
    ],
    squares: [
      { square: "a1", brush: "g" }
    ],
    steps: [
      { 
        move: "Qa1", 
        text: "Step 1: Occupy the queening square. This makes the pawn's file irrelevant because it can no longer move.",
        squares: [] 
      },
      { 
        move: "Ka3", 
        text: "Black tries to attack the Queen, but it doesn't matter. Just start marching your King over to help capture the pawn." 
      }
    ]
  },

  {
    id: "qp-l1-ch3",
    name: "The Center Pawn Cycle",
    failMessage: "Don't let them promote! Every time you force the King to block the pawn, you MUST use that free turn to bring your King closer.",
    orientation: "white",
    fen: "6QK/8/8/8/8/8/4p3/3k4 w - - 0 1",
    concept:
      "Against center pawns (d and e files), there are no stalemate traps to worry about. The plan is simple:\n" +
      "1. Force the King in front of the pawn using checks.\n" +
      "2. Use that 'free turn' to march your King closer.\n\n" +
      "Rinse and repeat until your King is close enough to deliver the final blow.",
    arrows: [
      { orig: "g8", dest: "g7", brush: "g" }
    ],
    steps: [
      { move: "Qd5+", text: "Start by checking the King on d5 to begin the cycle." },
      { move: "Kc2" },
      { move: "Qc4+", text: "Keep the pressure on. Qc4+." },
      { move: "Kd2" },
      { move: "Qd4+", text: "Force the King to move toward the pawn. Qd4+." },
      { move: "Kc2" },
      { move: "Qe3", text: "Attack the pawn. This forces the King to step in front to defend it." },
      { move: "Kd1" },
      { move: "Qd3+", text: "The final nudge. Force them to block the promotion square." },
      { 
        move: "Ke1", 
        text: "The pawn is blocked! You now have exactly one free turn to move your King.",
        squares: [{ square: "e1", brush: "r" }]
      },
      { move: "Kg7", text: "Step up! Bring the King to g7. Now we repeat the dance.", squares: [] },
      { move: "Kf2" },
      { move: "Qd2", text: "Pinning the pawn is a great way to freeze their progress." },
      { move: "Kf1" },
      { move: "Qf4+", text: "Check on f4." },
      { move: "Kg1" },
      { move: "Qe3+", text: "Force the block again." },
      { move: "Kf1" },
      { move: "Qf3+", text: "They have to step to e1." },
      { move: "Ke1", text: "Pawn blocked! King time.", squares: [{ square: "e1", brush: "r" }] },
      { move: "Kf6", text: "King to f6. We're getting closer!", squares: [] },
      { move: "Kd2" },
      { move: "Qf2", text: "Pin." },
      { move: "Kd1" },
      { move: "Qd4+", text: "Rinse and repeat." },
      { move: "Kc1" },
      { move: "Qe3+", text: "Almost there." },
      { move: "Kd1" },
      { move: "Qd3+", text: "One last block." },
      { move: "Ke1", text: "Final free turn. Bring the King into the strike zone.", squares: [{ square: "e1", brush: "r" }] },
      { move: "Ke5", text: "King to e5.", squares: [] },
      { move: "Kf2" },
      { move: "Qd2", text: "Pin." },
      { move: "Kf1" },
      { move: "Qf4+", text: "Check." },
      { move: "Kg2" },
      { move: "Qe3", text: "Attack." },
      { move: "Kf1" },
      { move: "Qf3+", text: "Block." },
      { move: "Ke1", text: "King's turn!", squares: [{ square: "e1", brush: "r" }] },
      { move: "Kd4", text: "King to d4.", squares: [] },
      { move: "Kd2" },
      { move: "Qf2", text: "Pin." },
      { move: "Kd1" },
      { move: "Kd3", text: "The 'Mating Net' move. You're so close that even if they promote, you have a mate. You don't even need to force a block anymore." },
      { move: "e1=Q", text: "They promote, but it's too late." },
      { move: "Qc2#", text: "Checkmate. You've mastered the center pawn endurance test." }
    ]
  },

  {
    id: "qp-l1-ch4",
    name: "The Knight Pawn Dance",
    failMessage: "Don't let the edge of the board distract you. The Knight pawn follows the same rules: force the block, then march your King.",
    orientation: "white",
    fen: "6KQ/8/8/8/8/8/6p1/5k2 w - - 0 1",
    concept:
      "We're tackling the Knight pawn. Just like center pawns, these are a guaranteed win regardless of where your King starts.\n\n" +
      "Because the King is trapped between the pawn and the edge of the board, they have fewer places to run. Use the same rhythmic cycle: Check, Pin, and March your King while they are forced to block their own promotion.",
    arrows: [
      { orig: "g8", dest: "g7", brush: "g" }
    ],
    steps: [
      { move: "Qf6+", text: "Start the cycle with a check on f6." },
      { move: "Ke2" },
      { move: "Qg5", text: "Pin the pawn immediately to freeze its progress." },
      { move: "Kf2" },
      { move: "Qf4+", text: "Drive the King toward the corner with another check." },
      { move: "Ke1" },
      { move: "Qg3+", text: "Force the King to choose: lose the pawn or block it." },
      { move: "Kf1" },
      { move: "Qf3+", text: "The mandatory block. The King must step to g1." },
      { move: "Kg1", text: "He's blocking his own promotion. Time for a free King move!", squares: [{ square: "g1", brush: "r" }] },
      { move: "Kg7", text: "March the King to g7. Now we do it all again.", squares: [] },
      { move: "Kh2" },
      { move: "Qf2", text: "Keep that pawn pinned to the floor." },
      { move: "Kh1" },
      { move: "Qh4+", text: "A sharp check on the edge. The King has nowhere left to hide." },
      { move: "Kg1", text: "Forced back in front of the pawn. Free turn!", squares: [{ square: "g1", brush: "r" }] },
      { move: "Kf6", text: "Bring the King to f6.", squares: [] },
      { move: "Kf1" },
      { move: "Qf4+", text: "One more check to guide him home." },
      { move: "Ke2" },
      { move: "Qg3", text: "Attack the pawn." },
      { move: "Kf1" },
      { move: "Qf3+", text: "The final block." },
      { move: "Kg1", text: "He's stuck. Bring the King into the 'Winning Zone'.", squares: [{ square: "g1", brush: "r" }] },
      { move: "Kg5", text: "King to g5.", squares: [] },
      { move: "Kh2" },
      { move: "Kh4", text: "The grandmaster shortcut! You're so close that the promotion doesn't even matter—you're setting up a mating net." },
      { move: "g1=Q", text: "Black promotes to a Queen, but it's a trap." },
      { move: "Qh3#", text: "Slam the door! Checkmate on h3. You've mastered the Knight pawn." }
    ]
  },

  {
    id: "qp-l1-ch5",
    name: "The Center Pawn Escape",
    failMessage: "There's actually no way to win this one! Even against a center pawn, if your coordination is off, they can force the draw.",
    orientation: "white",
    fen: "8/3K4/8/2P1p3/8/8/3k4/8 w - - 0 1",
    concept:
      "Time for a reality check. We usually win against center pawns, but this is the rare exception.\n\n" +
      "Because the King and pawn race was so close, White promotes to a Queen but has no immediate checks or pins to stop Black from doing the same.\n\n" +
      "If you can't land a check or a pin on the very next move, a center pawn can successfully hold the draw.",
    arrows: [
      { orig: "c5", dest: "c8", brush: "g" },
      { orig: "e5", dest: "e1", brush: "r" }
    ],
    steps: [
      { move: "c6", text: "The race is on. You have no choice but to push your own pawn toward the finish line." },
      { move: "e4" },
      { move: "c7", text: "One square away." },
      { move: "e3" },
      { move: "c8=Q", text: "You get your Queen! But notice the problem: you have no checks." },
      { move: "e2", text: "Black hits the 7th rank. Since you can't check or pin the pawn now, they will promote next turn. A rare, high-level draw.", squares: [{ square: "e1", brush: "r" }] }
    ]
  },

  {
    id: "qp-l1-ch6",
    name: "The Rook Pawn's Shield",
    failMessage: "You executed the zigzag perfectly, but the board ran out of space! Without a closer King, this is a forced draw.",
    orientation: "white",
    fen: "6KQ/8/8/8/8/8/6kp/8 w - - 0 1",
    concept:
      "Welcome to the Rook pawn. Unlike the center pawns, these have a built-in stalemate trap. You can zigzag all you want, but once the Black King reaches the corner (h1), you cannot move your King to help.\n\n" +
      "If you try to bring your King closer while they are in the corner, it's an immediate stalemate. Since your King starts so far away on g8, this is a theoretical draw.",
    arrows: [
      { orig: "g8", dest: "f7", brush: "r" }
    ],
    squares: [
      { square: "h1", brush: "r" } 
    ],
    steps: [
      { move: "Qg7+", text: "Start the zigzag with a check on g7.", squares: [] },
      { move: "Kf2" },
      { move: "Qf6+", text: "Check on f6." },
      { move: "Kg2" },
      { move: "Qg5+", text: "Keep pushing. Qg5+." },
      { move: "Kf2" },
      { move: "Qf4+", text: "Check on f4." },
      { move: "Kg2" },
      { move: "Qg4+", text: "Force them toward the promotion square." },
      { move: "Kf1" },
      { move: "Qf3+", text: "The mandatory block. They must step to g1." },
      { move: "Kg1" },
      { move: "Qg3+", text: "The final nudge. Surely we win now?" },
      { move: "Kh1", text: "STALEMATE! By diving into the h1 corner, Black creates a shield. If you move your King now, Black has no legal moves. The game is a draw.", squares: [{ square: "h1", brush: "r" }] }
    ]
  },

  {
    id: "qp-l1-ch7",
    name: "The Proximity Punch",
    failMessage: "Don't fear the promotion! When your King is this close, you can ignore the pawn and go straight for the kill.",
    orientation: "white",
    fen: "7Q/8/8/8/6K1/8/6kp/8 w - - 0 1",
    concept:
      "This is the Rook pawn exception. Usually, you have to force a block to move your King, but because your King is already near g3, the stalemate 'shield' doesn't work.\n\n" +
      "Instead of playing for a block, you are playing for checkmate. If they promote to a Queen, you simply deliver mate on the very next move.",
    arrows: [
      { orig: "g4", dest: "g3", brush: "g" }
    ],
    squares: [
      { square: "g3", brush: "g" } 
    ],
    steps: [
      { 
        move: "Qb2+", 
        text: "Step 1: Check from b2. This restricts the King and prepares your own King's entry.",
        squares: []
      },
      { 
        move: "Kg1", 
        text: "Black moves to g1. They are one square away from a Queen, but it's a trap." 
      },
      { 
        move: "Kg3", 
        text: "The winning move! Ignore the pawn. By stepping to g3, you create a mating net that Black cannot escape." 
      },
      { 
        move: "h1=Q", 
        text: "Black promotes! They have a brand new Queen, but no time to use it.",
        squares: [{ square: "f2", brush: "r" }] 
      },
      { 
        move: "Qf2#", 
        text: "Slam dunk. Checkmate on f2. When your King is close, the 'curse' is broken.",
        squares: []
      }
    ]
  },

  {
    id: "qp-l1-ch8",
    name: "The Long-Range Lockout",
    failMessage: "Don't let the corner scare you! Your King is just close enough to reach the e3 square and seal the deal.",
    orientation: "white",
    fen: "7Q/8/8/8/3K4/8/6kp/8 w - - 0 1",
    concept:
      "This is another Rook pawn win. Even though your King starts on d4, it is still within the 'Winning Zone.' The goal is to reach the e3 square.\n\n" +
      "From there, you can support a checkmate on f2 even if Black promotes to a Queen. The stalemate shield only works if your King is a spectator—here, he's the star of the show.",
    arrows: [
      { orig: "d4", dest: "e3", brush: "g" }
    ],
    squares: [
      { square: "e3", brush: "g" } 
    ],
    steps: [
      { move: "Qg7+", text: "Start the zigzag to test their defenses.", squares: [] },
      { move: "Kf2" },
      { move: "Qf6+", text: "Keep the checks coming." },
      { move: "Kg2" },
      { move: "Qg5+", text: "Drive them toward the edge." },
      { move: "Kf2" },
      { move: "Qf4+", text: "Check on f4." },
      { move: "Kg2" },
      { move: "Qg4+", text: "Force the block." },
      { move: "Kf2" },
      { move: "Qh3", text: "Pin the pawn. This is the setup for the final approach." },
      { move: "Kg1" },
      { move: "Qg3+", text: "The classic corner trap... or is it?" },
      { move: "Kh1", text: "Black thinks they've found safety in the corner." },
      { move: "Qf3+", text: "Keep them restricted." },
      { move: "Kg1" },
      { move: "Ke3", text: "The King arrives! Since your King is on e3, you've broken the stalemate shield. Black can promote, but they are walking into a checkmate on f2.", squares: [{ square: "f2", brush: "r" }] }
    ]
  },

  {
    id: "qp-l1-ch9",
    name: "The Mating Net Maneuver",
    failMessage: "Don't let the stalemate trap end the game! Use your Queen to keep the King busy while your own King marches to g3.",
    orientation: "white",
    fen: "7Q/8/8/4K3/8/8/6kp/8 w - - 0 1",
    concept:
      "Even from e5, your King is close enough to break the Rook pawn curse. The trick here is to use your Queen to toggle the Black King back and forth.\n\n" +
      "By forcing the King to g2 and g1, you create the window needed for your King to reach g3 and deliver the final blow—even if Black gets their Queen.",
    arrows: [
      { orig: "e5", dest: "g3", brush: "g" }
    ],
    squares: [
      { square: "g3", brush: "g" } 
    ],
    steps: [
      { move: "Qg7+", text: "Standard procedure: start with a check on g7.", squares: [] },
      { move: "Kf2" },
      { move: "Qf6+", text: "Check on f6." },
      { move: "Kg2" },
      { move: "Qg5+", text: "Keep the pressure on." },
      { move: "Kf2" },
      { move: "Qf4+", text: "Check on f4." },
      { move: "Kg2" },
      { move: "Qg4+", text: "Drive them toward the promotion square." },
      { move: "Kf2" },
      { move: "Qh3", text: "Pin the pawn. Now we set up the net." },
      { move: "Kg1" },
      { move: "Qg3+", text: "The 'Stalemate' bait." },
      { move: "Kh1", text: "Black takes the bait and hides in the corner.", squares: [{ square: "h1", brush: "r" }] },
      { move: "Qe1+", text: "The key move! This check forces the King back out to g2.", squares: [] },
      { move: "Kg2" },
      { move: "Qe2+", text: "Keep him moving. Force him to g1." },
      { move: "Kg1" },
      { move: "Kf4", text: "The King begins the final approach. King to f4!" },
      { move: "h1=Q", text: "Black promotes, thinking they've saved the game." },
      { move: "Kg3", text: "The trap is set! By reaching g3, you've created an inescapable mating net. Black's new Queen is useless." }
    ]
  },

  {
    id: "qp-l1-ch10",
    name: "Outside the Winning Zone",
    failMessage: "You're just one step too slow! Sometimes the starting position of your King is the only thing that matters.",
    orientation: "white",
    fen: "7Q/8/8/3K4/8/8/6kp/8 w - - 0 1",
    concept:
      "This is the heart of the Rook pawn mystery. When your King was on e5, you had just enough time to reach g3 and win.\n\n" +
      "But here, starting on d5, you are exactly one square too far away. Black will reach the h1 corner and force a stalemate before your King can influence the game.\n\n" +
      "It's a theoretical draw, proving that in endgames, every single square counts.",
    arrows: [
      { orig: "d5", dest: "e4", brush: "r" }
    ],
    squares: [
      { square: "g3", brush: "r" } 
    ],
    steps: [
      { move: "Qg7+", text: "You can start the checks, but the result is already written in the stars.", squares: [] },
      { move: "Kf2" },
      { move: "Qf6+", text: "Keep pushing, but watch the clock." },
      { move: "Kg2" },
      { move: "Qg5+", text: "Drive them toward the corner." },
      { move: "Kf2" },
      { move: "Qf4+", text: "Check on f4." },
      { move: "Kg2" },
      { move: "Qg4+", text: "The usual nudge." },
      { move: "Kf2" },
      { move: "Qh3", text: "Pin the pawn, trying to buy time." },
      { move: "Kg1" },
      { move: "Qg3+", text: "The final attempt." },
      { move: "Kh1", text: "Stalemate! Because your King is still stuck in the center of the board, you have no way to break the shield. A perfectly played draw by Black.", squares: [{ square: "h1", brush: "r" }] }
    ]
  },

  {
    id: "qp-l1-ch11",
    name: "The Stalemate Swindle",
    failMessage: "Don't let them off the hook! When they hide in the corner prematurely, use that exact moment to march your King into the winning zone.",
    orientation: "white",
    fen: "8/7Q/7K/8/8/8/6kp/8 w - - 0 1",
    concept:
      "This is the 'Rook Pawn Trick' in reverse. Theoretically, this position is a draw because your King is too far away.\n\n" +
      "However, if Black plays too passively and hides in the corner (h1) before they have to, they 'unstalemate' themselves.\n\n" +
      "This gives you a golden window to march your King into the winning zone and set up a mating net before they can say 'checkmate.'",
    arrows: [
      { orig: "h6", dest: "g5", brush: "g" }
    ],
    steps: [
      { move: "Qg6+", text: "Start with a check. You're fishing for a mistake here." },
      { move: "Kh1", text: "Black makes a huge blunder! By moving to h1 now, they aren't stalemated yet. This is your chance.", squares: [{ square: "h1", brush: "r" }] },
      { move: "Kg5", text: "The King marches! Since Black still has a legal move (Kg2), you aren't stalemating them. You've just entered the winning zone.", squares: [] },
      { move: "Kg2", text: "Black tries to run back out, but the net is closing." },
      { move: "Kf4+", text: "A discovered check! Now the King is perfectly placed to support the Queen." },
      { move: "Kf2" },
      { move: "Qc2+", text: "Drive them back." },
      { move: "Kg1" },
      { move: "Kg3", text: "The final nail in the coffin. You've reached g3, and the mating net is complete. Even a new Queen won't save them now.", squares: [{ square: "g3", brush: "g" }] }
    ]
  }
];