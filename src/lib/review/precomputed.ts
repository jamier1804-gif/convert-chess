// Insights without an engine run: Lichess attaches its own engine scores to
// games it has analysed, so those games only need replaying, not searching.
import { Chess } from 'chess.js';
import { classify, isSacrifice, moveLoss, phaseOf, refineClass, scoreToCp, winPercent as winPercentOf } from './grade';
import { momentOf, type GameRecord } from './coach';
import { statsForGame } from './skills';
import type { GameSummary } from './insights';
import { missedPointer } from './missed';
import type { MoveClass, Phase, RawGame } from './types';

/** Lichess' score for the starting position, in centipawns. */
const START_CP = 15;

const COSTLY: ReadonlySet<MoveClass> = new Set(['mistake', 'blunder', 'missedwin']);

/** A costly move of the player's, with the position it was played from: what a short engine search needs to name the better move. */
export interface CostlyPosition {
  /** Index into the summary's moves. */
  at: number;
  /** The position before the move. */
  fen: string;
  phase: Phase;
}

/**
 * Lichess' scores grade every move, but carry no better moves, so on their own
 * they can never say what a mistake missed. The costly positions come back
 * beside the summary so the engine can look at just those few, not the whole
 * game, and fill the pattern in afterwards (see fillMissed).
 */
export function analysedSummary(game: RawGame, color: 'w' | 'b'): { summary: GameSummary; costly: CostlyPosition[] } | null {
  const scores = game.analysis;
  if (!scores?.length) return null;
  const chess = new Chess();
  try { chess.loadPgn(game.pgn); } catch { return null; }
  const history = chess.history({ verbose: true });
  // A truncated analysis would grade only part of the game; leave it for the engine.
  if (!history.length || scores.length < history.length) return null;

  const fens = [history[0].before, ...history.map((m) => m.after)];
  const moves: GameSummary['moves'] = [];
  const costly: CostlyPosition[] = [];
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
      const phase = phaseOf(m.after, i + 1);
      if (COSTLY.has(cls)) costly.push({ at: moves.length, fen: fens[i], phase });
      moves.push([cls, Math.round(loss * 10) / 10, phase]);
    }
    before = after;
  });
  return { summary: { moves }, costly };
}

export function summaryFromAnalysis(game: RawGame, color: 'w' | 'b'): GameSummary | null {
  return analysedSummary(game, color)?.summary ?? null;
}

/**
 * Name what each costly move missed, with a short engine search on just those
 * positions. Returns a new summary; the given one is left alone.
 */
export async function fillMissed(
  summary: GameSummary,
  costly: CostlyPosition[],
  bestMove: (fen: string) => Promise<string | null>,
): Promise<GameSummary> {
  const moves = summary.moves.map((m) => [...m] as GameSummary['moves'][number]);
  for (const { at, fen, phase } of costly) {
    const missed = missedPointer(fen, await bestMove(fen), phase);
    if (missed) moves[at] = [moves[at][0], moves[at][1], moves[at][2], missed.id];
  }
  return { moves };
}

/**
 * The coach's record of a game Lichess has analysed. Lichess' scores say which
 * moves were costly; two short searches per costly move (the better move, and
 * the opponent's best answer to the one played) say what kind of mistake each
 * was. Whole games are never searched.
 */
export async function recordFromAnalysis(
  game: RawGame,
  color: 'w' | 'b',
  result: GameRecord['result'],
  bestMove: (fen: string) => Promise<string | null>,
): Promise<GameRecord | null> {
  const scores = game.analysis;
  if (!scores?.length) return null;
  const chess = new Chess();
  try { chess.loadPgn(game.pgn); } catch { return null; }
  const history = chess.history({ verbose: true });
  if (!history.length || scores.length < history.length) return null;
  const fens = [history[0].before, ...history.map((m) => m.after)];
  const cps = [START_CP, ...history.map((_, i) => scoreToCp(scores[i].eval ?? null, scores[i].mate ?? null))];
  const mates = [null, ...history.map((_, i) => scores[i].mate ?? null)] as Array<number | null>;
  const record: GameRecord = {
    t: Date.now(), result, peak: 0, m: [],
    s: statsForGame(game, 'lichess', color, result, cps, history.map((m, i) => phaseOf(m.after, i + 1)), history[0].color),
  };
  let peak = 0;
  for (let i = 0; i < history.length; i++) {
    const m = history[i];
    if (m.color !== color) continue;
    const before = color === 'w' ? cps[i] : -cps[i];
    peak = Math.max(peak, winPercentOf(before));
    if (moveLoss(cps[i], cps[i + 1], color) < 10) continue;
    const bestUci = await bestMove(fens[i]);
    if (bestUci === m.from + m.to + (m.promotion ?? '')) continue; // Lichess' scores disagree with a fresh look: not a mistake
    const replyUci = new Chess(fens[i + 1]).isGameOver() ? null : await bestMove(fens[i + 1]);
    record.m.push(momentOf({
      ply: i + 1, fen: fens[i], fenAfter: fens[i + 1],
      prevFen: i >= 1 ? fens[i - 1] : undefined,
      prevUci: i >= 1 ? history[i - 1].from + history[i - 1].to + (history[i - 1].promotion ?? '') : undefined,
      uci: m.from + m.to + (m.promotion ?? ''), bestUci, replyUci,
      cpBefore: cps[i], cpAfter: cps[i + 1], mateBefore: mates[i], mateAfter: mates[i + 1],
      color, phase: phaseOf(m.after, i + 1),
      afterBlunder: i >= 1 && moveLoss(cps[i - 1], cps[i], history[i - 1].color) >= 20,
    }));
  }
  record.peak = Math.round(peak);
  return record;
}
