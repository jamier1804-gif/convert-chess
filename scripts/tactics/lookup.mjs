// node scripts/tactics/lookup.mjs <id> ... - any Lichess puzzle by id: the position the learner sees, the solution in SAN, the engine's top moves
import { execSync } from 'node:child_process';
import { Chess } from 'chess.js';
import { openEngine } from './engine.mjs';
const ids = process.argv.slice(2);
const rows = execSync(`zstd -dc lichess_db_puzzle.csv.zst | grep -E "^(${ids.join('|')}),"`, { maxBuffer: 1 << 28 }).toString().trim().split('\n');
const e = openEngine();
for (const row of rows) {
  const [id, fen, moves, rating] = row.split(',');
  const uci = moves.split(' ');
  const g = new Chess(fen);
  const mv = (u) => g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san;
  const setup = mv(uci[0]);
  const start = g.fen();
  const line = uci.slice(1).map(mv).join(' ');
  const h = new Chess(start);
  const scores = await e.scoreMoves(start, 16);
  const by = Object.fromEntries(h.moves({ verbose: true }).map((m) => [m.from + m.to + (m.promotion ?? ''), m.san]));
  console.log(`\n${id} ${rating} [${setup}] ${start}\n  solution ${line}\n  ${Object.entries(scores).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([u, s]) => `${by[u]} ${s}`).join(' | ')}`);
}
e.close();
