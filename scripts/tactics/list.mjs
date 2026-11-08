// node scripts/tactics/list.mjs <pool> [maxRating] [count] - candidates for a taught scene: the position the learner sees, the solution in SAN, and the detector's note
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
const [pool, maxRating = '1300', count = '12'] = process.argv.slice(2);
const puzzles = JSON.parse(readFileSync(`static/pools/tactics/${pool}.json`, 'utf8')).puzzles.filter((p) => p.rating <= Number(maxRating));
for (const p of puzzles.slice(0, Number(count))) {
  const g = new Chess(p.fen);
  const mv = (u) => g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san;
  const setup = mv(p.moves[0]);
  const fen = g.fen();
  const line = p.moves.slice(1).map(mv).join(' ');
  console.log(`${p.id} ${p.rating} [${setup}] ${fen}\n    ${line} | ${p.note}`);
}
