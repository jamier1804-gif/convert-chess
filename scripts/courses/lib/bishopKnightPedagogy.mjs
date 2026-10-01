import { Chess } from 'chess.js';

export const BISHOP_KNIGHT_CHECKPOINTS = [
  { id: 'coordinate', label: '1 · Coordinate the pieces', order: 1 },
  { id: 'shrink', label: '2 · Shrink the king’s box', order: 2 },
  { id: 'right-corner', label: '3 · Drive to the right corner', order: 3 },
  { id: 'mating-net', label: '4 · Build the mating net', order: 4 },
];

const PIECE_NAMES = { k: 'king', b: 'bishop', n: 'knight' };

function findPiece(game, type, color) {
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type === type && piece.color === color) return piece.square;
    }
  }
  return null;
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

function controlledKingNeighbours(fen) {
  const game = new Chess(fen);
  const blackKing = findPiece(game, 'k', 'b');
  if (!blackKing) return [];
  return adjacentSquares(blackKing)
    .filter((square) => game.isAttacked(square, 'w'))
    .sort();
}

export function bishopKnightTargetCorner(line) {
  const finalFen = line.mainLine.at(-1)?.fenAfter ?? line.startFen;
  const finalKing = findPiece(new Chess(finalFen), 'k', 'b');
  const bishop = findPiece(new Chess(line.startFen), 'b', 'w');
  if (!finalKing || !bishop) throw new Error(`${line.id} is missing a required piece`);
  const bishopIsLight = ((bishop.charCodeAt(0) - 97) + Number(bishop[1])) % 2 === 0;
  const eligibleCorners = bishopIsLight ? ['a8', 'h1'] : ['a1', 'h8'];
  return eligibleCorners.reduce((best, corner) => {
    const distance = Math.max(Math.abs(finalKing.charCodeAt(0) - corner.charCodeAt(0)), Math.abs(Number(finalKing[1]) - Number(corner[1])));
    const bestDistance = Math.max(Math.abs(finalKing.charCodeAt(0) - best.charCodeAt(0)), Math.abs(Number(finalKing[1]) - Number(best[1])));
    return distance < bestDistance ? corner : best;
  });
}

export function bishopKnightPhase(learnerMove, totalLearnerMoves) {
  const remaining = totalLearnerMoves - learnerMove;
  if (remaining < 3) return 'mating-net';
  if (remaining < 8) return 'right-corner';
  if (learnerMove <= 4) return 'coordinate';
  return 'shrink';
}

function controlClause(step) {
  const before = new Set(controlledKingNeighbours(step.fenBefore));
  const after = controlledKingNeighbours(step.fenAfter);
  const gained = after.filter((square) => !before.has(square));
  if (gained.length) return `The net gains control of ${gained.join(' and ')} around the king.`;
  if (after.length) return `The net keeps ${after.slice(0, 3).join(', ')} covered around the king.`;
  return 'Keep the three pieces close enough to support one another.';
}

const LIGHT_CORNER_PAIR = ['a8', 'h1'];
const DARK_CORNER_PAIR = ['a1', 'h8'];
const ALL_CORNERS = [...LIGHT_CORNER_PAIR, ...DARK_CORNER_PAIR];

function chebyshev(a, b) {
  return Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(Number(a[1]) - Number(b[1])));
}

function nearestCorner(square) {
  return ALL_CORNERS.reduce((best, corner) => (chebyshev(square, corner) < chebyshev(square, best) ? corner : best));
}

// The hardest part of this mate, and the part the generic "shift/bring/
// reroute" templates below used to skip entirely: a bishop can only ever
// mate on a corner matching its own square colour. If the defending king
// drifts toward the OTHER pair of corners, driving it the rest of the way
// into an edge doesn't help — it first has to be forced across the board
// to the correct colour, which is a distinct, harder phase than simply
// shrinking the box. isWrongCorner names that phase explicitly instead of
// describing it as just another "shrink" move.
function isWrongCorner(blackKingSquare, targetCorner) {
  const eligible = LIGHT_CORNER_PAIR.includes(targetCorner) ? LIGHT_CORNER_PAIR : DARK_CORNER_PAIR;
  return !eligible.includes(nearestCorner(blackKingSquare));
}

const targetCornerPlaceholder = '__TARGET_CORNER__';

const PHASE_TEMPLATES = {
  coordinate: {
    king: (to) => `Bring the king to ${to}, moving in to join the bishop and knight — all three pieces need to work together before the net can start closing.`,
    bishop: (to) => `Shift the bishop to ${to}, starting to build the diagonal barrier the whole plan depends on.`,
    knight: (to) => `Reroute the knight to ${to}, covering the squares the bishop's own colour can never reach.`,
  },
  'shrink-wrong': {
    king: (to) => `Bring the king to ${to}. The enemy king is still drifting toward the wrong-coloured corner, so for now your own king's job is to help hem it in while the bishop finds the route across.`,
    bishop: (to) => `Shift the bishop to ${to}. Reshaping the barrier here is what keeps the king from settling into the wrong corner while the redirect is prepared.`,
    knight: (to) => `Reroute the knight to ${to} — its job is to patrol the squares the bishop can't, so the king has nowhere to slip through.`,
  },
  'shrink-right': {
    king: (to) => `Bring the king to ${to}, continuing to drive the enemy king toward the edge of the board — once it's confined to the rim, there's nowhere left to run.`,
    bishop: (to) => `Shift the bishop to ${to}, reshaping the barrier as the king is squeezed toward ${targetCornerPlaceholder}.`,
    knight: (to) => `Reroute the knight to ${to}, covering more of the squares the bishop cannot as the king is pushed toward ${targetCornerPlaceholder}.`,
  },
  transfer: {
    king: (to) => `Bring the king to ${to}. This is the hard part of the technique: the enemy king is heading for the wrong corner, and it takes king, bishop and knight all working together to force it all the way across to ${targetCornerPlaceholder} instead.`,
    bishop: (to) => `Shift the bishop to ${to}. This is the critical manoeuvre: moving the bishop onto a new diagonal is what actually forces the king out of the wrong corner and back toward ${targetCornerPlaceholder}.`,
    knight: (to) => `Reroute the knight to ${to}, guarding the escape squares the bishop's redirect would otherwise leave open.`,
  },
  squeeze: {
    king: (to) => `Bring the king to ${to}, tightening the squeeze now that the king is confined to the correct corner.`,
    bishop: (to) => `Shift the bishop to ${to}, keeping the barrier tight around the correct corner.`,
    knight: (to) => `Reroute the knight to ${to}, sealing off the last squares around the correct corner.`,
  },
  net: {
    king: (to) => `Bring the king to ${to}, taking its place in the final mating net.`,
    bishop: (to) => `Shift the bishop to ${to}, closing off the last square in the mating net.`,
    knight: (to) => `Reroute the knight to ${to}, completing the mating net alongside the bishop.`,
  },
};

function phaseKey(checkpointId, wrongCorner) {
  if (checkpointId === 'shrink') return wrongCorner ? 'shrink-wrong' : 'shrink-right';
  if (checkpointId === 'right-corner') return wrongCorner ? 'transfer' : 'squeeze';
  if (checkpointId === 'mating-net') return 'net';
  return 'coordinate';
}

function moveExplanation(step, targetCorner) {
  const before = new Chess(step.fenBefore);
  const blackKingBefore = findPiece(before, 'k', 'b');
  const move = before.move({
    from: step.moveUci.slice(0, 2),
    to: step.moveUci.slice(2, 4),
    promotion: step.moveUci[4],
  });
  if (!move) throw new Error(`illegal move ${step.moveUci} at ${step.fenBefore}`);

  const piece = PIECE_NAMES[move.piece];
  if (!piece) throw new Error(`unexpected ${move.piece} move in bishop-and-knight course`);
  if (before.isCheckmate()) {
    const matingSquare = findPiece(before, 'k', 'b');
    return `Checkmate. The ${piece} closes the final escape around the king on ${matingSquare}.`;
  }

  const control = controlClause(step);
  if (before.inCheck()) {
    return `Give check from ${move.to} while keeping the pieces coordinated. ${control}`;
  }

  const wrongCorner = isWrongCorner(blackKingBefore, targetCorner);
  const key = phaseKey(step.checkpointId, wrongCorner);
  const sentence = PHASE_TEMPLATES[key][piece](move.to).replaceAll(targetCornerPlaceholder, targetCorner);
  return `${sentence} ${control}`;
}

function bishopColour(line) {
  const game = new Chess(line.startFen);
  const bishop = findPiece(game, 'b', 'w');
  if (!bishop) throw new Error(`${line.id} has no white bishop`);
  const light = ((bishop.charCodeAt(0) - 97) + Number(bishop[1])) % 2 === 0;
  return light ? 'light-squared' : 'dark-squared';
}

export function applyBishopKnightPedagogy(course) {
  if (course.id !== 'bishop-knight-mate') {
    throw new Error(`expected bishop-knight-mate, received ${course.id}`);
  }

  for (const line of course.lines) {
    const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
    const targetCorner = bishopKnightTargetCorner(line);
    line.planCheckpoints = BISHOP_KNIGHT_CHECKPOINTS.map((checkpoint) => ({ ...checkpoint }));
    line.techniqueSummary = `Coordinate all three pieces, shrink the king’s box, and drive it to ${targetCorner} for mate.`;

    let learnerMove = 0;
    for (const step of line.mainLine) {
      if (step.mover !== 'white') continue;
      learnerMove += 1;
      step.checkpointId = bishopKnightPhase(learnerMove, whiteSteps.length);
      const explanation = moveExplanation(step, targetCorner);
      step.coachText = learnerMove === 1
        ? `Welcome to Bishop and Knight Mate. With a ${bishopColour(line)} bishop, the reliable target is a matching corner; this line aims for ${targetCorner}. ${explanation} Play ${step.moveSan}.`
        : `${explanation} Play ${step.moveSan}.`;
    }
  }

  return course;
}
