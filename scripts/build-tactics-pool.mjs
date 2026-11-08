/**
 * build-tactics-pool.mjs
 *
 * Builds the Forks course's practice pools from the Lichess puzzle database
 * (CC0). Reads lichess_db_puzzle.csv.zst from the repo root and writes
 * static/pools/tactics/fork-<piece>.json.
 *
 * A puzzle tagged `fork` is kept only if the FIRST move of the solution is
 * itself the fork: the moved piece attacks at least two worthwhile targets
 * (the king, a piece worth more than it, or an undefended piece). That keeps
 * the lesson honest, because Lichess' tag alone sometimes marks a fork that
 * happens later in the line. Each kept puzzle gets a one-line explanation
 * built from the position ("Nf7+ forks the king on g8 and the queen on d6"),
 * so no text is invented.
 *
 * Quality filters: popular, widely played, reliably rated, short.
 *
 * USAGE: node scripts/build-tactics-pool.mjs
 */
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const CSV = 'lichess_db_puzzle.csv.zst';
const OUT = 'static/pools/tactics';
const MIN_POPULARITY = 90;
const MIN_PLAYS = 800;
const MAX_DEVIATION = 85;
const MAX_PLIES = 6; // setup move + solution, so up to 5 solution plies
const BIN = 100;
const FIRST_BIN = 600;
const LAST_BIN = 1900;
const PER_BIN = 3;

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
/** Lessons group by the piece that forks. Bishops and rooks share one lesson. */
const GROUP = { n: 'knight', p: 'pawn', q: 'queen', b: 'bishop-rook', r: 'bishop-rook' };

/** The forks made by the move just played, or null if it is not a fork. */
function forkOf(game, move) {
  const us = move.color;
  const them = us === 'w' ? 'b' : 'w';
  const targets = [];
  for (const row of game.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== them) continue;
      if (!game.attackers(cell.square, us).includes(move.to)) continue;
      const defended = game.attackers(cell.square, them).length > 0;
      // Worth winning: the king, something worth more than the forking piece, or something left hanging.
      if (cell.type === 'p' && defended) continue;
      if (cell.type === 'k' || VALUE[cell.type] > VALUE[move.piece] || !defended) targets.push({ type: cell.type, square: cell.square });
    }
  }
  // Two loose pawns are not a fork worth teaching.
  return targets.filter((t) => t.type !== 'p').length >= 2 ? targets : null;
}

const phrase = (t) => `the ${NAME[t.type]} on ${t.square}`;
function list(items) {
  if (items.length <= 2) return items.join(' and ');
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}

const buckets = new Map(); // group -> bin -> [puzzle]
const stream = spawn('zstd', ['-dc', CSV]).stdout;
const lines = createInterface({ input: stream });
let seen = 0;
let first = true;
for await (const line of lines) {
  if (first) { first = false; continue; }
  const [id, fen, moves, rating, deviation, popularity, plays, themes] = line.split(',');
  if (!themes.includes('fork')) continue;
  if (Number(popularity) < MIN_POPULARITY || Number(plays) < MIN_PLAYS || Number(deviation) > MAX_DEVIATION) continue;
  const rated = Number(rating);
  if (rated < FIRST_BIN || rated >= LAST_BIN + BIN) continue;
  const uci = moves.split(' ');
  if (uci.length > MAX_PLIES || uci.length < 3) continue;
  seen++;
  try {
    const game = new Chess(fen);
    const setup = game.move({ from: uci[0].slice(0, 2), to: uci[0].slice(2, 4), promotion: uci[0][4] });
    const solution = game.move({ from: uci[1].slice(0, 2), to: uci[1].slice(2, 4), promotion: uci[1][4] });
    const targets = forkOf(game, solution);
    if (!targets) continue;
    const group = GROUP[solution.piece];
    if (!group) continue;
    // The position the learner sees is the one after the opponent's setup move.
    const puzzle = {
      id, fen, moves: uci, rating: rated, popularity: Number(popularity),
      note: `${solution.san} forks ${list(targets.map(phrase))}. They can only save one.`,
    };
    const bin = Math.floor(rated / BIN) * BIN;
    const byBin = buckets.get(group) ?? new Map();
    byBin.set(bin, [...(byBin.get(bin) ?? []), puzzle]);
    buckets.set(group, byBin);
    void setup;
  } catch { /* an illegal line in the data: skip it */ }
}

mkdirSync(OUT, { recursive: true });
for (const [group, byBin] of buckets) {
  const picked = [];
  for (let bin = FIRST_BIN; bin <= LAST_BIN; bin += BIN) {
    const best = (byBin.get(bin) ?? []).sort((a, b) => b.popularity - a.popularity).slice(0, PER_BIN);
    picked.push(...best);
  }
  picked.sort((a, b) => a.rating - b.rating);
  const file = `${OUT}/fork-${group}.json`;
  writeFileSync(file, JSON.stringify({ theme: 'fork', piece: group, puzzles: picked.map(({ popularity, ...p }) => p) }));
  console.log(`${file}: ${picked.length} puzzles (from ${[...byBin.values()].flat().length} candidates)`);
}
console.log(`${seen} puzzles passed the quality filters`);
