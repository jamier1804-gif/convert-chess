import type { Drill } from '$lib/types';

export const greekGiftL2Drills: Drill[] = [
  {
    id: "gg-l1-ch6",
    name: "The Slow Burn",
    failMessage: "Smash your bishop into h7. You must destroy the pawn shield to begin the attack, even if you can't mate immediately.",
    orientation: "white",
    fen: "r1bq1rk1/pp1n1ppp/1bp1p3/8/3P1B2/2PB1N2/PP3PPP/R2QR1K1 w - - 0 1",
    concept:
      "**The slow burn** is a Greek Gift where the immediate mate is blocked, but your positional dominance gives you time to bring up heavy reinforcements.\n\n" +
      "Black can temporarily defend the h7 square by rushing their knight to f6. However, your pieces are so well-coordinated that this defense only delays the inevitable.\n\n" +
      "Smash your bishop into h7 to rip open the pawn shield. Once the initial wave hits, you will methodically march your bishop and rook into the attack to completely suffocate the king.",
    arrows: [
      { orig: "d3", dest: "h7", brush: "g" }
    ],
    steps: [
      {
        move: "Bxh7+",
        text: "The bishop crashes through the defenses. You are trading a piece to permanently strip the king of its pawn cover."
      },
      {
        move: "Kxh7",
        auto: true
      },
      {
        move: "Ng5+",
        text: "The knight jumps in with check. The naked king retreats to the corner to hide from the incoming queen."
      },
      {
        move: "Kg8",
        auto: true
      },
      {
        move: "Qh5",
        text: "Swing the queen to the h-file. You threaten an instant mate, forcing Black's knight to desperately plug the hole on f6."
      },
      {
        move: "Nf6",
        auto: true
      },
      {
        move: "Qh4",
        text: "Step the queen back to h4. You maintain absolute control over the h-file while keeping Black's entire kingside paralyzed."
      },
      {
        move: "Re8",
        auto: true
      },
      {
        move: "Be5",
        text: "Bring the bishop to e5. You are suffocating the defending knight and cutting off any hope of the king escaping toward the center."
      },
      {
        move: "Qe7",
        auto: true
      },
      {
        move: "Re3",
        text: "Lift the rook to the third rank. Your minor pieces are holding Black down while the heavy artillery rolls in for the finish."
      },
      {
        move: "Bd8",
        auto: true
      },
      {
        move: "Rh3",
        text: "The rook slides over to the h-file. Checkmate on h8 is now completely unstoppable, and Black is going to die with an extra piece in their pocket.",
        arrows: [
          { orig: "h3", dest: "h8", brush: "r" },
          { orig: "h4", dest: "h8", brush: "r" }
        ],
        squares: [
          { square: "h8", brush: "r" }
        ]
      }
    ]
    },
    {
    id: "gg-l1-ch7",
    name: "The Diagonal Pivot",
    failMessage: "Smash your bishop into h7. Even with the standard h5 entry guarded, you have another route to break the king.",
    orientation: "white",
    fen: "r1bqnrk1/pp3ppp/n7/2p1P3/3p4/3B1N2/PPP1QPPP/R1B1R1K1 w - - 0 1",
    concept:
      "**The diagonal pivot** bypasses a stubborn defense by attacking from an unexpected angle. Normally, a Greek Gift relies on the queen reaching h5, but Black's c8 bishop is wide awake and ready to block with Bf5.\n\n" +
      "Smash your bishop into h7 anyway. Instead of rushing to the h-file, you are going to route your queen through e4, tearing open the defense before finishing with a spectacular tactical trick.",
    arrows: [
      { orig: "d3", dest: "h7", brush: "g" },
      { orig: "e2", dest: "e4", brush: "b" }
    ],
    squares: [
      { square: "c8", brush: "y" },
      { square: "f5", brush: "y" }
    ],
    steps: [
      {
        move: "Bxh7+",
        text: "The bishop violently removes the pawn shield. Black accepts the sacrifice, trusting their light-squared bishop to hold the defense together."
      },
      {
        move: "Kxh7",
        auto: true
      },
      {
        move: "Ng5+",
        text: "The knight leaps in with check. The king retreats to the corner to hide from the incoming artillery."
      },
      {
        move: "Kg8",
        auto: true
      },
      {
        move: "Qe4",
        text: "Swing the queen up to e4. You threaten mate on h7 while dodging Black's intended Bf5 defense, forcing them to push their f-pawn to block the diagonal."
      },
      {
        move: "f5",
        auto: true
      },
      {
        move: "Qh4",
        text: "Now the queen slides over to the h-file to renew the mate threat. Black frantically shuffles their rook to clear a flight square for the king."
      },
      {
        move: "Rf7",
        auto: true
      },
      {
        move: "Qh8+",
        text: "The ultimate decoy sacrifice. You hurl your queen directly into the corner, physically dragging the king onto a fatal light square."
      },
      {
        move: "Kxh8",
        auto: true
      },
      {
        move: "Nxf7+",
        text: "The knight strikes with a royal fork. The entire mating attack was a setup to trap the king and the queen at the same time."
      },
      {
        move: "Kg8",
        auto: true
      },
      {
        move: "Nxd8",
        text: "Scoop up the queen. You turned a defended mating net into a massive material advantage and a completely winning endgame.",
        squares: [
          { square: "d8", brush: "r" }
        ]
      }
    ]
  },

  {
    id: "gg-l1-ch8",
    name: "The Prepared Defense",
    failMessage: "Smash your bishop into h7. Even though Black has an escape square ready, your attack is too fast to survive.",
    orientation: "white",
    fen: "rnbqr1k1/pp1n1ppp/4p3/2ppP3/3P4/2PB1N2/PP3PPP/R1BQR1K1 w - - 0 1",
    concept:
      "**A prepared defense** relies on having an escape route ready before the attack even begins. Black's rook is already sitting on e8, meaning the f8 square is wide open for the king to run or a knight to block.\n\n" +
      "It looks like the standard Greek Gift might be too slow. Smash your bishop into h7 anyway.\n\n" +
      "Because your e1 rook is perfectly placed to swing into the attack, you can prove that a shattered pawn shield is fatal even if the defender saves a tempo.",
    arrows: [
      { orig: "d3", dest: "h7", brush: "g" },
      { orig: "e1", dest: "e3", brush: "b" }
    ],
    squares: [
      { square: "e8", brush: "y" },
      { square: "f8", brush: "y" }
    ],
    steps: [
      {
        move: "Bxh7+",
        text: "The bishop obliterates the pawn shield. Black accepts the sacrifice, trusting their pre-built escape route to keep them alive."
      },
      {
        move: "Kxh7",
        auto: true
      },
      {
        move: "Ng5+",
        text: "The knight jumps in with check. The naked king retreats to the corner, eyeing that open f8 square to survive the incoming queen."
      },
      {
        move: "Kg8",
        auto: true
      },
      {
        move: "Qh5",
        text: "Swing the queen to the h-file to threaten mate. Because their rook already moved, Black uses the free f8 square to drop a knight back and plug the hole."
      },
      {
        move: "Nf8",
        auto: true
      },
      {
        move: "Re3",
        text: "Lift your rook to the third rank. Black's knight successfully blocked the queen, but they have absolutely no answer for the heavy artillery rolling over to the h-file to finish the job.",
        arrows: [
          { orig: "e3", dest: "h3", brush: "r" },
          { orig: "h3", dest: "h8", brush: "r" }
        ]
      }
    ]
  },

  {
    id: "gg-l1-ch9",
    name: "The Center Execution",
    failMessage: "Slide your queen to g4. You need to align heavy artillery with the king to set up a devastating discovered attack.",
    orientation: "white",
    fen: "r1bq1r2/4npp1/ppn1p1k1/2ppP1N1/3P1B2/2P5/P1P2PPP/R2Q1RK1 w - - 1 3",
    concept:
      "**The king hunt** begins when the monarch steps out of the castle. Black marched the king to g6 to dodge the immediate Greek Gift mating net, relying on the center pawns for cover.\n\n" +
      "Your g5 knight is beautifully placed, but minor pieces alone won't finish the job. You need to bring heavy artillery to the g-file to bust the king wide open.\n\n" +
      "Slide your queen to g4. You are aligning directly with the king to threaten a lethal discovered attack, forcing Black to panic and create fatal weaknesses.",
    arrows: [
      { orig: "d1", dest: "g4", brush: "g" },
      { orig: "g4", dest: "g6", brush: "r" }
    ],
    steps: [
      {
        move: "Qg4",
        text: "The queen slides over to the g-file. You are staring straight down at the king, threatening a lethal discovered check the moment your knight moves."
      },
      {
        move: "f5",
        auto: true
      },
      {
        move: "Qg3",
        text: "Tuck the queen to g3. The discovered check threat is renewed, forcing Black to frantically swing their own queen over to hold the fragile defense."
      },
      {
        move: "Qe8",
        auto: true
      },
      {
        move: "h4",
        text: "March the h-pawn up the board. When your pieces are blocked, you bring up the infantry to pry the king out of its defensive shell."
      },
      {
        move: "Rh8",
        auto: true
      },
      {
        move: "Nxe6+",
        text: "The knight leaps to e6. This unleashes the discovered check from your queen while simultaneously hitting the king, ripping the position wide open."
      },
      {
        move: "Kf7",
        auto: true
      },
      {
        move: "Qxg7+",
        text: "The queen crashes into g7. The king's defensive wall is gone, and it is forced to step blindly into the center of the board."
      },
      {
        move: "Kxe6",
        auto: true
      },
      {
        move: "Qf6+",
        text: "Keep up the relentless pressure. Check from f6 to shove the king even further into the open."
      },
      {
        move: "Kd7",
        auto: true
      },
      {
        move: "Qd6#",
        text: "Checkmate. You dragged the king out of its castle and executed it in the center. Your e5 wedge pawn perfectly supports the queen for the final blow.",
        arrows: [
          { orig: "e5", dest: "d6", brush: "b" }
        ],
        squares: [
          { square: "d7", brush: "r" },
          { square: "c7", brush: "r" },
          { square: "e7", brush: "r" },
          { square: "c6", brush: "r" },
          { square: "e6", brush: "r" }
        ]
      }
    ]
  },

  
]