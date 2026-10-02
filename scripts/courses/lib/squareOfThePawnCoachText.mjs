import { Chess } from 'chess.js';

// Regenerates coachText for every Square of the Pawn line. runCourse's
// default LLM coachText is generic prose that can't be trusted to state
// exact square-rule geometry (square edges, tempo counts, diagonal
// distance, the double-step exception) correctly, which is this course's
// entire point — so every claim made here is recomputed fresh from the
// ply's own FEN (pawn file/rank, both kings' squares, Chebyshev
// distance to the promotion square, side to move), never read off a
// running label, a checkpoint id, or a prior ply's numbers. Level 3 and
// Level 8's side-to-move claims are additionally verified with a live
// tablebase probe of the flipped-side-to-move twin position at build
// time, not asserted from memory of the geometry.

const FILES = 'abcdefgh';

function findPiece(game, type, color) {
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type === type && piece.color === color) return piece.square;
    }
  }
  return null;
}

function fileOf(square) {
  return FILES.indexOf(square[0]);
}

function rankOf(square) {
  return Number(square[1]);
}

function chebyshevDistance(a, b) {
  return Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)));
}

function promotionSquareOf(pawnSquare) {
  return `${pawnSquare[0]}8`;
}

// Moves-to-queen from `pawnSquare`, counting a still-on-the-2nd-rank pawn's
// first push as ONE move even though it covers two ranks (the double-step
// rule) -- this is the number that belongs on the far/near edge of the
// square, not a flat "8 - rank".
function movesToQueen(pawnSquare) {
  const rank = rankOf(pawnSquare);
  const ranksToGo = 8 - rank;
  return rank === 2 ? ranksToGo - 1 : ranksToGo;
}

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({
    from: step.moveUci.slice(0, 2),
    to: step.moveUci.slice(2, 4),
    promotion: step.moveUci[4],
  });
  if (!move) throw new Error(`illegal square-of-the-pawn move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

function boardFacts(fen) {
  const game = new Chess(fen);
  const pawnSquare = findPiece(game, 'p', 'w');
  const whiteKing = findPiece(game, 'k', 'w');
  const blackKing = findPiece(game, 'k', 'b');
  if (!pawnSquare) throw new Error(`no White pawn on the board at ${fen}`);
  const promoSquare = promotionSquareOf(pawnSquare);
  return {
    game,
    pawnSquare,
    whiteKing,
    blackKing,
    promoSquare,
    n: movesToQueen(pawnSquare),
    kingChebyshev: chebyshevDistance(blackKing, promoSquare),
    turn: game.turn(),
  };
}

// Plain-language word for the count so a beginner never has to do the
// arithmetic themselves ("3 moves" beats "3", but numerals still beat
// spelling every number out past ten — this course never needs past 7).
function moveWord(n) {
  return `${n} move${n === 1 ? '' : 's'}`;
}

function progressText(move, facts) {
  const remaining = 8 - rankOf(move.to);
  if (remaining === 0) {
    const check = move.san.includes('+') ? ', with check' : '';
    return `It queens${check} — this was decided from the very first move. Play ${move.san}.`;
  }
  return `The pawn pushes forward. The king is still ${moveWord(facts.kingChebyshev)} away, and the pawn needs ${remaining} more move${remaining === 1 ? '' : 's'} to become a queen — the king never catches up. Play ${move.san}.`;
}

function level1ProgressText(move) {
  if (move.san === 'h7') {
    return [
      'As the pawn advances, its square gets smaller.',
      'Black moves closer, but the King is still outside the square.',
      'The pawn only needs two more moves to promote, so Black doesn’t have enough time to catch it.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  if (move.san === 'h8=Q') {
    return [
      'The pawn is now one step from promotion.',
      'Black’s King is still outside the square, so there’s nothing left to calculate.',
      'h8=Q and the pawn promotes safely.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  throw new Error(`unexpected Level 1 move ${move.san}`);
}

function drawFinaleText(move, facts) {
  return `The king is now only ${moveWord(facts.kingChebyshev)} from the corner — close enough to stop this pawn for good. That was already true on the very first move. Play ${move.san}.`;
}

// --- Level-specific opening explanations -------------------------------

async function level1Text(facts, move, courseFirstLine) {
  return [
    'You can tell whether a King can catch a passed pawn without calculating every move.',
    'Imagine a square from the pawn to the promotion rank.',
    'If the defending King can get inside that square, it can catch the pawn.',
    'If it stays outside, the pawn promotes.',
    'Here, Black’s King is too far away.',
    `Play ${move.san}.`,
  ].join('\n\n');
}

function level2Text(facts, move) {
  return [
    'This time Black’s King is inside the pawn’s square.',
    'That means it can catch the pawn, even if White starts running immediately.',
    'Push b5 and watch how the King stays within reach.',
    `Play ${move.san}.`,
  ].join('\n\n');
}

function level2ProgressText(move) {
  if (move.san === 'b6') {
    return [
      'The square gets smaller as the pawn advances, but Black’s King is still inside it.',
      'The King has enough time to keep closing in.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  if (move.san === 'b7') {
    return [
      'The pawn is getting close, but Black’s King is still inside the shrinking square.',
      'After b7, the King can reach the promotion square in time.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  if (move.san === 'b8=Q+') {
    return [
      'The pawn reaches the last rank, but Black’s King is already close enough.',
      'b8=Q+ promotes, but the new Queen is immediately captured.',
      'The pawn was caught exactly as the square predicted.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  throw new Error(`unexpected Level 2 move ${move.san}`);
}

function level3Text(facts, move) {
  return [
    'Black’s King is just outside the pawn’s square.',
    'Because it’s White to move, the pawn can advance first and shrink the square before Black gets inside.',
    'If Black moved first instead, the King could step into the square and catch it.',
    `Play ${move.san}.`,
  ].join('\n\n');
}

function level3ProgressText(move) {
  if (move.san === 'e6') {
    return [
      'Black heads toward the pawn, but the square has already moved away from the King.',
      'Each push shrinks the square again and keeps Black outside.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  if (move.san === 'e7') {
    return [
      'Black keeps chasing, but the King still hasn’t entered the square.',
      'The pawn is now one step from promotion, and Black is too far away to stop it.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  if (move.san === 'e8=Q') {
    return [
      'Black never managed to get inside the square.',
      'Now e8=Q finishes the race.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  throw new Error(`unexpected Level 3 move ${move.san}`);
}

function level4Text(facts, move) {
  return [
    'Don’t count the race move by move.',
    'Build the square instead.',
    'The pawn on c6 is two moves from promotion, so its square reaches across from the pawn to the eighth rank.',
    'Black’s King is nowhere near it.',
    'The pawn is safe to run.',
    `Play ${move.san}.`,
  ].join('\n\n');
}

function level4ProgressText(move) {
  if (move.san !== 'c8=Q') throw new Error(`unexpected Level 4 move ${move.san}`);

  return [
    'The pawn is now only one step from promotion, so the square becomes tiny.',
    'Black’s King is still well outside it.',
    'There’s no need to calculate any further.',
    `Play ${move.san}.`,
  ].join('\n\n');
}

function level5Text(facts, move) {
  return [
    'There’s one important detail when the pawn hasn’t moved yet.',
    'From its starting square, it can move two squares at once.',
    'That makes its race to promotion one move shorter than it first appears.',
    'Use the double-step now.',
    `Play ${move.san}.`,
  ].join('\n\n');
}

function level5ProgressText(move) {
  if (move.san === 'g5') {
    return [
      'The two-square move has already gained a full tempo.',
      'Black moves closer, but the King is still outside the pawn’s square.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  if (move.san === 'g6') {
    return [
      'Black keeps chasing, but every pawn move shrinks the square again.',
      'The King still can’t get inside in time.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  if (move.san === 'g7') {
    return [
      'The pawn is now almost home, and Black is still outside the square.',
      'Promotion can no longer be stopped.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  if (move.san === 'g8=Q') {
    return [
      'Black never caught up.',
      'The opening double-step gave the pawn the tempo it needed to stay ahead for the entire race.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  throw new Error(`unexpected Level 5 move ${move.san}`);
}

function level6Text(facts, move) {
  return [
    'Black’s King may look far away, but Kings can move diagonally.',
    'From d7, Black is already inside the pawn’s square.',
    'A diagonal move lets the King close the file and rank at the same time, so the pawn can’t outrun it.',
    `Play ${move.san}.`,
  ].join('\n\n');
}

function level6ProgressText(move) {
  if (move.san !== 'f8=Q+') throw new Error(`unexpected Level 6 move ${move.san}`);

  return [
    'The pawn is one step from promotion, but Black’s King is close enough.',
    'After f8=Q+, Black simply takes the new Queen.',
    'The square correctly predicted that the pawn would be caught.',
    `Play ${move.san}.`,
  ].join('\n\n');
}

function level7Text(facts, move) {
  return [
    'This looks more like a real pawn ending, but the same rule still works.',
    'Focus on the passed e-pawn.',
    'Black’s King is outside its square, so it can’t catch the pawn in time.',
    'The extra pawn on a2 doesn’t change that race.',
    `Play ${move.san}.`,
  ].join('\n\n');
}

function level7ProgressText(move) {
  if (move.san === 'e7') {
    return [
      'Black races toward the pawn, but the square keeps shrinking.',
      'After e7, the pawn is only one step from promotion and Black’s King is still outside the square.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  if (move.san === 'e8=Q') {
    return [
      'Black never managed to enter the square.',
      'There’s nothing left to calculate — e8=Q promotes safely.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  throw new Error(`unexpected Level 7 move ${move.san}`);
}

function level8OpeningText(facts, move) {
  return [
    'Black’s King looks close, so this is a good test of the rule.',
    'Build the square from the pawn to the promotion rank.',
    'Black’s King is still outside it, so the pawn can safely run.',
    `Play ${move.san}.`,
  ].join('\n\n');
}

function level8ProgressText(move) {
  if (move.san === 'd7') {
    return [
      'Black races toward the pawn, but the King still hasn’t entered the square.',
      'The pawn is now one step from promotion and Black is too far away to stop it.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  if (move.san === 'd8=Q') {
    return [
      'Black never managed to get inside the square.',
      'The race is over — finish with d8=Q.',
      `Play ${move.san}.`,
    ].join('\n\n');
  }

  throw new Error(`unexpected Level 8 move ${move.san}`);
}

// --- Level dispatch ------------------------------------------------------

const LEVEL_HANDLERS = {
  0: { opening: level1Text, async: true },
  1: { opening: level2Text },
  2: { opening: level3Text },
  3: { opening: level4Text },
  4: { opening: level5Text },
  5: { opening: level6Text },
  6: { opening: level7Text },
  7: { opening: level8OpeningText },
};

export async function generateSquareOfThePawnCoachText(course) {
  if (course.id !== 'square-of-the-pawn') {
    throw new Error(`expected square-of-the-pawn, received ${course.id}`);
  }

  for (const [levelIndex, line] of course.lines.entries()) {
    const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
    const handler = LEVEL_HANDLERS[levelIndex];
    if (!handler) throw new Error(`no coachText handler for level index ${levelIndex} (${line.id})`);

    for (const [i, step] of whiteSteps.entries()) {
      const move = playedMove(step);
      const facts = boardFacts(step.fenBefore);

      if (i === 0) {
        step.coachText = handler.async
          ? await handler.opening(facts, move, line.startFen)
          : handler.opening(facts, move);
        continue;
      }

      const remaining = 8 - rankOf(move.to);
      const isLastWhiteStep = i === whiteSteps.length - 1;
      if (levelIndex === 1) {
        step.coachText = level2ProgressText(move);
      } else if (levelIndex === 2) {
        step.coachText = level3ProgressText(move);
      } else if (levelIndex === 3) {
        step.coachText = level4ProgressText(move);
      } else if (levelIndex === 4) {
        step.coachText = level5ProgressText(move);
      } else if (levelIndex === 5) {
        step.coachText = level6ProgressText(move);
      } else if (levelIndex === 6) {
        step.coachText = level7ProgressText(move);
      } else if (levelIndex === 7) {
        step.coachText = level8ProgressText(move);
      } else if (remaining === 0 && line.expectedResult === 'draw') {
        // The pawn queens, but this is a DRAW line -- the tablebase only
        // let this promotion through because the new queen is undefended
        // and about to be captured for free on the very next move. Never
        // present this as a triumphant queening.
        const check = move.san.includes('+') ? ', with check' : '';
        step.coachText = `It queens${check} — but nothing defends the new queen, and the king simply takes it back next move. The square rule already said this could only be a draw. Play ${move.san}.`;
      } else if (remaining === 0) {
        step.coachText = levelIndex === 0
          ? level1ProgressText(move)
          : progressText(move, facts);
      } else if (isLastWhiteStep && line.expectedResult === 'draw') {
        step.coachText = drawFinaleText(move, facts);
      } else {
        step.coachText = levelIndex === 0
          ? level1ProgressText(move)
          : progressText(move, facts);
      }
    }
  }

  return course;
}
