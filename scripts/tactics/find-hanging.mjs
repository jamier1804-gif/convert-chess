// Finds teaching positions for the Hanging pieces course: a free capture, and (optionally) a tempting capture of a
// defended piece that the engine says is a mistake. USAGE: node scripts/tactics/find-hanging.mjs <pool> [depth]
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { openEngine, toUci } from './engine.mjs';

const [pool, depthArg = '14'] = process.argv.slice(2);
const depth = Number(depthArg);
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const { puzzles } = JSON.parse(readFileSync(`static/pools/tactics/${pool}.json`, 'utf8'));
const engine = openEngine();
for (const p of puzzles) {
  const game = new Chess(p.fen);
  const setup = p.moves[0];
  game.move({ from: setup.slice(0, 2), to: setup.slice(2, 4), promotion: setup[4] });
  const fen = game.fen();
  const pieces = fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
  const scores = await engine.scoreMoves(fen, depth);
  const best = Math.max(...Object.values(scores));
  const ours = p.moves[1];
  const tempting = game.moves({ verbose: true })
    .filter((m) => m.captured && m.captured !== 'k' && game.attackers(m.to, game.turn() === 'w' ? 'b' : 'w').length && VALUE[m.piece] > VALUE[m.captured])
    .map((m) => ({ san: m.san, loses: best - scores[toUci(m)] }))
    .filter((m) => m.loses >= 150);
  console.log(`${p.rating} pieces=${pieces} ${game.turn()} ${fen}\n   best ${p.moves[1]} (${scores[ours]}cp)  ${p.note.slice(0, 70)}\n   tempting-but-bad: ${tempting.map((t) => `${t.san} (-${t.loses})`).join(', ') || '-'}`);
}
engine.quit?.();
process.exit(0);
