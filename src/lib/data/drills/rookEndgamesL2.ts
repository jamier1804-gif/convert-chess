// src/lib/data/drills/rookEndgamesL2.ts
// Level 2: The Philidor Position
import type { Drill } from '$lib/types';

export const rookEndgameL2Drills: Drill[] = [
  {
    id: "re-l1-09",
    name: "The Panic Check",
    failSequence: ["Rb1", "Kc6", "Rc1+", "Kd6"],
    failMessage: "Follow the moves! We are intentionally playing the wrong defense so you can see how random checks ruin everything.",
    orientation: "black",
    fen: "3k4/7R/8/2PK4/8/8/8/6r1 b - - 0 1",
    concept: [
      "Welcome to the defensive side of the endgame! You are Black, you are down a pawn, and you are trying to survive. This is the Philidor Position, and it is a mathematical draw.",
      "However, if you panic and just start throwing random checks, you will literally help White win.",
      "Let's intentionally play the wrong move so you can see how a panic check instantly gifts White a Lucena position."
    ],
    steps: [
      { move: "Rd1+", text: "Step 1 of the blunder: 'I see a check, I give a check.' Play Rd1+. This is the absolute worst thing you can do — it forces their King forward to exactly where it wants to be.", arrows: [{ orig: "g1", dest: "d1", brush: "g" }] },
      { move: "Kc6" },
      { move: "Re1", text: "White thanks you for the free ride — you just chased their King to c6. Panic and drop the Rook back to e1 to try to stop the pawn.", arrows: [{ orig: "d1", dest: "e1", brush: "g" }] },
      { move: "Rh8+" },
      { move: "Ke7", text: "White kicks your King out of the blockading zone. Step to e7.", arrows: [{ orig: "d8", dest: "e7", brush: "g" }] },
      { move: "Kc7" },
      { move: "Ra1", text: "White steps their King to c7 to clear the path for the pawn. Swing your Rook to a1 to prepare desperate side-checks.", arrows: [{ orig: "e1", dest: "a1", brush: "g" }] },
      { move: "c6" },
      { move: "Rb1", text: "White pushes to c6. Look at the board — you just handed White a textbook Lucena Position on a silver platter. They will build a bridge and win. In the next drill, we learn how to actually stop this!", arrows: [{ orig: "a1", dest: "b1", brush: "g" }] }
    ]
  },

  {
    id: "re-l1-10",
    name: "The Philidor Bouncer",
    failSequence: ["Kf6", "Rg1", "Rh7#"],
    failMessage: "You flinched! You dropped the rope too early and let the King in. Keep your Rook on the 6th rank to block the King. Only drop to the back rank AFTER they push the pawn.",
    orientation: "black",
    fen: "3k4/7R/8/2PK4/8/8/8/6r1 b - - 0 1",
    concept: [
      "This is the real Philidor Defense. White wants to march their King up to the 6th rank to build a Lucena position.",
      "Your job? Be the bouncer. Put your Rook on the 6th rank so their King cannot cross. Just shuffle and wait.",
      "The moment they get frustrated and push their pawn to the 6th rank, the pawn physically blocks their own King's hiding spot.",
      "THAT is your cue to drop your Rook to the back rank and start the mosquito checks!"
    ],
    steps: [
      {
        move: "Rg6",
        text: "Build the wall! Play Rg6. You are the bouncer at the club and the White King is not on the VIP list. They cannot cross the red line.",
        arrows: [{ orig: "g1", dest: "g6", brush: "g" }]
      },
      { move: "Rh8+" },
      { move: "Kc7", text: "White gives a useless check to test your discipline. Step to c7, staying right in front of the pawn.", arrows: [{ orig: "d8", dest: "c7", brush: "g" }] },
      { move: "Rh7+" },
      { move: "Kc8", text: "Another useless check. Step back to c8. We have all day.", arrows: [{ orig: "c7", dest: "c8", brush: "g" }] },
      { move: "Ke5" },
      { move: "Rc6", text: "White tries to shuffle their King to the e-file. Just slide your Rook over to c6. Keep the wall intact!", arrows: [{ orig: "g6", dest: "c6", brush: "g" }] },
      { move: "Kd5" },
      { move: "Rg6", text: "They attack the bouncer! Just slide back to g6. The 6th rank is still closed.", arrows: [{ orig: "c6", dest: "g6", brush: "g" }] },
      { move: "c6" },
      {
        move: "Rg1",
        text: "There it is! They pushed the pawn — the trigger has been pulled. With the pawn on c6, the White King can no longer hide there. The wall is down! Drop your Rook all the way to g1. It's mosquito time!",
        arrows: [{ orig: "g6", dest: "g1", brush: "g" }]
      },
      { move: "Kd4" },
      { move: "Rd1+", text: "Start the checks! Play Rd1+.", arrows: [{ orig: "g1", dest: "d1", brush: "g" }] },
      { move: "Kc5" },
      { move: "Rc1+", text: "Keep buzzing. Play Rc1+.", arrows: [{ orig: "d1", dest: "c1", brush: "g" }] },
      { move: "Kd5" },
      { move: "Rd1+", text: "White is realizing they are trapped. Play Rd1+.", arrows: [{ orig: "c1", dest: "d1", brush: "g" }] },
      { move: "Ke6" },
      { move: "Re1+", text: "They try to run diagonally toward your Rook. Hit them with Re1+.", arrows: [{ orig: "d1", dest: "e1", brush: "g" }] },
      { move: "Kd5" },
      { move: "Rd1+", text: "Back to d5, back to Rd1+.", arrows: [{ orig: "e1", dest: "d1", brush: "g" }] },
      { move: "Ke4" },
      { move: "Re1+", text: "Keep the distance! Play Re1+.", arrows: [{ orig: "d1", dest: "e1", brush: "g" }] },
      { move: "Kd3" },
      { move: "Rc1", text: "White's King ran too far from the pawn. Stop checking and attack it — it's completely undefended. Play Rc1.", arrows: [{ orig: "e1", dest: "c1", brush: "g" }] },
      { move: "Rh6" },
      { move: "Kc7", text: "White swings their Rook to defend the pawn. Step your King up to c7 to double-attack it.", arrows: [{ orig: "c8", dest: "c7", brush: "g" }] },
      { move: "Kd2" },
      { move: "Rxc6", text: "The King tries to rush back but it's too late. Chop the pawn! Play Rxc6.", arrows: [{ orig: "c1", dest: "c6", brush: "g" }] },
      { move: "Rxc6+" },
      { move: "Kxc6", text: "They take your Rook, you take theirs. King vs King is a dead draw. You just saved half a point like a Grandmaster!", arrows: [{ orig: "c7", dest: "c6", brush: "g" }] }
    ]
  },

  {
    id: "re-l3-02",
    name: "The Side-Check Blunder",
    failMessage: "Follow the moves! We are intentionally playing the wrong check to see exactly why it blows up in our face.",
    orientation: "black",
    fen: "4k3/1R6/5K2/4P3/8/8/8/1r6 b - - 0 1",
    concept: [
      "When defending against a pawn push, you usually have to choose between checking from behind or checking from the side.",
      "If you guess wrong, you lose instantly.",
      "Let's intentionally play the wrong move (a side-check) to see how it accidentally helps White build an unstoppable mating net."
    ],
    steps: [
      { move: "Ra6+", text: "White just stepped up to f6, preparing to push their pawn. It's your turn to defend. Let's intentionally play the wrong check. Play Ra6+ to hit them from the side. You might think you are being annoying, but you just handed White a massive tempo." },
      { move: "e6" },
      {
        move: "Ra8",
        text: "Disaster! White simply blocks your check by pushing the pawn to e6. Even worse, they are now threatening instant checkmate on b8. You must panic and drop your Rook to a8 to guard the back rank."
      },
      { move: "Rh7" },
      { move: "Kd8", text: "White coldly swings their Rook to the other side (Rh7). Now they are threatening mate on h8, AND a skewer on your trapped Rook! The position has completely collapsed. Play Kd8 to run away and end your misery. Next, we will learn the right way to defend!" }
    ]
  },

  {
    id: "re-l3-03",
    name: "The Short-Side Defense",
    failMessage: "You picked the wrong side! The King must hide on the 'Short Side' so your Rook has maximum runway on the 'Long Side' for endless side-checks.",
    orientation: "black",
    fen: "4k3/1R6/5K2/4P3/8/8/8/r7 b - - 0 1",
    concept: [
      "White just stepped up, preparing to push the pawn. Instead of the disastrous side-check from the last drill, it's time to learn the Grandmaster method: The Short-Side Defense.",
      "The e-pawn splits the board into two unequal sections: the 'Short Side' (the f, g, and h files) and the 'Long Side' (the a, b, c, and d files).",
      "The golden rule: Hide your King on the Short Side, and put your Rook on the Long Side. Your Rook needs that massive runway to give annoying side-checks from a safe distance!"
    ],
    steps: [
      { move: "Rf1+", text: "Step 1: Hit them from behind. Play Rf1+ to safely harass the White King." },
      { move: "Ke6" },
      {
        move: "Kf8",
        text: "The defining moment! White's King steps to e6. You must pick a side to hide your King. The right side has 3 files, the left has 4. Hide on the Short Side! Play Kf8."
      },
      { move: "Rb8+" },
      { move: "Kg7", text: "White throws a check to shove you around. Step calmly to g7." },
      { move: "Ke7" },
      { move: "Rf7+", text: "White's King tries to sneak out. Throw another check from behind with Rf7+." },
      { move: "Kd6" },
      {
        move: "Ra7",
        text: "The magic setup! White's King is now awkwardly blocking its own pawn. Swing your Rook all the way to the Long Side (Ra7). You just built a massive runway for side-checks.",
        arrows: [{ orig: "f7", dest: "a7", brush: "g" }]
      },
      { move: "e6" },
      { move: "Ra6+", text: "They push the pawn, threatening to advance. Time to use your runway! Hit them with a side-check on a6." },
      { move: "Kd7" },
      { move: "Ra7+", text: "Keep buzzing! Play Ra7+. Notice how White's King cannot attack your Rook without abandoning the pawn." },
      { move: "Kc6" },
      { move: "Ra6+", text: "Another check on a6. White's King is getting dizzy." },
      { move: "Rb6" },
      { move: "Rxb6+", text: "White is so frustrated they try to block with their own Rook. Because their King ran too far away, their pawn is undefended! Chop the Rook with Rxb6+." },
      { move: "Kxb6" },
      { move: "Kf6", text: "They recapture. Now simply step your King up to f6 to eat the pawn. You successfully defended a completely lost-looking position! Drill complete." }
    ]
  },

  {
    id: "re-l3-04",
    name: "The Trade Trap",
    failMessage: "Follow the moves! We are intentionally taking the bait to see why a Rook trade is a fatal mistake.",
    orientation: "black",
    fen: "2R5/r5k1/3K4/4P3/8/8/8/8 b - - 1 1",
    concept: [
      "White knows about your annoying side-checks, so they get sneaky. They parked their Rook on the c-file, preparing to block your checks and force a trade.",
      "Let's intentionally fall for the trap. Trading Rooks might feel safe, but we are about to see how it instantly converts into a completely lost King and Pawn endgame."
    ],
    steps: [
      { move: "Ra6+", text: "White just shuffled their Rook to c8 to set up the trap. Stick to your Short-Side plan and throw a check from the long runway. Play Ra6+." },
      { move: "Kd7" },
      { move: "Ra7+", text: "White's King steps toward your Rook. Keep buzzing! Play Ra7+." },
      { move: "Rc7" },
      {
        move: "Rxc7+",
        text: "Aha! White's master plan is revealed. They block your check with their own Rook. They are practically begging you to trade. Let's take the bait. Play Rxc7+."
      },
      { move: "Kxc7" },
      { move: "Kf7", text: "White recaptures, and the Rooks are off the board. You realize the danger and rush your King over to stop the pawn. Step to f7." },
      { move: "Kd7", text: "Boom. White violently shoulders your King away by stepping to d7. Because their King perfectly controls all the promotion squares, the e-pawn is completely unstoppable. Never trade into a lost King endgame! Next, we will learn the fix." }
    ]
  },

  {
    id: "re-l3-05",
    name: "Waiting on the 8th",
    failMessage: "You flinched! Never trade Rooks here, and don't get greedy if they leave the pawn undefended. Just wait on the 8th rank and throw checks.",
    orientation: "black",
    fen: "8/r1RK2k1/8/4P3/8/8/8/8 b - - 0 1",
    concept: [
      "We just saw that trading Rooks is a death sentence. When White tries to force a trade on the 7th rank, you need to remember the golden rule of defense: 'Wait on the 8th'.",
      "Drop your Rook to the back rank to physically control the promotion square and prevent their King from stepping in front of the pawn.",
      "And beware of White's final, desperate trick at the end!"
    ],
    steps: [
      {
        move: "Ra8",
        text: "Refuse the trade! Drop your Rook to a8. You are now controlling the promotion square and daring White to make a move."
      },
      { move: "e6" },
      { move: "Kf6", text: "White pushes the pawn to break the tension. Step your King up to f6 to blockade it." },
      { move: "e7" },
      { move: "Kf7", text: "They push again! Step to f7 to completely freeze the pawn. If they trade Rooks now, their pawn is completely undefended and falls immediately." },
      { move: "Rb7" },
      { move: "Re8", text: "White slides their Rook away to avoid the trade themselves. Shuffle to e8 to put direct pressure on their pawn." },
      { move: "Kd6" },
      { move: "Ra8", text: "White steps up to defend it. Go right back to your safe zone: wait on the 8th. Play Ra8." },
      { move: "Rb2" },
      { move: "Ra6+", text: "White swings their Rook all the way to the b-file, trying to break the blockade from afar. Time to use your long-side runway! Hit them with a side-check on a6." },
      { move: "Kd7" },
      { move: "Ra7+", text: "Keep buzzing. Play Ra7+." },
      { move: "Kd8" },
      {
        move: "Ra8+",
        text: "TRAP ALERT! White steps to d8, leaving their e7 pawn completely undefended. If you get greedy and chop it with Rxe7, they play Rf2+ and skewer your Rook! Ignore the bait, stay on the 8th, and play Ra8+. The draw is completely secure. Masterful defense!"
      }
    ]
  },

  {
    id: "re-l3-06",
    name: "The A-File Hijack",
    failMessage: "You panicked when they stole your runway! If White grabs the a-file, they wasted a tempo. Use that free move to swing your Rook directly behind their pawn.",
    orientation: "black",
    fen: "4k3/1R6/5K2/4P3/8/8/8/r7 b - - 0 1",
    concept: [
      "You are setting up your perfect Short-Side Defense. You check from behind, and your King hides on the short side. But wait! White gets greedy and immediately slides their Rook to the a-file to steal your runway.",
      "Don't panic. Because White wasted a tempo grabbing that file, you have exactly enough time to swing your Rook directly behind their pawn and build an unbreakable blockade."
    ],
    steps: [
      { move: "Rf1+", text: "White just stepped up to f6. Start your Short-Side routine! Check them from behind with Rf1+." },
      { move: "Ke6" },
      { move: "Kf8", text: "White's King steps to e6. Hide your King on the short side! Step to f8." },
      { move: "Ra7" },
      {
        move: "Re1",
        text: "Plot twist! Instead of checking you, White violently swings their Rook to a7. They are attacking your Rook and stealing your long-side runway. If you cowardly retreat to b1, you lose. Since they wasted a tempo, immediately attack their pawn from behind! Play Re1.",
        arrows: [{ orig: "f1", dest: "e1", brush: "g" }]
      },
      { move: "Ra8+" },
      { move: "Kg7", text: "White throws a check to force you back. Step calmly to g7." },
      { move: "Kd6" },
      { move: "Kf7", text: "White's King steps to d6, preparing to push the pawn. Step your King to f7! You are physically guarding the e6 square so the pawn cannot advance safely." },
      { move: "Ra7+" },
      { move: "Ke8", text: "White throws another annoying check. Step back to e8 to stay directly in front of the pawn." },
      { move: "e6" },
      { move: "Rd1+", text: "They finally push the pawn to e6. But look at the board! By pushing the pawn, the White King has lost its only physical shield. Drop the hammer and check them from behind with Rd1+! The checks will never end, and the draw is mathematically secured. Brilliant adaptation!" }
    ]
  },

  {
    id: "re-l3-07",
    name: "The Lonely Pawn",
    failMessage: "You let the King into the game! March your King over immediately and harass the pawn with your Rook.",
    orientation: "black",
    fen: "4r2k/8/8/8/1P6/8/8/5R1K b - - 0 1",
    concept: [
      "White just boldly pushed their pawn forward, but look at their King! It's stuck all the way in the h1 corner. A passed pawn without its King's support isn't a threat; it's a free snack.",
      "To easily draw this, we just march our King across the board while using our Rook to constantly harass the lonely pawn and cut off the enemy King."
    ],
    steps: [
      { move: "Kg7", text: "White just played 1. b4. Time to start the long walk. Play Kg7 to activate your King and bring it toward the pawn." },
      { move: "b5" },
      { move: "Rb8", text: "They push the pawn again. Immediately attack it! Play Rb8. This forces White to tie their Rook down to defense." },
      { move: "Rf5" },
      { move: "Kg6", text: "White defends the pawn with Rf5, cleverly trying to build a wall on the 5th rank to stop your King from crossing. Kick the bouncer out! Play Kg6 to attack their Rook." },
      { move: "Rc5" },
      { move: "Kf6", text: "The Rook retreats but keeps the 5th rank wall intact. Just keep walking your King toward the pawn. Step to f6." },
      { move: "Kg2" },
      { move: "Ke6", text: "White's King finally wakes up, but it's miles away. Keep marching. Play Ke6." },
      { move: "Kf3" },
      { move: "Kd6", text: "Almost there. Play Kd6 to violently shoulder their Rook again." },
      { move: "Rh5" },
      {
        move: "Re8",
        text: "The Rook runs to the h-file. Now it's your turn to be annoying! Play Re8 to build a wall on the e-file, completely cutting off the White King from ever reaching the queenside."
      },
      { move: "Kf4" },
      { move: "Re1", text: "White steps up, hoping to cross eventually. Slide your Rook down to e1. You keep the wall intact while giving yourself room to maneuver." },
      { move: "Rg5" },
      { move: "Kc7", text: "With White's King permanently boxed out, you have all the time in the world. Step to c7 to approach the pawn." },
      { move: "Rg6" },
      { move: "Rb1", text: "Now swing your Rook behind the pawn with Rb1. The pawn is under massive pressure." },
      { move: "Rc6+" },
      { move: "Kb7", text: "White throws a desperate check to defend the pawn. Step to b7." },
      { move: "Rc5" },
      { move: "Kb6", text: "The final nail in the coffin! Play Kb6. You are double-attacking the b5 pawn, White's King is trapped on the other side of the board, and the pawn is dead. Easiest draw of your life." }
    ]
  }
];
