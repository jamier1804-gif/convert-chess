// src/lib/data/drills/rookEndgamesL4.ts
// Level 4: Frontal Attacks
import type { Drill } from '$lib/types';

export const rookEndgameL4Drills: Drill[] = [
  {
    id: "re-l4-01",
    name: "The Trade Illusion",
    failMessage: "Follow the moves! We are intentionally taking the bait to see why a King and Pawn endgame is a dead draw here.",
    orientation: "white",
    fen: "2r5/8/4k3/8/2P5/2K5/3R4/8 w - - 0 1",
    concept: [
      "Welcome to Frontal Attacks! Here we explore positions where the enemy Rook is parked directly in front of your pawn.",
      "Your first instinct might be to force a Rook trade. It seems logical: trade pieces, push the pawn, win the game, right? Wrong.",
      "Let's intentionally take the bait so you can physically feel why a King and Pawn endgame here is a dead draw."
    ],
    steps: [
      {
        move: "Rd1",
        text: "Step 1: Pass the turn to see what Black does. Play Rd1 to stay behind the pawn while asking Black a question."
      },
      { move: "Ke7" },
      {
        move: "Rd4",
        text: "Black shuffles their King. Let's defend the pawn and prepare to march our King up the board. Play Rd4."
      },
      { move: "Rd8" },
      {
        move: "Rxd8",
        text: "Aha! Black challenges your Rook on the d-file. They are begging for a trade. Let's fall into the trap. Play Rxd8."
      },
      { move: "Kxd8" },
      {
        move: "Kb4",
        text: "Black recaptures. The Rooks are gone, and it's a pure King and Pawn race! March your King up to b4 to support the pawn."
      },
      { move: "Kc8" },
      {
        move: "Kc5",
        text: "Black drops back to c8, setting up a defensive wall. Step up to c5 to take space."
      },
      {
        move: "Kc7",
        text: "Bam! Black steps to c7, taking the direct 'opposition'. Because your King is stuck beside your pawn instead of leading the charge in front of it, you can never force the pawn through without Black's King blocking or capturing it. The win evaporated. Next, we learn the real breakthrough!"
      }
    ]
  },

  {
    id: "re-l4-02",
    name: "The Zigzag Breakthrough",
    failMessage: "You abandoned the plan! Walk your King up the board, use your Rook to defend the pawn, and then attack their Rook with your King.",
    orientation: "white",
    fen: "2r5/8/4k3/8/2P5/2K5/3R4/8 w - - 0 1",
    concept: [
      "This time, we are doing it right. Instead of liquidating into a drawn King and Pawn endgame, we are going to use the golden rule: an active King wins.",
      "We will march our King up the board, navigate the annoying side-checks, lock down the defense of our pawn, and then violently shoulder their blocking Rook out of the way so our pawn can advance."
    ],
    steps: [
      {
        move: "Rd1",
        text: "Step 1: The waiting move. Pass the turn with Rd1 to see what Black intends to do."
      },
      { move: "Ke7" },
      {
        move: "Kb4",
        text: "Step 2: Start the march! Instead of trading, step your King out to b4. We are walking straight into the fire."
      },
      { move: "Rb8+" },
      {
        move: "Kc5",
        text: "Black throws a side check. Boldly step forward to c5."
      },
      { move: "Rc8+" },
      {
        move: "Kb5",
        text: "Another check. Step slightly to the side to b5, keeping your King active."
      },
      { move: "Rb8+" },
      {
        move: "Ka6",
        text: "Step to a6! You've successfully navigated the checks. Because your King is out of the way, Black's Rook has to immediately rush back to c8 to keep an eye on your undefended pawn."
      },
      { move: "Rc8" },
      {
        move: "Rd4",
        text: "Now that their Rook is tied down, play Rd4 to defend your pawn. Your King is officially free to attack."
      },
      { move: "Ke6" },
      {
        move: "Kb7",
        text: "Attack the bouncer! Step your King all the way up to b7. You are directly hitting the blocking Rook."
      },
      { move: "Rc5" },
      {
        move: "Kb6",
        text: "Black slides to c5 to attack your Rook instead. Relentlessly kick them again! Play Kb6."
      },
      { move: "Rc8" },
      {
        move: "c5",
        text: "The breakthrough is complete! Black's Rook has been successfully shoved out of the way, and you can safely push the pawn to c5. The win is now completely secured. Drill complete!"
      }
    ]
  },

  {
    id: "re-l4-03",
    name: "The 4th Rank Cutoff",
    failMessage: "You let their King into the game! Abandon the file, cut their King off horizontally, and wait for the pawn to outrun its protection.",
    orientation: "black",
    fen: "2r5/8/4k3/8/2P5/2K5/8/3R4 b - - 1 1",
    concept: [
      "Welcome to the ultimate defensive swindle. White just passed the turn with Rd1, waiting for you to mess up. If you stay on the c-file, they will slowly march their King up and win (just like we saw in the last drill).",
      "To save this, we use a Grandmaster concept: let them push the pawn! We abandon the c-file, allow the pawn to advance, and then immediately use our Rook to cut their King off horizontally so it can never support the pawn."
    ],
    steps: [
      {
        move: "Rh8",
        text: "White just played 1. Rd1. It is time to execute the master plan. Willingly abandon the blockade! Swing your Rook all the way to h8."
      },
      { move: "c5" },
      {
        move: "Rh4",
        text: "They happily pushed their pawn, thinking you blundered. Now slam the door in their King's face! Play Rh4 to build an unbreakable horizontal wall on the 4th rank. The White King cannot cross.",
        arrows: [{ orig: "h8", dest: "h4", brush: "g" }]
      },
      { move: "c6" },
      {
        move: "Ke7",
        text: "They push the pawn again. Because their King is completely cut off, the pawn is now dangerously overextended. Just pass the turn with your King while staying close. Play Ke7."
      },
      { move: "c7" },
      {
        move: "Rh8",
        text: "The pawn reaches the 7th rank! It's one step away from queening. Drop your Rook back to h8 to guard the back rank and prepare to attack the pawn from behind.",
        arrows: [{ orig: "h4", dest: "h8", brush: "g" }]
      },
      { move: "Kb4" },
      {
        move: "Rc8",
        text: "Because you built that beautiful wall on the 4th rank, the White King had to walk all the way to the b-file to try and find a way up. While they are out of position, immediately attack the lonely pawn! Play Rc8."
      },
      { move: "Rc1" },
      {
        move: "Kd7",
        text: "White desperately drops their Rook to defend the pawn. But look at the board: their Rook is completely tied down to a pinned pawn, and their King is on the wrong side of the board. Step your King to d7 to double-attack the pawn! It will fall on the next move, and the draw is mathematically secured. Absolute perfection!"
      }
    ]
  },

  {
    id: "re-l4-04",
    name: "The Horizontal Shield",
    failMessage: "You missed the geometric exploit! Use your Rook to build a horizontal shield on the 5th rank so your King is free to push the pawn.",
    orientation: "white",
    fen: "1r6/8/8/8/1P1k4/1K6/8/2R5 w - - 0 1",
    concept: [
      "For our grand finale, we look at an exploit. In a frontal attack, if the defending King is stuck on the exact same rank as your pawn (here, the 4th rank), you have a massive geometric advantage!",
      "You can use your Rook to build a horizontal shield right above their King. This completely paralyzes them and gives you all the time in the world to push your pawn forward."
    ],
    steps: [
      {
        move: "Rc5",
        text: "Black's King is awkwardly sitting on d4, exactly parallel to our b4 pawn. Exploit this! Play Rc5 to build a horizontal wall right above their King.",
        arrows: [{ orig: "c1", dest: "c5", brush: "g" }]
      },
      { move: "Ra8" },
      {
        move: "Rg5",
        text: "Black's Rook swings to the a-file to look for side checks. Slide your Rook over to g5. You are maintaining that beautiful 5th rank shield, ensuring their King cannot step forward to attack your pawn."
      },
      { move: "Rb8" },
      {
        move: "b5",
        text: "Black goes back to the b-file, waiting helplessly. Because your Rook is shielding the advance squares, your King doesn't even have to move yet! Just push the pawn to b5. You will repeat this 'shield and push' process all the way to a new Queen. Course complete!"
      }
    ]
  }
];
