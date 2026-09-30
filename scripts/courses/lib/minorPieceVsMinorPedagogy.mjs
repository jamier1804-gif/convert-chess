import { Chess } from 'chess.js';

// Minor Piece and Pawn vs Minor Piece covers two mechanically distinct
// shapes, verified directly from the 26 shipped lines (not assumed from the
// course name):
//
//   WIN lines (knight-win-* / bishop-win-*): every one of the 10 win lines
//   opens with White's first move capturing Black's defending minor piece
//   outright (Nxc6+, Bxb6, ...) — propose-minor-piece-pawn-vs-minor.mjs's
//   candidate generator places the defending piece two ranks from the pawn
//   and undefended, so the "how do you win" content isn't a blockade-break
//   at all: it's "take the free piece, then it's just a king-and-pawn
//   escort with an extra minor piece along for the ride." Checkpoints:
//     capture  — always ply 1, the piece-winning move
//     escort   — every other move: king/piece work to walk the pawn home
//     promote  — the ply that actually queens the pawn, when the recorded
//                line reaches that far (several lines are truncated at the
//                report's maxPlies before promotion, and get no 'promote'
//                checkpoint at all, same convention as outflankingPedagogy's
//                treatment of a line that never needs to widen)
//
//   DRAW lines (knight-draw-* / bishop-draw-*): no draw line's first move
//   captures anything — the defending piece is placed so it can reach or
//   already occupies a genuine blockading relationship, and no single later
//   ply is a clean, universal "the fortress is now proven" moment (checked:
//   a last-novel-square-visited detector and a last-pawn-advance detector
//   were both tried against the 16 draw lines and neither produced a
//   consistent, defensible split — several lines never move the pawn at
//   all, and others resolve by trading down to bare K+N/B vs K rather than
//   holding a static block). What IS mechanically honest is a two-phase
//   split: the opening move sets the drawing plan in motion, and every
//   move after that is the sustained technique of holding it — whether
//   that means literally blockading, shuffling to avoid zugzwang, or
//   trading down into obviously insufficient material. Checkpoints:
//     coordinate — always ply 1
//     hold       — every other move
export const MINOR_WIN_CHECKPOINTS = [
  { id: 'capture', label: '1 · Win the blockading piece', order: 1 },
  { id: 'escort', label: '2 · Escort the pawn home', order: 2 },
  { id: 'promote', label: '3 · Promote', order: 3 },
];

export const MINOR_DRAW_CHECKPOINTS = [
  { id: 'coordinate', label: '1 · Set the drawing plan in motion', order: 1 },
  { id: 'hold', label: '2 · Hold the blockade', order: 2 },
];

function findPiece(game, type, color) {
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type === type && piece.color === color) return piece.square;
    }
  }
  return null;
}

export function defendingPieceType(line) {
  const start = new Chess(line.startFen);
  if (findPiece(start, 'n', 'b')) return 'n';
  if (findPiece(start, 'b', 'b')) return 'b';
  throw new Error(`${line.id} has no black minor piece`);
}

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({
    from: step.moveUci.slice(0, 2),
    to: step.moveUci.slice(2, 4),
    promotion: step.moveUci[4],
  });
  if (!move) throw new Error(`illegal minor-piece-vs-minor move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

function applyWinLine(line) {
  line.planCheckpoints = MINOR_WIN_CHECKPOINTS.map((checkpoint) => ({ ...checkpoint }));
  const pieceType = defendingPieceType(line);
  const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');

  whiteSteps.forEach((step, index) => {
    const move = playedMove(step);
    if (index === 0) {
      if (move.captured !== pieceType) {
        throw new Error(`${line.id} ply ${step.ply} expected first move to capture the defending ${pieceType}`);
      }
      step.checkpointId = 'capture';
    } else if (move.promotion) {
      step.checkpointId = 'promote';
    } else {
      step.checkpointId = 'escort';
    }
  });
}

function applyDrawLine(line) {
  line.planCheckpoints = MINOR_DRAW_CHECKPOINTS.map((checkpoint) => ({ ...checkpoint }));
  const pieceType = defendingPieceType(line);
  const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');

  whiteSteps.forEach((step, index) => {
    const move = playedMove(step);
    if (index === 0) {
      if (move.captured === pieceType) {
        throw new Error(`${line.id} ply ${step.ply} draw line's first move should not capture the defending piece`);
      }
      step.checkpointId = 'coordinate';
    } else {
      step.checkpointId = 'hold';
    }
  });
}

export function applyMinorPieceVsMinorPedagogy(course) {
  if (course.id !== 'minor-piece-pawn-vs-minor') {
    throw new Error(`expected minor-piece-pawn-vs-minor, received ${course.id}`);
  }

  for (const line of course.lines) {
    if (line.expectedResult === 'win') {
      applyWinLine(line);
    } else if (line.expectedResult === 'draw') {
      applyDrawLine(line);
    } else {
      throw new Error(`${line.id} has unexpected expectedResult ${line.expectedResult}`);
    }
  }

  return course;
}
