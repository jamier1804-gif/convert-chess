import { Chess } from 'chess.js';

// Deterministic coachText for the 4 curated Philidor Position levels — see
// build-philidor-position.mjs's LEVEL_SPECS. Same house style as the other
// curated courses: every sentence hand-written once, no oracle wording,
// "tablebase" never appears. Level 1 introduces the course and defines the
// third-rank defense for a first-time learner. Double quotes throughout to
// avoid the apostrophe-escaping bug hit earlier in this initiative.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal philidor-position move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

const LEVEL_TEXTS = [
  // Level 1 — The Third-Rank Rule
  [
    "Welcome to The Philidor Position. Black has an extra pawn, but White's rook already sits on the 3rd rank — counted " +
    "from White's OWN back rank — walling Black's king out completely: it can never cross to escort its pawn forward. " +
    "The defending king just needs to stay near the queening square. Step it aside to f1.",
    "Black's rook switches to b8, probing for anything useful. There isn't anything — continue tucking the king safely " +
    "away with Kf2.",
    "Black's rook jumps to b4, still finding nothing to grab. The king hasn't moved an inch, so there's no rush — swing " +
    "your own rook across to a7 instead, just as safe and ready to check from behind the moment it's ever needed.",
    "Black's king finally stirs, to f5 — but it's nowhere near crossing into your half of the board. Bring your own " +
    "king toward the centre with Ke3.",
    "Black gives a check, hoping for something. Simply step back to f2.",
    "Another check arrives. Step aside to f3, just as safely.",
    "One more check. Step back to e2 — none of these checks threaten anything; the king still hasn't come close to " +
    "crossing over.",
    "Black's king edges closer, to f4. Swing the rook to h7 instead — from there it can start checking from behind the " +
    "instant that's actually needed, the exact idea Level 3 explores properly.",
  ],
  // Level 2 — Get the Rook to the Third Rank First
  [
    "The defending king is already exactly where it needs to be — the only job left is getting the rook onto the 3rd " +
    "rank before Black's king can make any use of the delay. Play Ra3 immediately.",
    "With the wall now in place, Black's king can only shuffle uselessly on its own side. Step the king to d2, staying " +
    "safe and out of the rook's way.",
    "Nothing has changed for Black. Continue improving with Ke2.",
  ],
  // Level 3 — The Critical Moment: Check From Behind Instead
  [
    "The pawn is already on the 6th rank here, and the king is getting close — holding the 3rd rank from here gets " +
    "tricky fast. Simplify instead: retreat all the way to a7, out of reach, ready to start checking from the side.",
    "Black's king advances, hoping to shepherd the pawn home. Check it with Ra4+, driving it back rather than letting " +
    "it approach freely.",
    "The king tries again from a different angle. Check again with Ra5+ — as long as the rook can always reach a checking " +
    "square, the king can never actually help its pawn make progress.",
    "One more advance, met the same way: Ra6+. This is the whole idea of checking from behind — the king spends every " +
    "tempo answering checks instead of escorting the pawn, and the draw holds indefinitely.",
  ],
  // Level 4 — Rook Travel, on a New File
  [
    "Same idea as before, on the c-file this time: with the king already correctly placed, get the rook to the 3rd " +
    "rank. Play Ra3.",
    "Black pushes the pawn forward instead of manoeuvring the king. Bring your own king up with Kb1, watching the " +
    "pawn's advance.",
    "With the pawn now capturable, simply take it — the position is a dead draw for exactly the same reason as before.",
  ],
  // Level 5 — The Critical Moment, on a New File
  [
    "The pawn is already on the 6th rank here too, and holding the 3rd rank is getting just as tricky — retreat the " +
    "rook all the way to a7, ready to check from the side instead.",
    "The king advances. Check with Ra4+, driving it back.",
    "Another advance, met the same way: Ra5+.",
    "One more advance, one more check: Ra6+ — exactly the same mechanism as before, confirmed on a new file.",
  ],
  // Level 6 — The Wall Holds However the King Shuffles
  [
    "The wall is already fully in place here — rook on the 3rd rank, king already sheltered. Step the king to b1, " +
    "just to demonstrate it doesn't matter where it goes.",
    "Black's king can only watch. Try b2 instead.",
    "Still nothing changes. Try c2.",
    "One more shuffle to d2, and the position is exactly as drawn as it was on move one — the king's exact square was " +
    "never the point.",
  ],
  // Level 7 — The Common Failure
  [
    "This time you're playing the winning side: the defending rook just abandoned the third rank one move too soon " +
    "— exactly the mistake the whole technique is built to avoid. Chase it down with Rh8+ before it can get back.",
    "The king steps aside to f7, with nowhere better to go. Check again with Rh7+, closing in on the stray rook.",
    "The king retreats to f8, unable to help the rook at all. Capture it outright with Rxa7 — once the rook that " +
    "should have stayed on the third rank is gone, there's nothing left to defend with.",
  ],
  // Level 8 — Final Test
  [
    "White to move and draw. The same third-rank idea applies even in the extreme corner of the board — work out how " +
    "to keep the attacking king shut out.",
    "Black's rook switches sides, probing for anything useful. Reroute yours to f3 — still fully covering the key rank " +
    "from a different square.",
    "Another probe. Slide over to h3, just as effective from here.",
    "Black's king edges closer, trying to approach the rook directly. Step it back to h7, safely out of reach.",
    "The king keeps coming. Return to h3 — the wall holds from anywhere along the rank.",
    "With the king close enough now, check it with Rb3+, gaining a tempo rather than just waiting.",
    "The king steps aside. Return the rook to h3, safely out of harm's way again.",
    "One more repositioning to h2, and the corner holds exactly as solidly as every other file on the board.",
  ],
];

export function generatePhilidorCoachText(course) {
  if (course.id !== 'philidor-position') {
    throw new Error(`expected philidor-position, received ${course.id}`);
  }
  if (course.lines.length !== LEVEL_TEXTS.length) {
    throw new Error(`expected ${LEVEL_TEXTS.length} lines, found ${course.lines.length}`);
  }

  course.lines.forEach((line, levelIndex) => {
    const texts = LEVEL_TEXTS[levelIndex];
    const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
    if (whiteSteps.length !== texts.length) {
      throw new Error(`${line.id}: expected ${texts.length} White decisions, found ${whiteSteps.length}`);
    }
    whiteSteps.forEach((step, index) => {
      const move = playedMove(step);
      step.coachText = `${texts[index]} Play ${move.san}.`;
    });
  });

  return course;
}
