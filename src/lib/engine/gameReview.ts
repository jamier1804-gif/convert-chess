import { Chess, type Move } from 'chess.js';
import type { StockfishLine } from './stockfishClient';

export interface GameReviewItem { ply: number; san: string; before: string; played: string; best: string; loss: number }
export type ReviewEngine = { getBestMove(fen: string, opts?: { movetimeMs?: number }): Promise<StockfishLine> };
const score = (line: StockfishLine): number | null => line.mate != null ? Math.sign(line.mate) * (10000 - Math.min(100, Math.abs(line.mate))) : line.cp;

/** Approximate centipawn changes, with both evaluations in White's perspective. */
export async function reviewPlayerMoves(moves: Move[], player: 'white' | 'black', engine: ReviewEngine, progress: (done: number, total: number) => void, cancelled: () => boolean): Promise<GameReviewItem[]> {
  const playerMoves = moves.map((move, ply) => ({ move, ply })).filter(({ move }) => move.color === player[0]);
  const results: GameReviewItem[] = [];
  for (const [i, { move, ply }] of playerMoves.entries()) {
    if (cancelled()) break;
    const best = await engine.getBestMove(move.before, { movetimeMs: 250 });
    if (cancelled()) break;
    if (!best.uci) throw new Error('Engine did not return a move');
    if (best.uci === move.lan) { progress(i + 1, playerMoves.length); continue; }
    const afterGame = new Chess(move.after);
    let afterScore: number | null;
    if (afterGame.isCheckmate()) afterScore = move.color === 'w' ? 10000 : -10000;
    else if (afterGame.isDraw()) afterScore = 0;
    else afterScore = score(await engine.getBestMove(move.after, { movetimeMs: 250 }));
    const beforeScore = score(best);
    if (beforeScore == null || afterScore == null) throw new Error('Engine did not return an evaluation');
    if (beforeScore != null && afterScore != null) {
      const loss = Math.max(0, (beforeScore - afterScore) * (move.color === 'w' ? 1 : -1));
      if (loss >= 150) {
        let bestSan = best.uci;
        try { bestSan = new Chess(move.before).move({ from: best.uci.slice(0, 2), to: best.uci.slice(2, 4), promotion: best.uci[4] }).san; } catch { /* preserve UCI */ }
        results.push({ ply, san: move.san, before: move.before, played: move.lan, best: bestSan, loss });
      }
    }
    progress(i + 1, playerMoves.length);
  }
  return results.sort((a, b) => b.loss - a.loss).slice(0, 3);
}
