// node scripts/tactics/scan-line.mjs "e4 e5 Nf3 ..." [depth] - for each position along a line: the mover's best score and the moves that lose 150+ (the mistakes a lesson could let the learner try)
import { Chess } from 'chess.js';
import { openEngine } from './engine.mjs';
const [line, depth = '14'] = process.argv.slice(2);
const g = new Chess();
const e = openEngine();
for (const san of ['', ...line.split(/\s+/)]) {
  if (san) g.move(san);
  const by = Object.fromEntries(g.moves({ verbose: true }).map((m) => [m.from + m.to + (m.promotion ?? ''), m.san]));
  const scores = await e.scoreMoves(g.fen(), Number(depth));
  const best = Math.max(...Object.values(scores));
  const bad = Object.entries(scores).filter(([, s]) => best - s >= 150 && best - s <= 700).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([u, s]) => `${by[u]}(${s})`);
  console.log(`${(g.history().length ? g.history().slice(-1)[0] : 'start').padEnd(7)} next ${g.turn()} best ${best} | ${bad.join(' ')}`);
}
e.close();
