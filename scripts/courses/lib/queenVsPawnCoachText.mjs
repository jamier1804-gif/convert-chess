import { Chess } from 'chess.js';

// Deterministic coachText for the 5 curated Queen vs Pawn on the 7th
// levels — see build-queen-vs-pawn-7th.mjs's LEVEL_SPECS. Same house style
// as the other curated courses: every sentence hand-written once, no
// oracle wording, "tablebase" never appears. Level 1 introduces the course
// and defines the checking technique for a first-time learner. Double
// quotes throughout to avoid the apostrophe-escaping bug hit earlier in
// this initiative.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal queen-vs-pawn-7th move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

const LEVEL_TEXTS = [
  // Level 1 — The Queen Wins the Race
  [
    "Welcome to Queen vs Pawn on the 7th. Black's pawn is one square from queening, defended only by its own king. A " +
    "queen almost always wins this — its checks repeatedly force the defending king away from the pawn until it can " +
    "finally be captured. Bring the king up first to help close the net: play Ke6.",
    "Black's king steps back to guard the pawn. Continue advancing your own king.",
    "Keep bringing the king closer — Black's king can only shuffle between its pawn and the corner.",
    "Reroute the queen to g2, cutting off more of the board while staying close enough to check again.",
    "Slide over to f3, tightening the net further.",
    "Bring the king in for the final approach.",
    "The defending king has run out of useful squares — capture the pawn with check.",
    "With the king boxed in completely, deliver mate.",
  ],
  // Level 2 — The Rook-Pawn Draw
  [
    "This time it's a rook pawn, and the defending king is already tucked into the a1 corner — the one shape where " +
    "the queen genuinely cannot make progress. Any attempt to approach just walks into a stalemate once the pawn " +
    "queens. Try advancing the king anyway, just to see: play Ka6.",
    "Black's king shuffles between a1 and b1, its only two squares. Continue approaching.",
    "However close the king gets, capturing the pawn immediately would stalemate Black — there's no way around it. " +
    "Advance once more.",
  ],
  // Level 3 — The Draw Holds However the Attacking King Wanders
  [
    "The same rook-pawn fortress, but this time both the attacking king and queen start much further back. See if " +
    "extra distance changes anything: bring the queen closer with Qd5.",
    "Black's king has no choice but to shuffle in the corner. Check with Qb5+, probing for any crack.",
    "There isn't one — reposition to e2, still hunting.",
    "Check again with Qe1+, just to confirm nothing has changed.",
    "Bring the king all the way over — even now, capturing the pawn would only stalemate Black, so there is nothing " +
    "left to try but watch it queen into the same dead draw as Level 2.",
  ],
  // Level 4 — A Longer Race, the Same Idea
  [
    "Against a central pawn, the same checking idea from Level 1 wins — it just takes longer here. Reposition the " +
    "queen to c4, cutting off the king's escape squares.",
    "The king retreats to e1, and a check drives it further. Play Qe6+.",
    "The king steps to f2. Bring the queen to d5, closing in from a safer angle.",
    "Black pushes the pawn all the way, desperately under-promoting to a knight rather than a queen — it changes " +
    "nothing. Simply capture it.",
    "With the pawn gone, check again with Qe1+, driving the king back further.",
    "Bring the king up to help finish the job.",
    "Continue advancing.",
    "Reposition the queen to e3, tightening the net.",
    "Keep bringing the king in for the final approach.",
    "Reroute to b3, covering the last escape squares.",
    "With the king boxed in completely, deliver mate.",
  ],
  // Level 5 — Capturing the Pawn Can Also Draw
  [
    "This time the queen really can take the pawn eventually — but see what that actually leads to. Reposition to " +
    "g5 first, probing the king's position.",
    "Check with Qg1+, forcing the king to a specific square.",
    "Check again with Qf2+, herding the king toward the corner.",
    "Now capture the pawn with check: Qxa2+ — and the king simply recaptures the queen, leaving nothing but bare " +
    "kings on the board. A dead draw, reached decisively rather than through an ongoing stalemate-avoidance dance.",
  ],
  // Level 6 — One More Rook-Pawn Confirmation
  [
    "The attacking king starts closer to the action here than in any earlier level — see if that changes anything. " +
    "Advance the king to a8 anyway.",
    "The king shuffles between its only two squares. Check with Qd2+.",
    "Check again with Qd1+, probing for any crack.",
    "Try Qd4+ as well.",
    "Reposition to f6, still hunting for a way through that doesn't exist — however this goes, the pawn simply queens " +
    "into the same dead draw as every earlier rook-pawn fortress.",
  ],
  // Level 7 — The Bishop-Pawn Exception
  [
    "This bishop pawn, on the b-file, has the defending king on the one specific square that sets up the same " +
    "stalemate resource as a rook pawn. Check with Qa8+ — the only legal reply is Kb2, and the position is already a " +
    "dead draw for exactly the same reason as the rook-pawn fortress.",
  ],
  // Level 8 — Final Test
  [
    "White to move. Work out whether this bishop pawn's fortress depends on the attacking king's position at all — " +
    "reposition the queen to h3, covering the queening square from a safe distance. The position holds as a draw " +
    "regardless of how centralised White's own king and queen started out.",
  ],
];

export function generateQueenVsPawnCoachText(course) {
  if (course.id !== 'queen-vs-pawn-7th') {
    throw new Error(`expected queen-vs-pawn-7th, received ${course.id}`);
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
