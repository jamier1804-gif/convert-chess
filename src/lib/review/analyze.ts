// Grades every move of a game with the browser's Stockfish. Each position is
// searched once; a move is judged by how much the next position's score
// differs from the one before, from the mover's side.
import { Chess } from 'chess.js';
import { getSharedStockfish } from '$lib/engine/sharedStockfish';
import type { StockfishClient } from '$lib/engine/stockfishClient';
import { classify, isSacrifice, moveLoss, phaseOf, refineClass, scoreToCp } from './grade';
import type { ReviewedMove } from './types';

export interface ReviewResult {
  startFen: string;
  /** White-POV score of the starting position. */
  startCp: number;
  moves: ReviewedMove[];
}

export interface AnalyzeOptions {
  /** Plies still inside known opening theory, when the site says. */
  bookPlies?: number;
  movetimeMs: number;
  signal?: AbortSignal;
  /** Use this engine instead of the shared one (the Insights batch runs several at once). */
  client?: StockfishClient;
  onProgress?: (done: number, total: number) => void;
}

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export async function analyzeGame(pgn: string, { movetimeMs, signal, onProgress, client: given, bookPlies }: AnalyzeOptions): Promise<ReviewResult> {
  const game = new Chess();
  game.loadPgn(pgn);
  const history = game.history({ verbose: true });
  if (!history.length) throw new Error('empty_game');

  const first = history[0];
  const startFen = first.before ?? START_FEN;
  const fens = [startFen, ...history.map((m) => m.after)];
  const client = given ?? getSharedStockfish().client;
  await client.init();

  const cps: number[] = [];
  const mates: Array<number | null> = [];
  const bestUci: Array<string | null> = [];

  for (let i = 0; i < fens.length; i++) {
    if (signal?.aborted) throw new DOMException('aborted', 'AbortError');
    const board = new Chess(fens[i]);
    if (board.isCheckmate()) {
      // The side to move has been mated.
      cps.push(board.turn() === 'w' ? -10000 : 10000);
      mates.push(0);
      bestUci.push(null);
    } else if (board.isDraw() || board.isStalemate()) {
      cps.push(0);
      mates.push(null);
      bestUci.push(null);
    } else {
      const [line] = await client.analyze(fens[i], { movetimeMs, multipv: 1 });
      cps.push(scoreToCp(line?.cp ?? null, line?.mate ?? null));
      mates.push(line?.mate ?? null);
      bestUci.push(line?.uci || null);
    }
    onProgress?.(i + 1, fens.length);
  }

  const moves: ReviewedMove[] = history.map((m, i) => {
    const uci = m.from + m.to + (m.promotion ?? '');
    const best = bestUci[i];
    let bestSan: string | null = null;
    if (best) {
      try {
        const probe = new Chess(fens[i]);
        bestSan = probe.move({ from: best.slice(0, 2), to: best.slice(2, 4), promotion: best[4] }).san;
      } catch { bestSan = null; }
    }
    const loss = moveLoss(cps[i], cps[i + 1], m.color);
    return {
      ply: i + 1, san: m.san, uci, color: m.color, fen: fens[i + 1],
      bestSan, bestUci: best, cp: cps[i + 1], mate: mates[i + 1], loss,
      cls: refineClass({
        base: classify(loss, best === uci), color: m.color, cpBefore: cps[i], cpAfter: cps[i + 1], ply: i + 1, bookPlies,
        sacrifice: isSacrifice(fens, i, m.color, m.piece, !!m.promotion),
      }),
      phase: phaseOf(fens[i + 1], i + 1),
    };
  });

  return { startFen, startCp: cps[0], moves };
}
