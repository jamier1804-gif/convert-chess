/**
 * build-rating-tactics.mjs
 *
 * Builds the tactics puzzles the combined rating test deals, from the Lichess
 * puzzle database (CC0): src/lib/server/ratingTactics.json. It lives on the
 * server because it holds the answers, as ratingPuzzles.json does for the
 * endgame rounds. So that those answers are not also in the public lesson
 * pools, no puzzle used in a lesson (static/pools/) is used here.
 *
 * A test round is one move, so each entry keeps only the key move. To keep
 * that fair, puzzles tagged as a mate are left out (a mate can often be
 * delivered more than one way), and so are puzzles whose first move is not
 * a pattern the Tactics courses teach (src/lib/tactics/detect.ts), so a
 * round is something a learner can have been taught.
 *
 * Spread across the rating range so the test can place a player anywhere on it.
 *
 * Needs Node 22.18+ (it imports detect.ts directly).
 * USAGE: node scripts/build-rating-tactics.mjs
 */
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import * as D from '../src/lib/tactics/detect.ts';

const CSV = 'lichess_db_puzzle.csv.zst';
const OUT = 'src/lib/server/ratingTactics.json';
const MIN_RATING = 800;
const MAX_RATING = 2000;
const BIN = 100;
const PER_BIN = 24;
const MAX_PLIES = 6;
/** Candidates kept per band before one is chosen: enough to spread by id. */
const CANDIDATES = 90;
const bandCount = (MAX_RATING - MIN_RATING) / BIN + 1;

const lessonIds = new Set();
for (const dir of ['static/pools/tactics', 'static/pools/strategy']) {
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const body = JSON.parse(readFileSync(`${dir}/${file}`, 'utf8'));
    for (const item of body.puzzles ?? body.questions ?? []) lessonIds.add(item.id);
  }
}

const hash = (text) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11);
const bins = new Map();

const lines = createInterface({ input: spawn('zstd', ['-dc', CSV]).stdout });
let first = true;
for await (const line of lines) {
  if (first) { first = false; continue; }
  const [id, fen, moves, rating, deviation, popularity, plays, themeText] = line.split(',');
  const rated = Number(rating);
  if (rated < MIN_RATING || rated >= MAX_RATING + BIN) continue;
  if (Number(popularity) < 90 || Number(plays) < 1000 || Number(deviation) > 80) continue;
  if (lessonIds.has(id) || themeText.includes('mate')) continue;
  const uci = moves.split(' ');
  if (uci.length < 3 || uci.length > MAX_PLIES) continue;
  let pre;
  try {
    pre = new Chess(fen);
    pre.move({ from: uci[0].slice(0, 2), to: uci[0].slice(2, 4), promotion: uci[0][4] });
    if (!D.anyTactic(new Chess(pre.fen()), uci)) continue;
  } catch { continue; }
  const bin = Math.floor(rated / BIN) * BIN;
  const list = bins.get(bin) ?? [];
  if (list.length >= CANDIDATES) continue;
  list.push({ id, hash: hash(id), entry: { fen: pre.fen(), setup: { fen, uci: uci[0] }, answers: [uci[1]], rating: rated } });
  bins.set(bin, list);
  // The data is in no particular order, so once every band has plenty to choose from the rest adds nothing.
  if (bins.size === bandCount && [...bins.values()].every((l) => l.length >= CANDIDATES)) break;
}

const out = {};
for (let bin = MIN_RATING; bin <= MAX_RATING; bin += BIN) {
  for (const item of (bins.get(bin) ?? []).sort((a, b) => a.hash - b.hash).slice(0, PER_BIN)) out[`tactic:${item.id}`] = item.entry;
}
writeFileSync(OUT, JSON.stringify(out));
const counts = {};
for (const entry of Object.values(out)) counts[Math.floor(entry.rating / BIN) * BIN] = (counts[Math.floor(entry.rating / BIN) * BIN] ?? 0) + 1;
console.log(`${Object.keys(out).length} puzzles`, counts);
