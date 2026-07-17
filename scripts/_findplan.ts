// Local finder: which real blunder-log positions produce a PLAN line in the full
// facts document (i.e. the engine's best line actually contains an extractable
// strategic theme). Free — engine only, no API. Use to pick a coach-validation case.
process.env.STOCKFISH_POOL_SIZE ??= '1';
import { readFileSync } from 'fs';
import { Engine } from './_engine.ts';
import { buildMoment } from './_moment.ts';
import { buildFactsDocument } from '../src/lib/chess/factsDocument.ts';

const N = parseInt(process.argv[2] || '30', 10);
const engine = new Engine();
const recs = readFileSync('blunder-log.jsonl', 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l));
const seen = new Set<string>();
let checked = 0;
for (const r of recs) {
  if (checked >= N) break;
  const key = `${r.fen}|${r.blunder_move}`;
  if (seen.has(key)) continue; seen.add(key);
  const b = await buildMoment(engine, r.fen, r.blunder_move, 'user');
  if (!b) continue;
  checked++;
  const plan = buildFactsDocument(b.moment).split('\n').find(l => l.startsWith('PLAN'));
  if (plan) {
    console.log(`\nFEN: ${r.fen}\nMOVE: ${b.moment.data.played_move}  best: ${b.bestSans.join(' ')}\n${plan}`);
  }
}
engine.quit();
