import { Chess } from 'chess.js';

// A genuine triangulation is a three-move king circuit. White's king visits
// two other squares and returns home while Black's king leaves its own square
// and returns. The piece placement is therefore identical after five plies,
// but the move has passed from White to Black. Detect that exact board-state
// change rather than treating a two-square out-and-back as triangulation.
export const TRIANGULATION_CHECKPOINTS = [
  { id: 'approach', label: '1 · Improve the king', order: 1 },
  { id: 'triangulate', label: '2 · Lose the tempo', order: 2 },
  { id: 'escort', label: '3 · Escort the pawn home', order: 3 },
  { id: 'promote', label: '4 · Promote', order: 4 },
];

function findPiece(game, type, color) {
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type === type && piece.color === color) return piece.square;
    }
  }
  return null;
}

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({
    from: step.moveUci.slice(0, 2),
    to: step.moveUci.slice(2, 4),
    promotion: step.moveUci[4],
  });
  if (!move) throw new Error(`illegal triangulation move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

export function triangulationReturnPlies(line) {
  const returns = new Set();
  for (let i = 0; i + 4 < line.mainLine.length; i += 1) {
    const sequence = line.mainLine.slice(i, i + 5);
    if (sequence.map((step) => step.mover).join(',') !== 'white,black,white,black,white') continue;
    if (!sequence.every((step) => playedMove(step).piece === 'k')) continue;

    const start = new Chess(sequence[0].fenBefore);
    const afterFirst = new Chess(sequence[0].fenAfter);
    const afterSecond = new Chess(sequence[2].fenAfter);
    const finish = new Chess(sequence[4].fenAfter);
    const whiteRoute = [
      findPiece(start, 'k', 'w'),
      findPiece(afterFirst, 'k', 'w'),
      findPiece(afterSecond, 'k', 'w'),
    ];
    const blackStart = findPiece(start, 'k', 'b');
    const blackDetour = findPiece(new Chess(sequence[1].fenAfter), 'k', 'b');
    const samePlacement = sequence[0].fenBefore.split(' ')[0] === sequence[4].fenAfter.split(' ')[0];
    const threeWhiteSquares = new Set(whiteRoute).size === 3;
    const blackActuallyWaited = blackStart !== blackDetour;

    if (samePlacement && threeWhiteSquares && blackActuallyWaited) {
      returns.add(sequence[4].ply);
    }
  }
  return returns;
}

export function applyTriangulationPedagogy(course) {
  if (course.id !== 'triangulation') {
    throw new Error(`expected triangulation, received ${course.id}`);
  }

  for (const line of course.lines) {
    line.planCheckpoints = TRIANGULATION_CHECKPOINTS.map((checkpoint) => ({ ...checkpoint }));
    const returnPlies = triangulationReturnPlies(line);

    let phase = 'approach';
    for (const step of line.mainLine) {
      if (step.mover !== 'white') continue;
      const move = playedMove(step);
      if (move.promotion) {
        step.checkpointId = 'promote';
        continue;
      }
      if (returnPlies.has(step.ply)) {
        step.checkpointId = 'triangulate';
        phase = 'escort';
        continue;
      }
      // A line doesn't have to triangulate to start escorting — once the
      // pawn is actually moving (not yet promoting, that's its own
      // checkpoint), the king-only "improve the position" phase is over.
      // Without this, a line whose tablebase-best defense never forces a
      // triangulation loop (real, and expected for some lines — see the
      // module doc) stayed labelled 'approach' through every pawn push
      // right up to promotion, which is wrong regardless of triangulation.
      if (move.piece === 'p') {
        phase = 'escort';
      }
      step.checkpointId = phase;
    }
  }

  return course;
}
