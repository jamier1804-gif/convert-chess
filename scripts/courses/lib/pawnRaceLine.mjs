import { Chess } from 'chess.js';
import { tablebase } from './tablebase.mjs';

// A dedicated main-line builder for Square of the Pawn's lone-pawn-vs-lone-
// king race positions. mainline.mjs's buildGenericLine is the default for
// every non-Lucena pawn-endgame course, but it ties White's move choice to
// Stockfish's own preference whenever the local Syzygy backend's dtz is
// null (always, for WDL-only local tables) -- see mainline.mjs's own
// comment on this. For a position this lopsided (a bare king, far away,
// against a running passer), Stockfish depth-14 search frequently prefers
// improving the attacking king first to shorten the EVENTUAL mate, not the
// promotion -- which is a real chess consideration, but produces a long
// king shuffle that blows straight through this course's short-line
// budget and teaches nothing about the square rule. Every move here is
// still 100% tablebase-verified (identical category/preserving-move logic
// to buildGenericLine) -- the only difference is White's tie-break:
// prefer the move that actually pushes the passer whenever a push
// preserves the result, which is exactly the technique this course
// teaches and exactly what every one of its 8 hand-picked positions was
// chosen to demonstrate quickly.
const DEFAULT_MAX_PLIES = 16;

function applyUci(fen, uci) {
  const chess = new Chess(fen);
  const mv = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : 'q' });
  return mv ? { fen: chess.fen(), san: mv.san, flags: mv.flags, mv } : null;
}

function isPawnMove(mv) {
  return mv.piece === 'p';
}

function fileOf(square) {
  return square.charCodeAt(0) - 97;
}
function rankOf(square) {
  return Number(square[1]);
}
function chebyshevDistance(a, b) {
  return Math.max(Math.abs(fileOf(a) - fileOf(b)), Math.abs(rankOf(a) - rankOf(b)));
}

function findPiece(game, type, color) {
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type === type && piece.color === color) return piece.square;
    }
  }
  return null;
}

/**
 * Chooses White's move: among moves that preserve the target result,
 * prefer a pawn push (there is only ever one pawn in this course's
 * positions, so this is unambiguous) -- that's the technique being
 * taught. Falls back to the first preserving move (typically a harmless
 * king shuffle) only on the rare position where pushing doesn't actually
 * preserve the result.
 */
function chooseAttackerMove(fen, preserving) {
  const pawnMoves = preserving.filter((m) => {
    const applied = applyUci(fen, m.uci);
    return applied && isPawnMove(applied.mv);
  });
  if (pawnMoves.length) {
    // A promoting move appears once per promotion piece (q/r/b/n) in the
    // tablebase's move list -- always take the queen, never let a
    // same-value underpromotion win the tie-break by list order.
    const queenPromo = pawnMoves.find((m) => m.uci.endsWith('q'));
    return queenPromo ?? pawnMoves[0];
  }
  return preserving[0];
}

/**
 * Chooses Black's move: among moves that preserve the target result,
 * greedily prefer whichever brings the defending king closest (by
 * Chebyshev distance) to the pawn's promotion square -- "run toward the
 * square as hard as possible" is both the most stubborn defense and the
 * most legible one to a learner watching the line play out. Ties broken
 * by preferring a not-yet-seen position, to avoid pointless shuffling.
 */
function chooseDefenderMove(fen, preserving, seenFens) {
  const game = new Chess(fen);
  const pawnSquare = findPiece(game, 'p', 'w') ?? findPiece(game, 'p', 'b');
  if (!pawnSquare) {
    // No pawn left on the board -- this course's only such moment is the
    // defender capturing a just-promoted, undefended queen (the actual
    // resolution of several 'draw' lines: the king reaches the square in
    // time to take the new queen for free). Prefer a capture; otherwise
    // any preserving move is fine, there's nothing left to race toward.
    const capture = preserving.find((m) => {
      const applied = applyUci(fen, m.uci);
      return applied && applied.mv.flags.includes('c');
    });
    return capture ?? preserving[0];
  }
  const promoSquare = pawnSquare[1] === '2' || Number(pawnSquare[1]) < 5 ? `${pawnSquare[0]}8` : `${pawnSquare[0]}1`;

  const scored = preserving.map((m) => {
    const applied = applyUci(fen, m.uci);
    const kingAfter = applied ? findPiece(new Chess(applied.fen), 'k', game.turn() === 'w' ? 'w' : 'b') : null;
    const dist = kingAfter ? chebyshevDistance(kingAfter, promoSquare) : Infinity;
    const novel = applied && !seenFens.has(applied.fen.split(' ').slice(0, 4).join(' '));
    return { m, applied, dist, novel };
  }).filter((s) => s.applied);

  const minDist = Math.min(...scored.map((s) => s.dist));
  const closest = scored.filter((s) => s.dist === minDist);
  const novelClosest = closest.filter((s) => s.novel);
  const pick = (novelClosest.length ? novelClosest : closest)[0];
  return pick.m;
}

export async function buildPawnRaceLine(startFen, expectedResult, log = () => {}, maxPlies = DEFAULT_MAX_PLIES) {
  const steps = [];
  const startKey = startFen.split(' ').slice(0, 4).join(' ');
  const seenFens = new Set([startKey]);
  let fen = startFen;
  let ply = 0;
  let completed = false;

  while (ply < maxPlies) {
    const mover = new Chess(fen).turn() === 'w' ? 'white' : 'black';
    ply++;

    const tb = await tablebase(fen);
    if (!tb) throw new Error(`tablebase lookup failed at ${fen}`);
    const expectedForMover = mover === 'white' ? expectedResult : (expectedResult === 'win' ? 'loss' : expectedResult);
    if (tb.category !== expectedForMover) throw new Error(`position no longer matches expected result at ${fen} (category=${tb.category}, expected=${expectedForMover})`);

    const preservedChildCategory = mover === 'white'
      ? (expectedResult === 'win' ? 'loss' : 'draw')
      : (expectedResult === 'win' ? 'win' : 'draw');
    const preserving = tb.moves.filter((m) => m.category === preservedChildCategory || (mover === 'white' && expectedResult === 'win' && m.checkmate));
    if (!preserving.length) throw new Error(`no move preserves the expected result at ${fen}`);

    const chosen = mover === 'white' ? chooseAttackerMove(fen, preserving) : chooseDefenderMove(fen, preserving, seenFens);
    const applied = applyUci(fen, chosen.uci);
    if (!applied) throw new Error(`could not apply chosen move ${chosen.uci} to ${fen}`);

    steps.push({
      ply, mover, uci: chosen.uci, san: applied.san,
      fenBefore: fen, fenAfter: applied.fen,
      checkpointId: null,
      alternatives: tb.moves,
      ...(mover === 'black' ? { dtz: chosen.dtz } : {}),
    });
    log(`  ${ply}. ${mover === 'black' ? '... ' : ''}${applied.san}`);
    fen = applied.fen;
    seenFens.add(fen.split(' ').slice(0, 4).join(' '));

    // For a 'win' line, White promoting genuinely ends the demonstration
    // (the tablebase already confirmed this promotion preserves the win,
    // so the resulting queen is never in danger of being captured for
    // free -- see the finalTier/preserving gate above). For a 'draw'
    // line this is NOT safe to treat as "done": several of this course's
    // draw positions resolve exactly because the defending king captures
    // the newly-promoted queen for free on the very next move (that's
    // what makes it a draw rather than a loss for the defender) -- so a
    // 'draw' line always plays on past a promotion until a genuine
    // terminal position (the capture itself, typically) is reached.
    if (applied.mv.flags.includes('p') && expectedResult === 'win' && mover === 'white') {
      log('  pawn promoted — main line complete.');
      completed = true;
      break;
    }
    const position = new Chess(fen);
    if (position.isGameOver()) {
      if (expectedResult === 'win' && !position.isCheckmate()) {
        throw new Error(`winning line reached a drawn terminal position at ${fen}`);
      }
      log('  terminal position — main line complete.');
      completed = true;
      break;
    }
  }

  if (!completed) {
    throw new Error(`pawn-race main line did not reach promotion/checkmate/a terminal draw within ${maxPlies} plies from ${startFen}`);
  }

  return { steps, checkpointAchievedAtPly: {}, finalFen: fen };
}
