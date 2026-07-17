#!/usr/bin/env npx tsx
/**
 * scripts/_audit-puzzles.ts — does the claimSquare HEURISTIC generalise?
 *
 * The heuristic ("user's 1st move is a capture ⇒ win there; else the 2nd solver
 * capture at moves[3]") was derived from 6 puzzles. It's a STATIC rule about where
 * material lands — the exact kind of thing this project keeps watching break on
 * unseen cases. The detector is the oracle-UNCLEAR rate: a wrong claim square shows
 * up as the oracle failing to confirm a win. Baseline from the first hand-labelled
 * batch was 1/6 (~17%). If it climbs here, the heuristic is mislabelling squares and
 * losing real cases to a parsing bug — catch it BEFORE mining the pool to size.
 *
 * Splits unclears into: moverOnSquare (known-acceptable conservatism — the user's
 * own piece sits on the capture square) vs OTHER (genuine heuristic miss to inspect).
 *
 *   npx tsx scripts/_audit-puzzles.ts [N=40]
 */
process.env.STOCKFISH_POOL_SIZE ??= '1';
import { readFileSync } from 'fs';
import { Chess } from 'chess.js';
import { Engine } from './_engine.ts';
import { oracle } from './_oracle.ts';

async function main() {
  const N = parseInt(process.argv[2] ?? '40', 10);
  const puzzles = readFileSync('eval/puzzle-candidates.jsonl', 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l)).slice(0, N);
  const engine = new Engine();
  const tally = { won: 0, safe: 0, unclear: 0 };
  const unclearMoverOnSq: string[] = [];
  const unclearOther: string[] = [];
  let n = 0;
  for (const p of puzzles) {
    const b = new Chess(p.fen);
    const setup = b.move({ from: p.moves[0].slice(0, 2), to: p.moves[0].slice(2, 4), promotion: p.moves[0][4] } as any);
    const userMv: string | undefined = p.moves[1];
    if (!setup || !userMv) continue;
    const userTo = userMv.slice(2, 4);
    const isCap = !!b.get(userTo as any);
    const claimSquare = isCap ? userTo : (p.moves[3] ?? p.moves[p.moves.length - 1]).slice(2, 4);
    const um = b.move({ from: userMv.slice(0, 2), to: userTo, promotion: userMv[4] } as any);
    if (!um) continue;
    const o = await oracle(engine, b.fen(), claimSquare);
    tally[o.verdict]++; n++;
    if (o.verdict === 'unclear') {
      const tag = `${p.id} ${p.themes.filter((t: string) => ['fork', 'hangingPiece', 'skewer', 'winningExchange', 'trappedPiece'].includes(t)).join('/')} sq=${claimSquare} ${o.note}`;
      (o.moverOnSquare ? unclearMoverOnSq : unclearOther).push(tag);
    }
  }
  engine.quit();
  const pct = (x: number) => (100 * x / n).toFixed(0) + '%';
  console.log(`\n── claimSquare heuristic audit over ${n} puzzles ──`);
  console.log(`won ${tally.won} (${pct(tally.won)})  safe ${tally.safe} (${pct(tally.safe)})  unclear ${tally.unclear} (${pct(tally.unclear)})`);
  console.log(`baseline unclear ~17% (1/6). ${tally.unclear / n > 0.25 ? '⚠ ABOVE baseline — heuristic may be mislabelling squares' : 'in line with baseline'}`);
  console.log(`\nunclear — moverOnSquare (acceptable conservatism: user already captured there): ${unclearMoverOnSq.length}`);
  for (const u of unclearMoverOnSq) console.log('   ' + u);
  console.log(`\nunclear — OTHER (inspect: possible heuristic miss / genuine ambiguity): ${unclearOther.length}`);
  for (const u of unclearOther) console.log('   ' + u);
}
main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
