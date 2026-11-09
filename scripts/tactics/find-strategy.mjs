// Finds real positions for taught Strategy lessons: a structural feature the detector confirms,
// and a puzzle solution that exploits it (captures the weak pawn, or pushes the passed one).
// node scripts/tactics/find-strategy.mjs  - prints candidates per kind
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';
import * as S from '../../src/lib/strategy/detect.ts';

const WANT = 30;
const found = { isolated: [], backward: [], doubled: [], passed: [] };
const lines = createInterface({ input: spawn('zstd', ['-dc', 'lichess_db_puzzle.csv.zst']).stdout });
let first = true;
const mv = (g, u) => g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
for await (const line of lines) {
  if (first) { first = false; continue; }
  const [id, fen, moves, rating, dev, pop, plays, themes] = line.split(',');
  if (Number(rating) > 1450 || Number(pop) < 90 || Number(plays) < 500) continue;
  if (!/advantage|crushing|endgame|middlegame/.test(themes) || /mate|fork|pin|skewer|discovered|sacrifice|hangingPiece|trappedPiece|attraction|deflection|zugzwang|promotion|quietMove/.test(themes)) continue;
  const uci = moves.split(' ');
  if (uci.length < 4 || uci.length > 8) continue;
  let g;
  try { g = new Chess(fen); mv(g, uci[0]); } catch { continue; }
  const us = g.turn(), them = us === 'w' ? 'b' : 'w';
  const squares = (list) => list.map((p) => p.square);
  const learnerCaptures = [];
  try {
    const h = new Chess(g.fen());
    for (let i = 1; i < uci.length; i++) { const m = mv(h, uci[i]); if (i % 2 === 1 && m.captured) learnerCaptures.push(m.to); }
  } catch { continue; }
  const kinds = [['isolated', S.isolatedPawns(g, them)], ['backward', S.backwardPawns(g, them)], ['doubled', S.doubledPawns(g, them)]];
  for (const [kind, pawns] of kinds) {
    if (found[kind].length >= WANT) continue;
    const hit = squares(pawns).find((s) => learnerCaptures.includes(s));
    if (hit && pawns.length <= 2) found[kind].push({ id, rating, fen: g.fen(), us, hit, line: uci.slice(1).join(' ') });
  }
  if (found.passed.length < WANT) {
    const passers = squares(S.passedPawns(g, us));
    const first = uci[1].slice(0, 2);
    const pieces = g.board().flat().filter(Boolean).length;
    if (pieces <= 12 && passers.includes(first) && g.get(first)?.type === 'p' && !/x/.test(g.moves({ verbose: true }).find((m) => m.from + m.to === uci[1].slice(0, 4))?.san ?? '')) found.passed.push({ id, rating, fen: g.fen(), us, hit: first, line: uci.slice(1).join(' ') });
  }
  if (Object.values(found).every((f) => f.length >= WANT)) break;
}
for (const [kind, list] of Object.entries(found)) {
  console.log(`\n## ${kind}`);
  for (const c of list.sort((a, b) => a.rating - b.rating)) console.log(`${c.id} ${c.rating} ${c.us} [${c.hit}] ${c.fen}\n   ${c.line}`);
}
process.exit(0);
