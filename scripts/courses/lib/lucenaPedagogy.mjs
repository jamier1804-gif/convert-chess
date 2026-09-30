import { Chess } from 'chess.js';

export const LUCENA_CHECKPOINTS = [
  { id: 'setup', label: 'Reach the winning setup', order: 1 },
  { id: 'restrict', label: 'Cut off the defending king', order: 2 },
  { id: 'escape-checks', label: 'Escape the checks', order: 3 },
  { id: 'build-bridge', label: 'Build or use the bridge', order: 4 },
  { id: 'convert', label: 'Promote or win the rook', order: 5 },
  { id: 'hold-draw', label: 'Keep the perpetual check', order: 6 },
];

function findPiece(game, type, color) {
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type === type && piece.color === color) return piece.square;
    }
  }
  return null;
}

function hasCutOffKing(fen, pawnFile) {
  const game = new Chess(fen);
  const blackKing = findPiece(game, 'k', 'b');
  if (!blackKing) return false;
  const blackKingFile = blackKing.charCodeAt(0) - 97;
  const low = Math.min(pawnFile, blackKingFile);
  const high = Math.max(pawnFile, blackKingFile);
  if (high - low < 2) return false;
  return game.board().flat().some((piece) => {
    if (piece?.type !== 'r' || piece.color !== 'w') return false;
    const rookFile = piece.square.charCodeAt(0) - 97;
    return rookFile > low && rookFile < high;
  });
}

function distance(a, b) {
  return Math.max(
    Math.abs(a.charCodeAt(0) - b.charCodeAt(0)),
    Math.abs(Number(a[1]) - Number(b[1])),
  );
}

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const wasInCheck = game.inCheck();
  const move = game.move({
    from: step.moveUci.slice(0, 2),
    to: step.moveUci.slice(2, 4),
    promotion: step.moveUci[4],
  });
  if (!move) throw new Error(`illegal Lucena move ${step.moveUci} at ${step.fenBefore}`);
  return { game, move, wasInCheck };
}

function trimAfterDefendingRookFalls(line) {
  if (line.id !== 'beside-own-king') return;
  const captureIndex = line.mainLine.findIndex((step) => {
    if (step.mover !== 'white') return false;
    return playedMove(step).move.captured === 'r';
  });
  if (captureIndex < 0) throw new Error(`${line.id} never wins the defending rook`);
  line.mainLine = line.mainLine.slice(0, captureIndex + 1);
}

function openingContext(line) {
  const game = new Chess(line.startFen);
  const pawn = findPiece(game, 'p', 'w');
  const blackRook = findPiece(game, 'r', 'b');
  if (!pawn || !blackRook) throw new Error(`${line.id} is missing its pawn or defending rook`);
  const promotion = `${pawn[0]}8`;
  if (line.expectedResult === 'draw') {
    return `The pawn wants to promote on ${promotion}, but the rook on ${blackRook} can keep checking because the board edge leaves no bridge room.`;
  }
  const special = {
    'checks-from-behind': `Rear checks from the rook on ${blackRook} follow your king from file to file, so this is the classic case where a fourth-rank bridge provides shelter.`,
    'checks-from-the-side-same-side': `The rook on ${blackRook} checks across ranks; walk toward that side to shorten its checking distance, with the fourth-rank rook available as backup.`,
    'checks-from-the-side-opposite-side': `The rook on ${blackRook} checks from the opposite flank, so mirror the king’s escape route while keeping the promotion square ${promotion} clear.`,
    'beside-own-king': `The rook on ${blackRook} is crowded beside its king, so look for a forcing way to win that rook before worrying about promotion.`,
    'rook-pawn-win': `Unlike the drawn rook-pawn case, Black’s king starts far enough away for your king to escape the checks from ${blackRook} and return to the pawn.`,
    approach: `This is not Lucena yet: reach the promotion square ${promotion}, cut off Black’s king, and only then prepare the bridge against ${blackRook}.`,
    'spot-the-check': `The bridge rook is nearly placed already; recognise the forcing rook move before checks from ${blackRook} disrupt the setup.`,
  };
  if (special[line.id]) {
    return special[line.id];
  }
  return `The pawn is ready for ${promotion}, but first the king needs shelter from the rook on ${blackRook}.`;
}

function moveExplanation(step, promotionSquare, phase) {
  const before = new Chess(step.fenBefore);
  const blackRook = findPiece(before, 'r', 'b');
  const { game, move, wasInCheck } = playedMove(step);

  if (move.captured === 'r') {
    return `Capture the defending rook on ${move.to}; with Black’s checking piece gone, the technical lesson is complete.`;
  }
  if (move.promotion) {
    return `Promote on ${move.to}; the king and rook have finally made this square safe.`;
  }
  if (game.inCheck()) {
    return `Give check from ${move.to}; Black must answer before the rook can resume checking your king.`;
  }
  if (move.piece === 'k') {
    const stepsAway = distance(move.to, promotionSquare);
    return wasInCheck
      ? `Step out of the rook check from ${blackRook} by moving to ${move.to}. Your king is now ${stepsAway} king-step${stepsAway === 1 ? '' : 's'} from ${promotionSquare}.`
      : `Move the king to ${move.to}. It is now ${stepsAway} king-step${stepsAway === 1 ? '' : 's'} from the promotion square ${promotionSquare}.`;
  }
  if (move.piece === 'r' && move.to[1] === '4') {
    return `Place the rook on the fourth rank at ${move.to}; it is now positioned to slide across and interpose against a later check.`;
  }
  if (move.piece === 'r' && phase === 'restrict') {
    return `Move the rook to ${move.to}, keeping Black’s king cut away from the pawn’s promotion route.`;
  }
  if (wasInCheck) {
    return `Answer the rook check from ${blackRook} with ${step.moveSan}, preserving the promotion plan.`;
  }
  return `Reposition the rook on ${move.to} so it can check, cut off the king, or become the bridge when needed.`;
}

export function applyLucenaPedagogy(course) {
  if (course.id !== 'lucena-position') {
    throw new Error(`expected lucena-position, received ${course.id}`);
  }

  for (const [lineIndex, line] of course.lines.entries()) {
    trimAfterDefendingRookFalls(line);
    const start = new Chess(line.startFen);
    const pawn = findPiece(start, 'p', 'w');
    if (!pawn) throw new Error(`${line.id} has no white pawn`);
    const promotionSquare = `${pawn[0]}8`;
    const pawnFile = pawn.charCodeAt(0) - 97;
    line.planCheckpoints = LUCENA_CHECKPOINTS.map((checkpoint) => ({ ...checkpoint }));
    line.techniqueSummary = openingContext(line);

    let phase = line.expectedResult === 'draw' ? 'hold-draw' : 'setup';
    let learnerMove = 0;
    for (const step of line.mainLine) {
      if (step.mover !== 'white') continue;
      learnerMove += 1;
      const { move } = playedMove(step);
      if (move.captured === 'r' || move.promotion) {
        phase = 'convert';
      } else if (line.expectedResult !== 'draw') {
        const kingBefore = findPiece(new Chess(step.fenBefore), 'k', 'w');
        const kingAfter = findPiece(new Chess(step.fenAfter), 'k', 'w');
        const establishesBridge = move.piece === 'r' && move.to[1] === '4';
        const establishesCutoff = !hasCutOffKing(step.fenBefore, pawnFile) && hasCutOffKing(step.fenAfter, pawnFile);
        const leavesPromotionSquare = kingBefore === promotionSquare && kingAfter !== promotionSquare;
        if (establishesBridge) phase = 'build-bridge';
        else if (establishesCutoff) phase = 'restrict';
        else if (leavesPromotionSquare && phase !== 'build-bridge') phase = 'escape-checks';
      }
      step.checkpointId = phase;

      const welcome = lineIndex === 0 && learnerMove === 1 ? 'Welcome to The Lucena Position. ' : '';
      const introduction = learnerMove === 1 ? `${openingContext(line)} ` : '';
      step.coachText = `${welcome}${introduction}${moveExplanation(step, promotionSquare, phase)} Play ${step.moveSan}.`;
    }
  }

  return course;
}
