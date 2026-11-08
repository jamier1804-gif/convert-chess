import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';
import { fork } from '../../src/lib/tactics/detect.ts';
const lines = createInterface({ input: spawn('zstd', ['-dc', 'lichess_db_puzzle.csv.zst']).stdout });
let first = true, hits = 0;
for await (const line of lines) {
  if (first) { first = false; continue; }
  const [id, fen, moves, rating, dev, pop, plays, themes] = line.split(',');
  if (!themes.includes('fork') || !themes.includes('short') || Number(rating) < 700 || Number(rating) > 1200 || Number(pop) < 95 || Number(plays) < 2000) continue;
  const uci = moves.split(' ');
  if (uci.length !== 4) continue;
  const g = new Chess(fen);
  try { g.move({ from: uci[0].slice(0,2), to: uci[0].slice(2,4), promotion: uci[0][4] }); } catch { continue; }
  const pre = new Chess(g.fen());
  const m = new Chess(g.fen()).move({ from: uci[1].slice(0,2), to: uci[1].slice(2,4), promotion: uci[1][4] });
  if (m.piece !== 'n' || m.san.includes('+') || m.captured) continue;
  if (!fork(['n'])(pre, uci)) continue;
  console.log(id, rating, g.fen(), uci.slice(1).join(' '), m.san); if (++hits >= 12) break;
}
process.exit(0);
