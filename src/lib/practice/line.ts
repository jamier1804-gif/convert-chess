import { Chess } from 'chess.js';
import type { Side } from './tablebase';
import type { ComputerReply } from './turn';

/**
 * Checks a turn request against the line the server has stored for that
 * position. The browser may only add one move of its own to the stored line;
 * every opponent move in it must be one the server played.
 *
 *   ok:       the request is the stored line, or the stored line plus one
 *             learner move
 *   resend:   the request is the stored line minus the server's last reply
 *             (the reply was lost in transit): send that reply again
 *   mismatch: anything else
 */
export type LineCheck =
  | { status: 'ok' }
  | { status: 'resend'; reply: ComputerReply; userMoves: number }
  | { status: 'mismatch' };

const sameStart = (moves: readonly string[], line: readonly string[]) => moves.every((move, i) => line[i] === move);

function play(fen: string, moves: readonly string[]): Chess | null {
  const game = new Chess(fen);
  for (const uci of moves) {
    try {
      game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    } catch {
      return null;
    }
  }
  return game;
}

export function checkLine(fen: string, sideToPlay: Side, line: readonly string[], moves: readonly string[]): LineCheck {
  const learner = sideToPlay === 'white' ? 'w' : 'b';
  if (moves.length === line.length && sameStart(moves, line)) return { status: 'ok' };
  if (moves.length === line.length + 1 && sameStart(line, moves)) {
    // The added move has to be the learner's own.
    return play(fen, line)?.turn() === learner ? { status: 'ok' } : { status: 'mismatch' };
  }
  if (moves.length === line.length - 1 && sameStart(moves, line)) {
    const before = play(fen, moves);
    if (!before || before.turn() === learner) return { status: 'mismatch' };
    const uci = line.at(-1)!;
    const move = before.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    const userMoves = before.history({ verbose: true }).filter((m) => m.color === learner).length;
    return { status: 'resend', reply: { uci, san: move.san, givesCheck: before.inCheck() }, userMoves };
  }
  return { status: 'mismatch' };
}

/** The position after a line, for resuming it on the board. */
export function fenAfter(fen: string, line: readonly string[]): string | null {
  return play(fen, line)?.fen() ?? null;
}
