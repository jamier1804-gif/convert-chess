#!/usr/bin/env npx tsx
/**
 * scripts/_dumpfacts.ts — inspect the REAL buildFactsDocument output for a
 * (fen, move) pair, filtered to win-related lines with their section headers.
 * Built to answer "where does this claim actually live, and how is it framed?"
 * — the check that proved the motif mis-scope is GRADER-only (the live facts
 * correctly file opponent refutations under "## 5 … OPPONENT'S REFUTATION").
 *
 *   npx tsx scripts/_dumpfacts.ts '<fen>' '<moveSan>'
 */
process.env.STOCKFISH_POOL_SIZE ??= '1';
import { Engine } from './_engine.ts';
import { buildMoment } from './_moment.ts';
import { buildFactsDocument } from '../src/lib/chess/factsDocument.ts';
async function main() {
  const eng = new Engine();
  const fen = process.argv[2];
  const move = process.argv[3];
  const built = await buildMoment(eng, fen, move, 'user', 18);
  const facts = buildFactsDocument(built!.moment);
  const lines = facts.split('\n');
  let sec = '';
  for (const l of lines) {
    if (/^## /.test(l)) { sec = l.trim(); }
    if (/MOTIF|fork|FORK|TRAPPED|HANGING|double attack|WIN/i.test(l)) console.log(`[${sec}]\n   ${l.trim()}`);
  }
  eng.quit();
}
main().then(()=>process.exit(0));
