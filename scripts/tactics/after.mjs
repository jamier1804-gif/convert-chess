// node scripts/tactics/after.mjs "<fen>" San San ...  - plays the moves, then prints the engine's view of the result
import { Chess } from 'chess.js';
import { openEngine } from './engine.mjs';
const [fen, ...sans] = process.argv.slice(2);
const g = new Chess(fen);
for (const s of sans) g.move(s);
console.log(g.fen());
const e = openEngine();
const scores = await e.scoreMoves(g.fen(), 16);
const by = Object.fromEntries(g.moves({ verbose: true }).map((m) => [m.from + m.to + (m.promotion ?? ''), m.san]));
for (const [u, s] of Object.entries(scores).sort((a, b) => b[1] - a[1]).slice(0, 5)) console.log(String(s).padStart(7), by[u]);
e.close();
