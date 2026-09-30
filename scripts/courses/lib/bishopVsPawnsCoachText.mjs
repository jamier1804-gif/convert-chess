import { Chess } from 'chess.js';

// Deterministic coachText for the 5 curated Bishop vs Pawns levels — see
// build-bishop-vs-pawns.mjs's LEVEL_SPECS. Same house style as the other
// curated courses: every sentence hand-written once, no oracle wording,
// "tablebase" never appears. Level 1 introduces the course and defines
// bishop colour parity for a first-time learner. Double quotes throughout
// to avoid the apostrophe-escaping bug hit earlier in this initiative.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal bishop-vs-pawns move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

const LEVEL_TEXTS = [
  // Level 1 — The Right-Coloured Bishop Blockades
  [
    "Welcome to Bishop vs Pawns. A bishop only ever moves on one colour of square — here, a dark one — so it can only " +
    "ever control a queening square of the same colour. a1 is dark, and this bishop sits there already, so Black's " +
    "pawn can never safely promote. There's no rush at all: bring the king over to help finish things off.",
    "Black's king edges closer, but there's nothing it can actually do. Keep advancing.",
    "Still nothing. Continue toward the pawn.",
    "One more step, closing the net.",
    "Almost there now — the king is nearly close enough to simply take the pawn.",
    "The king arrives. Simply capture the pawn outright — the bishop did its job just by sitting still the whole time.",
  ],
  // Level 2 — The Bishop Can Reposition and Still Hold
  [
    "This time the bishop starts off the exact corner, but it can freely travel along its own colour of squares and " +
    "still get back in time. Reroute it toward the action with Bc2.",
    "Black's king tries to race ahead. Keep repositioning with Bd3, staying on the same diagonal the whole way.",
    "Still no way through. Continue with Be2.",
    "Swing over to a6, still fully covering everything that matters.",
    "Reposition again to b7, tracking the king's path.",
    "The king keeps running. Follow with e4, always ready to return to the key diagonal.",
    "Head all the way to a8 — the bishop can reach any square of its own colour eventually.",
    "Slide back to f3, patiently maintaining control.",
    "Bring the king up for the first time, just to help finish the job — it was never actually needed before now.",
    "Return to e4, and the position is exactly as drawn as it was on move one — nothing the king does changes that.",
  ],
  // Level 3 — The Wrong-Coloured Bishop Can Never Help
  [
    "Material is flipped now: White has the pawn, and Black's single bishop is on a3 — a dark square. But this pawn " +
    "queens on c8, a LIGHT square, so the bishop can never help no matter where it goes. Push straight ahead with c6.",
    "Black's king rushes over, but the bishop watching from the wrong colour was never going to matter anyway. Continue " +
    "with c7.",
    "Nothing can stop this pawn. Queen it.",
  ],
  // Level 4 — Right Colour, But Simply Captured
  [
    "This bishop on d3 really is the right colour for c8 — but it's simply undefended, and White's own pawn can just " +
    "take it outright. Capture with cxd3, and the right-coloured defender is gone before it ever got to prove anything.",
    "With the bishop removed, bring the king up — there's nothing left watching this pawn's new path at all.",
    "Black's king tries to come back and help. Keep marching regardless.",
    "Continue advancing the king.",
    "Still nothing close enough to interfere. Keep coming.",
    "Push the pawn forward with check, gaining a tempo rather than just waiting.",
    "The king had to step aside. Continue bringing your own king up to escort the pawn home.",
    "Reroute as needed, keeping the king well placed.",
    "Advance the pawn again — the promotion is only a matter of time now.",
    "One more push, and there's nothing left that can interfere.",
  ],
  // Level 5 — One More Right-Coloured Confirmation
  [
    "The bishop starts on a5 this time rather than sitting directly on a1, but it still covers the exact same colour " +
    "of squares. Check with Bb4+, probing the king's position.",
    "The king steps aside. Reposition to c3, still fully covering the corner.",
    "Bring the king over — whatever Black promotes to now, the position is already a fortress.",
  ],
  // Level 6 — The Wrong Colour, Again
  [
    "Another wrong-coloured bishop watching a queening square it can never reach. Push straight ahead with c6.",
    "Black's bishop gives a check, hoping for something. Step the king toward d5, unbothered.",
    "Continue advancing with Ke4 — the check changed nothing about the outcome.",
    "Push again with c7.",
    "Nothing can stop this. Queen the pawn.",
  ],
  // Level 7 — Right Colour, Captured a Second Way
  [
    "This bishop on b3 really is light-squared, the right colour for c8 — but it's simply undefended, and the pawn " +
    "captures it outright. Take it with cxb3.",
    "With the blockader gone, push straight ahead — nothing is left to stop it.",
    "Push again.",
    "Black's king rushes over, far too late to matter. Continue advancing.",
    "Bring the king up with Kc1, just to tidy up before the final push.",
    "Reroute to c2, still keeping everything safe.",
    "Advance the pawn again — the king is nowhere near close enough.",
    "One more push, with check — there was never anything left to stop it once the bishop fell.",
  ],
  // Level 8 — Final Test
  [
    "White to move and win. Work out whether this defending bishop can actually reach the queening square before " +
    "committing to a plan.",
    "Black's king rushes over anyway. Continue pushing regardless — the bishop's colour was always going to decide " +
    "this, not the king's speed.",
    "Bring the king up to help finish the job.",
    "Nothing can actually stop this pawn. Queen it.",
  ],
];

export function generateBishopVsPawnsCoachText(course) {
  if (course.id !== 'bishop-vs-pawns') {
    throw new Error(`expected bishop-vs-pawns, received ${course.id}`);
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
