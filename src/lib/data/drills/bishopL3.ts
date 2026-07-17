// src/lib/data/drills/bishopEndgamesL3.ts
import type { Drill } from '$lib/types';

export const bishopL3Drills: Drill[] = [
{
  id: "bp-l3-ch1",
  name: "The Corner Fortress",
  failMessage: "You wandered too far from the corner! Stay near a8 and let White walk into stalemate.",
  orientation: "black",
  fen: "1k6/p7/P7/4K3/8/5B2/8/8 w - - 0 1",
  concept: 
    "White has a Bishop and King but cannot win — the corner is your fortress.\n\n" +
    "White cannot control a8, b8, and c8 all at once without stalemating you. Your only job is to stay in the corner and shuffle. Let White walk into the draw himself.",
  squares: [
    { square: "a8", brush: "g" }, { square: "b8", brush: "g" }, { square: "c8", brush: "g" } // The Fortress squares
  ],
  steps: [
    { move: "Bd5", auto: true },
    { 
      move: "Kc8", 
      text: "Step 1: Stay near the corner! Shuffle between b8 and c8. White is doing all the hard work for nothing.",
      squares: [{ square: "a8", brush: "g" }, { square: "b8", brush: "g" }, { square: "c8", brush: "g" }]
    },
    { move: "Be6+" },
    { move: "Kb8", text: "Step back to b8. Stay glued to the corner — never wander toward the center." },
    { move: "Kd6" },
    { 
      move: "Ka8", 
      text: "Retreat to the corner! The further White's King advances, the tighter the stalemate net becomes.",
      squares: [{ square: "a8", brush: "r" }] // The stalemate square
    },
    { move: "Bd5+" },
    { move: "Kb8", text: "Shuffle back to b8. The fortress is holding perfectly." },
    { move: "Ke7" },
    { move: "Kc8", text: "Slide to c8. White is trying every angle but there is simply no way in." },
    { move: "Ke8" },
    { move: "Kb8", text: "Back to b8. Watch what happens next — White's King has nowhere useful to go." },
    { 
      move: "Kd8", 
      text: "Stalemate! White's King marched right into it. You have no legal moves and are not in check. Draw! 🤝",
      squares: [{ square: "a8", brush: "r" }]
    }
  ]
},

{
  id: "bp-l3-ch2",
  name: "When a Bishop is Worse Than a Pawn",
  failMessage: "You fell into the trap! Don't take the Bishop if it lets White's King escape — stay near the corner.",
  orientation: "black",
  fen: "8/4K1kB/6P1/8/8/8/8/8 w - - 0 1",
  concept: 
    "White has a Bishop and a passed g-pawn — but the Bishop is actually a liability here.\n\n" +
    "If it were a pawn, White could queen. But a Bishop on g8 only works if the timing is right. Your job is to make sure it never is. Hug the corner.",
  squares: [
    { square: "h8", brush: "g" }, { square: "g7", brush: "g" } // The safe shuffle
  ],
  steps: [
    { move: "Ke6", auto: true },
    { 
      move: "Kh8", 
      text: "Step back to h8. If White sacrifices the Bishop, we just need to make sure our King is ready to block the pawn.",
      squares: [{ square: "h8", brush: "g" }]
    },
    { move: "Kd7" },
    { move: "Kg7", text: "Stay close to the corner — shuffle between g7 and h8 as needed." },
    { move: "Ke7" },
    { move: "Kh8", text: "White has triangulated. Step back to h8 and wait for the sacrifice." },
    { 
      move: "Bg8", 
      text: "The sacrifice! Capture it immediately.",
      squares: [{ square: "g8", brush: "r" }]
    },
    { move: "Kxg8", text: "Take the Bishop! White's King tries to reach f6, but you are ready." },
    { 
      move: "Kf6", 
      text: "Take the opposition! Stand directly in front of the King. The g-pawn is now permanently blocked. Draw! 🤝",
      squares: [{ square: "f8", brush: "b" }]
    },
    { move: "Kf8" }
  ]
},

{
  id: "bp-l3-ch3",
  name: "The Back Rank Shuffle",
  failMessage: "You wandered off the back rank! Shuffle between e8 and f8 and let White stalemate themselves.",
  orientation: "black",
  fen: "5k2/6p1/3K2P1/3B4/8/8/8/8 w - - 0 1",
  concept: 
    "White cannot approach without stalemating you — but only if you stay on the back rank.\n\n" +
    "If you go to the h8 corner, White's Bishop traps you. The safe zone is e8 and f8. Shuffle there and watch White walk into the trap.",
  squares: [
    { square: "e8", brush: "g" }, { square: "f8", brush: "g" }, // Safe zone
    { square: "h8", brush: "r" } // Danger zone
  ],
  steps: [
    { move: "Kc7", auto: true },
    { 
      move: "Ke8", 
      text: "The safe zone! Shuffle between e8 and f8. Don't be tempted by the corner.",
      squares: [{ square: "e8", brush: "g" }, { square: "f8", brush: "g" }]
    },
    { move: "Kc8" },
    { move: "Kf8", text: "Slide to f8. The King is closing in, but he's building his own prison." },
    { 
      move: "Kd8", 
      text: "Stalemate! The back rank shuffle worked perfectly. Draw! 🤝",
      squares: [{ square: "g7", brush: "r" }] // Highlight the blocking pawn
    }
  ]
},

{
  id: "bp-l3-ch4",
  name: "No Fortress Here",
  failMessage: "You let Black escape to the corner! You need to outflank the King before it reaches safety.",
  orientation: "white",
  fen: "4k3/5p2/2K2P2/2B5/8/8/8/8 w - - 0 1",
  concept: 
    "Unlike rook pawns, there are no fortress draws against a Bishop pawn.\n\n" +
    "Black cannot shuffle safely in the corner because White's King can outflank. Use the Bishop to cut him off, then march your King in.",
  squares: [
    { square: "d7", brush: "g" }, { square: "e7", brush: "g" } // The outflanking path
  ],
  steps: [
    { 
      move: "Bb6", 
      text: "Post the Bishop on b6. This cuts off the King from the queenside and herds him toward the corner.",
      squares: [{ square: "d8", brush: "r" }, { square: "c7", brush: "r" }]
    },
    { move: "Kf8" },
    { 
      move: "Kd7", 
      text: "March the King to d7. Black is being squeezed with nowhere to hide.",
      squares: [{ square: "d7", brush: "g" }]
    },
    { move: "Kg8" },
    { 
      move: "Ke7", 
      text: "Outflanked! The King reaches e7 and the f7 pawn is doomed. There is no stalemate trick here. Win! 🏆",
      squares: [{ square: "e7", brush: "g" }, { square: "f7", brush: "r" }]
    }
  ]
},

{
  id: "bp-l3-ch5",
  name: "The Pawn Sacrifice Fortress",
  failMessage: "You tried to hold everything and lost! Sometimes you have to give up a pawn to build the fortress.",
  orientation: "black",
  fen: "8/5pK1/4k3/6B1/5PbP/6P1/8/8 b - - 0 1",
  concept: 
    "In Lautier vs Rublevsky (2003), Black proved that defending everything leads to a loss.\n\n" +
    "The secret: sacrifice the f7 pawn to plant your King on f5. From there, your King and Bishop form an unbreakable wall.",
  squares: [
    { square: "f5", brush: "g" } // The anchor square
  ],
  steps: [
    { 
      move: "Kf5", 
      text: "The winning idea: sacrifice f7 to secure f5. From here, you control the light squares forever.",
      squares: [{ square: "f5", brush: "g" }]
    },
    { move: "Kxf7" },
    { 
      move: "Bh5+", 
      text: "Check! Drive the King back. Now establish your 'pendulum' diagonal.",
      squares: [{ square: "d1", brush: "b" }, { square: "e2", brush: "b" }, { square: "f3", brush: "b" }, { square: "h5", brush: "b" }]
    },
    { move: "Kg7" },
    { 
      move: "Bd1", 
      text: "Anchor the diagonal. Your King stays on f5 and the Bishop shuttles back and forth.",
      squares: [{ square: "f5", brush: "g" }]
    },
    { move: "Be7" },
    { move: "Be2", text: "Slide back. The Bishop just keeps bouncing. White's King cannot approach safely." },
    { move: "Kh6" },
    { move: "Bd1", text: "Keep shuttling. The fortress is airtight." },
    { move: "h5" },
    { 
      move: "Be2", 
      text: "The h-pawn advances, but it changes nothing. Stay on the diagonal—if the King moves, we eat the pawn. Draw! 🤝",
      squares: [{ square: "h5", brush: "r" }]
    }
  ]
}
];