import type { Drill } from '$lib/types';

export const greekGiftL3Drills: Drill[] = [
  {
    id: "gg-l3-ch1",
    name: "The Gift with a Sting",
    failMessage: "Bishop takes on h7 with check \u2014 the king is forced out and your attack begins.",
    orientation: "white",
    fen: "rnb2rk1/pp2qppp/2p1p3/3p4/3P4/2PB1Q1N/P1P2PPP/1K1R3R w - - 3 12",
    concept: "You know the sacrifice. There's a twist \u2014 Black's queen tries to block your follow-up. Don't panic. Keep pushing.",
    arrows: [
      { orig: "d3", dest: "h7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bxh7+", text: "Bishop takes on h7. Check. King moves \u2014 the pawn shield is history." },
      { move: "Kxh7", auto: true },
      { move: "Qh5+", text: "Queen to h5 with check. The king retreats to g8 \u2014 now you're cooking." },
      { move: "Kg8", auto: true },
      { move: "Ng5", text: "Knight to g5. Black's queen tries to stop you \u2014 but it's too late." },
      { move: "Qxg5", auto: true },
      { move: "Qxg5", text: "Queen takes on g5. The attack is yours. Game over." },
    ]
  },

  {
    id: "gg-l3-ch2",
    name: "The Greek Gift Twist",
    failMessage: "Bishop takes on h7 \u2014 the king is forced to move and the mating attack shifts into overdrive.",
    orientation: "black",
    fen: "5Nbk/p6R/1p3r1p/5q2/3Q4/2PP3P/PP4P1/6K1 b - - 3 30",
    concept: "You know the sacrifice. There's a twist \u2014 the knight blocks, but you've got a quiet check that forces the queen to block itself. Game over.",
    arrows: [
      { orig: "g7", dest: "h7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bxh7", text: "Bishop takes on h7. Check. The king has nowhere \u2014 knight's the only shield." },
      { move: "Nd7", auto: true },
      { move: "Qf1+", text: "Queen to f1 with check. Silent killer \u2014 the king moves and the queen controls everything." },
      { move: "Kh2", auto: true },
      { move: "Qf4+", text: "Queen to f4 with check again. Nowhere to go \u2014 Black's own queen has to step in and block." },
      { move: "Qxf4", auto: true },
      { move: "Rxf4", text: "Rook takes the queen. Just like that. The Greek Gift works even when it doesn't look like it will." },
    ]
  },

  {
    id: "gg-l3-ch3",
    name: "The Greek Gift Twist",
    failMessage: "Bishop takes on h7 with check \u2014 the knight recaptures, but you've got a queen follow-up that keeps the king running.",
    orientation: "white",
    fen: "4rnk1/pp3p1p/2p2p1Q/8/4B3/6P1/q4PK1/7R w - - 4 26",
    concept: "You know the sacrifice. This time the knight blocks \u2014 but the queen's got a finish waiting.",
    arrows: [
      { orig: "e4", dest: "h7", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bxh7+", text: "Bishop takes on h7. Check. Knight has to recapture \u2014 no choice." },
      { move: "Nxh7", auto: true },
      { move: "Qxh7+", text: "Queen takes on h7 with check. King runs to f8. Keep chasing." },
      { move: "Kf8", auto: true },
      { move: "Qh8+", text: "Queen to h8. Check again. King forced to e7 \u2014 he's being hunted across the board." },
      { move: "Ke7", auto: true },
      { move: "Re1+", text: "Rook to e1 with check. The king's exposed and your pieces are everywhere. Game's over." },
    ]
  },

  {
    id: "gg-l3-ch4",
    name: "The Twisted Gift",
    failMessage: "Bishop takes on h2 with check \u2014 the king is forced to capture, and now the real attack begins.",
    orientation: "black",
    fen: "rn3rk1/pp3ppp/3b1n2/3p4/2pP2q1/2N1P3/PPB2PPN/R1BQ1RK1 b - - 1 12",
    concept: "You know the sacrifice. There's a twist \u2014 the queen and knight work together to finish what the bishop started.",
    arrows: [
      { orig: "d6", dest: "h2", brush: "g" },
    ],
    squares: [],
    steps: [
      { move: "Bxh2+", text: "Bishop takes on h2 with check. King has to take \u2014 no choice." },
      { move: "Kxh2", auto: true },
      { move: "Qh4+", text: "Queen to h4 with check. King retreats to g1 \u2014 and now the knight enters the game." },
      { move: "Kg1", auto: true },
      { move: "Ng4", text: "Knight to g4. White's queen is pinned and forced to capture. Cooked." },
      { move: "Qxg4", auto: true },
      { move: "Qxg4", text: "Queen takes on g4. You're up material and White's king is still in danger. That's the twist." },
    ]
  }
];
