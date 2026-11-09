// Real positions where the solution's first move relocates the side's single least mobile piece (knight, bishop, rook or queen).
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';
const lines = createInterface({ input: spawn('zstd', ['-dc', 'lichess_db_puzzle.csv.zst']).stdout });
let first = true, hits = 0;
for await (const line of lines) {
  if (first) { first = false; continue; }
  const [id, fen, moves, rating, dev, pop, plays, themes] = line.split(',');
  if (Number(rating) > 1400 || Number(pop) < 90 || Number(plays) < 600 || !themes.includes('quietMove')) continue;
  const uci = moves.split(' ');
  if (uci.length < 3 || uci.length > 6) continue;
  let g;
  try { g = new Chess(fen); g.move({ from: uci[0].slice(0, 2), to: uci[0].slice(2, 4), promotion: uci[0][4] }); } catch { continue; }
  const rows = g.board().flat().filter((p) => p && p.color === g.turn() && 'nbrq'.includes(p.type)).map((p) => [p.square, p.type, g.moves({ square: p.square }).length]).sort((a, b) => a[2] - b[2]);
  if (rows.length < 3 || rows[0][2] >= 4 || rows[1][2] - rows[0][2] < 2 || rows[0][1] === 'q') continue;
  if (rows[0][0] !== uci[1].slice(0, 2)) continue;
  const h = new Chess(g.fen());
  const m = h.move({ from: uci[1].slice(0, 2), to: uci[1].slice(2, 4), promotion: uci[1][4] });
  if (m.captured || m.san.includes('+')) continue;
  console.log(id, rating, g.turn(), rows.map((r) => r[1] + r[0] + ':' + r[2]).join(' '), g.fen(), '|', uci.slice(1).join(' '), m.san);
  if (++hits >= 14) break;
}
process.exit(0);
