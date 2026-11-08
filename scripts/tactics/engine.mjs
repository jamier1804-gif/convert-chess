/**
 * A small Stockfish wrapper for checking lessons: every legal move in a position,
 * scored from the side to move's point of view (centipawns; mate = ±(100000 - n)).
 * Needs the `stockfish` binary on the PATH (brew install stockfish).
 */
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';

const MATE = 100000;

export function openEngine() {
  const proc = spawn('stockfish');
  const lines = createInterface({ input: proc.stdout });
  let waiting = null;
  lines.on('line', (line) => waiting?.(line));
  const send = (cmd) => proc.stdin.write(cmd + '\n');
  const until = (done, onLine) => new Promise((resolve) => {
    waiting = (line) => { onLine?.(line); if (done(line)) { waiting = null; resolve(); } };
  });
  send('uci');
  const ready = until((l) => l === 'uciok').then(() => { send('setoption name Threads value 1'); send('setoption name Hash value 128'); });

  /** Score every legal move: { uci: cp } from the mover's side. */
  async function scoreMoves(fen, depth = 16) {
    await ready;
    const count = new Chess(fen).moves().length;
    send('ucinewgame');
    send(`setoption name MultiPV value ${Math.max(1, count)}`);
    send(`position fen ${fen}`);
    const scores = {};
    const done = until((l) => l.startsWith('bestmove'), (l) => {
      if (!l.startsWith('info') || !l.includes(' multipv ') || !l.includes(' pv ')) return;
      const depthAt = Number(/ depth (\d+)/.exec(l)?.[1]);
      if (depthAt !== depth) return;
      const cp = /score cp (-?\d+)/.exec(l);
      const mate = /score mate (-?\d+)/.exec(l);
      const uci = / pv (\S+)/.exec(l)?.[1];
      if (!uci) return;
      scores[uci] = cp ? Number(cp[1]) : (Number(mate[1]) > 0 ? MATE - Number(mate[1]) : -MATE - Number(mate[1]));
    });
    send(`go depth ${depth}`);
    await done;
    return scores;
  }
  return { scoreMoves, close: () => { send('quit'); proc.kill(); } };
}

export const toUci = (m) => m.from + m.to + (m.promotion ?? '');
