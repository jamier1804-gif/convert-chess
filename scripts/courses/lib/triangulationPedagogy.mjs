import { Chess } from 'chess.js';

// Triangulation is K+P vs K: every line's real technique is one of two
// shapes. Some lines genuinely need the king to burn a tempo (walk away
// from a square and return to it two king-moves later, pawn unchanged,
// handing Black the move in a position that was previously White's to
// move in). Others resolve without ever needing that trick — the king
// just improves and the pawn walks in. Which shape a given line is is NOT
// assumed here; it is detected per-ply from the actual played moves, the
// same way lucenaPedagogy.mjs derives its phases from board state rather
// than a hardcoded per-line lookup.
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

// Returns the ply of every White move that completes a real triangulation:
// the king returns to the exact square it stood on two White moves earlier
// (i.e. it left that square on the immediately preceding White move, took
// one detour square, and came straight back), with White's pawn on the
// same square throughout the whole three-ply loop. This is the mechanical,
// checkable definition of "losing a tempo on purpose" — not a guess, and
// not read from the prose.
export function triangulationReturnPlies(line) {
  const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
  const kingAfter = [];
  const pawnAfter = [];
  const pieceMoved = [];
  for (const step of whiteSteps) {
    const move = playedMove(step);
    const after = new Chess(step.fenAfter);
    kingAfter.push(findPiece(after, 'k', 'w'));
    pawnAfter.push(findPiece(after, 'p', 'w'));
    pieceMoved.push(move.piece);
  }
  const returns = new Set();
  for (let i = 2; i < whiteSteps.length; i += 1) {
    const isKingLoop = pieceMoved[i] === 'k' && pieceMoved[i - 1] === 'k';
    const returnsHome = kingAfter[i] === kingAfter[i - 2] && kingAfter[i] !== kingAfter[i - 1];
    const pawnUnchanged = pawnAfter[i] === pawnAfter[i - 2] && pawnAfter[i - 1] === pawnAfter[i - 2];
    if (isKingLoop && returnsHome && pawnUnchanged) {
      returns.add(whiteSteps[i].ply);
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
