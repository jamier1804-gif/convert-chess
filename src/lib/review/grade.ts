// Turning engine scores into the numbers a report card shows. Pure, so it can
// be tested without an engine.
import type { MoveClass, Phase, ReviewedMove } from './types';

const MATE_CP = 10000;

/** White-POV centipawns, with a forced mate mapped to a huge, distance-ordered score. */
export function scoreToCp(cp: number | null, mate: number | null): number {
  if (mate !== null && mate !== 0) return Math.sign(mate) * (MATE_CP - Math.min(Math.abs(mate), 100));
  if (mate === 0) return 0;
  return Math.max(-MATE_CP, Math.min(MATE_CP, cp ?? 0));
}

/** Chance of winning, 0–100, for the side the score favours (Lichess' curve). */
export function winPercent(cp: number): number {
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

/** A change in winning chance this big, in either direction, is looked at again more deeply. */
export const SWING = 10;

/**
 * The second pass of node-limited grading: re-search, deeper, the positions around every big swing in
 * `cps` (White-positive, one per position), twice, since a deeper score can open a new swing. A quick
 * search often sees a blunder a move late and would pin it on the wrong move; this puts it back.
 * `deep(i)` searches position i and writes its score into `cps[i]`. Positions in `skip` (mates, draws)
 * are never searched. The review and the peer baseline (scripts/review) both grade through this.
 */
export async function refineSwings(cps: number[], skip: boolean[], deep: (i: number) => Promise<void>): Promise<void> {
  const done = new Set<number>();
  for (let round = 0; round < 2; round++) {
    const todo = new Set<number>();
    for (let i = 1; i < cps.length; i++) {
      if (Math.abs(winPercent(cps[i]) - winPercent(cps[i - 1])) < SWING) continue;
      for (const j of [i - 2, i - 1, i]) if (j >= 0 && !skip[j] && !done.has(j)) todo.add(j);
    }
    for (const j of todo) { await deep(j); done.add(j); }
    if (!todo.size) return;
  }
}

/** How many win-percentage points the mover lost, never negative. */
export function moveLoss(cpBefore: number, cpAfter: number, color: 'w' | 'b'): number {
  const sign = color === 'w' ? 1 : -1;
  return Math.max(0, winPercent(sign * cpBefore) - winPercent(sign * cpAfter));
}

export function classify(loss: number, playedBest: boolean): MoveClass {
  if (playedBest || loss < 0.5) return 'best';
  if (loss < 2) return 'excellent';
  if (loss < 5) return 'good';
  if (loss < 10) return 'inaccuracy';
  if (loss < 20) return 'mistake';
  return 'blunder';
}

/** Lichess' per-move accuracy from win-percentage lost. */
export function moveAccuracy(loss: number): number {
  return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
}

export function accuracy(moves: ReviewedMove[], color: 'w' | 'b'): number | null {
  const mine = moves.filter((m) => m.color === color);
  if (!mine.length) return null;
  return mine.reduce((sum, m) => sum + moveAccuracy(m.loss), 0) / mine.length;
}

export function emptyCounts(): Record<MoveClass, number> {
  return { brilliant: 0, best: 0, excellent: 0, good: 0, book: 0, inaccuracy: 0, mistake: 0, blunder: 0, missedwin: 0 };
}

export function counts(moves: ReviewedMove[], color: 'w' | 'b'): Record<MoveClass, number> {
  const out = emptyCounts();
  for (const m of moves) if (m.color === color) out[m.cls]++;
  return out;
}

/** Rough performance rating from accuracy, shown as a talking point, not a promise. */
export function accuracyLabel(acc: number | null): string {
  if (acc === null) return '—';
  if (acc >= 95) return 'Near perfect';
  if (acc >= 85) return 'Strong';
  if (acc >= 70) return 'Solid';
  if (acc >= 55) return 'Shaky';
  return 'Rough';
}

/** The player's costliest moves, worst first. */
export function keyMoments(moves: ReviewedMove[], color: 'w' | 'b', limit = 3): ReviewedMove[] {
  return moves
    .filter((m) => m.color === color && (m.cls === 'blunder' || m.cls === 'mistake'))
    .sort((a, b) => b.loss - a.loss)
    .slice(0, limit)
    .sort((a, b) => a.ply - b.ply);
}

export function evalLabel(cp: number, mate: number | null): string {
  if (mate !== null) return `${mate < 0 ? '-' : ''}M${Math.abs(mate)}`;
  const v = Math.round(cp / 10) / 10;
  // A tiny minus rounds to "0.0", not "-0.0".
  return v === 0 ? '0.0' : `${v > 0 ? '+' : ''}${v.toFixed(1)}`;
}

/**
 * Which stage of the game a position belongs to: the first ten moves are the
 * opening; once six or fewer knights, bishops, rooks and queens remain it is
 * an endgame; anything between is the middlegame.
 */
export function phaseOf(fen: string, ply: number): Phase {
  const board = fen.split(' ')[0];
  const pieces = (board.match(/[nbrqNBRQ]/g) ?? []).length;
  if (pieces <= 6) return 'endgame';
  return ply <= 20 ? 'opening' : 'middlegame';
}

const PIECE_VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

/** White's material minus Black's, in pawns. */
export function materialBalance(fen: string): number {
  let total = 0;
  for (const ch of fen.split(' ')[0]) {
    const v = PIECE_VALUE[ch.toLowerCase()];
    if (v) total += ch === ch.toLowerCase() ? -v : v;
  }
  return total;
}

export interface RefineInput {
  base: MoveClass;
  color: 'w' | 'b';
  cpBefore: number;
  cpAfter: number;
  ply: number;
  /** Plies still inside known theory; when unknown, the first six plies count. */
  bookPlies?: number;
  /** The mover gave up material that was not won back over the next two plies. */
  sacrifice: boolean;
}

/**
 * Chess.com-style labels that depend on more than the size of the loss: Book
 * for theory, Missed Win for letting a won game go, Brilliant for a sound sacrifice.
 */
export function refineClass(i: RefineInput): MoveClass {
  const sign = i.color === 'w' ? 1 : -1;
  const before = winPercent(sign * i.cpBefore);
  const after = winPercent(sign * i.cpAfter);
  const solid = i.base === 'best' || i.base === 'excellent' || i.base === 'good';
  if (solid && i.ply <= (i.bookPlies ?? 6)) return 'book';
  if (before >= 85 && after < 70 && after >= 40 && (i.base === 'mistake' || i.base === 'blunder')) return 'missedwin';
  if (i.sacrifice && (i.base === 'best' || i.base === 'excellent') && before < 92 && after >= 45) return 'brilliant';
  return i.base;
}

/**
 * True when the mover is down at least two pawns' worth of material three plies
 * later (after the reply and their own next move) compared with before the move:
 * a sacrifice, not an exchange. Pawn moves and promotions never count.
 */
export function isSacrifice(fens: string[], i: number, color: 'w' | 'b', movedPiece: string, promotion: boolean): boolean {
  if (movedPiece === 'p' || promotion) return false;
  const sign = color === 'w' ? 1 : -1;
  const later = fens[Math.min(i + 3, fens.length - 1)];
  return sign * (materialBalance(later) - materialBalance(fens[i])) <= -2;
}
