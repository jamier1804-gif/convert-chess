import type { Drill } from '$lib/types';

export const discoveredAttackL3Drills: Drill[] = [
  {
    id: "da-l3-ch1",
    name: "The Queen's Last Stand",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "5r2/p1k3q1/2p1pnp1/1p2P2p/2nP4/2P3Q1/PP4P1/2K2R2 w - - 0 37",
    concept:
      "This pawn push is essentially a tactical lightning bolt. You capture on f6, and suddenly your rook on f1 is checking the king through the fog.\n\n" +
      "Black has to scramble to save their king, which leaves their queen on g7 completely high and dry. **This is cooked** for them.",
    arrows: [
      { orig: "e5", dest: "f6", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "exf6+", text: "Pawn takes on f6 with check. The king has to bail, and that queen is now standing on a very dangerous square. **Don't get fancy**." },
      { move: "Kd7", auto: true },
      { move: "fxg7", text: "Take the queen. They can check you with the rook, but you're up a full queen—the math just doesn't work for them anymore." },
      { move: "Rxf1+", auto: true },
      { move: "Kc2", text: "Step the king away. You've got the material and the win. **This is free**." },
    ]
  },

  {
    id: "da-l3-ch2",
    name: "The Knight Fork Mating Net",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "r1bb2k1/2p3pp/ppPp3q/3P1p2/1P1NpP1n/2N1P1P1/P1Q1BR2/R6K b - - 0 22",
    concept:
      "Your knight is about to go on a very aggressive field trip. By jumping to f3, you're delivering a discovered check from the queen while the knight itself starts eyeing escape squares.\n\n" +
      "We're herding the king into the open. **They're too slow** to build a defense once this starts.",
    arrows: [
      { orig: "h4", dest: "f3", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Nf3+", text: "Knight to f3. It's check, and the king is forced to g2. The trap is officially set." },
      { move: "Kg2", auto: true },
      { move: "Qh2+", text: "Slide the queen in with another check. We're just herding the king into his final destination now." },
      { move: "Kf1", auto: true },
      { move: "Qg1#", text: "And that's mate. The knight on f3 covers the exit, and the queen finishes the job. **Easy win**." },
    ]
  },

  {
    id: "da-l3-ch3",
    name: "The Knight Sacrifice Ambush",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "r3k2r/pp3pp1/2n1p3/2bpPnP1/Q6p/2N5/PP1B2PP/R4R1K b kq - 0 16",
    concept:
      "This is a classic 'clearance' play. You're throwing your knight into the fire just to open up the h-file for your rook.\n\n" +
      "It looks like a sacrifice, but it's really just buying a ticket to a checkmate. **This is free** if you follow the lines.",
    arrows: [
      { orig: "f5", dest: "g3", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Ng3+", text: "Knight to g3 check. White has to take it—they literally have no other choice." },
      { move: "hxg3", auto: true },
      { move: "hxg3+", text: "Pawn takes back with a discovered check from the rook. The h-file is now a highway to mate." },
      { move: "Qh4", auto: true },
      { move: "Rxh4#", text: "Take the queen. That's mate. They thought they were winning a knight, but they were actually losing the game." },
    ]
  },

  {
    id: "da-l3-ch4",
    name: "The Discovered Check Squeeze",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "2r1k3/5ppp/1n2p3/pP6/Bp6/1P1P1P2/5KPP/2R5 w - - 0 32",
    concept:
      "We're starting with a forced trade to clear the board, and then we're using a discovered check to push our pawn toward the finish line.\n\n" +
      "By the time Black realizes what's happening, your pawn is basically a queen. **They're too slow** to stop the promotion.",
    arrows: [
      { orig: "c1", dest: "c8", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Rxc8+", text: "Smash the rook. Forced recapture incoming—keep the pressure on." },
      { move: "Nxc8", auto: true },
      { move: "b6+", text: "Pawn push with a discovered check from the bishop. The king has to scramble, and your path is clear." },
      { move: "Kd8", auto: true },
      { move: "b7", text: "One more step. That pawn is promoting and there's nothing they can do about it. **This is cooked**." },
    ]
  },

  {
    id: "da-l3-ch5",
    name: "The King's Last Stand",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "r2n3k/pbp1N3/1p2p2p/8/4P3/3B2R1/PPP5/1K6 w - - 8 28",
    concept:
      "This is a textbook mating net. Your rook delivers the first check to shove the king into the corner, and then your knight reveals the finishing blow.\n\n" +
      "It's a two-stage rocket of an attack. **They can't do anything about it** once the first check lands.",
    arrows: [
      { orig: "g3", dest: "g8", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Rg8+", text: "Rook to g8. Check. The king has to tuck itself into h7, which is exactly where we want it." },
      { move: "Kh7", auto: true },
      { move: "e5+", text: "Pawn to e5. This discovers a check from the knight. The net is closing, and it's looking very grim for Black." },
      { move: "Be4", auto: true },
      { move: "Bxe4#", text: "Take the bishop for mate. The king trapped itself in the corner. GGs." },
    ]
  }
];