// node scripts/tactics/probe.mjs "<fen>" [depth]  - prints every move's score for the side to move
import { Chess } from 'chess.js';
import { openEngine } from './engine.mjs';
const [fen, depth = '16'] = process.argv.slice(2);
const e = openEngine();
const scores = await e.scoreMoves(fen, Number(depth));
const g = new Chess(fen);
const byUci = Object.fromEntries(g.moves({ verbose: true }).map((m) => [m.from + m.to + (m.promotion ?? ''), m.san]));
for (const [u, s] of Object.entries(scores).sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(String(s).padStart(7), byUci[u], u);
e.close();
