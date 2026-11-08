// Insights without an engine run: Lichess attaches its own engine scores to
// games it has analysed, so those games only need replaying, not searching.
import { Chess } from 'chess.js';
import { classify, isSacrifice, moveLoss, phaseOf, refineClass, scoreToCp } from './grade';
import type { GameSummary } from './insights';
import type { RawGame } from './types';

/** Lichess' score for the starting position, in centipawns. */
const START_CP = 15;

export function summaryFromAnalysis(game: RawGame, color: 'w' | 'b'): GameSummary | null {
  const scores = game.analysis;
  if (!scores?.length) return null;
  const chess = new Chess();
  try { chess.loadPgn(game.pgn); } catch { return null; }
  const history = chess.history({ verbose: true });
  // A truncated analysis would grade only part of the game; leave it for the engine.
  if (!history.length || scores.length < history.length) return null;

  const fens = [history[0].before, ...history.map((m) => m.after)];
  const moves: GameSummary['moves'] = [];
  let before = START_CP;
  history.forEach((m, i) => {
    const s = scores[i];
    // A forced mate is scored in moves, a plain score in centipawns.
    const after = scoreToCp(s.eval ?? null, s.mate ?? null);
    if (m.color === color) {
      const loss = moveLoss(before, after, m.color);
      const cls = refineClass({
        base: classify(loss, false), color: m.color, cpBefore: before, cpAfter: after, ply: i + 1, bookPlies: game.bookPlies,
        sacrifice: isSacrifice(fens, i, m.color, m.piece, !!m.promotion),
      });
      moves.push([cls, Math.round(loss * 10) / 10, phaseOf(m.after, i + 1)]);
    }
    before = after;
  });
  return { moves };
}
