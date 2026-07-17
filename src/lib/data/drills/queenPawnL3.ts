// src/lib/data/drills/queenPawnL3.ts
import type { Drill } from '$lib/types';

export const queenPawnL3Drills: Drill[] = [
  {
    id: "qp-l3-ch20",
    name: "The Bishop's Bait",
    failMessage: "Don't give up! Even in a theoretical draw, you can set a trap. If they promote while 'bunched up' with their King, you win on the spot.",
    orientation: "white",
    fen: "8/8/8/3K4/8/4Q3/2p5/1k6 w - - 0 1",
    concept: [
      "This is a high-level swindle. Theoretically, this is a draw because your King is outside the winning zone.",
      "However, if Black gets lazy and promotes while their King is on b1, they lose their 'breathing room.'",
      "By marching your King to b3 immediately after they promote, you create an inescapable mating net because the King and Queen are tripping over each other."
    ],
    arrows: [
      { orig: "d5", dest: "c4", brush: "g" },
      { orig: "c4", dest: "b3", brush: "g" }
    ],
    steps: [
      { move: "Qb3+", text: "Start with a check to see how they handle the pressure." },
      { move: "Ka1", text: "Black ducks into the corner." },
      { move: "Qe3", text: "Centralize the Queen to keep an eye on the pawn." },
      { move: "Kb1" },
      { move: "Qe4", text: "The pin! You're inviting them to make a mistake." },
      { move: "Kb2" },
      { move: "Qe2", text: "Pin it again. This is the moment of truth." },
      { 
        move: "Kb1", 
        text: "BLUNDER! By moving to b1, Black has 'bunched up' their pieces. Now you strike.",
        squares: [{ square: "b1", brush: "r" }, { square: "c1", brush: "r" }] // Highlight the bunched up squares
      },
      { move: "Kc4", text: "The King begins the sprint. Black thinks they can promote safely.", squares: [] },
      { move: "c1=Q+", text: "Black promotes with check! It looks like they've won, but wait..." },
      { 
        move: "Kb3", 
        text: "THE SWINDLE! By stepping to b3, you create a mating net that the new Queen can't stop. Black has no safe checks, and mate is unavoidable.",
        squares: [{ square: "b3", brush: "g" }]
      }
    ]
  },

  {
    id: "qp-l3-ch21",
    name: "The Grigoriev Skewer",
    failMessage: "Missed it! In this study, you don't win by force—you win by trickery. Look for the diagonal relationship between the two Kings.",
    orientation: "white",
    fen: "Q7/8/8/4K3/8/3k4/2p5/8 w - - 0 1",
    concept: [
      "This is an artistic masterpiece. Unlike our earlier drills, you aren't trying to block the pawn. Instead, you are using your Queen like a sniper.",
      "The goal is to lure the Black King to e2 and then check on g5, skewering the newly promoted Queen on c1.",
      "It’s a 'cute' theme, as the study says, but it proves that geometry is your best friend in the endgame."
    ],
    arrows: [
      { orig: "g5", dest: "c1", brush: "r" }
    ],
    steps: [
      { move: "Qd5+", text: "The only winning move. You must check from d5 to begin the manipulation." },
      { move: "Ke3", text: "Black tries the trickiest defense, hiding in the center." },
      { 
        move: "Qg2!", 
        text: "The quiet move that seals it! You ignore the pawn and focus on the squares. You are inviting Black to promote.",
        squares: [{ square: "g2", brush: "g" }]
      },
      { move: "c1=Q", text: "Black promotes! They think they've saved the draw.", squares: [] },
      { 
        move: "Qg5+", 
        text: "THE SKEWER! By checking on g5, you hit the King and the new Queen simultaneously. Black's King must move, and you'll snag the Queen on the next turn.",
        squares: [{ square: "g5", brush: "r" }, { square: "f4", brush: "r" }, { square: "e3", brush: "r" }, { square: "d2", brush: "r" }, { square: "c1", brush: "r" }]
      },
      { move: "Ke2", squares: [] },
      { move: "Qxc1", text: "Captured! The study is complete, and the win is yours." }
    ]
  },

  {
    id: "qp-l3-ch22",
    name: "The Pogosjants Paradox",
    failMessage: "Wait, what just happened? You promoted your pawn but ended up stalemated! Sometimes giving away your Queen is the only way to survive.",
    orientation: "white",
    fen: "8/7K/8/5P2/5k2/8/5p2/8 w - - 0 1",
    concept: [
      "In this study, White is the underdog fighting for a draw. Even though Black promotes first and enters the 'Winning Zone', White has a miraculous resource.",
      "By promoting your own pawn right into the path of the Black Queen, you force a capture that leaves your King with zero legal moves—an instant stalemate!"
    ],
    arrows: [
      { orig: "f7", dest: "f8", brush: "g" }
    ],
    steps: [
      { move: "f6", text: "Step 1: Start your own race. You need to get that pawn moving." },
      { move: "f1=Q", text: "Black promotes first. Usually, this is game over, but you have a plan." },
      { move: "f7", text: "Push to f7. You're daring Black to stop you." },
      { move: "Kg5", text: "Black moves their King into the 'Winning Zone' to prepare for the finish." },
      { 
        move: "f8=Q!", 
        text: "THE SACRIFICE! You promote to a Queen knowing full well it will be captured immediately.",
        squares: [{ square: "f8", brush: "g" }]
      },
      { 
        move: "Qxf8", 
        text: "STALEMATE! Because your King on h7 is boxed in by the new Queen on f8 and the King on g5, you have no moves. A brilliant draw!",
        squares: [{ square: "h7", brush: "r" }] // Highlight the trapped King
      }
    ]
  },

  {
    id: "qp-l3-ch23",
    name: "The Long Road Home",
    failMessage: "Don't panic just because your King is at the North Pole! Use the zigzag to freeze the pawn on f2, then start the long march.",
    orientation: "white",
    fen: "KQ6/8/8/8/8/5p2/6k1/8 w - - 0 1",
    concept: [
      "When the pawn is on the 6th rank (f3), White wins regardless of the King's starting position. The plan is identical to the Level 1 zigzag: 1. Force the King to block the pawn. 2. March your King.",
      "Because the pawn isn't on f2 yet, Black has no stalemate tricks to hide behind, giving you all the time in the world to bring your King home."
    ],
    arrows: [
      { orig: "a8", dest: "b7", brush: "g" }
    ],
    steps: [
      { move: "Qg8+", text: "Start the cycle. Even from a8, your Queen is the boss." },
      { move: "Kh1" },
      { move: "Qh7+", text: "Check on h7." },
      { move: "Kg1" },
      { move: "Qg6+", text: "Drive them toward the pawn." },
      { move: "Kh2" },
      { move: "Qf5", text: "Attack the pawn directly." },
      { move: "Kg3" },
      { move: "Qg5+", text: "Keep the rhythm going." },
      { move: "Kh3" },
      { move: "Qf4", text: "Another attack on the f3 pawn." },
      { move: "Kg2" },
      { move: "Qg4+", text: "The mandatory block! Black must step on f2." },
      { 
        move: "Kf2", 
        text: "The pawn is blocked, and there's no stalemate. It's time for the King to move!",
        squares: [{ square: "f2", brush: "r" }]
      },
      { 
        move: "Kb7", 
        text: "The King begins the journey. One step at a time, you'll win this marathon.",
        squares: []
      }
    ]
  },

  {
    id: "qp-l3-ch24",
    name: "The Coordination Crisis",
    failMessage: "There's no way to break the rhythm! Without an immediate check or pin, the pawn is destined to reach the 7th rank and force the draw.",
    orientation: "white",
    fen: "4Q3/3K4/8/8/8/2p5/3k4/8 w - - 0 4",
    concept: [
      "This is a humbling reminder that even a Queen has limits. Because the Black King and pawn are perfectly coordinated, and your Queen lacks an immediate check or pin, you cannot stop the advance to c2.",
      "Once the pawn reaches the 7th rank with the King nearby, we enter the 'Stalemate Curse' territory we studied in Level 2, and the win evaporates into a draw."
    ],
    arrows: [
      { orig: "c3", dest: "c2", brush: "r" }
    ],
    steps: [
      { 
        move: "Kc6", 
        text: "You try to bring the King closer, but it's already too late." 
      },
      { 
        move: "c2", 
        text: "Black pushes to c2. Since you still have no way to safely pin or check, they've successfully reached the drawing zone.",
        squares: [{ square: "c2", brush: "r" }]
      }
    ]
  },

  {
    id: "qp-l3-ch25",
    name: "The Center-Side Squeeze",
    failMessage: "Don't sweat the f2 push! As long as you keep their King away from the corner, your King on b5 is perfectly placed to seal the deal.",
    orientation: "white",
    fen: "8/8/K7/8/8/5p2/6k1/Q7 w - - 1 4",
    concept: [
      "This Pogosjants study is a masterclass in 'Wrong Side' theory. White can't force an immediate block on f2, but that's okay. By marching your King to the b5-c4 area, you ensure that Black can never reach the safety of the corner.",
      "Since the fight stays in the center, you only need to reach c3 to support a match-ending mate on d2."
    ],
    arrows: [
      { orig: "a6", dest: "b5", brush: "g" },
      { orig: "f1", dest: "h1", brush: "r" }
    ],
    steps: [
      { move: "Qg7+", text: "Start with a check. You need to see which side of the pawn they choose." },
      { move: "Kf1", text: "Black tries the 'best' defense, staying away from the corner for now." },
      { move: "Kb5", text: "The King begins the march. Since you can't force a block, you just move closer!" },
      { move: "f2", text: "Black pushes the pawn. It looks scary, but they are stuck on the 'Wrong Side'." },
      { move: "Kc4", text: "Keep coming. Your goal is the c3 square." },
      { move: "Ke1", text: "Black prepares to promote, but your Queen is watching." },
      { move: "Qg3", text: "Pin the pawn. Black's King is the only thing that can move now." },
      { move: "Ke2" },
      { move: "Qg2", text: "The final pin. Black is forced back to the e-file." },
      { move: "Ke1" },
      { 
        move: "Kc3", 
        text: "The King arrives! Because Black is trapped on the center-side, you win instantly after they promote.",
        squares: [{ square: "d2", brush: "r" }]
      }
    ]
  },

  {
    id: "qp-l3-ch26",
    name: "The Diagonal Precision",
    failMessage: "One wrong check and the win is gone! You must use the g8 square to keep the King under diagonal fire.",
    orientation: "white",
    fen: "1Q6/1K6/8/8/8/5p2/8/7k w - - 1 4",
    concept: [
      "This is the final 'Boss' of the theoretical drills. Even though the setup looks like the previous study, your King is slightly further away.",
      "To win, you must be surgical with your checks. Checking from g8 is the only way to succeed because it allows you to transition into a powerful diagonal check on c4.",
      "If you check from g7 instead, you lose the angle, and the Black pawn will reach the 7th rank while your King is still packing its bags."
    ],
    arrows: [
      { orig: "b8", dest: "g8", brush: "g" },
      { orig: "g8", dest: "c4", brush: "g" }
    ],
    steps: [
      { move: "Qh8+", text: "Step 1: Start with a check on the edge to get the King moving." },
      { move: "Kg2" },
      { 
        move: "Qg8+!", 
        text: "The critical move! You must check from g8. Checking from g7 here would lead to a draw because you'd lose the necessary diagonal pressure.",
        squares: [{ square: "g8", brush: "g" }]
      },
      { move: "Kf1", text: "Black tries to hide, but they've walked right into your diagonal trap.", squares: [] },
      { 
        move: "Qc4+", 
        text: "The hammer! This diagonal check is only possible because you chose g8. It forces the King to make a miserable choice.",
        squares: [{ square: "c4", brush: "g" }, { square: "d3", brush: "g" }, { square: "e2", brush: "g" }, { square: "f1", brush: "g" }]
      },
      { move: "Kg2", text: "Black retreats, trying to stay close to the pawn.", squares: [] },
      { 
        move: "Qg4+", 
        text: "Success! You've forced the King back in front of the pawn. Now you can finally move your King and begin the win.",
        squares: [{ square: "f3", brush: "r" }]
      }
    ]
  }
];