// Small pieces of the analysis board: an engine line as moves a person reads, the score as Chess.com
// writes it, and how long each move of a game took from its clock times.
import { Chess } from 'chess.js';
import { pgnHeader } from './skills';

export interface LineMove { uci: string; san: string; fen: string; color: 'w' | 'b'; ply: number }

/** UCI moves from a position, as SAN with the position after each; stops at the first move that is not legal. */
export function lineMoves(fen: string, ucis: string[], max = 12): LineMove[] {
  const chess = new Chess(fen);
  const startPly = (Number(fen.split(' ')[5]) - 1) * 2 + (fen.split(' ')[1] === 'b' ? 1 : 0);
  const out: LineMove[] = [];
  for (const uci of ucis.slice(0, max)) {
    try {
      const color = chess.turn();
      const m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      out.push({ uci, san: m.san, fen: chess.fen(), color, ply: startPly + out.length + 1 });
    } catch { break; }
  }
  return out;
}

/** "7." before a White move, "7..." before a Black move that opens a line. */
export const moveNumber = (m: { ply: number; color: 'w' | 'b' }, first: boolean) =>
  m.color === 'w' ? `${Math.ceil(m.ply / 2)}.` : first ? `${Math.ceil(m.ply / 2)}...` : '';

/** White's score to two decimals ("+4.07", "-0.35", "0.00"), or a mate ("M3", "-M2"). */
export function scoreWords(cp: number | null, mate: number | null): string {
  if (mate !== null && mate !== 0) return `${mate < 0 ? '-' : ''}M${Math.abs(mate)}`;
  const v = Math.round(cp ?? 0) / 100;
  return v === 0 ? '0.00' : `${v > 0 ? '+' : ''}${v.toFixed(2)}`;
}

/** Seconds each move of the game took, from the clock after every ply and the time control; null without clocks. */
export function moveTimes(pgn: string, clocks: number[] | null): number[] | null {
  if (!clocks) return null;
  const m = /^(\d+)(?:\+(\d+))?$/.exec(pgnHeader(pgn, 'TimeControl') ?? '');
  if (!m) return null;
  const base = Number(m[1]), inc = Number(m[2] ?? 0);
  const last: [number, number] = [base, base];
  return clocks.map((c, i) => {
    const side = i % 2;
    const spent = Math.max(0, last[side] + inc - c);
    last[side] = c;
    return Math.round(spent * 10) / 10;
  });
}
