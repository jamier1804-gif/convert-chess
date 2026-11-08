/**
 * build-strategy-pools.mjs
 *
 * Builds the Strategy lessons' "spot it" question pools: real positions from the
 * Lichess puzzle database (CC0) in which a strategic feature (an isolated pawn,
 * an open file, a knight outpost...) is present, found by the checkers in
 * src/lib/strategy/detect.ts. Writes static/pools/strategy/<pool>.json and adds
 * each pool's size and a card position to src/lib/tactics/poolMeta.json.
 *
 * A position is only used if the checker finds exactly one answer (or one
 * clear group of them), so a question never has a second right answer it does
 * not accept. The explanation after a question is written by the checker from
 * the position.
 *
 * Only a share of the database is scanned: it is far more than needed.
 *
 * Needs Node 22.18+ (it imports detect.ts directly).
 * USAGE: node scripts/build-strategy-pools.mjs
 */
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import * as S from '../src/lib/strategy/detect.ts';

const CSV = 'lichess_db_puzzle.csv.zst';
const OUT = 'static/pools/strategy';
const META = 'src/lib/tactics/poolMeta.json';
const KEEP = 60;
/** One puzzle in this many is looked at. */
const SAMPLE = 6;

const POOLS = [
  { id: 'spot-isolated', make: S.spotIsolated },
  { id: 'spot-doubled', make: S.spotDoubled },
  { id: 'spot-passed', make: S.spotPassed },
  { id: 'spot-backward', make: S.spotBackward },
  { id: 'spot-outpost', make: S.spotOutpost },
  { id: 'spot-open-file', make: S.spotOpenFile },
  { id: 'spot-bad-bishop', make: S.spotBadBishop },
].map((p) => ({ ...p, questions: [] }));

const hash = (text) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const lines = createInterface({ input: spawn('zstd', ['-dc', CSV]).stdout });
let first = true;
let scanned = 0;
for await (const line of lines) {
  if (first) { first = false; continue; }
  const [id, fen] = line.split(',');
  if (hash(id) % SAMPLE !== 0) continue;
  // The same position can also be a puzzle's later state; keep to a pool's quota.
  if (POOLS.every((p) => p.questions.length >= KEEP * 4)) break;
  scanned++;
  let game;
  try { game = new Chess(fen); } catch { continue; }
  for (const pool of POOLS) {
    if (pool.questions.length >= KEEP * 4) continue;
    const q = pool.make(game);
    if (q) pool.questions.push({ id, fen, ...q });
  }
}

mkdirSync(OUT, { recursive: true });
const meta = JSON.parse(readFileSync(META, 'utf8'));
for (const pool of POOLS) {
  // A spread by id, not the first found, so the set is not all from one stretch of the file.
  const chosen = pool.questions.sort((a, b) => hash(a.id) - hash(b.id)).slice(0, KEEP);
  writeFileSync(`${OUT}/${pool.id}.json`, JSON.stringify({ pool: pool.id, kind: 'spot', questions: chosen }));
  meta[pool.id] = { size: chosen.length, fen: chosen[0]?.fen ?? '' };
  console.log(`${pool.id.padEnd(16)} ${String(chosen.length).padStart(3)} questions (${pool.questions.length} found)`);
}
console.log(`${scanned} positions scanned`);
writeFileSync(META, JSON.stringify(Object.fromEntries(Object.entries(meta).sort()), null, 2) + '\n');
