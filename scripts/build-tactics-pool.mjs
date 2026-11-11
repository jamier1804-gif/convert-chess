/**
 * build-tactics-pool.mjs
 *
 * Builds every tactics practice pool (scripts/tactics/pools.mjs) from the
 * Lichess puzzle database (CC0). Reads lichess_db_puzzle.csv.zst from the repo
 * root and writes static/pools/tactics/<pool>.json, plus
 * src/lib/tactics/poolMeta.json so the catalogue knows how many puzzles each
 * lesson really has, and a position to show on its card.
 *
 * A puzzle's Lichess theme tag says a pattern appears somewhere in the line.
 * It is kept only if the detector for its pool (src/lib/tactics/detect.ts)
 * confirms the pattern on the FIRST move, and the one-line explanation shown
 * after a solve is written by that detector from the position, so no text is
 * invented.
 *
 * Quality filters: popular, widely played, reliably rated, short. Puzzles are
 * spread across rating bins so a pool climbs from easy to hard.
 *
 * Needs Node 22.18+ (it imports detect.ts directly).
 * USAGE: node scripts/build-tactics-pool.mjs [poolId ...]
 */
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { POOLS } from './tactics/pools.mjs';

const CSV = 'lichess_db_puzzle.csv.zst';
const OUT = 'static/pools/tactics';
const META = 'src/lib/tactics/poolMeta.json';
const DEFAULTS = { minPopularity: 90, minPlays: 800, maxDeviation: 85, maxPlies: 6 };
const BIN = 100;
const FIRST_BIN = 600;
const LAST_BIN = 1900;
const PER_BIN = 3;

const only = process.argv.slice(2);
const pools = POOLS.filter((p) => !only.length || only.includes(p.id)).map((p) => ({ ...DEFAULTS, ...p, bins: new Map(), seen: 0 }));

const lines = createInterface({ input: spawn('zstd', ['-dc', CSV]).stdout });
let first = true;
for await (const line of lines) {
  if (first) { first = false; continue; }
  const [id, fen, moves, rating, deviation, popularity, plays, themeText, , openingText = ''] = line.split(',');
  const rated = Number(rating);
  if (rated < FIRST_BIN || rated >= LAST_BIN + BIN) continue;
  const themes = themeText.split(' ');
  const openings = openingText.split(' ');
  const wanted = pools.filter((p) =>
    p.tags.every((t) => themes.includes(t)) &&
    (!p.opening || p.opening.some((o) => openings.includes(o))) &&
    Number(popularity) >= p.minPopularity && Number(plays) >= p.minPlays && Number(deviation) <= p.maxDeviation);
  if (!wanted.length) continue;
  const uci = moves.split(' ');
  let pre;
  try {
    pre = new Chess(fen);
    pre.move({ from: uci[0].slice(0, 2), to: uci[0].slice(2, 4), promotion: uci[0][4] });
  } catch { continue; }
  for (const pool of wanted) {
    if (uci.length > pool.maxPlies || uci.length < 2) continue;
    pool.seen++;
    let note = null;
    try { note = pool.classify(new Chess(pre.fen()), uci); } catch { /* an illegal line in the data */ }
    if (!note) continue;
    const bin = Math.floor(rated / BIN) * BIN;
    const puzzle = { id, fen, moves: uci, rating: rated, popularity: Number(popularity), note };
    pool.bins.set(bin, [...(pool.bins.get(bin) ?? []), puzzle]);
  }
}

mkdirSync(OUT, { recursive: true });
let meta = {};
try { meta = JSON.parse((await import('node:fs')).readFileSync(META, 'utf8')); } catch { /* first run */ }
for (const pool of pools) {
  const picked = [];
  // A pool for beginners can stop early (`lastBin`) and take more from each rating band (`perBin`).
  for (let bin = FIRST_BIN; bin <= (pool.lastBin ?? LAST_BIN); bin += BIN) {
    picked.push(...(pool.bins.get(bin) ?? []).sort((a, b) => b.popularity - a.popularity).slice(0, pool.perBin ?? PER_BIN));
  }
  picked.sort((a, b) => a.rating - b.rating);
  writeFileSync(`${OUT}/${pool.id}.json`, JSON.stringify({ pool: pool.id, puzzles: picked.map(({ popularity, ...p }) => p) }));
  meta[pool.id] = { size: picked.length, fen: picked[Math.min(4, picked.length - 1)]?.fen ?? '' };
  console.log(`${pool.id.padEnd(20)} ${String(picked.length).padStart(3)} puzzles (${[...pool.bins.values()].flat().length} confirmed of ${pool.seen} tagged)`);
}
writeFileSync(META, JSON.stringify(Object.fromEntries(Object.entries(meta).sort()), null, 2) + '\n');
