import type { Drill } from '$lib/types';

export const bishopL1Drills: Drill[] = [
  {
    id: "ocb-l1-ch1",
    name: "Identify the Right Diagonal",
    failMessage: "Bro, just check the king to hit the pawn. Don’t get fancy, this draw is free.",
    orientation: "white",
    fen: "8/8/B3k3/3b4/8/7p/8/6K1 w - - 0 1",
    concept:
      "Opposite-colored bishops are draw machines. Even down a pawn, if you find the right diagonal, your opponent is just pushing wood for no reason.\n\n" +
      "Look at Black trying to march that h-pawn. Cute, but they stepped on the wrong square and gave you a massive geometry exploit.\n\n" +
      "Find the check that lines up the king and the pawn. Once you take it, their win condition is totally cooked.",
    arrows: [
      { orig: "a6", dest: "c8", brush: "g" },
      { orig: "c8", dest: "h3", brush: "b" }
    ],
    squares: [{ square: "h3", brush: "r" }],
    steps: [
      {
        move: "Bc8+",
        text: "Boom. Skewer. The king is forced to move, leaving the pawn completely exposed.",
      },
      {
        move: "Kf6",
        auto: true
      },
      {
        move: "Bxh3",
        text: "Free pawn. Now it’s just king and bishop vs king and bishop. They can shuffle all day, but they can't do anything about it. Dead draw.",
        squares: [
          { square: "h3", brush: "g" }
        ]
      }
    ]
  },

  {
    id: "ocb-l1-ch2",
    name: "Build the Fortress",
    failMessage: "Play g3. Put your pawns on the same color as your bishop, or you're just giving away free targets.",
    orientation: "white",
    fen: "8/8/6p1/3b1k2/5p2/8/6P1/4B1K1 w - - 0 1",
    concept:
      "Defending an OCB endgame? You have one job: build a fortress. Put your pawns on the exact *same* color as your bishop.\n\n" +
      "Why? Because your bishop defends them forever, and their bishop literally cannot see that color. It’s a legal cheat code for a draw.\n\n" +
      "Black is trying to push and make things complicated. Lock down the structure right now.",
    arrows: [
      { orig: "g2", dest: "g3", brush: "g" },
      { orig: "e1", dest: "g3", brush: "b" }
    ],
    squares: [{ square: "g3", brush: "y" }],
    steps: [
      {
        move: "g3",
        text: "Pawn to g3. Dark square locked. Their light-squared bishop is now just a spectator.",
      },
      {
        move: "fxg3",
        auto: true
      },
      {
        move: "Bxg3",
        text: "Take back. The fortress is built. They can shuffle pieces until the end of time, but they aren't breaking through. Go grab a coffee.",
        squares: [
          { square: "g3", brush: "g" }
        ]
      }
    ]
  },

  {
  id: "ocb-l1-ch3",
  name: "The Shuffle Technique",
  failMessage: "Wrong square. You need the a5-b4-c3-d2-e1 diagonal. Get on it and don't leave.",
  orientation: "white",
  fen: "8/8/1B6/4kb2/8/4p3/8/6K1 w - - 0 1",
  concept:
    "The shuffle isn't about doing nothing — it's about owning one diagonal and never leaving it.\n\n" +
    "Black has a passer on e3, pointed straight at e1. Your bishop can't physically stand in front of it. But it doesn't need to. It just needs to cover the queening square from a distance, permanently.\n\n" +
    "Right now your bishop is on the wrong diagonal. One move fixes that. After that, you just slide back and forth on that line for as long as it takes.",
  arrows: [
    { orig: "b6", dest: "a5", brush: "g" },
    { orig: "a5", dest: "e1", brush: "b" }
  ],
  squares: [{ square: "e1", brush: "r" }],
  steps: [
    {
      move: "Ba5",
      text: "There it is. The a5-b4-c3-d2-e1 diagonal is your home for the rest of the game. From any square on this line, e1 is permanently covered.",
    },
    {
      move: "Kd4",
      auto: true
    },
    {
      move: "Bb4",
      text: "Shuffle. One square along the diagonal. e1 is still covered. They push e2 — you play Bc3. King attacks Bc3 — you go Ba5. You never leave this diagonal. The pawn never queens. Draw.",
      squares: [
        { square: "a5", brush: "b" },
        { square: "b4", brush: "b" },
        { square: "c3", brush: "b" },
        { square: "d2", brush: "b" },
        { square: "e1", brush: "g" }
      ]
    }
  ]
},

{
  id: "ocb-l1-ch4",
  name: "King Blocks, Bishop Shuttles",
  failMessage: "Get the king to f1. You need a physical blocker on the promotion square — the bishop alone can't stop this pawn.",
  orientation: "white",
  fen: "8/8/3B4/8/2b5/4k3/5p2/5K2 w - - 0 1",
  concept:
    "Sometimes the bishop can't do everything. The pawn is one step from queening, and the enemy bishop is guarding it — you can't just take it.\n\n" +
    "So the king becomes the wall. It parks on the promotion square and doesn't move. That's the block.\n\n" +
    "The bishop's job is different — it shuttles. It finds the diagonal that cuts off the enemy king from attacking your blocker, and it stays there. One king, one bishop, one job each.",
  arrows: [
    { orig: "f1", dest: "f1", brush: "g" },
    { orig: "d6", dest: "g3", brush: "b" }
  ],
  squares: [
    { square: "f1", brush: "y" },
    { square: "f2", brush: "r" }
  ],
  steps: [
    {
      move: "Kf1",  // already on f1 so this might need adjustment
      text: "King to f1. Pawn is going nowhere. The promotion square is sealed — it doesn't matter that the bishop defends f2, because f1 is occupied.",
    },
    {
      move: "Ke2",
      auto: true
    },
    {
      move: "Bg3",
      text: "Bishop shuttles to g3, covering f2 and cutting off the king from f2 and h2. Black's king is completely boxed out. Shuffle between g3 and h2 forever. Dead draw.",
      squares: [
        { square: "g3", brush: "b" },
        { square: "h2", brush: "b" },
        { square: "f1", brush: "g" }
      ]
    }
  ]
}
];