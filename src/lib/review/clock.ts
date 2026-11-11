// Where a player's clock goes: from the clock times a game records after every move, the moves they spent longest on.
// For a player who runs short on time this is the thing to see: not advice, the moments in their own games that ate it.
import { Chess } from 'chess.js';
import { clocksOf, pgnHeader } from './skills';
import type { RawGame } from './types';

export interface LongThink {
  game: string;
  /** The position they were thinking about, and the move they chose. */
  fen: string;
  san: string;
  uci: string;
  ply: number;
  /** Seconds spent on the move. */
  seconds: number;
  /** Their clock after the move, in seconds, and the game's starting time. */
  left: number;
  base: number;
}

/** Starting time and increment from a TimeControl header ("180+2"), or null for daily and untimed games. */
function timeControl(pgn: string): { base: number; inc: number } | null {
  const m = /^(\d+)(?:\+(\d+))?$/.exec(pgnHeader(pgn, 'TimeControl') ?? '');
  return m && Number(m[1]) > 0 ? { base: Number(m[1]), inc: Number(m[2] ?? 0) } : null;
}

/** Every move the player made with the time it took, for one game. Empty when the game has no clock times. */
export function thinksIn(game: RawGame, me: string): LongThink[] {
  const tc = timeControl(game.pgn);
  if (!tc) return [];
  const color = game.black === me ? 'b' : 'w';
  const chess = new Chess();
  try { chess.loadPgn(game.pgn); } catch { return []; }
  const history = chess.history({ verbose: true });
  const clocks = clocksOf(game.pgn, history.length);
  if (!clocks) return [];
  const out: LongThink[] = [];
  // Clock after each of this player's moves: the time a move took is the clock before it (their previous reading, or
  // the starting time) plus the increment, less the clock after it.
  let before = tc.base;
  history.forEach((move, i) => {
    if (move.color !== color) return;
    const seconds = Math.max(0, before + tc.inc - clocks[i]);
    out.push({ game: game.id, fen: move.before, san: move.san, uci: move.from + move.to + (move.promotion ?? ''), ply: i + 1, seconds, left: clocks[i], base: tc.base });
    before = clocks[i];
  });
  return out;
}

/** The `n` moves, across the games, the player spent longest on: one per game, so one long game does not fill the list. */
export function longestThinks(games: RawGame[], me: string, n = 3): LongThink[] {
  const best: LongThink[] = [];
  for (const g of games) {
    const top = thinksIn(g, me).sort((a, b) => b.seconds - a.seconds)[0];
    if (top && top.seconds >= 10) best.push(top);
  }
  return best.sort((a, b) => b.seconds - a.seconds).slice(0, n);
}

/** Seconds as "1:40" or "45s". */
export const clockWords = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : `${Math.round(s)}s`);
