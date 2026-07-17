// src/lib/data/drills/rookEndgamesL3.ts
// Level 3: The Rook Pawn Curse
import type { Drill } from '$lib/types';

export const rookEndgameL3Drills: Drill[] = [
  {
    id: "re-l2-01",
    name: "The Corner Prison Escape",
    failSequence: ["Kb7", "Rb1+", "Ka6", "Rxa7"],
    failMessage: "You got stuck in the corner! Check their King away first, then walk your King out to hide behind your pre-built bridge.",
    orientation: "white",
    fen: "K1k5/P7/8/8/1R6/8/8/r7 w - - 0 1",
    concept: [
      "Welcome to The Rook Pawn Curse. Normal geometry completely breaks when you are stuck on the edge of the board.",
      "Right now, your King is trapped in the 'corner prison' on a8. But you have one massive advantage: your Rook is already parked perfectly on the 4th rank!",
      "To win this, we just shove the Black King away, break out of prison, and walk down to our pre-built bridge."
    ],
    steps: [
      {
        move: "Rc4+",
        text: "Step 1: Clear the exit doors! Play Rc4+ to shove the Black King away from the b-file.",
        arrows: [{ orig: "b4", dest: "c4", brush: "g" }]
      },
      { move: "Kd7" },
      {
        move: "Kb7",
        text: "Step 2: Jailbreak! With the King gone, step your King safely out to b7. The pawn on a7 shields you from the Rook below.",
        arrows: [{ orig: "a8", dest: "b7", brush: "g" }]
      },
      { move: "Rb1+" },
      { move: "Ka6", text: "The mosquito checks begin. Step to a6 to inch closer to your Rook.", arrows: [{ orig: "b7", dest: "a6", brush: "g" }] },
      { move: "Ra1+" },
      { move: "Kb6", text: "Keep zigzagging. Step to b6.", arrows: [{ orig: "a6", dest: "b6", brush: "g" }] },
      { move: "Rb1+" },
      { move: "Ka5", text: "Almost there! Step to a5. We are baiting them into one final check.", arrows: [{ orig: "b6", dest: "a5", brush: "g" }] },
      { move: "Ra1+" },
      { move: "Ra4", text: "Slam the door! Play Ra4. You use your pre-built bridge to block the check. The a-pawn is unstoppable and you survived the curse.", arrows: [{ orig: "c4", dest: "a4", brush: "g" }] }
    ]
  },

  {
    id: "re-l2-02",
    name: "The Proximity Trap",
    failSequence: ["Rc4+", "Kb6", "Kb8", "Rxa7"],
    failMessage: "Follow the moves! We are intentionally playing out the 'winning' plan to see why the Black King being one square closer ruins everything.",
    orientation: "white",
    fen: "K7/P1k5/8/8/1R6/8/8/r7 w - - 0 1",
    concept: [
      "Here is the exact same setup as the last drill, but with one tiny difference: Black's King is on c7 instead of c8. That single square ruins everything!",
      "If you try the exact same corner prison break, Black's King is close enough to launch a devastating counter-attack.",
      "Let's walk into the trap so you understand the harsh reality of the Rook Pawn curse."
    ],
    steps: [
      { move: "Rc4+", text: "Let's try the exact same plan. Play Rc4+ to shove their King away.", arrows: [{ orig: "b4", dest: "c4", brush: "g" }] },
      { move: "Kb6" },
      {
        move: "Kb8",
        text: "Instead of stepping backward, Black steps forward to b6 — directly attacking our pawn! We have to break out of prison to get out of danger. Step to b8.",
        arrows: [{ orig: "a8", dest: "b8", brush: "g" }]
      },
      { move: "Rxa7" },
      { move: "Rb4+", text: "Black takes your pawn. Play Rb4+ to attack the King.", arrows: [{ orig: "c4", dest: "b4", brush: "g" }] },
      { move: "Ka5", text: "Absolute heartbreak. Black plays Ka5 — stepping out of check AND attacking your Rook at the same time. If you take their Rook, they take yours, and it's a dead draw. Half a point evaporated because their King was one square closer." }
    ]
  },

  {
    id: "re-l2-03",
    name: "The B-File Prison",
    failSequence: ["Rb8", "Rc1", "Rb7+", "Kc8", "Ka8", "Ra1+"],
    failMessage: "Follow the moves! We are intentionally proving why you can never win if Black controls the b-file.",
    orientation: "white",
    fen: "K7/P1k5/8/8/5R2/8/8/1r6 w - - 0 1",
    concept: [
      "Welcome to the second curse of the Rook Pawn: The Adjacent File. If the defending Rook controls the b-file, your King is permanently trapped in the corner prison.",
      "You can't walk out, and building a bridge does nothing because you can't even reach the bridge!",
      "Let's try to be sneaky and force a Rook trade on the 8th rank to see how easily Black shuts it down."
    ],
    steps: [
      {
        move: "Rf8",
        text: "Since we can't step out, let's try to force a trade. Swing the Rook to f8, preparing to drop it on b8 to challenge their control.",
        arrows: [{ orig: "f4", dest: "f8", brush: "g" }]
      },
      { move: "Ra1" },
      {
        move: "Rb8",
        text: "Black slides to the a-file to keep an eye on our pawn. Stubbornly proceed with the plan! Play Rb8.",
        arrows: [{ orig: "f8", dest: "b8", brush: "g" }]
      },
      { move: "Rc1" },
      { move: "Rb7+", text: "Black slides away to the c-file, refusing to trade. Throw a check with Rb7+ to see if they flinch.", arrows: [{ orig: "b8", dest: "b7", brush: "g" }] },
      { move: "Kc8", text: "They step to c8. We are completely out of ideas. If we move our Rook, they go back to the b-file. If we don't, we can never push our pawn. The B-File Prison holds — dead draw." }
    ]
  },

  {
    id: "re-l2-04",
    name: "The Skewer Sacrifice",
    failSequence: ["a8=Q", "Rg8+", "Ke7", "Rxg1"],
    failMessage: "You got skewered! If you just promote the pawn, Black plays Rg8+ and wins your new Queen. You must sacrifice your Rook with Rc6+ first!",
    orientation: "white",
    fen: "K7/P4k2/8/8/8/4R3/8/1r6 w - - 0 1",
    concept: [
      "Welcome to the 4-File Rule. If the enemy King is cut off from your Rook pawn by at least 4 files (here: e, d, c, b), you always win!",
      "Because they are so far away, you have time to route your Rook to the 8th rank to build a shield on b8 and walk your King out.",
      "But beware the final trap! Black's King will block your escape route, and their Rook will set up a venomous skewer on the g-file. You will need a brilliant sacrifice to survive."
    ],
    steps: [
      { move: "Rc3", text: "Step 1: Start the route. Play Rc3 to prepare our back-door escape.", arrows: [{ orig: "e3", dest: "c3", brush: "g" }] },
      { move: "Ke7" },
      { move: "Rc8", text: "Step 2: Take the 8th rank. Play Rc8.", arrows: [{ orig: "c3", dest: "c8", brush: "g" }] },
      { move: "Kd6" },
      { move: "Rb8", text: "Step 3: Build the shield. Slide to b8. Black's King ran to d6 to block our normal zigzag escape squares, but the prison door is officially open.", arrows: [{ orig: "c8", dest: "b8", brush: "g" }] },
      { move: "Ra1" },
      { move: "Kb7", text: "Step 4: Jailbreak! Step your King safely out to b7.", arrows: [{ orig: "a8", dest: "b7", brush: "g" }] },
      { move: "Rb1+" },
      { move: "Kc8", text: "Here come the checks. Black's King on d6 blocks us from walking down the board, so we run right instead. Step to c8.", arrows: [{ orig: "b7", dest: "c8", brush: "g" }] },
      { move: "Rc1+" },
      { move: "Kd8", text: "Keep running. Step to d8 to hide.", arrows: [{ orig: "c8", dest: "d8", brush: "g" }] },
      {
        move: "Rg1",
        text: "Danger! Black stops checking and swings to g1. They are threatening to skewer our brand new Queen the moment we promote. We need to deal with this."
      },
      { move: "Rb6+", text: "Throw a check with Rb6+ to shove their King onto the c-file.", arrows: [{ orig: "b8", dest: "b6", brush: "g" }] },
      { move: "Kc5" },
      {
        move: "Rc6+",
        text: "The brilliant finish! If we promote now, we still get skewered. So we throw the Rook in their face! Play Rc6+. We force their King to capture it.",
        arrows: [{ orig: "b6", dest: "c6", brush: "g" }]
      },
      { move: "Kxc6" },
      { move: "a8=Q+", text: "Now push the button! Because they captured our Rook, our pawn promotes with check. We dodge the skewer, save the Queen, and win the game.", arrows: [{ orig: "a7", dest: "a8", brush: "g" }] }
    ]
  },

  {
    id: "re-l2-05",
    name: "Dodging the Final Trap",
    failSequence: ["Kb6", "Kb8", "Rxa7", "Rb3+"],
    failMessage: "You stepped into the skewer! If you step to b6, White plays Kb8, sacrifices the pawn, and skewers your Rook. You must step AWAY to d7.",
    orientation: "black",
    fen: "K7/P1k5/8/8/8/2R5/8/r7 b - - 1 1",
    concept: [
      "We end the Rook Pawn chapter by playing defense. White is trapped in the corner prison, but notice their Rook is on the 3rd rank instead of the 4th.",
      "Because of this one-square difference, White mathematically cannot win! However, they have one final, desperate trap.",
      "They just checked you and are praying you step toward the pawn to attack it. If you do, they skewer you. You must refuse the bait to secure the draw."
    ],
    steps: [
      {
        move: "Kd7",
        text: "Dodge the trap! Step away to d7. If you stepped forward to b6, White would play Kb8, sacrifice the pawn, and skewer your Rook. By stepping backward you deny them the geometry entirely.",
        arrows: [{ orig: "c7", dest: "d7", brush: "g" }]
      },
      { move: "Rb3", text: "White realizes the trap failed and sadly shuffles back to the b-file." },
      { move: "Kc7", text: "Step right back to c7 to lock the prison door. White's King can never escape the corner and the game is a dead draw. You have officially survived the Rook Pawn Curse!", arrows: [{ orig: "d7", dest: "c7", brush: "g" }] }
    ]
  }
];
