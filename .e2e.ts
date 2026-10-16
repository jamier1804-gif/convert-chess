import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { playTurn, type TablebaseLookup } from '/Users/999jammy/convert-chess-levels/src/lib/practice/turn';
import { outcomeForMoveMaker, tablebaseKey } from '/Users/999jammy/convert-chess-levels/src/lib/practice/tablebase';
const cache: Record<string, any> = JSON.parse(readFileSync('/Users/999jammy/convert-chess-levels/scripts/.practice-tbcache.json', 'utf8'));
let net = 0;
async function lookup(fen: string): Promise<TablebaseLookup> {
  const key = tablebaseKey(fen);
  if (cache[key]) return cache[key];
  await new Promise(r => setTimeout(r, 1100)); net++;
  const res = await fetch(`https://tablebase.lichess.ovh/standard?fen=${encodeURIComponent(fen)}`);
  if (!res.ok) throw new Error('tb ' + res.status);
  const d = await res.json(); cache[key] = d; return d;
}
async function run(fen: string, sideToPlay: 'white'|'black', goal: 'win'|'draw', learner: 'best'|'blunder') {
  const moves: string[] = [];
  let r = await playTurn({ position: { fen, sideToPlay, goal }, moves, lookup, lookaheadCandidates: goal === 'draw' ? 2 : 0 });
  const log: string[] = [];
  for (let i = 0; i < 90; i++) {
    if (r.status === 'continue' && r.reply) { moves.push(r.reply.uci); log.push(r.reply.san); }
    if (r.status === 'pass' || r.status === 'fail') break;
    const g = new Chess(fen); for (const m of moves) g.move({ from: m.slice(0,2), to: m.slice(2,4), promotion: m[4] });
    const tb = await lookup(g.fen());
    const keeping = tb.moves.filter((m: any) => { const o = outcomeForMoveMaker(m.category); return goal === 'win' ? o === 'win' : o !== 'loss'; });
    const losing = tb.moves.filter((m: any) => !keeping.includes(m));
    let pick;
    if (learner === 'blunder' && i === 1 && losing.length) pick = losing[0];
    else pick = goal === 'win' ? keeping.sort((a: any, b: any) => Math.abs(a.dtz) - Math.abs(b.dtz))[0] : keeping[Math.floor(Math.random()*keeping.length)];
    moves.push(pick.uci); log.push(pick.san);
    r = await playTurn({ position: { fen, sideToPlay, goal }, moves, lookup, lookaheadCandidates: goal === 'draw' ? 2 : 0 });
  }
  return { r, line: log.join(' ') };
}
const cases: Array<[string, 'white'|'black', 'win'|'draw']> = JSON.parse(readFileSync('/private/tmp/claude-501/-Users-999jammy-convert-chess/986c5cf7-deb5-46c8-ad78-fe96102702c0/scratchpad/picks.json','utf8')).map((p: any) => [p.fen, p.sideToPlay, p.expectedResult]);
const _old = [
  ['6K1/3k2P1/8/8/8/8/r4R2/8 w - - 0 1', 'white', 'win'],
  ['8/R7/6r1/8/8/8/2K2p2/5k2 w - - 0 1', 'black', 'win'],
  ['2K5/2P2k2/8/8/8/7r/8/1R6 b - - 0 1', 'white', 'win'],
  ['3k4/1R6/7r/1KP5/8/8/8/8 w - - 0 1', 'black', 'draw'],
  ['4k3/R7/1r6/4PK2/8/8/8/8 b - - 0 1', 'black', 'draw'],
];
for (const [fen, side, goal] of cases) {
  for (const learner of ['best', 'blunder'] as const) {
    const { r, line } = await run(fen, side, goal, learner);
    console.log(learner.padEnd(7), goal, fen, '\n   ->', JSON.stringify(r), '\n   ', line.slice(0, 300));
  }
}
console.log('network probes', net);
