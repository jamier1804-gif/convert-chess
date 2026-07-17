#!/usr/bin/env npx tsx
/**
 * scripts/candidate-tree.ts — driver for the engine-verified candidate tree.
 * The logic lives in src/lib/chess/candidateTree.ts (shared with production, no
 * drift); this just wires the tsx-script Stockfish into it and prints the tree +
 * the rendered facts section for a few positions.
 *
 *   npx tsx scripts/candidate-tree.ts
 */
process.env.STOCKFISH_POOL_SIZE ??= '1';
import { Engine } from './_engine.ts';
import { buildCandidateTree, renderCandidateTreeFacts, type Analyse } from '../src/lib/chess/candidateTree.ts';

async function review(analyse: Analyse, label: string, fen: string, played: string) {
  console.log(`\n${'='.repeat(80)}\n${label}\n${'='.repeat(80)}`);
  const tree = await buildCandidateTree(fen, played, analyse, { depth: 15 });
  if (!tree) { console.log('(failed to build)'); return; }
  console.log(renderCandidateTreeFacts(tree));
}

async function main() {
  const eng = new Engine();
  const analyse: Analyse = (fen, depth) => eng.analyse(fen, depth);
  await review(analyse, 'POSITION 1 — after 10.O-O (Black to move) — played Nf6??',
    'r3kbnr/pp1qpppp/6n1/1NpB4/8/8/PPPPQPPP/R1B2RK1 b kq - 6 10', 'Nf6');
  await review(analyse, 'POSITION 2 — after 13.Rd1 (Black to move) — played d3??',
    'r3kb1r/pp1q1ppp/4pnn1/1N6/3p4/5B2/PPP1QPPP/R1BR2K1 b kq - 1 13', 'd3');
  eng.quit();
}
main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
