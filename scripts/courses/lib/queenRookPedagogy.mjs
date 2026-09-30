import { Chess } from 'chess.js';

export const QUEEN_ROOK_CHECKPOINTS = [
  { id: 'coordinate', label: '1 · Coordinate queen and king', order: 1 },
  { id: 'squeeze', label: '2 · Reduce checking room', order: 2 },
  { id: 'separate', label: '3 · Separate rook and king', order: 3 },
  { id: 'win-rook', label: '4 · Win the rook', order: 4 },
];

function findPiece(game, type, color) {
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type === type && piece.color === color) return piece.square;
    }
  }
  return null;
}

function distance(a, b) {
  return Math.max(
    Math.abs(a.charCodeAt(0) - b.charCodeAt(0)),
    Math.abs(Number(a[1]) - Number(b[1])),
  );
}

function adjacentSquares(square) {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]);
  const result = [];
  for (let df = -1; df <= 1; df += 1) {
    for (let dr = -1; dr <= 1; dr += 1) {
      if (df === 0 && dr === 0) continue;
      const nextFile = file + df;
      const nextRank = rank + dr;
      if (nextFile >= 0 && nextFile <= 7 && nextRank >= 1 && nextRank <= 8) {
        result.push(`${'abcdefgh'[nextFile]}${nextRank}`);
      }
    }
  }
  return result;
}

function controlClause(fen) {
  const game = new Chess(fen);
  const blackKing = findPiece(game, 'k', 'b');
  if (!blackKing) return 'Keep the queen and king coordinated.';
  const controlled = adjacentSquares(blackKing)
    .filter((square) => game.isAttacked(square, 'w'))
    .sort()
    .slice(0, 3);
  return controlled.length
    ? `White controls ${controlled.join(', ')} around the black king.`
    : 'Keep the queen and king coordinated.';
}

export function queenRookPhase(learnerMove, totalLearnerMoves) {
  const remaining = totalLearnerMoves - learnerMove;
  if (remaining === 0) return 'win-rook';
  if (remaining < 4 || totalLearnerMoves <= 3) return 'separate';
  if (learnerMove <= 4) return 'coordinate';
  return 'squeeze';
}

function openingContext(line) {
  const game = new Chess(line.startFen);
  const blackKing = findPiece(game, 'k', 'b');
  const rook = findPiece(game, 'r', 'b');
  if (!blackKing || !rook) throw new Error(`${line.id} is missing the black king or rook`);
  return distance(blackKing, rook) === 1
    ? `The rook on ${rook} starts beside its king, so checks must loosen that protection before you capture it.`
    : `The rook on ${rook} starts separated from its king, so use a forcing check before taking it.`;
}

function moveExplanation(step) {
  const before = new Chess(step.fenBefore);
  const rookBefore = findPiece(before, 'r', 'b');
  const blackKingBefore = findPiece(before, 'k', 'b');
  const move = before.move({
    from: step.moveUci.slice(0, 2),
    to: step.moveUci.slice(2, 4),
    promotion: step.moveUci[4],
  });
  if (!move || !blackKingBefore) throw new Error(`illegal or incomplete position at ${step.fenBefore}`);

  if (move.captured === 'r') {
    return `Capture the rook on ${move.to}; removing Black’s last piece completes the technique.`;
  }

  const control = controlClause(step.fenAfter);
  if (before.inCheck()) {
    const relation = rookBefore && distance(blackKingBefore, rookBefore) === 1
      ? `The rook on ${rookBefore} is still beside its king, so keep gaining tempos.`
      : `The rook on ${rookBefore} is separated from its king and remains exposed.`;
    return `Give check from ${move.to}. ${relation} ${control}`;
  }

  if (move.piece === 'k') {
    const blackKingAfter = findPiece(before, 'k', 'b');
    const stepsAway = blackKingAfter ? distance(move.to, blackKingAfter) : null;
    return `Bring the king to ${move.to}; it is now ${stepsAway} king-step${stepsAway === 1 ? '' : 's'} from Black’s king. ${control}`;
  }

  if (rookBefore && before.isAttacked(rookBefore, 'w')) {
    return `Place the queen on ${move.to}, directly attacking the rook on ${rookBefore}. ${control}`;
  }
  return `Place the queen on ${move.to} to restrict the king without spending a check. ${control}`;
}

export function applyQueenRookPedagogy(course) {
  if (course.id !== 'queen-vs-rook') {
    throw new Error(`expected queen-vs-rook, received ${course.id}`);
  }

  for (const [lineIndex, line] of course.lines.entries()) {
    const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
    line.planCheckpoints = QUEEN_ROOK_CHECKPOINTS.map((checkpoint) => ({ ...checkpoint }));
    line.techniqueSummary = openingContext(line);

    let learnerMove = 0;
    for (const step of line.mainLine) {
      if (step.mover !== 'white') continue;
      learnerMove += 1;
      step.checkpointId = queenRookPhase(learnerMove, whiteSteps.length);
      const introduction = learnerMove === 1 ? `${openingContext(line)} ` : '';
      const welcome = lineIndex === 0 && learnerMove === 1 ? 'Welcome to Queen vs Rook. ' : '';
      step.coachText = `${welcome}${introduction}${moveExplanation(step)} Play ${step.moveSan}.`;
    }
  }

  return course;
}
