/**
 * scripts/courses/lib/outflankingLine.mjs
 *
 * Outflanking's 9 curated levels are hand-picked positions, each chosen
 * to demonstrate one specific teaching point (see build-outflanking.mjs's
 * LEVEL_SPECS) — not mined from a big search corpus. Rather than let
 * mainline.mjs's buildGenericLine choose moves algorithmically (which,
 * tested against these exact positions, either produced long unfocused
 * king shuffles — see build-outflanking.mjs's own comment — or picked a
 * defensive try that obscured the specific point a level exists to make),
 * this builder plays an EXPLICIT, hand-chosen SAN move list for both
 * sides. Nothing about that relaxes verification: every single ply is
 * still checked against the local Syzygy tablebase exactly like
 * buildGenericLine checks it — White's move must keep the position in the
 * expected category (or deliver checkmate), Black's reply must be legal
 * and must not hand White a worse result than expected. A wrong or
 * illegal move anywhere in the list throws, exactly as it would in the
 * generator-driven pipeline.
 */

import { Chess } from 'chess.js';
import { tablebase } from './tablebase.mjs';

function applySan(fen, san) {
  const chess = new Chess(fen);
  const move = chess.move(san);
  if (!move) throw new Error(`illegal/ambiguous SAN move ${san} at ${fen}`);
  return { fen: chess.fen(), move };
}

/**
 * Plays `sanMoves` (alternating White, Black, White, ...) from `startFen`,
 * verifying every ply against the local tablebase. Returns { steps }
 * shaped exactly like buildGenericLine's output so it can be handed
 * straight to facts.mjs's buildFacts / output.mjs's buildLineJson.
 */
export async function buildExplicitLine(startFen, expectedResult, sanMoves) {
  const steps = [];
  let fen = startFen;

  for (let i = 0; i < sanMoves.length; i++) {
    const mover = new Chess(fen).turn() === 'w' ? 'white' : 'black';
    const ply = i + 1;

    const tb = await tablebase(fen);
    if (!tb) throw new Error(`tablebase lookup failed at ${fen}`);
    const expectedForMover = mover === 'white' ? expectedResult : (expectedResult === 'win' ? 'loss' : expectedResult);
    if (tb.category !== expectedForMover) {
      throw new Error(`ply ${ply} (${mover}): position no longer matches expected result at ${fen} (category=${tb.category}, expected=${expectedForMover})`);
    }

    const san = sanMoves[i];
    const { fen: fenAfter, move } = applySan(fen, san);
    const tbMove = tb.moves.find((m) => m.uci === `${move.from}${move.to}${move.promotion ?? ''}`);
    if (!tbMove) throw new Error(`ply ${ply} (${mover}): move ${san} (${move.from}${move.to}) not found in tablebase move list at ${fen}`);

    // White's move must preserve the target result (or mate); Black's
    // reply just needs to be legal and keep the category consistent —
    // re-checked at the TOP of the next loop iteration against the new
    // fen, so an accidental blunder into the wrong category is caught
    // there rather than silently shipped.
    if (mover === 'white') {
      const preserves = expectedResult === 'win'
        ? (tbMove.category === 'loss' || tbMove.checkmate)
        : tbMove.category === 'draw';
      if (!preserves) {
        throw new Error(`ply ${ply}: White's move ${san} does not preserve the expected result ${expectedResult} at ${fen} (tablebase category after: ${tbMove.category})`);
      }
    }

    steps.push({
      ply, mover, uci: tbMove.uci, san: move.san,
      fenBefore: fen, fenAfter,
      checkpointId: null,
      alternatives: tb.moves,
      ...(mover === 'black' ? { dtz: tbMove.dtz } : {}),
    });
    fen = fenAfter;
  }

  return { steps, finalFen: fen };
}

/** Returns the sequence of distinct White king squares visited across the
 * line's White-to-move plies (including the starting square), for the
 * course-wide "never accidentally a triangulation" check — mirrors
 * propose-outflanking.mjs's own isTriangulation signature: a line
 * qualifies as triangulation if the attacking king ever returns to the
 * EXACT square it started this line on. */
export function whiteKingSquares(startFen, steps) {
  const FILES = 'abcdefgh';
  const findWk = (fen) => {
    const board = new Chess(fen).board();
    for (const row of board) for (const p of row) if (p && p.color === 'w' && p.type === 'k') return p.square;
    return null;
  };
  const squares = [findWk(startFen)];
  for (const step of steps) {
    if (step.mover !== 'white') continue;
    const after = findWk(step.fenAfter);
    if (after !== squares[squares.length - 1]) squares.push(after);
  }
  return squares;
}

export function isTriangulationLine(startFen, steps) {
  const squares = whiteKingSquares(startFen, steps);
  const first = squares[0];
  return squares.slice(1).some((sq) => sq === first) || new Set(squares).size !== squares.length;
}
