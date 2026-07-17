// src/lib/data/drills/rookEndgamesL1.ts
// Level 1: The Lucena Position
import type { Drill } from '$lib/types';

export const rookEndgameL1Drills: Drill[] = [
  {
    id: "re-l1-01",
    name: "The Mosquito Swarm",
    failSequence: ["Kc7", "Rc1+", "Kb6", "Rb1+"],
    failMessage: "Follow the moves! We are intentionally doing it wrong to learn exactly why it fails.",
    orientation: "white",
    fen: "1K6/1P1k4/8/8/8/1R6/8/r7 w - - 0 1",
    concept: [
      "Welcome to the most important endgame in chess: The Lucena Position!",
      "You have an extra pawn and want to promote. But before we learn how to win, you need to feel the pain of doing it wrong.",
      "If you just walk your King out into the open without a shield, Black's Rook will buzz around like an angry mosquito and check you into eternity. Let's take a walk."
    ],
    steps: [
      { move: "Rd3+", text: "First, we shove the Black King away. This is actually the correct first step! Play Rd3+.", arrows: [{ orig: "b3", dest: "d3", brush: "g" }] },
      { move: "Ke6" },
      { move: "Kc7", text: "Now for the mistake. We eagerly step our King out to c7 without building any shelter. Play Kc7.", arrows: [{ orig: "b8", dest: "c7", brush: "g" }] },
      { move: "Rc1+" },
      { move: "Kb6", text: "Here come the checks. Step to b6 to keep defending the pawn while trying to escape.", arrows: [{ orig: "c7", dest: "b6", brush: "g" }] },
      { move: "Rb1+" },
      { move: "Kc6", text: "Another check. Keep running to c6.", arrows: [{ orig: "b6", dest: "c6", brush: "g" }] },
      { move: "Rc1+" },
      { move: "Kb5", text: "Step to b5. We are getting pretty far from our pawn now.", arrows: [{ orig: "c6", dest: "b5", brush: "g" }] },
      { move: "Rb1+" },
      { move: "Ka6", text: "We reached the a-file. Play Ka6. Surely they are out of checks now?", arrows: [{ orig: "b5", dest: "a6", brush: "g" }] },
      { move: "Ra1+" },
      { move: "Kb6", text: "Nope. They just swing the Rook over and check from the front. Step back to b6.", arrows: [{ orig: "a6", dest: "b6", brush: "g" }] },
      { move: "Rb1+" },
      { move: "Kc7", text: "We have to step back to c7 to keep defending the b7 pawn.", arrows: [{ orig: "b6", dest: "c7", brush: "g" }] },
      { move: "Rc1+" },
      { move: "Kd8", text: "Step to d8. We are desperately trying to find a hiding spot.", arrows: [{ orig: "c7", dest: "d8", brush: "g" }] },
      { move: "Rb1", text: "Ouch. Black stops checking and simply attacks the pawn from behind. We have to defend it!" },
      { move: "Kc8", text: "Step to c8 to protect your precious pawn.", arrows: [{ orig: "d8", dest: "c8", brush: "g" }] },
      { move: "Rc1+" },
      { move: "Kb8", text: "And we are forced back to b8. We walked in a massive circle, got checked half a dozen times, and achieved absolutely nothing. Clearly, we need a shield! Drill complete.", arrows: [{ orig: "c8", dest: "b8", brush: "g" }] }
    ]
  },

  {
    id: "re-l1-02",
    name: "Building the Bridge",
    failSequence: ["Kc7", "Rc1+", "Kb6", "Rb1+"],
    failMessage: "You stepped out without your shield! 1. Check their King away. 2. Rook to the 4th rank. 3. Walk out and block.",
    orientation: "white",
    fen: "1K6/1P1k4/8/8/8/1R6/8/r7 w - - 0 1",
    concept: [
      "Now that you've felt the pain of the endless mosquito checks, it's time for the cure: The Lucena Position.",
      "The winning technique is called 'Building a Bridge'.",
      "First, you shove their King away. Second, you park your Rook on the 4th rank. Third, you walk your King out and use your Rook as a shield to block the checks!"
    ],
    steps: [
      { move: "Rd3+", text: "Step 1: Create personal space. Play Rd3+ to shove the Black King away from the promotion zone.", arrows: [{ orig: "b3", dest: "d3", brush: "g" }] },
      { move: "Ke7" },
      {
        move: "Rd4",
        text: "Step 2: Lay the foundation! Play Rd4. This puts your Rook exactly on the 4th rank so it can block checks later. This is the Bridge.",
        arrows: [{ orig: "d3", dest: "d4", brush: "g" }]
      },
      { move: "Ke6" },
      { move: "Kc7", text: "Step 3: The great escape. Now that your shield is ready, step your King out to c7. Make room for the pawn!", arrows: [{ orig: "b8", dest: "c7", brush: "g" }] },
      { move: "Rc1+" },
      { move: "Kb6", text: "Here come the checks, but this time we have a plan. Step to b6 to inch closer to your Rook while defending the pawn.", arrows: [{ orig: "c7", dest: "b6", brush: "g" }] },
      { move: "Rb1+" },
      { move: "Kc6", text: "Keep zigzagging! Step to c6. Careful — if you step to c5 you leave the b7 pawn totally undefended.", arrows: [{ orig: "b6", dest: "c6", brush: "g" }] },
      { move: "Rc1+" },
      { move: "Kb5", text: "Almost there. Step to b5. You are baiting them into one final check.", arrows: [{ orig: "c6", dest: "b5", brush: "g" }] },
      { move: "Rb1+" },
      { move: "Rb4", text: "Slam the door! Play Rb4. You use your own Rook to block the checking line. The Bridge is complete, the checks stop, and your pawn is getting a promotion.", arrows: [{ orig: "d4", dest: "b4", brush: "g" }] }
    ]
  },

  {
    id: "re-l1-03",
    name: "The Human Shield",
    failSequence: ["Rd4", "Kxc6"],
    failMessage: "You panicked! When they step to c6, they block their own Rook. Just step out to c8 and promote.",
    orientation: "white",
    fen: "1K6/1P1k4/8/8/8/1R6/8/r7 w - - 0 1",
    concept: [
      "In the main Lucena line, we checked the Black King far away. But what if they step TOWARD our pawn instead?",
      "It looks terrifying, but it's actually a massive blunder. By stepping onto the c-file, the Black King accidentally blocks their own Rook's checking path!",
      "They literally become our human shield, allowing us to walk out and promote immediately."
    ],
    steps: [
      { move: "Rd3+", text: "Step 1 remains the same. Deliver the check with Rd3+.", arrows: [{ orig: "b3", dest: "d3", brush: "g" }] },
      { move: "Kc6" },
      {
        move: "Kc8",
        text: "They stepped to c6 — their King is now physically blocking their own Rook from checking us on the c-file. Step calmly to c8. You are completely safe behind the enemy King.",
        arrows: [{ orig: "b8", dest: "c8", brush: "g" }]
      },
      { move: "Rh1" },
      { move: "b8=Q", text: "Black swings to the h-file aiming for a back-rank skewer. Ignore it and make a Queen! Play b8=Q.", arrows: [{ orig: "b7", dest: "b8", brush: "g" }] },
      { move: "Rh8+" },
      { move: "Rd8", text: "Here comes the skewer. Drop your Rook back to d8 to block the check. The Queen is saved and the game is over.", arrows: [{ orig: "d3", dest: "d8", brush: "g" }] }
    ]
  },

  {
    id: "re-l1-04",
    name: "The Sidestep Bridge",
    failSequence: ["Kc7", "Rc1+", "Kd7", "Rh1", "b8=Q", "Rxh8"],
    failMessage: "You abandoned the 4th rank! If they attack your Rook, slide it to the b-file so you can still use their King as a human shield.",
    orientation: "white",
    fen: "1K6/1P6/4k3/8/8/3R4/8/r7 w - - 0 2",
    concept: [
      "We already shoved the Black King away with Rd3+, but what if they charge straight at your Rook to stop you building the bridge?",
      "If they attack your Rook on the 4th rank, the trick is to slide it over to the b-file.",
      "This creates a win-win: you either build your bridge, or you use their aggressively placed King as a human shield!"
    ],
    steps: [
      { move: "Rd4", text: "Proceed with the Lucena plan. Play Rd4 to start building the bridge on the 4th rank.", arrows: [{ orig: "d3", dest: "d4", brush: "g" }] },
      { move: "Ke5" },
      { move: "Rb4", text: "They attack your bridge! Don't panic — just slide the Rook over to the b-file. Play Rb4. This defends the pawn and keeps your options open.", arrows: [{ orig: "d4", dest: "b4", brush: "g" }] },
      { move: "Kd5" },
      { move: "Kc7", text: "They keep marching in. Step out anyway — the pawn's path is clear. Play Kc7.", arrows: [{ orig: "b8", dest: "c7", brush: "g" }] },
      { move: "Rc1+" },
      { move: "Kd7", text: "Here comes the check — but Black's King on d5 is blocking the entire d-file. Step to d7 and hide right behind their King.", arrows: [{ orig: "c7", dest: "d7", brush: "g" }] },
      { move: "Rh1" },
      { move: "b8=Q", text: "They swing the Rook to the h-file hoping for a last-ditch skewer. Ignore it and push the button. Play b8=Q.", arrows: [{ orig: "b7", dest: "b8", brush: "g" }] }
    ]
  },

  {
    id: "re-l1-05",
    name: "The Silent Treatment",
    failSequence: ["Rd5", "Rxb7+", "Kxb7", "Kxd5"],
    failMessage: "You fell for the booby trap! If you play Rd5, it's undefended, and Black sacrifices their Rook for your pawn to force a draw. Play Rc4 to keep everything safe.",
    orientation: "white",
    fen: "1K6/1P1k4/8/8/8/1R6/8/r7 w - - 0 1",
    concept: [
      "You are executing the perfect Lucena. You shove their King, build the bridge, and walk out. But suddenly... the mosquito stops buzzing.",
      "Black stops checking and plays a quiet King move. Warning: This is a booby trap!",
      "If you blindly continue the bridge setup, you will blunder your pawn and your Rook. When the checks stop, stop and think before making your next move."
    ],
    steps: [
      { move: "Rd3+", text: "Execute the standard Lucena opening. Play Rd3+ to clear the room.", arrows: [{ orig: "b3", dest: "d3", brush: "g" }] },
      { move: "Ke7" },
      { move: "Rd4", text: "Lay the foundation for the bridge on the 4th rank. Play Rd4.", arrows: [{ orig: "d3", dest: "d4", brush: "g" }] },
      { move: "Ra3" },
      { move: "Kc7", text: "They swing their Rook to prepare side-checks. Stick to the plan and step out to c7.", arrows: [{ orig: "b8", dest: "c7", brush: "g" }] },
      { move: "Rc3+" },
      { move: "Kb6", text: "The checks begin. Step to b6 to stay near the pawn.", arrows: [{ orig: "c7", dest: "b6", brush: "g" }] },
      { move: "Rb3+" },
      { move: "Kc6", text: "Zigzag to c6. Everything is going perfectly.", arrows: [{ orig: "b6", dest: "c6", brush: "g" }] },
      { move: "Ke6" },
      {
        move: "Rc4",
        text: "Plot twist! Black stops checking and steps their King to e6. If you blindly play Rd5 here, Black plays Rxb7! — your Rook on d5 is completely undefended and it forces a draw. Play Rc4 instead to keep the Rook safe.",
        arrows: [{ orig: "d4", dest: "c4", brush: "g" }]
      },
      { move: "Rb2" },
      { move: "Kc7", text: "They shuffle the Rook. The checks have stopped so step back out to c7 to clear the runway.", arrows: [{ orig: "c6", dest: "c7", brush: "g" }] },
      { move: "Kd5" },
      { move: "Rc1", text: "They charge your Rook. Politely slide it to safety on c1. The pawn is unstoppable now.", arrows: [{ orig: "c4", dest: "c1", brush: "g" }] },
      { move: "Rxb7+" },
      { move: "Kxb7", text: "Total despair. They sacrifice their Rook for your pawn. Take it! You are up a full Rook and the game is easily won.", arrows: [{ orig: "c7", dest: "b7", brush: "g" }] }
    ]
  },

  {
    id: "re-l1-06",
    name: "Squashing the Bug",
    failSequence: ["Rb3", "Kxe4"],
    failMessage: "You hesitated! If their Rook is already on the 4th rank, you don't need a bridge. Just walk your King out and attack it directly.",
    orientation: "white",
    fen: "1K6/1P1k4/8/8/4r3/2R5/8/8 w - - 0 1",
    concept: [
      "Black thinks they are a genius. They placed their Rook on the 4th rank to physically stop us from playing Rd4 to build our bridge.",
      "But there is a fatal flaw in their plan: the mosquito flew too close!",
      "Because their Rook is so near our King, we don't even need a bridge. We are just going to walk our King out, eat the checks, and squash the bug."
    ],
    steps: [
      { move: "Rd3+", text: "Step 1 never changes. Play Rd3+ to shove their King out of the VIP section.", arrows: [{ orig: "c3", dest: "d3", brush: "g" }] },
      { move: "Ke6" },
      {
        move: "Kc7",
        text: "We can't build a bridge on the 4th rank — so we skip straight to Step 3. Step out to c7!",
        arrows: [{ orig: "b8", dest: "c7", brush: "g" }]
      },
      { move: "Rc4+" },
      { move: "Kb6", text: "Here come the short-range checks. Step to b6 to defend your pawn and inch closer to their Rook.", arrows: [{ orig: "c7", dest: "b6", brush: "g" }] },
      { move: "Rb4+" },
      { move: "Kc6", text: "Zigzag to c6. Notice how fast we are closing the distance?", arrows: [{ orig: "b6", dest: "c6", brush: "g" }] },
      { move: "Rc4+" },
      { move: "Kb5", text: "Squash it! Step to b5 — the pawn is defended AND attacking their Rook at the same time. The checks are over and the pawn is promoting.", arrows: [{ orig: "c6", dest: "b5", brush: "g" }] }
    ]
  },

  {
    id: "re-l1-07",
    name: "The Center Stage Lucena",
    failSequence: ["Kd7", "Rd1+", "Kc6", "Rc1+"],
    failMessage: "You forgot the formula! Shove the King, build the bridge on the 4th rank, and zigzag your way to safety.",
    orientation: "white",
    fen: "4K1k1/4P3/8/8/8/8/R7/7r w - - 0 1",
    concept: [
      "The Lucena position isn't just for edge pawns! The exact same geometry works right in the dead center of the board.",
      "Even though the board looks slightly different, the math is identical: shove the enemy King away, build your bridge on the 4th rank, and zigzag your way to a new Queen."
    ],
    steps: [
      { move: "Rg2+", text: "Step 1: Get out of my face. Play Rg2+ to shove the Black King away from the promotion zone.", arrows: [{ orig: "a2", dest: "g2", brush: "g" }] },
      { move: "Kh7" },
      {
        move: "Rg4",
        text: "Step 2: Lay the foundation! Move to g4. Your Rook is perfectly placed on the 4th rank to build the bridge.",
        arrows: [{ orig: "g2", dest: "g4", brush: "g" }]
      },
      { move: "Rf1" },
      { move: "Kd7", text: "Step 3: The great escape. Step your King out to d7 — the red carpet is rolling out for your pawn.", arrows: [{ orig: "e8", dest: "d7", brush: "g" }] },
      { move: "Rd1+" },
      { move: "Ke6", text: "The mosquito checks begin. Step to e6 to defend the pawn and inch toward your Rook.", arrows: [{ orig: "d7", dest: "e6", brush: "g" }] },
      { move: "Re1+" },
      { move: "Kf6", text: "Keep zigzagging! Step to f6.", arrows: [{ orig: "e6", dest: "f6", brush: "g" }] },
      { move: "Rf1+" },
      { move: "Ke5", text: "Almost there. Step to e5 to bait the final check.", arrows: [{ orig: "f6", dest: "e5", brush: "g" }] },
      { move: "Re1+" },
      { move: "Re4", text: "Slam the door! Play Re4. The checking line is blocked and your center pawn is becoming a Queen.", arrows: [{ orig: "g4", dest: "e4", brush: "g" }] }
    ]
  },

  {
    id: "re-l1-08",
    name: "The Side-Door Escape",
    failSequence: ["Rc4", "Rb1"],
    failMessage: "You forgot the side-door plan! Swing the Rook to the far edge, drop it on the 8th rank, and then march your King out to hunt the enemy Rook.",
    orientation: "white",
    fen: "2K5/2P1k3/8/8/8/2R5/8/6r1 w - - 0 1",
    concept: [
      "Building a bridge on the 4th rank is great, but if your pawn is in the center of the board, you have a second often easier option: The Side-Door Escape!",
      "Instead of a bridge, we swing our Rook to the far edge of the board, drop it on the 8th rank to guard the promotion square, and then simply walk our King out to hunt down the mosquito."
    ],
    steps: [
      { move: "Ra3", text: "Step 1: Get out of the way. Swing your Rook all the way to the a-file. We are taking the scenic route to the back rank.", arrows: [{ orig: "c3", dest: "a3", brush: "g" }] },
      { move: "Rb1" },
      {
        move: "Ra8",
        text: "Step 2: Take the back door. Drop your Rook on a8 to control the entire 8th rank.",
        arrows: [{ orig: "a3", dest: "a8", brush: "g" }]
      },
      { move: "Rb3" },
      { move: "Rb8", text: "Step 3: Build the shield. Slide your Rook over to b8 — perfectly defending the King's exit path and the pawn's promotion square.", arrows: [{ orig: "a8", dest: "b8", brush: "g" }] },
      { move: "Rd3" },
      { move: "Kb7", text: "Step 4: The great escape. With the b8 shield in place, step your King safely out to b7!", arrows: [{ orig: "c8", dest: "b7", brush: "g" }] },
      { move: "Rb3+" },
      { move: "Ka6", text: "Here come the checks. Instead of zigzagging, we march straight at them. Step to a6.", arrows: [{ orig: "b7", dest: "a6", brush: "g" }] },
      { move: "Ra3+" },
      { move: "Kb5", text: "Keep marching! Play Kb5. The White King is completely fearless.", arrows: [{ orig: "a6", dest: "b5", brush: "g" }] },
      { move: "Rb3+" },
      { move: "Ka4", text: "Squash the bug! Step to a4 to attack their Rook. Your own Rook on b8 is guarding the pawn — Black has no more tricks.", arrows: [{ orig: "b5", dest: "a4", brush: "g" }] }
    ]
  },

  {
    id: "re-l3-01",
    name: "The A-File Sneak",
    failMessage: "You allowed too much counterplay! Swing your Rook to the a-file, slide it to a7 to build a wall, and sneak your King into the a8 corner.",
    orientation: "white",
    fen: "1K6/1P1k4/8/8/2R5/8/8/1r6 w - - 0 1",
    concept: [
      "Here is a highly annoying defensive setup: Black has parked their Rook directly on your pawn's file.",
      "If you try a normal Lucena check here (Rd4+), Black's King just boldly marches to c6, attacks your pawn, and ruins your day.",
      "Instead, we are going to use a brute-force geometry trick. We swing our Rook to the a-file, build a wall on a7, and sneak our King into the corner to clear the runway."
    ],
    steps: [
      { move: "Ra4", text: "Step 1: Abandon the c-file! Play Ra4. We are completely avoiding the Rd4+ check because we don't want their King getting anywhere near c6." },
      { move: "Kc6" },
      {
        move: "Ra7",
        text: "Step 2: Build the side-wall. Slide up to a7. Your Rook is now acting as a bouncer on the 7th rank, ensuring nothing can attack your King from the side.",
        arrows: [{ orig: "a4", dest: "a7", brush: "g" }]
      },
      { move: "Rb6" },
      { move: "Ka8", text: "Step 3: The corner sneak. Because your Rook is standing guard on a7, you can safely step your King directly into the corner on a8! It looks claustrophobic, but it perfectly unblocks your b-pawn.", arrows: [{ orig: "b8", dest: "a8", brush: "g" }] },
      { move: "Rb1" },
      { move: "b8=Q", text: "The b-file is finally clear, and Black is out of tricks. Push the button and make a Queen! Drill complete.", arrows: [{ orig: "b7", dest: "b8", brush: "g" }] }
    ]
  }
];
