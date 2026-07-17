// src/lib/data/drills/kingPawnL4.ts
import type { Drill } from '$lib/types';

export const kingPawnL4Drills: Drill[] = [
  {
    id: "kp-l4-01",
    name: "The Trebuchet",
    orientation: "white",
    fen: "8/2K5/4p3/4P3/6k1/8/8/8 w - - 0 1",
    failMessage:
      "You rushed to d6 and your pawn disappeared. You need to control e6 from a distance first — patience wins this one.",
    concept:
      "This is the famous 'Trebuchet' — both sides are in zugzwang, meaning whoever moves first suffers.\n\n" +
      "And yeah… it’s your move. Not ideal.\n\n" +
      "If you go straight to d6, Black slips around to f5 and suddenly your pawn is under attack while you’re fighting for e6. That’s a draw.\n\n" +
      "So instead, we do something that looks… pointless: Kd7. This is a pure waiting move. But now it’s Black’s problem. They have no good moves.\n\n" +
      "Once they commit, then you go Kd6 — and now everything works. Same square, totally different result.\n\n" +
      "Lesson: being one move too early is basically being wrong.",
    arrows: [
      { orig: "c7", dest: "d7", brush: "g" }
    ],
    squares: [
      { square: "d6", brush: "r" }, { square: "e6", brush: "b" }
    ],
    steps: [
      {
        move: "Kd7",
        text: "Calm move. You’re not attacking anything — just controlling e6 from a safe distance and passing the turn back. This is the whole idea.",
        arrows: [{ orig: "c7", dest: "d7", brush: "g" }],
        squares: [{ square: "e6", brush: "b" }]
      },
      { move: "Kf5", text: "Black finally commits." },
      {
        move: "Kd6",
        text: "Now it works. Same square as before, but now Black can’t juggle both defense and counterplay. Timing is everything.",
        arrows: [{ orig: "d7", dest: "d6", brush: "g" }],
        squares: [{ square: "e6", brush: "g" }]
      },
      { move: "Ke4" },
      {
        move: "Kxe6",
        text: "And there it is. Free pawn. That one waiting move did all the work.",
        arrows: [{ orig: "d6", dest: "e6", brush: "g" }],
        squares: []
      },
      { move: "Kf4" },
      { move: "Kf6", text: "Just escort the pawn now. Nothing fancy needed.", arrows: [{ orig: "e6", dest: "f6", brush: "g" }] },
      { move: "Ke3" },
      { move: "e6", text: "Push. This is completely winning.", arrows: [{ orig: "e5", dest: "e6", brush: "g" }] },
      { move: "Kd2" },
      { move: "e7", text: "Almost there.", arrows: [{ orig: "e6", dest: "e7", brush: "g" }] },
      { move: "Kc1" },
      { move: "e8=Q", text: "Queen. Clean conversion.", arrows: [{ orig: "e7", dest: "e8", brush: "g" }] }
    ]
  },

  {
    id: "kp-l4-02",
    name: "Classic Triangulation",
    orientation: "white",
    failMessage: "You broke the triangle and gave away the opposition. The whole point is to lose a move on purpose.",
    fen: "8/1p1k4/1P6/2PK4/8/8/8/8 w - - 0 1",
    concept:
      "This is winning… but not yet. Right now it’s your move, and that’s the problem.\n\n" +
      "If you push immediately, Black holds the opposition and you get nothing.\n\n" +
      "So we triangulate — walk your King in a tiny loop to waste a move. You end up on the same square, but now it’s Black’s turn.\n\n" +
      "And now? They’re cooked. They have to move first and give way.",
    arrows: [
      { orig: "d5", dest: "d4", brush: "g" }
    ],
    squares: [
      { square: "d5", brush: "b" }, { square: "d4", brush: "b" }, { square: "e5", brush: "b" }
    ],
    steps: [
      {
        move: "Kd4",
        text: "Step back. Yep, backwards. We’re intentionally wasting a move here.",
        arrows: [{ orig: "d5", dest: "d4", brush: "g" }]
      },
      { move: "Kd8" },
      {
        move: "Ke5",
        text: "Side step. Still just burning time.",
        arrows: [{ orig: "d4", dest: "e5", brush: "g" }]
      },
      { move: "Kd7" },
      {
        move: "Kd5",
        text: "Back where we started — but now it’s Black’s move. That’s the whole trick.",
        arrows: [{ orig: "e5", dest: "d5", brush: "g" }],
        squares: []
      },
      { move: "Kc8" },
      {
        move: "Kd6",
        text: "And now we walk in. They had to blink first.",
        arrows: [{ orig: "d5", dest: "d6", brush: "g" }],
        squares: [{ square: "d8", brush: "r" }]
      },
      { move: "Kd8" },
      { move: "Ke6", text: "Mirror and outflank. Simple technique now.", arrows: [{ orig: "d6", dest: "e6", brush: "g" }] },
      { move: "Kc8" },
      { move: "Ke7", text: "Lock them out completely.", arrows: [{ orig: "e6", dest: "e7", brush: "g" }] },
      { move: "Kb8" },
      { move: "Kd8", text: "King is trapped. No escape.", arrows: [{ orig: "e7", dest: "d8", brush: "g" }] },
      { move: "Ka8" },
      {
        move: "c6",
        text: "Looks weird, but it’s correct. Give up the pawn to open everything.",
        arrows: [{ orig: "c5", dest: "c6", brush: "g" }],
        squares: [{ square: "c6", brush: "g" }]
      },
      { move: "bxc6" },
      {
        move: "Kc7",
        text: "Now we take over. The promotion square is fully controlled.",
        arrows: [{ orig: "d8", dest: "c7", brush: "g" }],
        squares: [{ square: "b8", brush: "g" }]
      },
      { move: "c5" },
      { move: "b7+", text: "Push with check — nothing stops this now.", arrows: [{ orig: "b6", dest: "b7", brush: "g" }] },
      { move: "Ka7" },
      { move: "b8=Q+", text: "Queen. That triangle at the start did all the heavy lifting.", arrows: [{ orig: "b7", dest: "b8", brush: "g" }] },
      { move: "Ka6" }
    ]
  },

  {
  id: "kp-l4-03",
  name: "The Long Walk",
  orientation: "white",
  failMessage: "You rushed it. You need to waste a move first — otherwise Black holds everything.",
  fen: "8/5k2/5P1p/5K1P/8/8/8/8 w - - 0 1",
  concept:
    "Same story again — great position, wrong turn.\n\n" +
    "If Black had to move right now, they’d step back and you’d walk straight in. But since it’s your move, you need to stall.\n\n" +
    "So we go on a little King walk: e5 → e4 → f4 → back to e5.\n\n" +
    "It looks like you’re doing nothing… but you’re actually flipping the move order. And that wins.",
  arrows: [
    { orig: "f5", dest: "e5", brush: "g" }
  ],
  squares: [
    { square: "e5", brush: "b" }, { square: "e4", brush: "b" }, { square: "f4", brush: "b" }
  ],
  steps: [
    {
      move: "Ke5",
      text: "Step back. We’re starting the time-wasting tour.",
      arrows: [{ orig: "f5", dest: "e5", brush: "g" }]
    },
    { move: "Kf8" },
    {
      move: "Ke4",
      text: "Keep going. Still just burning moves.",
      arrows: [{ orig: "e5", dest: "e4", brush: "g" }]
    },
    { move: "Kg8" },
    {
      move: "Kf4",
      text: "Slide over. Almost done with the loop.",
      arrows: [{ orig: "e4", dest: "f4", brush: "g" }]
    },
    { move: "Kf8" },
    {
      move: "Ke5",
      text: "Back again. Same square — different turn. That’s the magic.",
      arrows: [{ orig: "f4", dest: "e5", brush: "g" }],
      squares: []
    },
    { move: "Kf7" },
    {
      move: "Kf5",
      text: "Now we return and it’s Black’s move. They can’t hold anymore.",
      arrows: [{ orig: "e5", dest: "f5", brush: "g" }],
      squares: [{ square: "g6", brush: "g" }]
    },
    { move: "Kg8" },
    {
      move: "Kg6",
      text: "Infiltrate. From here it’s basically over — just don’t mess it up.",
      arrows: [{ orig: "g6", dest: "h6", brush: "g" }]
    }
  ]
},

  {
    id: "kp-l4-04",
    name: "The Scenic Route",
    orientation: "white",
    failMessage: "You stayed stuck on the queenside. Sometimes the fastest way is… all the way around.",
    fen: "8/k1p5/2P5/K7/P7/8/8/8 w - - 0 1",
    concept:
      "Everything looks blocked here. If you stay on the a-file, nothing happens.\n\n" +
      "So instead, we take the long way around — literally walk the King across the board to attack from behind.\n\n" +
      "And at the end, a small pawn sacrifice blows the whole position open.",
    arrows: [
      { orig: "a5", dest: "b5", brush: "g" }
    ],
    squares: [{ square: "d7", brush: "g" }],
    steps: [
      { move: "Kb5", text: "No progress here — step away and start the journey.", arrows: [{ orig: "a5", dest: "b5", brush: "g" }] },
      { move: "Ka8" },
      { move: "Kc4", text: "Keep walking. Yes, really.", arrows: [{ orig: "b5", dest: "c4", brush: "g" }] },
      { move: "Ka7" },
      { move: "Kd4", text: "Still going. This is a full tour of the board.", arrows: [{ orig: "c4", dest: "d4", brush: "g" }] },
      { move: "Ka6" },
      { move: "Ke5", text: "Now we’ve crossed over. Things are starting to make sense.", arrows: [{ orig: "d4", dest: "e5", brush: "g" }] },
      { move: "Kb6" },
      { move: "Kd5", text: "Stay flexible. Don’t let their King annoy you.", arrows: [{ orig: "e5", dest: "d5", brush: "g" }] },
      { move: "Ka5" },
      { move: "Ke6", text: "Eyes on the real target — keep going.", arrows: [{ orig: "d5", dest: "e6", brush: "g" }] },
      { move: "Ka6" },
      {
        move: "Kd7",
        text: "Finally. We made it. Now the c7 pawn is under fire.",
        arrows: [{ orig: "e6", dest: "d7", brush: "g" }],
        squares: [{ square: "c7", brush: "r" }]
      },
      { move: "Kb6" },
      {
        move: "a5+",
        text: "Break it open. This pawn push forces everything to collapse.",
        arrows: [{ orig: "a4", dest: "a5", brush: "g" }],
        squares: []
      },
      { move: "Ka6" },
      { move: "Kxc7", text: "And now we collect. The rest is completely winning.", arrows: [{ orig: "d7", dest: "c7", brush: "g" }] }
    ]
  }
];