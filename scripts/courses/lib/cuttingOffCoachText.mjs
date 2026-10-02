import { Chess } from 'chess.js';

// Deterministic coachText for the 7 curated Cutting Off the King levels —
// see build-cutting-off-the-king.mjs's LEVEL_SPECS for the curriculum.
// Same house style as breakthroughCoachText.mjs: every sentence hand-written
// once, tied to its exact ply, no shared rotation pool to exhaust, no
// oracle wording ("N moves preserve the win"), the word "tablebase" never
// appears. Level 1's opening move introduces the course and defines what
// "cutting off the king" actually means for a first-time learner.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal cutting-off-the-king move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

const LEVEL_TEXTS = [
  // Level 1 — The Rook Wall
  [
    'Black’s King is close enough to attack the pawn if it reaches the f-file.\n\nRg1 controls every square on the g-file, cutting the King off on the h-file while the pawn advances.',
    'Black can only move along the h-file because every g-file square is controlled by the rook.\n\nPush f4 while the cutoff keeps the King away.',
    'Black approaches the pawn from h5 but still cannot cross the rook’s wall.\n\nAdvance f5.',
    'The pawn is three steps from promotion, and Black remains trapped beyond the g-file.\n\nPush f6.',
    'Black reaches h7 but cannot approach f7 through the controlled g-file.\n\nAdvance the pawn again.',
    'Black is confined to h8 and cannot reach the promotion square.\n\nFinish with f8=Q+.',
  ],
  // Level 2 — Improve the King First
  [
    'Black’s King is still far from the pawn, so White has time to improve the King first.\n\nKf3 supports the pawn and prepares the cutoff without allowing counterplay.',
    'Black moves closer along the h-file.\n\nNow play Rg1, building a wall on the g-file before the King can approach the centre.',
    'The rook keeps Black out of the g-file, leaving the e-pawn free to move.\n\nStart with e4.',
    'Black remains confined to the h-file.\n\nPush e5 while the White King supports the pawn from f3.',
    'Black moves back toward h6 but has no route around the rook.\n\nContinue with e6.',
    'The pawn is one step from the seventh rank, and Black is still cut off.\n\nPush e7.',
    'Black cannot reach e8 from h6.\n\nPromote the pawn.',
  ],
  // Level 3 — Cutting Off Along a Rank
  [
    'A rook can also cut a King off along a rank.\n\nRe4 controls the fourth rank, keeping Black above the White King and pawn.',
    'Black approaches the rook from d5.\n\nSlide to g4 and preserve the same fourth-rank wall from a safe distance.',
    'Black continues toward c5.\n\nReturn to e4, keeping every fourth-rank crossing square under control.',
    'Black retreats to c6, so the rook no longer needs to hold the fourth rank immediately.\n\nDrop to e2, keeping it safe while White activates the King.',
    'Black approaches again from c5.\n\nKc2 brings White’s King toward the pawn and prepares to take over the central squares.',
    'Black moves away to b6.\n\nRe5 establishes a new wall on the fifth rank, gaining space for the King and pawn below it.',
    'Black is confined above the fifth rank.\n\nPush d4 while the rook prevents the King from approaching the pawn.',
    'Black returns toward b6, so the rook can drop back out of reach.\n\nRe2 keeps it safe and ready to rebuild the cutoff as White advances.',
  ],
  // Level 4 — Switch the Wall to Win the Rook
  [
    'Black’s King stands between the two rooks on the g-file.\n\nRg1+ checks the King and creates a skewer: when the King moves, the rook on g8 will be exposed.',
    'Black is forced to h3, clearing the g-file.\n\nCapture the undefended rook with Rxg8.',
    'White has won the defending rook, and Black’s King remains cut off from the e-pawn.\n\nStart advancing with e4.',
    'Black stays on the h-file and cannot cross the rook-controlled g-file.\n\nPush e5.',
    'The cutoff still prevents Black from approaching the pawn.\n\nAdvance to e6.',
    'Black reaches h7 and now threatens the rook on g8.\n\nRetreat to g1, saving the rook while restoring the same g-file wall.',
    'Black is confined to h8 again.\n\nPush e7 with the promotion square clear.',
    'Black cannot reach e8 or cross the rook’s wall.\n\nPromote the pawn.',
  ],
  // Level 5 — Find the Only Cutoff
  [
    'Black’s King is ready to cross the g-file and approach the pawn.\n\nRg1 is the only move that wins because it builds the cutoff before the King can get through.',
    'Black activates the rook from a3, but the King remains trapped on the h-file.\n\nPush d5 while the cutoff prevents the King from joining the defence.',
    'Black keeps the rook active on the third rank, but its King still cannot support the defence.\n\nContinue with d6 while the cutoff holds.',
    'The pawn is two moves from promotion, and Black’s King still cannot cross the g-file.\n\nPush d7 and prepare to promote.',
    'Black moves to h3, but the rook’s wall has kept the King too far from the promotion square.\n\nFinish with d8=Q.',
  ],
  // Level 6 — Recognise the Exception
  [
    'The fourth-rank cutoff still restricts Black’s King, but Black now has a rook that can stop the pawn directly.\n\nPush d4 and watch the defending pieces coordinate.',
    'Black’s King approaches from d6 while its rook remains ready to blockade the file.\n\nAfter d5, Black can play Rd8 and stop the pawn from the front, so the position is drawn.',
  ],
  // Level 7 — Final Test
  [
    'Black’s King and rook are aligned on the f-file.\n\nRf1+ uses the same skewer pattern: the King must move, exposing the rook behind it.',
    'Black moves to g5 and clears the f-file.\n\nCapture the rook with Rxf8.',
    'Black approaches the rook from g6.\n\nRf2 keeps the rook safe while cutting the King off from White’s King and pawn.',
    'Black is confined beyond the f-file.\n\nStart the pawn with d4.',
    'Black remains on the far side of the rook’s wall.\n\nPush d5.',
    'Black reaches g4 and begins approaching the rook.\n\nMove to f8, staying safe while preserving control of the f-file.',
    'The defending King cannot cross the f-file to reach the pawn.\n\nAdvance d6.',
    'Black is still cut off on the kingside.\n\nPush d7 and leave promotion unavoidable.',
  ],
];

export function generateCuttingOffCoachText(course) {
  if (course.id !== 'cutting-off-the-king') {
    throw new Error(`expected cutting-off-the-king, received ${course.id}`);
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
      step.coachText = `${texts[index]}\n\nPlay ${move.san}.`;
    });
  });

  return course;
}
