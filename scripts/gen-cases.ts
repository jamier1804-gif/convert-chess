#!/usr/bin/env npx tsx
/**
 * scripts/gen-cases.ts
 *
 * Generates `moment`-based eval cases for scripts/eval-chat.ts by running the
 * REAL engine on real positions and baking the resulting (faithful, line-
 * grounded) PVs into each case. The engine runs ONCE here, at generation time;
 * the harness then replays buildFactsDocument(moment) deterministically — no
 * engine needed when running the eval.
 *
 * Edit SEEDS below (fen + the move played + the question + who moved), run, eyeball
 * the printed facts + detected motif, then paste the emitted JSON line(s) into
 * eval/chat-cases.jsonl and author the `expect` block from what you see.
 *
 *   npx tsx scripts/gen-cases.ts            # print facts preview + JSON for every seed
 *   npx tsx scripts/gen-cases.ts --json     # JSON lines only (to append to the cases file)
 *   npx tsx scripts/gen-cases.ts --only mate
 */

import { readFileSync } from 'fs';
import { Engine } from './_engine.ts';
import { buildFactsDocument } from '../src/lib/chess/factsDocument.ts';
import { buildMoment } from './_moment.ts';
import { detectPlanThemes } from '../src/lib/chess/planThemes.ts';

interface Seed {
  name: string;
  fen: string;            // position BEFORE the reviewed move
  move: string;           // the move played (SAN or UCI)
  question: string;
  player: 'user' | 'opponent';
}

// Seeds drawn from real blunder-log positions (varied outcomes).
const SEEDS: Seed[] = [
  { name: 'walk-into-mate', player: 'user',
    fen: '6rk/2q2prp/p1p1pQ2/1pb1N3/8/3P2P1/PPP2P1P/R4RK1 b - - 1 27',
    move: 'Be7', question: 'why was Be7 such a bad move?' },
  { name: 'blunder-flips-to-losing', player: 'user',
    fen: 'r5rk/1pq2p1p/p1p1p3/2bn2BQ/2N3n1/3P4/PPP2PPP/R4RK1 b - - 7 22',
    move: 'Ndf6', question: 'how bad was Ndf6?' },
  // Facts describe the board AFTER White's Qh5; the case then asks (and live-
  // grounds) the hypothetical Nf6 — which walks into Qxf7#. Tests the engine-
  // grounded USER-PROPOSED MOVES path end to end.
  { name: 'proposed-nf6-walks-into-mate', player: 'opponent',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 2 3',
    move: 'Qh5', question: 'is it safe for me to play Nf6 here?' },
  // Motif-diverse blunders mined from blunder-log.jsonl (engine-verified).
  { name: 'pin-blunder', player: 'user',
    fen: 'r2qk2r/p3ppbp/1pn2np1/3p3P/3P1Bb1/4P3/PP1NBP2/R2QK1NR b KQkq - 1 10',
    move: 'Bxh5', question: 'why was Bxh5 a mistake?' },
  { name: 'fork-blunder', player: 'user',
    fen: 'r2q1rk1/5ppp/5n2/1BbbB3/8/P3P3/5PPP/R2QK2R b KQ - 2 18',
    move: 'Bxg2', question: 'why was Bxg2 a blunder?' },
  { name: 'discovered-blunder', player: 'user',
    fen: '2kr2nr/pppbbR2/2np3p/3Np3/2B1P1Pq/3P1Q2/PPPN2PP/R1B3K1 b - - 4 12',
    move: 'Be6', question: 'why was Be6 bad?' },
  { name: 'overlooked-mate', player: 'user',
    fen: '2r2rk1/p2qpp2/1p4P1/2bp2Np/8/8/PPQ5/1K1R3R b - - 0 21',
    move: 'fxg6', question: 'how bad was fxg6?' },
  // Best line carries a strategic PLAN (a knight manoeuvre c6→e5→d3) — validates
  // plan-theme extraction → coach narration end to end.
  { name: 'plan-reroute', player: 'user',
    fen: '8/p1Q3pk/2n2rq1/8/5BPp/P6P/1P3P1K/2R5 b - - 2 32',
    move: 'Rd6', question: "what should i have played instead of Rd6, and what's the plan?" },
  // Scholar's-mate: Nf6 walks into Qxf7#. Used to regenerate the two legacy
  // scholars cases in fresh `moment` form.
  { name: 'scholars', player: 'user',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
    move: 'Nf6', question: 'how bad was nf6?' },
];

// Mine blunder-log.jsonl for clean motif/outcome cases. Prints a compact line
// per record so you can pick good seeds (look for fork/pin/skewer/discovered, or
// a clean mate, with a decisive swing).
async function scan(engine: Engine, n: number) {
  const recs = readFileSync('blunder-log.jsonl', 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l));
  const seen = new Set<string>();
  let shown = 0;
  for (const r of recs) {
    if (shown >= n) break;
    const fen = r.fen as string, move = r.blunder_move as string;
    const key = `${fen}|${move}`;
    if (seen.has(key)) continue; seen.add(key);
    const b = await buildMoment(engine, fen, move, 'user');
    if (!b) continue;
    shown++;
    const motifs = [...new Set([...b.motifsBest, ...b.motifsRef])];
    const plans = detectPlanThemes(b.moment.fen, b.moment.data.best_move_pv.map(p => p.move)).map(t => t.key);
    const mate = Math.abs(b.evalAfterCp) >= 9000 ? 'MATE' : '';
    console.log(
      `${String(shown).padStart(3)} ${b.moment.momentType.padEnd(10)} ` +
      `Δ ${(b.evalAfterCp - b.evalBeforeCp).toString().padStart(6)}  ` +
      `${(motifs.join(',') || '-').padEnd(14)} ${(plans.join(',') || '-').padEnd(20)} ${mate.padEnd(5)} ${move.padEnd(6)} ${fen}`,
    );
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const jsonOnly = argv.includes('--json');
  const only = (() => { const i = argv.indexOf('--only'); return i >= 0 ? argv[i + 1] : ''; })();
  const scanN = (() => { const i = argv.indexOf('--scan'); return i >= 0 ? parseInt(argv[i + 1] || '40', 10) : 0; })();

  const engine = new Engine();

  if (scanN > 0) { await scan(engine, scanN); engine.quit(); return; }

  const seeds = only ? SEEDS.filter(s => s.name.includes(only)) : SEEDS;
  for (const seed of seeds) {
    const b = await buildMoment(engine, seed.fen, seed.move, seed.player);
    if (!b) { console.error(`[${seed.name}] illegal move ${seed.move}`); continue; }
    const caseObj = { name: seed.name, question: seed.question, moment: b.moment, expect: { mustMatch: [], mustNotMatch: [] } };

    if (jsonOnly) { console.log(JSON.stringify(caseObj)); continue; }

    console.log('\n' + '='.repeat(70));
    console.log(`SEED ${seed.name} — ${seed.question}`);
    console.log(`played ${b.moment.data.played_move} | momentType ${b.moment.momentType} | eval(mover) ${b.evalBeforeCp} → ${b.evalAfterCp} | Δwin ${b.moment.winChangePct}%`);
    console.log(`best line:  ${b.bestSans.join(' ')}   motifs: ${b.motifsBest.join(',') || '-'}`);
    console.log(`refutation: ${b.refSans.join(' ')}   motifs: ${b.motifsRef.join(',') || '-'}`);
    const doc = buildFactsDocument(b.moment);
    for (const tag of ['## 1.', '## 1.5', '## 5b.', '## 6.', '## 7.']) {
      const sec = doc.split('\n\n').find(s => s.startsWith(tag));
      if (sec) console.log('\n' + sec.split('\n').slice(0, 7).join('\n'));
    }
    console.log('\nCASE JSON:\n' + JSON.stringify(caseObj));
  }
  engine.quit();
}

main().catch(e => { console.error(e); process.exit(1); });
