import { Chess } from 'chess.js';

// Outflanking is K+P vs K: the defending king blocks the direct approach to
// a key square, so the attacking king has to step past it instead of
// meeting it head-on. That's a genuinely different mechanical shape from
// Triangulation's tempo-loss loop (the king never needs to revisit an exact
// earlier square here) — the signature is lateral: the attacking king's
// file drifts away from the pawn's own file to go around the block, then
// cuts back in once it's past.
//
// This mirrors the exact geometric test propose-outflanking.mjs used to
// select these 20 positions in the first place (the tablebase-best line
// sends White's king at least two files from the pawn's own file at some
// point). The committed/regenerated main line for a given position does not
// always reach exactly that threshold — and can drift out, get re-blocked,
// and have to widen again more than once — so rather than hardcoding "2
// files", every line is walked and any ply where the king's file-distance
// from the pawn's own file sets a NEW maximum (a genuine widening step of
// the flanking arc, not just a lateral wobble) is flagged as the
// outflanking checkpoint. Detected per-ply from the actual played moves,
// never assumed from the course name or line name.
export const OUTFLANKING_CHECKPOINTS = [
  { id: 'approach', label: '1 · Improve the king', order: 1 },
  { id: 'outflank', label: '2 · Go around the blocking king', order: 2 },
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

function fileOf(square) {
  return square.charCodeAt(0) - 97;
}

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({
    from: step.moveUci.slice(0, 2),
    to: step.moveUci.slice(2, 4),
    promotion: step.moveUci[4],
  });
  if (!move) throw new Error(`illegal outflanking move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

function pawnFileOf(line) {
  const start = new Chess(line.startFen);
  const pawnSquare = findPiece(start, 'p', 'w');
  if (!pawnSquare) throw new Error(`${line.id} has no white pawn`);
  return fileOf(pawnSquare);
}

// Returns a Map of ply -> { offset, square } for every White king move that
// sets a new high-water mark for how many files the king stands from the
// pawn's own file. This is the mechanical, checkable definition of "the
// king is actively going around" used here — not read from the prose, and
// not assumed to hit any fixed threshold.
export function outflankWideningPlies(line) {
  const pawnFile = pawnFileOf(line);
  const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
  const plies = new Map();
  // Seed the high-water mark with the king's starting file offset, not 0 —
  // several lines start with the king already off the pawn's file, and
  // treating that as "no distance yet" would falsely flag a move back
  // *toward* the file as a widening step.
  const start = new Chess(line.startFen);
  let runningMax = Math.abs(fileOf(findPiece(start, 'k', 'w')) - pawnFile);
  for (const step of whiteSteps) {
    const after = new Chess(step.fenAfter);
    const kingSquare = findPiece(after, 'k', 'w');
    const offset = Math.abs(fileOf(kingSquare) - pawnFile);
    if (offset > runningMax) {
      plies.set(step.ply, { offset, square: kingSquare });
      runningMax = offset;
    }
  }
  return plies;
}

export function applyOutflankingPedagogy(course) {
  if (course.id !== 'outflanking') {
    throw new Error(`expected outflanking, received ${course.id}`);
  }

  for (const line of course.lines) {
    line.planCheckpoints = OUTFLANKING_CHECKPOINTS.map((checkpoint) => ({ ...checkpoint }));
    const wideningPlies = outflankWideningPlies(line);
    // Some lines start with the king already at its widest point — the
    // whole recorded main line is the escort home, and the live sidestep
    // happened, conceptually, before move one. Those lines get no
    // 'outflank' checkpoint at all rather than a manufactured one; they
    // open straight into 'escort'. Verified per-line rather than assumed:
    // this only applies when the king's file offset from the pawn never
    // exceeds its starting value anywhere in the recorded line.
    let phase = wideningPlies.size === 0 ? 'escort' : 'approach';
    for (const step of line.mainLine) {
      if (step.mover !== 'white') continue;
      const move = playedMove(step);
      if (move.promotion) {
        step.checkpointId = 'promote';
        continue;
      }
      if (wideningPlies.has(step.ply)) {
        if (move.piece !== 'k') {
          throw new Error(`${line.id} ply ${step.ply} widening ply is not a king move`);
        }
        step.checkpointId = 'outflank';
        // Mirrors triangulationPedagogy.mjs: the phase flips to 'escort' as
        // soon as the first outflanking step happens, not only after the
        // last one. A line that has to widen again later (the defender
        // re-blocks) still gets that later ply mechanically re-flagged
        // 'outflank' on its own merits via wideningPlies above — this just
        // keeps every OTHER ply from being mislabeled 'outflank' merely for
        // falling between two widening events.
        phase = 'escort';
        continue;
      }
      step.checkpointId = phase;
    }
  }

  return course;
}
