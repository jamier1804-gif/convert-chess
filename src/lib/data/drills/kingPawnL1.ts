// src/lib/data/drills/kingPawnL1.ts
import type { Drill } from '$lib/types';

export const kingPawnL1Drills: Drill[] = [
  {
    id: "kp-l1-01",
    name: "The Simple Sprint",
    orientation: "white",
    failMessage: "You tried to get clever. This was not the moment. The king is miles away — just run the pawn.",
    fen: "8/4k3/6K1/7P/8/8/8/8 w - - 0 1",
    concept: [
      "Sometimes chess is just a race, and this one isn’t even close.",
      "Black’s king is stuck on e7 — that’s way too far to deal with your h-pawn. They’re simply too slow.",
      "No need to involve your king. Just push and don’t overthink it."
    ],
    arrows: [
      { orig: "h5", dest: "h8", brush: "g" }
    ],
    steps: [
      {
        move: "h6",
        text: "Just go. The pawn is faster than the king — this is free.",
        arrows: [{ orig: "h5", dest: "h6", brush: "g" }]
      },
      { move: "Kf8" },
      {
        move: "h7",
        text: "Keep it simple. They’re chasing, but they started way too far away.",
        arrows: [{ orig: "h6", dest: "h7", brush: "g" }]
      },
      { move: "Ke7" },
      {
        move: "h8=Q+",
        text: "Queen. Your king didn’t even need to show up — the pawn handled it solo.",
        arrows: [{ orig: "h7", dest: "h8", brush: "g" }]
      }
    ]
  },

  {
    id: "kp-l1-02",
    name: "The Rule of the Square",
    orientation: "white",
    failMessage: "You let the king get in the square. That’s the one rule you can’t ignore.",
    fen: "8/8/8/3P4/6k1/8/8/2K5 w - - 0 1",
    concept: [
        "Before pushing a pawn, always ask one question: can their king catch it?",
        "Use the square rule: draw a box from the pawn to promotion. If their king is inside (or can step in), you’re in trouble.",
        "Here, the king is just outside the square — and since you move first, it never gets in. That means the pawn runs."
    ],
    squares: [
        { square: "d5", brush: "b" }, { square: "e5", brush: "b" }, { square: "f5", brush: "b" }, { square: "g5", brush: "b" },
        { square: "d6", brush: "b" }, { square: "e6", brush: "b" }, { square: "f6", brush: "b" }, { square: "g6", brush: "b" },
        { square: "d7", brush: "b" }, { square: "e7", brush: "b" }, { square: "f7", brush: "b" }, { square: "g7", brush: "b" },
        { square: "d8", brush: "b" }, { square: "e8", brush: "b" }, { square: "f8", brush: "b" }, { square: "g8", brush: "b" }
    ],
    steps: [
  {
    move: "d6",
    text: "Push. The king is one step short of the square, and since you move first, it never gets in. From here, it’s just too slow.",
    arrows: [{ orig: "d5", dest: "d6", brush: "g" }],
    squares: [
      { square: "d6", brush: "b" }, { square: "e6", brush: "b" }, { square: "f6", brush: "b" },
      { square: "d7", brush: "b" }, { square: "e7", brush: "b" }, { square: "f7", brush: "b" },
      { square: "d8", brush: "b" }, { square: "e8", brush: "b" }, { square: "f8", brush: "b" }
    ]
  },
  { move: "Kf5" },
  {
    move: "d7",
    text: "They’re sprinting now, but it’s already too late. Your pawn is one step away.",
    arrows: [{ orig: "d6", dest: "d7", brush: "g" }],
    squares: [
      { square: "d6", brush: "b" }, { square: "e6", brush: "b" }, { square: "f6", brush: "b" },
      { square: "d7", brush: "b" }, { square: "e7", brush: "b" },  { square: "f7", brush: "b" },
      { square: "d8", brush: "b" }, { square: "e8", brush: "b" }, { square: "f8", brush: "b" }
    ]
  },
  { move: "Ke6" },
  {
    move: "d8=Q",
    text: "Queen. The king never made it into the square, so it never had a chance. Always check this before pushing.",
    arrows: [{ orig: "d7", dest: "d8", brush: "g" }],
    squares: []
  }
],
},
  {
    id: "kp-l1-03",
    name: "The Bodyguard",
    orientation: "white",
    failMessage: "You pushed too early. Your pawn walked straight into a block.",
    fen: "8/8/8/1k6/8/4K3/2P5/8 w - - 0 1",
    concept: [
      "Black’s king is already in front of your pawn. If you push now, it just steps in and blocks everything.",
      "Once a king plants itself in front of a pawn, it’s incredibly hard to remove. That pawn is basically stuck.",
      "So don’t rush. Your king has a job: get in front first, then escort the pawn."
    ],
    arrows: [
      { orig: "e3", dest: "d4", brush: "g" }
    ],
    squares: [{ square: "c4", brush: "r" }, { square: "c3", brush: "r" }],
    steps: [
      {
        move: "Kd4",
        text: "Ignore the pawn for now. If you push, they block you instantly. Get your king in front — that’s the real priority.",
        arrows: [{ orig: "e3", dest: "d4", brush: "g" }],
        squares: [{ square: "c4", brush: "r" }, { square: "c3", brush: "r" }]
      },
      { move: "Kc6" },
      {
        move: "Kc4",
        text: "Step in and take opposition. One square between kings — now they’re the one who has to move.",
        arrows: [{ orig: "d4", dest: "c4", brush: "g" }],
        squares: [{ square: "c5", brush: "b" }]
      },
      { move: "Kd6" },
      {
        move: "Kb5",
        text: "Nice. They stepped aside, so now you go around. This is how you outplay the king.",
        arrows: [{ orig: "c4", dest: "b5", brush: "g" }]
      },
      { move: "Kc7" },
      {
        move: "c4",
        text: "Now you can push. Your king cleared the path — the pawn just follows.",
        arrows: [{ orig: "c2", dest: "c4", brush: "g" }]
      },
      { move: "Kd7" },
      {
        move: "c5",
        text: "They’re chasing, but they can’t catch up anymore.",
        arrows: [{ orig: "c4", dest: "c5", brush: "g" }]
      },
      { move: "Kc8" },
      {
        move: "c6",
        text: "Completely outplayed. The king is just watching now.",
        arrows: [{ orig: "c5", dest: "c6", brush: "g" }]
      },
      { move: "Kb8" },
      {
        move: "Kb6",
        text: "Take opposition again. Same idea — make them move first.",
        arrows: [{ orig: "b5", dest: "b6", brush: "g" }],
        squares: [{ square: "b7", brush: "b" }]
      },
      { move: "Kc8" },
      {
        move: "c7",
        text: "And now the pawn is just running. They can’t stop it.",
        arrows: [{ orig: "c6", dest: "c7", brush: "g" }],
        squares: []
      },
      { move: "Kd7" },
      {
        move: "Kb7",
        text: "Stay clean — guard the promotion square so nothing weird happens.",
        arrows: [{ orig: "b6", dest: "b7", brush: "g" }],
        squares: [{ square: "c8", brush: "y" }]
      },
      { move: "Kd6" },
      {
        move: "c8=Q",
        text: "Textbook finish: king leads, pawn follows. Easy queen.",
        arrows: [{ orig: "c7", dest: "c8", brush: "g" }],
        squares: []
      }
    ]
  },

  {
    id: "kp-l1-04",
    name: "No Backseat Driving",
    orientation: "white",
    failMessage: "You pushed too early and blocked your own king. Don’t sabotage yourself.",
    fen: "4k3/8/8/8/8/1KP5/8/8 w - - 0 1",
    concept: [
      "Your king is next to the pawn, which looks fine… but it’s actually not helping.",
      "If you push now, your king gets stuck behind it — and then it’s just watching the game.",
      "Kings need to lead. Get in front first, then push."
    ],
    arrows: [
      { orig: "b3", dest: "c4", brush: "g" }
    ],
    steps: [
      {
        move: "Kc4",
        text: "Hands off the pawn. Step in front first — once you push, there’s no going back.",
        arrows: [{ orig: "b3", dest: "c4", brush: "g" }]
      },
      { move: "Ke7" },
      {
        move: "Kd5",
        text: "Take your space. Black is slow, so just improve your king for free.",
        arrows: [{ orig: "c4", dest: "d5", brush: "g" }],
        squares: [{ square: "c6", brush: "r" }, { square: "d6", brush: "r" }, { square: "e6", brush: "r" }]
      },
      { move: "Kd7" },
      {
        move: "c4",
        text: "Now you push. Your king is already doing its job.",
        arrows: [{ orig: "c3", dest: "c4", brush: "g" }]
      },
      { move: "Kc7" },
      {
        move: "c5",
        text: "They want to block, but your king controls the key squares.",
        arrows: [{ orig: "c4", dest: "c5", brush: "g" }]
      },
      { move: "Kd7" },
      {
        move: "c6+",
        text: "Push with check. Free tempo, thank you very much.",
        arrows: [{ orig: "c5", dest: "c6", brush: "g" }]
      },
      { move: "Kc7" },
      {
        move: "Kc5",
        text: "Stay with the pawn. Don’t let it run off alone — it still needs supervision.",
        arrows: [{ orig: "d5", dest: "c5", brush: "g" }]
      },
      { move: "Kd8" },
      {
        move: "Kd6",
        text: "Take opposition again. One square gap — now they have to move.",
        arrows: [{ orig: "c5", dest: "d6", brush: "g" }],
        squares: [{ square: "d7", brush: "b" }]
      },
      { move: "Kc8" },
      {
        move: "c7",
        text: "Path is clear. Just push.",
        arrows: [{ orig: "c6", dest: "c7", brush: "g" }],
        squares: []
      },
      { move: "Kb7" },
      {
        move: "Kd7",
        text: "Cover the promotion square. No last-second blunders.",
        arrows: [{ orig: "d6", dest: "d7", brush: "g" }],
        squares: [{ square: "c8", brush: "g" }]
      },
      { move: "Ka7" },
      {
        move: "c8=Q",
        text: "And that’s why the king doesn’t sit in the backseat.",
        arrows: [{ orig: "c7", dest: "c8", brush: "g" }],
        squares: []
      }
    ]
  },

  {
    id: "kp-l1-05",
    name: "Evicting the Squatter",
    orientation: "white",
    failMessage: "You pushed too early and handed them the perfect block. Don’t give them the square — take it first.",
    fen: "3k4/8/8/1KP5/8/8/8/8 w - - 0 1",
    concept: [
      "You’re close to winning, but this is where people throw it away.",
      "If you push c6 right now, Black just walks onto that square and your pawn is completely stuck.",
      "So don’t rush it. Take the square with your king first, then the pawn can move safely."
    ],
    arrows: [
      { orig: "b5", dest: "c6", brush: "g" }
    ],
    squares: [
      { square: "c6", brush: "r" }
    ],
    steps: [
      {
        move: "Kc6",
        text: "Take the square before they can. No square, no blockade.",
        arrows: [{ orig: "b5", dest: "c6", brush: "g" }],
        squares: []
      },
      { move: "Kc8" },
      {
        move: "Kb6",
        text: "If you just sit there, they mirror forever. Step aside and make them react.",
        arrows: [{ orig: "c6", dest: "b6", brush: "g" }]
      },
      { move: "Kb8" },
      {
        move: "c6",
        text: "Now it’s safe. Your king controls everything important, so the pawn can finally move.",
        arrows: [{ orig: "c5", dest: "c6", brush: "g" }]
      },
      { move: "Kc8" },
      {
        move: "c7",
        text: "Keep pushing. Black is running out of moves here.",
        arrows: [{ orig: "c6", dest: "c7", brush: "g" }]
      },
      { move: "Kd7" },
      {
        move: "Kb7",
        text: "Stay disciplined — cover the promotion square.",
        arrows: [{ orig: "b6", dest: "b7", brush: "g" }],
        squares: [{ square: "c8", brush: "g" }]
      },
      { move: "Kd6" },
      {
        move: "c8=Q",
        text: "Clean finish. You took the square first, so there was never any counterplay.",
        arrows: [{ orig: "c7", dest: "c8", brush: "g" }],
        squares: []
      }
    ]
  },

  {
    id: "kp-l1-06",
    name: "Staking Your Claim",
    orientation: "white",
    failMessage: "You rushed the pawn. Without the key squares, it’s not going anywhere.",
    fen: "8/8/k7/4K3/2P5/8/8/8 w - - 0 1",
    concept: [
      "Every pawn has key squares — reach them with your king and the pawn is basically guaranteed to queen.",
      "For a pawn on the 4th rank, those squares are two ranks ahead. Here: b6, c6, d6.",
      "Don’t touch the pawn yet. First, plant your king on one of those squares — then the rest plays itself."
    ],
    arrows: [
      { orig: "e5", dest: "d5", brush: "g" }
    ],
    squares: [
      { square: "b6", brush: "y" }, { square: "c6", brush: "y" }, { square: "d6", brush: "y" }
    ],
    steps: [
      {
        move: "Kd5",
        text: "Ignore the pawn. Head for the key squares — that’s the real goal.",
        arrows: [{ orig: "e5", dest: "d5", brush: "g" }],
        squares: [{ square: "b6", brush: "y" }, { square: "c6", brush: "y" }, { square: "d6", brush: "y" }]
      },
      { move: "Kb6" },
      {
        move: "Kd6",
        text: "Perfect. You’ve claimed a key square — now the position is basically winning.",
        arrows: [{ orig: "d5", dest: "d6", brush: "g" }],
        squares: [{ square: "d6", brush: "y" }]
      },
      { move: "Kb7" },
      {
        move: "c5",
        text: "Now you can push. The hard part is already done.",
        arrows: [{ orig: "c4", dest: "c5", brush: "g" }],
        squares: []
      },
      { move: "Kc8" },
      {
        move: "Kc6",
        text: "Take opposition. Make them move first — they don’t have good options.",
        arrows: [{ orig: "d6", dest: "c6", brush: "g" }],
        squares: [{ square: "c7", brush: "b" }]
      },
      { move: "Kb8" },
      {
        move: "Kd7",
        text: "You’re in full control now. Just clean it up.",
        arrows: [{ orig: "c6", dest: "d7", brush: "g" }],
        squares: []
      },
      { move: "Ka7" },
      {
        move: "c6",
        text: "Push. They can’t stop this anymore.",
        arrows: [{ orig: "c5", dest: "c6", brush: "g" }]
      },
      { move: "Ka8" },
      {
        move: "c7",
        text: "One step away. No drama.",
        arrows: [{ orig: "c6", dest: "c7", brush: "g" }]
      },
      { move: "Ka7" },
      {
        move: "c8=Q",
        text: "That’s why we take the key square first. The rest was just routine.",
        arrows: [{ orig: "c7", dest: "c8", brush: "g" }]
      }
    ]
  },

  {
    id: "kp-l1-07",
    name: "Win the Free Tempo",
    orientation: "white",
    failMessage: "Wrong square. If you don’t give check, you lose a crucial tempo.",
    fen: "6k1/8/6K1/6P1/8/8/8/8 w - - 0 1",
    concept: [
      "Right now your king is actually blocking your pawn.",
      "The trick is to push the pawn with check — that forces their king back and gives you a free move.",
      "To make that work, your king needs to step to h6 first so the pawn hits f7 when it moves."
    ],
    arrows: [
      { orig: "g6", dest: "h6", brush: "g" }
    ],
    squares: [
      { square: "f7", brush: "b" }
    ],
    steps: [
      {
        move: "Kh6",
        text: "Fix the setup first. From h6, your pawn will push with check — that’s the whole point.",
        arrows: [{ orig: "g6", dest: "h6", brush: "g" }],
        squares: [{ square: "f7", brush: "b" }]
      },
      { move: "Kf7" },
      {
        move: "g6+",
        text: "Now push with check. Free tempo — they have to move, you don’t.",
        arrows: [{ orig: "g5", dest: "g6", brush: "g" }]
      },
      { move: "Kf8" },
      {
        move: "Kh7",
        text: "Walk your king up. Stay with the pawn.",
        arrows: [{ orig: "h6", dest: "h7", brush: "g" }]
      },
      { move: "Ke7" },
      {
        move: "g7",
        text: "Keep it going. They can’t keep up.",
        arrows: [{ orig: "g6", dest: "g7", brush: "g" }]
      },
      { move: "Ke6" },
      {
        move: "g8=Q+",
        text: "Queen with check. That one tempo earlier made everything work.",
        arrows: [{ orig: "g7", dest: "g8", brush: "g" }]
      }
    ]
  },

  {
    id: "kp-l1-08",
    name: "The Knight Pawn Trap",
    orientation: "white",
    failMessage: "Stalemate. You walked straight into the classic trap.",
    fen: "k7/2K5/8/1P6/8/8/8/8 w - - 0 1",
    concept: [
      "Knight pawns (b and g files) come with a built-in trap.",
      "If your king sits on b6 and the pawn reaches b7 while their king is stuck on a8, promoting is stalemate.",
      "The fix is simple: step to a6 first. That gives Black a square and avoids the trap entirely."
    ],
    arrows: [
      { orig: "c7", dest: "b6", brush: "g" }
    ],
    squares: [{ square: "a8", brush: "r" }],
    steps: [
      {
        move: "Kb6",
        text: "Bring the king in. Standard so far.",
        arrows: [{ orig: "c7", dest: "b6", brush: "g" }]
      },
      { move: "Kb8" },
      {
        move: "Ka6",
        text: "Important move. If you stay on b6 and push, it’s stalemate. This sidestep keeps a8 open.",
        arrows: [{ orig: "b6", dest: "a6", brush: "g" }],
        squares: [{ square: "a8", brush: "r" }]
      },
      { move: "Ka8" },
      {
        move: "b6",
        text: "Now you can push safely. No stalemate tricks anymore.",
        arrows: [{ orig: "b5", dest: "b6", brush: "g" }],
        squares: []
      },
      { move: "Kb8" },
      {
        move: "b7",
        text: "Keep going. They can’t stop this now.",
        arrows: [{ orig: "b6", dest: "b7", brush: "g" }]
      },
      { move: "Kc7" },
      {
        move: "Ka7",
        text: "Slide over and support the promotion square.",
        arrows: [{ orig: "a6", dest: "a7", brush: "g" }]
      },
      { move: "Kc6" },
      {
        move: "b8=Q+",
        text: "Queen. No trap this time.",
        arrows: [{ orig: "b7", dest: "b8", brush: "g" }]
      }
    ]
  },

  {
    id: "kp-l1-09",
    name: "The Corner Fortress",
    orientation: "white",
    failMessage: "You tried to fight the pawn. That’s not the plan — run to the corner.",
    fen: "8/8/8/8/pk6/8/3K4/8 w - - 0 1",
    concept: [
      "You’re defending now — this is about drawing, not winning.",
      "That a-pawn looks scary, and yeah… you’re not stopping it directly.",
      "But if you reach a1, it’s a fortress. They literally can’t promote without stalemating you."
    ],
    arrows: [
      { orig: "d2", dest: "c1", brush: "g" }
    ],
    squares: [
      { square: "c1", brush: "g" }, { square: "b1", brush: "g" }, { square: "a1", brush: "y" }
    ],
    steps: [
      {
        move: "Kc1",
        text: "Don’t fight it — run. Head straight for the corner.",
        arrows: [{ orig: "d2", dest: "c1", brush: "g" }],
        squares: [{ square: "b1", brush: "g" }, { square: "a1", brush: "y" }]
      },
      { move: "a3" },
      {
        move: "Kb1",
        text: "Keep going. Your path is shorter than the pawn’s plan.",
        arrows: [{ orig: "c1", dest: "b1", brush: "g" }],
        squares: [{ square: "a1", brush: "y" }]
      },
      { move: "Kb3" },
      {
        move: "Ka1",
        text: "And that’s it. Fortress achieved. The pawn is stuck and they can’t make progress — draw secured.",
        arrows: [{ orig: "b1", dest: "a1", brush: "g" }],
        squares: []
      }
    ]
  }
];