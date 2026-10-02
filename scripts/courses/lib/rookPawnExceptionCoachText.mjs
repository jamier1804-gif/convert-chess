import { Chess } from 'chess.js';

// Deterministic coachText for the 7 curated Rook Pawn Exception levels (see
// build-rook-pawn-exception.mjs's LEVEL_SPECS for the curriculum this
// mirrors). Every one of these lines is short (1-8 White decisions), and
// each level demonstrates one specific, hand-picked idea — so rather than a
// generic phrase-template pool (the approach square-of-the-pawn and
// outflanking use for their longer, more repetitive lines), every single
// sentence below is written out by hand, once, tied to its exact ply. This
// sidesteps the exact bug that shipped on Outflanking's first draft
// (per-line counters resetting to 0 and drawing the same pool index on
// every short level, so several levels got byte-for-byte identical filler)
// by construction: there is no shared pool to exhaust.
//
// House style, same bar as squareOfThePawnCoachText.mjs / outflankingCoachText.mjs:
// plain words a beginner can follow, square names mostly confined to the
// trailing "Play <SAN>." sentence (which already names the move), and the
// word "tablebase" never appears anywhere a learner can read it. Level 1's
// opening move defines "rook pawn" and the board-edge idea from scratch for
// a first-time learner, per the house style rule that Level 1 must
// introduce new vocabulary, not just use it.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal rook-pawn-exception move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

// One entry per level, one string per White decision in that level, in
// order. No "Play <SAN>." suffix here — that's appended automatically from
// the actual played move, so the text can never drift out of sync with the
// real SAN.
const LEVEL_TEXTS = [
  // Level 1 — Why Rook Pawns Are Different
  [
    'A pawn on the a-file or h-file is called a rook pawn.\n\nBlack’s King has reached a8, and the board edge leaves White no square on the other side from which to drive it out.',
    'Black steps to a7 but remains beside the promotion corner.\n\nAdvance a6 and watch how easily the King returns to a8.',
    'Black is back in the corner, where the White King cannot approach from the outside.\n\nMove to b6 and force Black to use its only available waiting square.',
    'Black moves to b8, so a7+ gains one more rank with check.\n\nAfter the King returns to a8, White still has no way to clear the promotion square.',
  ],
  // Level 2 — King in Front of the Pawn
  [
    'White’s King is already in front of the pawn, but Black controls the promotion corner.\n\nTry Kb6, approaching from the only side available on the board.',
    'Black answers from b8 and keeps access to a8.\n\nMove to c6 and try to approach from farther across, but notice that the defending King can still return to the corner.',
    'Black returns to a8 before White can reach a7.\n\nCome back to b6 and the position repeats; the attacking King has no route around the board edge.',
  ],
  // Level 3 — The Wrong Corner
  [
    'Black’s King starts on d7, so the result depends on whether it can reach a8 in time.\n\nKb6 keeps White’s King ahead of the pawn, but it does not block Black’s diagonal route through c8.',
    'Black found the only drawing move, Kc8, and is now two steps from the corner.\n\nPush a5 while Black continues along the route to a8.',
    'Black reaches b8 just before the pawn becomes dangerous.\n\nAfter a6, the King can enter a8 and establish the same corner defence from the earlier levels.',
  ],
  // Level 4 — Same Setup, Different Result
  [
    'This is the rook-pawn side of the comparison: White has an advanced King and pawn, but the position is still drawn.\n\nPush a6 and Black can retreat into the promotion corner.',
    'Black reaches a8 with no legal escape square available.\n\nPushing a7 now is stalemate; with the same arrangement shifted to the b-file, White would have room to move around the King and win.',
  ],
  // Level 5 — Can the Defending King Reach the Corner?
  [
    'Black’s King is four files from the promotion corner, so White must cut off its route immediately.\n\nKb6 moves toward a8 while keeping the King in front of the pawn.',
    'Black heads toward the queenside through d7.\n\nKb7 controls c8, removing the shortest route to a8 and leaving the defending King too far away.',
    'The corner is now beyond Black’s reach.\n\nAdvance a5 while the White King continues to protect the pawn’s path.',
    'Black returns to d7 but cannot enter c8 because White controls it.\n\nPush a6 and keep the race moving.',
    'Black tries d6 again, still too far from a8.\n\nAdvance to a7 with the promotion square safely protected.',
    'Black reaches d7, but there is no route to a8 in one move.\n\nPromote the pawn now.',
  ],
  // Level 6 — When the Rook Pawn Still Wins
  [
    'A rook pawn is not automatically drawn.\n\nBlack’s King is on c8 and cannot reach a8 before the pawn, so a7 is the only move that preserves the win.',
    'Black moves to d7 and gives up any chance of reaching the corner.\n\nThe pawn can now promote safely on a8.',
  ],
  // Level 7 — Final Practical Test
  [
    'Black’s King is closer to the pawn than to a8, so White must combine the King approach with the pawn race.\n\nStart with Kc4, taking the shortest diagonal toward the queenside.',
    'Black moves to e3 and continues toward the pawn.\n\nAdvance a4 now; White’s King is close enough to stay in front of it.',
    'Black reaches d2, but the pawn is still protected from the side.\n\nKb5 blocks the King’s direct approach to the a-file.',
    'Black continues through c3 and tries to reach b4.\n\nPush a5 while the White King holds the squares in front of the pawn.',
    'Black reaches b3, but it cannot approach the pawn without meeting White’s King.\n\nKb6 takes control of a7 and keeps the promotion route clear.',
    'Black moves to c4 and is now outside the pawn’s route to a8.\n\nAdvance a6 with the King still leading.',
    'Black heads toward d5, too far from the promotion corner.\n\nPush a7 and leave the pawn one move from queening.',
    'Black reaches d6 but cannot enter the promotion square.\n\nFinish with a8=Q.',
  ],
];

export function generateRookPawnExceptionCoachText(course) {
  if (course.id !== 'rook-pawn-exception') {
    throw new Error(`expected rook-pawn-exception, received ${course.id}`);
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
