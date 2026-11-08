// node scripts/tactics/puzzle.mjs <pool> <id> ...  - the position the learner sees (after the setup move) and the engine's top moves
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { openEngine } from './engine.mjs';
const [pool, ...ids] = process.argv.slice(2);
const puzzles = JSON.parse(readFileSync(`static/pools/tactics/${pool}.json`, 'utf8')).puzzles;
const e = openEngine();
for (const id of ids) {
  const p = puzzles.find((x) => x.id === id);
  const g = new Chess(p.fen);
  const setup = g.move({ from: p.moves[0].slice(0, 2), to: p.moves[0].slice(2, 4), promotion: p.moves[0][4] });
  console.log(`\n${id} ${p.rating} setup ${setup.san}\n${g.fen()}\nsolution ${p.moves.slice(1).join(' ')}`);
  const scores = await e.scoreMoves(g.fen(), 16);
  const by = Object.fromEntries(g.moves({ verbose: true }).map((m) => [m.from + m.to + (m.promotion ?? ''), m.san]));
  console.log(Object.entries(scores).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([u, s]) => `${by[u]} ${s}`).join(' | '));
}
e.close();
