// Real positions where the side to move has a bad bishop (detector) and the solution plays that bishop first.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';
import * as S from '../../src/lib/strategy/detect.ts';
const lines = createInterface({ input: spawn('zstd', ['-dc', 'lichess_db_puzzle.csv.zst']).stdout });
let first = true, hits = 0;
for await (const line of lines) {
  if (first) { first = false; continue; }
  const [id, fen, moves, rating, dev, pop, plays, themes] = line.split(',');
  if (Number(rating) > 1500 || Number(pop) < 85 || Number(plays) < 400) continue;
  if (/mate|fork|pin|skewer|discovered|sacrifice|hangingPiece|trappedPiece|attraction|deflection|zugzwang|promotion/.test(themes)) continue;
  const uci = moves.split(' ');
  if (uci.length < 3 || uci.length > 6) continue;
  let g;
  try { g = new Chess(fen); g.move({ from: uci[0].slice(0, 2), to: uci[0].slice(2, 4), promotion: uci[0][4] }); } catch { continue; }
  const bad = S.badBishops(g, g.turn()).map((b) => b.square);
  if (!bad.includes(uci[1].slice(0, 2))) continue;
  const h = new Chess(g.fen());
  const m = h.move({ from: uci[1].slice(0, 2), to: uci[1].slice(2, 4), promotion: uci[1][4] });
  console.log(id, rating, g.turn(), bad.join(','), g.fen(), '|', h.history().length ? m.san : '', uci.slice(1).join(' '));
  if (++hits >= 25) break;
}
process.exit(0);
