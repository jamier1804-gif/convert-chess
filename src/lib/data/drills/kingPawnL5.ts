// src/lib/data/drills/kingPawnL5.ts
import type { Drill } from '$lib/types';

export const kingPawnL5Drills: Drill[] = [
  {
    id: "kp-l5-01",
    name: "The Breakthrough Sacrifice",
    orientation: "white",
    failMessage: "Too slow. If you try to babysit both pawns, Black’s king just walks over and eats everything.",
    fen: "8/6p1/8/5P1P/8/1k6/8/1K6 w - - 0 1",
    concept:
      "Your king is doing absolutely nothing on b1, meanwhile Black’s king is ready to sprint over and clean up both pawns.\n\n" +
      "If you play this normally, you just lose. So don’t. This is a breakthrough — we sacrifice one pawn on purpose to break the structure and let the other pawn run.\n\n" +
      "Those red squares? That’s where your pawns disappear if you hesitate.",
    arrows: [
      { orig: "f5", dest: "f6", brush: "g" }
    ],
    squares: [
      { square: "f5", brush: "r" }, { square: "h5", brush: "r" }
    ],
    steps: [
      {
        move: "f6",
        text: "No hesitation — push f6. This pawn is basically a decoy to drag Black’s g-pawn out of the way.",
        arrows: [{ orig: "f5", dest: "f6", brush: "g" }],
        squares: []
      },
      { move: "gxf6" },
      {
        move: "h6",
        text: "They had to take. And now the h-file is wide open — this is free. Push h6 and start running.",
        arrows: [{ orig: "h5", dest: "h6", brush: "g" }],
        squares: [{ square: "h6", brush: "g" }, { square: "h7", brush: "g" }, { square: "h8", brush: "g" }]
      },
      { move: "Kb4" },
      {
        move: "h7",
        text: "Black’s king finally wakes up… but it’s too late. Just keep going with h7.",
        arrows: [{ orig: "h6", dest: "h7", brush: "g" }]
      },
      { move: "Kc5" },
      {
        move: "h8=Q",
        text: "Queen. One pawn sacrificed, one pawn promoted — clean and brutal.",
        arrows: [{ orig: "h7", dest: "h8", brush: "g" }],
        squares: []
      }
    ]
  },

  {
    id: "kp-l5-02",
    name: "The 3v3 Battering Ram",
    orientation: "white",
    failMessage: "You broke the sequence. If you don’t start with the middle pawn, nothing opens up.",
    fen: "8/5ppp/8/5PPP/8/1k6/8/1K6 w - - 0 1",
    concept:
      "Classic 3v3 pawn wall. Both kings are on vacation, so this is purely about pawn play.\n\n" +
      "If you push a side pawn first, everything locks and it’s a draw. The trick is to go straight through the middle and blow it open.\n\n" +
      "Think battering ram — two pawns get sacrificed so the third one can just walk through.",
    arrows: [
      { orig: "g5", dest: "g6", brush: "g" }
    ],
    squares: [
      { square: "f7", brush: "r" }, { square: "h7", brush: "r" }
    ],
    steps: [
      {
        move: "g6",
        text: "Start with the middle pawn. g6 forces Black to react — their structure is about to crack.",
        arrows: [{ orig: "g5", dest: "g6", brush: "g" }]
      },
      { move: "hxg6" },
      {
        move: "f6",
        text: "Don’t take back — that’s too polite. Push f6 and throw another pawn into the chaos to clear the path.",
        arrows: [{ orig: "f5", dest: "f6", brush: "g" }],
        squares: [{ square: "h7", brush: "g" }, { square: "h8", brush: "g" }]
      },
      { move: "gxf6" },
      {
        move: "h6",
        text: "Perfect. The defense is gone and the h-file is open. Now just run — h6.",
        arrows: [{ orig: "h5", dest: "h6", brush: "g" }]
      },
      { move: "f5" },
      {
        move: "h7",
        text: "Ignore their counterplay. They’re too slow. Keep pushing with h7.",
        arrows: [{ orig: "h6", dest: "h7", brush: "g" }]
      },
      { move: "f4" },
      {
        move: "h8=Q",
        text: "Queen. Two pawns gone, but you win the race easily.",
        arrows: [{ orig: "h7", dest: "h8", brush: "g" }],
        squares: []
      }
    ]
  },

  {
    id: "kp-l5-03",
    name: "The Chain Breaker",
    orientation: "white",
    failMessage: "You played it safe — and got stuck. This position only opens if you’re willing to sacrifice.",
    fen: "k7/5p2/4pPp1/6P1/7P/8/8/K7 w - - 0 1",
    concept:
      "Everything is locked. Your king isn’t helping, so the pawns have to solve this themselves.\n\n" +
      "If you just shuffle around, nothing ever changes. To win, you have to break the chain — and that means sacrifices.\n\n" +
      "One pawn goes, then another, and suddenly the whole structure collapses.",
    arrows: [
      { orig: "h4", dest: "h5", brush: "g" }
    ],
    squares: [
      { square: "g6", brush: "r" }, { square: "f7", brush: "r" }
    ],
    steps: [
      {
        move: "h5",
        text: "Start by throwing h5. We need to destabilize the structure immediately.",
        arrows: [{ orig: "h4", dest: "h5", brush: "g" }]
      },
      { move: "gxh5" },
      {
        move: "g6",
        text: "Keep going. g6 is another sacrifice, pulling defenders away and clearing the path.",
        arrows: [{ orig: "g5", dest: "g6", brush: "g" }]
      },
      { move: "fxg6" },
      {
        move: "f7",
        text: "And now everything falls apart. The f-pawn is free — just run.",
        arrows: [{ orig: "f6", dest: "f7", brush: "g" }],
        squares: [{ square: "f7", brush: "g" }, { square: "f8", brush: "g" }]
      },
      { move: "Kb7" },
      {
        move: "f8=Q",
        text: "Queen. Two clean sacrifices and the position is completely won.",
        arrows: [{ orig: "f7", dest: "f8", brush: "g" }],
        squares: []
      }
    ]
  },

  {
    id: "kp-l5-04",
    name: "The Bypass",
    orientation: "white",
    failMessage: "You rushed it. If you grab the pawn too early, it turns into a problem instead of a target.",
    fen: "8/8/5k2/8/p7/8/1PK5/8 w - - 0 1",
    concept:
      "That a-pawn looks scary, but don’t panic.\n\n" +
      "If you try to deal with it head-on, you mess up your position. Instead, we bypass it — step back, let it move, then go around it.\n\n" +
      "Once it’s stuck, it’s not dangerous anymore. It’s just food.",
    arrows: [
      { orig: "c2", dest: "b1", brush: "g" }
    ],
    squares: [
      { square: "a3", brush: "r" }, { square: "a2", brush: "r" }
    ],
    steps: [
      {
        move: "Kb1",
        text: "Step back first. This looks weird, but it sets everything up.",
        arrows: [{ orig: "c2", dest: "b1", brush: "g" }],
        squares: []
      },
      { move: "a3" },
      {
        move: "b3",
        text: "Now bypass it. Push b3 and the pawn is completely stuck — it’s not going anywhere.",
        arrows: [{ orig: "b2", dest: "b3", brush: "g" }],
        squares: [{ square: "a3", brush: "r" }]
      },
      { move: "Ke5" },
      {
        move: "Ka2",
        text: "Now we go collect it. Bring the king over to a2.",
        arrows: [{ orig: "b1", dest: "a2", brush: "g" }]
      },
      { move: "Kf4" },
      {
        move: "Kxa3",
        text: "And it’s gone. Threat neutralized, and your pawn will win the game.",
        arrows: [{ orig: "a2", dest: "a3", brush: "g" }]
      }
    ]
  },

  {
    id: "kp-l5-05",
    name: "Fox in the Henhouse",
    orientation: "white",
    failMessage: "You didn’t drag the king away. If Black stays near those pawns, you never break through.",
    fen: "8/8/1pk5/p5p1/P1K5/6P1/7P/8 w - - 0 1",
    concept:
      "Black’s king is perfectly placed to defend the queenside. If you go straight at those pawns, nothing happens.\n\n" +
      "So we don’t. We distract it.\n\n" +
      "The h-pawn is a decoy — we send it up the board to drag Black’s king far away. Then our king walks in and cleans everything up.",
    arrows: [
      { orig: "h2", dest: "h4", brush: "g" }
    ],
    squares: [{ square: "b6", brush: "r" }, { square: "a5", brush: "r" }],
    steps: [
      { move: "h4", text: "Start the distraction. Push h4 and tempt Black’s king to come over.", arrows: [{ orig: "h2", dest: "h4", brush: "g" }] },
      { move: "gxh4" },
      { move: "gxh4", text: "Recapture — now the pawn keeps going.", arrows: [{ orig: "g3", dest: "h4", brush: "g" }] },
      { move: "Kd6" },
      {
        move: "h5",
        text: "Now run. Without this setup, Black’s king would catch it — this is why the idea works.",
        arrows: [{ orig: "h4", dest: "h5", brush: "g" }],
        squares: [
          { square: "e5", brush: "b" }, { square: "f5", brush: "b" }, { square: "g5", brush: "b" }, { square: "h5", brush: "b" },
          { square: "e6", brush: "b" }, { square: "f6", brush: "b" }, { square: "g6", brush: "b" }, { square: "h6", brush: "b" },
          { square: "e7", brush: "b" }, { square: "f7", brush: "b" }, { square: "g7", brush: "b" }, { square: "h7", brush: "b" },
          { square: "e8", brush: "b" }, { square: "f8", brush: "b" }, { square: "g8", brush: "b" }, { square: "h8", brush: "b" }
        ]
      },
      { move: "Ke6" },
      { move: "h6", text: "Keep it simple — just keep pushing.", arrows: [{ orig: "h5", dest: "h6", brush: "g" }], squares: [
          { square: "f6", brush: "b" }, { square: "g6", brush: "b" }, { square: "h6", brush: "b" },
          { square: "f7", brush: "b" }, { square: "g7", brush: "b" }, { square: "h7", brush: "b" },
          { square: "f8", brush: "b" }, { square: "g8", brush: "b" }, { square: "h8", brush: "b" }
        ]
      },
      { move: "Kf6" },
      { move: "h7", text: "One more step.", arrows: [{ orig: "h6", dest: "h7", brush: "g" }], squares: [
          { square: "g7", brush: "b" }, { square: "h7", brush: "b" },
          { square: "g8", brush: "b" }, { square: "h8", brush: "b" }
        ]
      },
      { move: "Kg7" },
      { move: "h8=Q+", text: "Queen — and with check. Nice bonus.", arrows: [{ orig: "h7", dest: "h8", brush: "g" }], squares: [] },
      { move: "Kxh8" },
      {
        move: "Kb5",
        text: "Now the real plan. Their king is stuck on the other side — ours walks in and takes everything.",
        arrows: [{ orig: "c4", dest: "b5", brush: "g" }],
        squares: [{ square: "b6", brush: "r" }, { square: "a5", brush: "r" }]
      },
      { move: "Kg7" },
      { move: "Kxb6", text: "First pawn gone.", arrows: [{ orig: "b5", dest: "b6", brush: "g" }] },
      { move: "Kf7" },
      { move: "Kxa5", text: "Second one too. This is completely winning.", arrows: [{ orig: "b6", dest: "a5", brush: "g" }] },
      { move: "Ke7" },
      { move: "Kb6", text: "Bring the king up to support the pawn.", arrows: [{ orig: "a5", dest: "b6", brush: "g" }] },
      { move: "Kd7" },
      { move: "Kb7", text: "Take the opposition — Black’s king is locked out.", arrows: [{ orig: "b6", dest: "b7", brush: "g" }], squares: [{ square: "c8", brush: "g" }] },
      { move: "Kd6" },
      { move: "a5", text: "And now it’s just a free promotion.", arrows: [{ orig: "a4", dest: "a5", brush: "g" }] }
    ]
  },

  {
    id: "kp-l5-06",
    name: "The Outside Pawn Flip",
    orientation: "black",
    failMessage: "You missed it. Without b4, White’s pawns just roll you.",
    fen: "8/8/6kp/1p6/5P2/1P6/P6K/8 b - - 0 1",
    concept:
      "Looks bad at first — down a pawn and under pressure.\n\n" +
      "But the h-pawn is the key. It’s far away from the queenside pawns, which means it can distract White’s king.\n\n" +
      "First, though, we need one precise move to stop the queenside from collapsing.",
    arrows: [
      { orig: "b5", dest: "b4", brush: "g" }
    ],
    squares: [{ square: "a2", brush: "r" }, { square: "b3", brush: "r" }],
    steps: [
      {
        move: "b4",
        text: "Play b4 — this is the only move. It freezes White’s pawns and holds everything together.",
        arrows: [{ orig: "b5", dest: "b4", brush: "g" }],
        squares: []
      },
      { move: "Kg3" },
      { move: "Kf5", text: "Activate the king immediately.", arrows: [{ orig: "g6", dest: "f5", brush: "g" }] },
      { move: "Kf3" },
      {
        move: "h5",
        text: "Start pushing the h-pawn. This is the distraction plan.",
        arrows: [{ orig: "h6", dest: "h5", brush: "g" }],
        squares: [{ square: "h2", brush: "b" }]
      },
      { move: "Kg3" },
      { move: "h4+", text: "Sacrifice it. This pulls White’s king out of position.", arrows: [{ orig: "h5", dest: "h4", brush: "g" }] },
      { move: "Kxh4" },
      { move: "Kxf4", text: "Grab the center pawn — now our king is miles better.", arrows: [{ orig: "f5", dest: "f4", brush: "g" }] },
      { move: "Kh5" },
      { move: "Ke3", text: "Now sprint. Queenside is the real target.", arrows: [{ orig: "f4", dest: "e3", brush: "g" }] },
      { move: "Kg4" },
      { move: "Kd3", text: "Keep going — every move matters.", arrows: [{ orig: "e3", dest: "d3", brush: "g" }] },
      { move: "Kf4" },
      { move: "Kc3", text: "Almost there.", arrows: [{ orig: "d3", dest: "c3", brush: "g" }] },
      { move: "Ke3" },
      { move: "Kb2", text: "Closing in.", arrows: [{ orig: "c3", dest: "b2", brush: "g" }] },
      { move: "Kd3" },
      { move: "Kxa2", text: "First pawn collected.", arrows: [{ orig: "b2", dest: "a2", brush: "g" }] },
      { move: "Kc2" },
      { move: "Ka3", text: "Nice zugzwang — White runs out of moves.", arrows: [{ orig: "a2", dest: "a3", brush: "g" }] },
      { move: "Kc1" },
      { move: "Kxb3", text: "Second pawn gone.", arrows: [{ orig: "a3", dest: "b3", brush: "g" }] },
      { move: "Kb1" },
      { move: "Ka3", text: "Now escort the pawn.", arrows: [{ orig: "b3", dest: "a3", brush: "g" }] },
      { move: "Ka1" },
      { move: "b3", text: "Push.", arrows: [{ orig: "b4", dest: "b3", brush: "g" }] },
      { move: "Kb1" },
      { move: "b2", text: "Almost there.", arrows: [{ orig: "b3", dest: "b2", brush: "g" }] },
      { move: "Kc2" },
      { move: "Ka2", text: "And that’s it — White is completely locked out.", arrows: [{ orig: "a3", dest: "a2", brush: "g" }] }
    ]
  },

  {
    id: "kp-l5-07",
    name: "Building the Decoy",
    orientation: "white",
    failMessage: "Wrong pawn. If you don’t create the c-pawn decoy, Black’s king just sits there and holds everything.",
    fen: "8/p6p/3p2p1/1p1k1p2/5P2/3K2PP/PPP5/8 w - - 0 33",
    concept:
      "Everything is locked. Nobody can break through, so this turns into a patience battle.\n\n" +
      "We don’t rush — we make waiting moves until Black runs out first. Then we walk our king in and create a passed pawn on the c-file.\n\n" +
      "That pawn isn’t the hero — it’s the decoy. It drags Black’s king away while we clean up the other side.",
    arrows: [
      { orig: "b2", dest: "b4", brush: "g" }
    ],
    steps: [
      { move: "b4", text: "Start by creating tension. Nobody can ignore this forever.", arrows: [{ orig: "b2", dest: "b4", brush: "g" }] },
      { move: "a6" },
      { move: "h4", text: "Burn a waiting move on the kingside. We’re in no rush.", arrows: [{ orig: "h3", dest: "h4", brush: "g" }] },
      { move: "h6" },
      { move: "a3", text: "Another waiting move. We’re slowly running Black out of useful moves.", arrows: [{ orig: "a2", dest: "a3", brush: "g" }] },
      { move: "h5" },
      { move: "c3", text: "Final waiting move. Black has nothing left and is forced to move the king.", arrows: [{ orig: "c2", dest: "c3", brush: "g" }] },
      { move: "Ke6" },
      { move: "Kd4", text: "There it is — they blinked. Now our king walks in.", arrows: [{ orig: "d3", dest: "d4", brush: "g" }], squares: [{ square: "d4", brush: "g" }] },
      { move: "Ke7" },
      { move: "Kd5", text: "Keep going. Central king = everything under control.", arrows: [{ orig: "d4", dest: "d5", brush: "g" }] },
      { move: "Kd7" },
      {
        move: "c4",
        text: "Now we break through. c4 creates the outside passer — this is the whole plan.",
        arrows: [{ orig: "c3", dest: "c4", brush: "g" }],
        squares: [{ square: "c5", brush: "b" }]
      },
      { move: "bxc4" },
      { move: "Kxc4", text: "Recapture and now the b-pawn becomes the decoy. This is the one Black has to chase.", arrows: [{ orig: "d5", dest: "c4", brush: "g" }] },
      { move: "Kc6" },
      { move: "a4", text: "Give your pawn space to run. No rush, just clean technique.", arrows: [{ orig: "a3", dest: "a4", brush: "g" }] },
      { move: "d5+" },
      { move: "Kd4", text: "Stay calm. Step back and keep control.", arrows: [{ orig: "c4", dest: "d4", brush: "g" }] },
      { move: "Kd6" },
      { move: "b5", text: "Now the decoy runs. Black’s king has to follow it — they can’t ignore this.", arrows: [{ orig: "b4", dest: "b5", brush: "g" }] },
      { move: "a5" },
      { move: "b6", text: "Keep pushing. This pawn is doing its job perfectly.", arrows: [{ orig: "b5", dest: "b6", brush: "g" }] },
      { move: "Kc6" },
      {
        move: "Ke5",
        text: "While they chase, we switch targets. Head straight for the weak pawns — this is free.",
        arrows: [{ orig: "d4", dest: "e5", brush: "g" }],
        squares: [{ square: "d5", brush: "r" }]
      },
      { move: "Kb7" },
      { move: "Kxd5", text: "First pawn picked up.", arrows: [{ orig: "e5", dest: "d5", brush: "g" }] },
      { move: "Kxb6" },
      { move: "Kd6", text: "Take over the position completely.", arrows: [{ orig: "d5", dest: "d6", brush: "g" }] },
      { move: "Ka6" },
      { move: "Kc6", text: "Cut the king off. They’re stuck watching now.", arrows: [{ orig: "d6", dest: "c6", brush: "g" }], squares: [{ square: "b7", brush: "r" }] },
      { move: "Ka7" },
      { move: "Kb5", text: "And now we collect the last pawn. The decoy did its job perfectly.", arrows: [{ orig: "c6", dest: "b5", brush: "g" }] }
    ]
  },

  {
    id: "kp-l5-08",
    name: "Promotion With Check",
    orientation: "white",
    failMessage: "Too slow. If you don’t break through immediately, that h-pawn queens first and it’s game over.",
    fen: "8/p7/P3K3/1P6/4k3/7p/8/8 w - - 0 1",
    concept:
      "This is a race — and honestly, it looks scary.\n\n" +
      "If you try to chase their pawn, you lose. So instead, we explode the queenside and win the race.\n\n" +
      "The key detail? Our promotion comes with check, and that single tempo changes everything.",
    arrows: [
      { orig: "b5", dest: "b6", brush: "g" }
    ],
    squares: [
      { square: "h3", brush: "r" }, { square: "h2", brush: "r" }, { square: "h1", brush: "r" }
    ],
    steps: [
      {
        move: "b6",
        text: "Break it open immediately. b6 forces the file open — no slow play here.",
        arrows: [{ orig: "b5", dest: "b6", brush: "g" }]
      },
      { move: "axb6" },
      {
        move: "a7",
        text: "Perfect. Now the path is clear — just run.",
        arrows: [{ orig: "a6", dest: "a7", brush: "g" }]
      },
      { move: "h2" },
      {
        move: "a8=Q+",
        text: "Queen with check. That “+” is everything — it buys the tempo we need.",
        arrows: [{ orig: "a7", dest: "a8", brush: "g" }]
      },
      { move: "Ke3" },
      {
        move: "Qh1",
        text: "Nice and simple — block the pawn. It’s completely stuck now.",
        arrows: [{ orig: "a8", dest: "h1", brush: "g" }],
        squares: [{ square: "h1", brush: "g" }]
      },
      { move: "Ke2" },
      {
        move: "Qxh2+",
        text: "And clean it up. Threat gone, game won.",
        arrows: [{ orig: "h1", dest: "h2", brush: "g" }],
        squares: []
      }
    ]
  },

  {
    id: "kp-l5-10",
    name: "The Rook Pawn Curse",
    orientation: "white",
    failMessage: "You tried to force it. Rook pawns don’t care — this is a draw if the king reaches the corner.",
    fen: "8/8/5k1K/7P/8/8/8/8 w - - 0 1",
    concept:
      "Rook pawns are cursed. Seriously.\n\n" +
      "Even with perfect play, if the defending king reaches the corner, you can’t win. The corner becomes a fortress and there’s no way to push them out without stalemating them.\n\n" +
      "If Black gets to h8, it’s over — not for them, for you.",
    arrows: [
      { orig: "h6", dest: "h7", brush: "g" }
    ],
    squares: [
      { square: "h8", brush: "r" }, { square: "g8", brush: "r" }
    ],
    steps: [
      {
        move: "Kh7",
        text: "Step aside and try to make progress.",
        arrows: [{ orig: "h6", dest: "h7", brush: "g" }]
      },
      { move: "Kf7", text: "Black holds the opposition and doesn’t budge." },
      {
        move: "h6",
        text: "Push and hope for something…",
        arrows: [{ orig: "h5", dest: "h6", brush: "g" }]
      },
      { move: "Kf8" },
      {
        move: "Kg6",
        text: "Try to outflank and take control.",
        arrows: [{ orig: "h7", dest: "g6", brush: "g" }]
      },
      { move: "Kg8", text: "Too late. The king reaches the corner — this is cooked.", squares: [{ square: "h8", brush: "r" }] },
      {
        move: "h7+",
        text: "Push with check. Feels promising… but it isn’t.",
        arrows: [{ orig: "h6", dest: "h7", brush: "g" }]
      },
      { move: "Kh8", text: "And now they’re planted in front of the pawn." },
      {
        move: "Kh6",
        text: "If you move away, you lose the pawn. If you stay… stalemate. Nothing left to do.",
        arrows: [{ orig: "g6", dest: "h6", brush: "g" }],
        squares: [{ square: "h8", brush: "r" }]
      }
    ]
  },

  {
    id: "kp-l5-11",
    name: "The Old Bait and Switch",
    orientation: "white",
    failMessage: "Too early. If you don’t bring the king up first, the trick doesn’t work.",
    fen: "8/k7/P7/1P6/8/1K6/8/8 w - - 0 1",
    concept:
      "Two pawns look strong, but Black’s king is right there stopping everything.\n\n" +
      "So we don’t push blindly. First we bring the king up, then we sacrifice the a-pawn as bait.\n\n" +
      "While Black is busy grabbing it, the b-pawn just walks through.",
    arrows: [
      { orig: "b3", dest: "b4", brush: "g" }
    ],
    squares: [
      { square: "a7", brush: "b" }
    ],
    steps: [
      {
        move: "Kb4",
        text: "Bring the king up first. No rush — setup matters.",
        arrows: [{ orig: "b3", dest: "b4", brush: "g" }]
      },
      { move: "Kb6", text: "Black moves in to stop you." },
      {
        move: "a7",
        text: "Now the bait. This pawn is not surviving — and that’s fine.",
        arrows: [{ orig: "a6", dest: "a7", brush: "g" }],
        squares: [{ square: "a7", brush: "b" }]
      },
      { move: "Kxa7" },
      {
        move: "Kc5",
        text: "Cut the king off immediately. Now they can’t get back in time.",
        arrows: [{ orig: "b4", dest: "c5", brush: "g" }],
        squares: [{ square: "c6", brush: "b" }]
      },
      { move: "Kb7" },
      {
        move: "b6",
        text: "Push. This pawn is the real winner.",
        arrows: [{ orig: "b5", dest: "b6", brush: "g" }],
        squares: []
      },
      { move: "Kb8" },
      {
        move: "Kd6",
        text: "Careful — go around, not straight in. This keeps control.",
        arrows: [{ orig: "c5", dest: "d6", brush: "g" }]
      },
      { move: "Kc8" },
      {
        move: "Kc6",
        text: "Now take the opposition. Black is getting pushed back step by step.",
        arrows: [{ orig: "d6", dest: "c6", brush: "g" }],
        squares: [{ square: "c7", brush: "b" }]
      },
      { move: "Kb8" },
      {
        move: "b7",
        text: "Almost there. Just keep pushing.",
        arrows: [{ orig: "b6", dest: "b7", brush: "g" }],
        squares: []
      },
      { move: "Ka7" },
      {
        move: "Kc7",
        text: "Lock it down. The king controls everything now.",
        arrows: [{ orig: "c6", dest: "c7", brush: "g" }],
        squares: [{ square: "b8", brush: "g" }]
      },
      { move: "Ka6" },
      {
        move: "b8=Q",
        text: "Queen. The bait worked exactly as planned.",
        arrows: [{ orig: "b7", dest: "b8", brush: "g" }],
        squares: []
      }
    ]
  },

  {
    id: "kp-l5-09",
    name: "The Fatal Race",
    orientation: "white",
    failMessage: "Wrong timing. If you don’t waste a move first, Black blocks you and the whole plan falls apart.",
    fen: "8/2p1Pk2/5P2/8/3p1K2/8/8/8 w - - 0 1",
    concept:
      "This is a race, but it’s not just about speed — it’s about timing.\n\n" +
      "If you rush in, Black’s king lands exactly where it needs to and blocks you.\n\n" +
      "So we do something weird: we waste a move. That tiny delay throws off the whole position — and suddenly Black is one step too slow.",
    arrows: [
      { orig: "f4", dest: "f3", brush: "g" }
    ],
    squares: [
      { square: "d7", brush: "r" }, { square: "d6", brush: "b" }
    ],
    steps: [
      {
        move: "Kf3",
        text: "Step back. Yes, backwards — we’re fixing the timing.",
        arrows: [{ orig: "f4", dest: "f3", brush: "g" }],
        squares: []
      },
      { move: "c6" },
      { move: "Kf4", text: "Step right back. Tempo burned, trap set.", arrows: [{ orig: "f3", dest: "f4", brush: "g" }] },
      { move: "c5" },
      { move: "Ke4", text: "Now go. The race starts for real.", arrows: [{ orig: "f4", dest: "e4", brush: "g" }] },
      { move: "Ke8" },
      { move: "Kd5", text: "Pressure the pawns and keep advancing.", arrows: [{ orig: "e4", dest: "d5", brush: "g" }] },
      { move: "Kd7" },
      {
        move: "Kc4",
        text: "Don’t rush the capture — step aside and put Black in zugzwang.",
        arrows: [{ orig: "d5", dest: "c4", brush: "g" }],
        squares: [{ square: "d7", brush: "r" }]
      },
      { move: "Ke8" },
      { move: "Kxc5", text: "Now take it.", arrows: [{ orig: "c4", dest: "c5", brush: "g" }] },
      { move: "d3" },
      { move: "Kd6", text: "Perfect square. Everything is coming together.", arrows: [{ orig: "c5", dest: "d6", brush: "g" }], squares: [{ square: "d6", brush: "g" }] },
      { move: "d2" },
      { move: "Ke6", text: "Black promotes… but it doesn’t matter.", arrows: [{ orig: "d6", dest: "e6", brush: "g" }] },
      { move: "d1=Q" },
      {
        move: "f7#",
        text: "And that’s checkmate. They got a queen, you got the king.",
        arrows: [{ orig: "f6", dest: "f7", brush: "g" }],
        squares: [{ square: "e8", brush: "r" }]
      }
    ]
  }
];