import { Chess } from 'chess.js';

// Deterministic coachText for the 4 curated Vancura Position levels — see
// build-vancura-position.mjs's LEVEL_SPECS. Same house style as the other
// curated courses: every sentence hand-written once, no oracle wording,
// "tablebase" never appears. Level 1 introduces the course and defines the
// side-check defence for a first-time learner. Double quotes throughout to
// avoid the apostrophe-escaping bug hit earlier in this initiative.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal vancura-position move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

const LEVEL_TEXTS = [
  // Level 1 — The Side-Check Defence
  [
    "Welcome to The Vancura Position. White's rook attacks the pawn from the side rather than trying to get behind it " +
    "— Black's rook is now stuck directly in front of the pawn, the only square that shields it. That means White's " +
    "king is completely free to walk over and help. Start marching it with Kg2.",
    "Black's king comes forward to support its pawn's escort. Continue advancing your own king.",
    "Keep marching — nothing can stop the king's approach while the enemy rook is tied down.",
    "Black's king comes to e5, still hoping to escort its pawn home. Continue marching your own king forward with Kf3.",
    "The king steps aside from the check. Bring your own king closer still.",
    "Check again, keeping the defending king from ever getting comfortable.",
    "One more check, then continue improving the king's position.",
    "Reposition the rook to b4, ready to check from a different angle as needed — the defence holds regardless of how " +
    "Black manoeuvres.",
  ],
  // Level 2 — Pawn About to Queen, Same Defence
  [
    "The pawn here is already one square from queening, but the exact same idea applies: the defending rook is still " +
    "pinned to shielding it. Bring the king over with Kb2.",
    "Black's king tries to escort the pawn home. Reposition the rook to h7, staying ready to check from the side.",
    "Continue advancing your own king regardless.",
    "Black's rook shifts to e8, still tied to the pawn's defence. Continue advancing your own king with Kb4.",
    "Check with Rh6+, keeping the king from ever settling near its pawn.",
    "Reposition to h1, patiently maintaining the defence.",
    "Check again with Rd1+ — the pawn's advance changes nothing about the underlying idea.",
    "Reposition once more to g1, and the draw holds exactly as solidly as it did on move one.",
  ],
  // Level 3 — Checking From a Safe Distance
  [
    "This defending rook needs room to check safely — if the enemy king gets too close, it has to reposition rather " +
    "than stay put. Start by bringing the king over with Kb2.",
    "Black's rook shifts to f7, probing. Reposition with Rg5+, checking from a safe distance.",
    "The king tries to approach the rook directly on a4 — slide away with Rg4+, keeping the check coming from " +
    "somewhere the king can't reach.",
    "The king tries a5 instead. Reposition again to Rg5+ — however the king manoeuvres, there's always a safe checking " +
    "square available.",
    "With the pawn now pushed to b5, reposition to g3, still fully in control of the position.",
    "Slide over to f3, continuing to manage the distance carefully.",
    "Check with Ra3+, forcing the king back before it can consolidate.",
    "Return to f3, and the defence holds exactly as it did from the very first move.",
  ],
  // Level 4 — The Defence Works Even Earlier
  [
    "This pawn is only on its 5th rank — earlier than any position so far — but the same idea already applies. Bring " +
    "the king over with Kb2.",
    "Black's rook repositions to c7. Reposition yours too, checking from a safe distance with Rg4+.",
    "The king steps aside. Slide back to g3, staying ready.",
    "Black tries a3, hoping to make progress. Slide to h3.",
    "Black's king edges closer. Reroute to h6, well out of reach.",
    "Continue improving the king's position, unbothered.",
    "Check with Rh4+, keeping the pressure on.",
    "One more reposition to h2, and the defence holds exactly as it would with the pawn further advanced.",
  ],
  // Level 5 — The Same Idea on the Kingside
  [
    "Every earlier level used a central or queenside file — this one's on the kingside instead, and nothing about " +
    "the defence changes. Bring the king over with Kg2.",
    "Black's rook repositions to a7. Check with Rb5+, keeping a safe distance from the king.",
    "The king steps toward the rook anyway. Slide to c5, staying out of reach.",
    "Continue improving your own king's position with Kf1.",
    "Check again with Rc3+, forcing the king back before it can settle.",
    "Reposition to c1, patiently maintaining control.",
    "One more check with Rc4+, keeping the defence active.",
    "Reposition to a4, and the draw holds exactly as solidly as it did on the other side of the board.",
  ],
  // Level 6 — Pawn About to Queen, a Second File
  [
    "Once again, the pawn is one square from promoting — and once again, it changes nothing about the defence. Bring " +
    "the king over with Kb1.",
    "Black's rook switches to h8. Reposition yours to g7, still fully in control.",
    "Continue with Kc2, unbothered by the pawn's advance.",
    "Reposition to g5, ready to check whenever needed.",
    "Black's king comes forward to help escort the pawn. Slide to g2, staying patient.",
    "Reroute to g1, maintaining the defence.",
    "Black's king edges to d6. Return to g7, still covering everything that matters.",
    "One more repositioning move to g4, and the draw holds exactly as it did on move one.",
  ],
  // Level 7 — Managing Distance on a New File
  [
    "This pawn is only on its 5th rank, and the checking rook needs to manage its distance carefully here too. Bring " +
    "the king over with Ka2.",
    "Black's rook repositions to d6. Check with Rg4+, keeping a safe distance.",
    "The king approaches directly. Slide to h4, staying out of reach.",
    "Black's rook returns to b6. Continue improving the king's position with Kb1.",
    "With the pawn now pushed to b4, check with Rh3+, forcing the king back.",
    "Bring the king up further with Kb2.",
    "Continue advancing with Kb3.",
    "One more repositioning move, and the defence holds exactly as it does from any starting square.",
  ],
  // Level 8 — Final Test
  [
    "White to move and draw. Bring the king toward the action first.",
    "Continue advancing.",
    "Keep marching the king closer.",
    "Black checks from the side — step out of it and keep going.",
    "Continue improving the king's position.",
    "Reposition the rook, keeping a safe checking distance from the enemy king.",
    "Shift again as needed.",
    "One more repositioning move, and the draw holds exactly as it did in every earlier level.",
  ],
];

export function generateVancuraCoachText(course) {
  if (course.id !== 'vancura-position') {
    throw new Error(`expected vancura-position, received ${course.id}`);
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
