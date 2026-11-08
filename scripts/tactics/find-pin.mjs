import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';
import { pin } from '../../src/lib/tactics/detect.ts';
const lines = createInterface({ input: spawn('zstd', ['-dc', 'lichess_db_puzzle.csv.zst']).stdout });
let first = true, hits = 0;
for await (const line of lines) {
  if (first) { first = false; continue; }
  const [id, fen, moves, rating, dev, pop, plays, themes] = line.split(',');
  if (!themes.includes('pin') || !themes.includes('short') || Number(rating) < 700 || Number(rating) > 1500 || Number(pop) < 95 || Number(plays) < 800) continue;
  const uci = moves.split(' ');
  if (uci.length !== 4) continue;
  const g = new Chess(fen);
  try { g.move({ from: uci[0].slice(0,2), to: uci[0].slice(2,4), promotion: uci[0][4] }); } catch { continue; }
  const pre = new Chess(g.fen());
  const note = pin(false)(pre, uci);
  if (!note) continue;
  const m = pre.move({ from: uci[1].slice(0,2), to: uci[1].slice(2,4), promotion: uci[1][4] });
  if (m.captured || m.san.includes('+')) continue;
  pre.move({ from: uci[2].slice(0,2), to: uci[2].slice(2,4), promotion: uci[2][4] });
  const last = pre.move({ from: uci[3].slice(0,2), to: uci[3].slice(2,4), promotion: uci[3][4] });
  if (!last.captured) continue;
  console.log(id, rating, g.fen(), m.san, note); if (++hits >= 25) break;
}
process.exit(0);
