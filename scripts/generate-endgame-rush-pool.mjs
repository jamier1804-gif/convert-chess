/**
 * generate-endgame-rush-pool.mjs
 *
 * Builds a large, mixed-difficulty, endgame-only puzzle pool for Endgame Rush
 * (the arcade mode formerly called "Countdown" — internal key/leaderboard mode
 * is still 'countdown', only the name/copy/pool changed) from the Lichess
 * puzzle database, streamed once and written to static/endgame-rush-pool.json
 * (fetched at runtime, so it never bloats the JS bundle). Each puzzle plays
 * the standard way: the opponent's setup move is applied automatically, then
 * the solution line is the player's to find.
 *
 * Only kept if its Themes column includes a MATERIAL-SPECIFIC Lichess endgame
 * tag (pawnEndgame, rookEndgame, bishopEndgame, knightEndgame, queenEndgame,
 * queenRookEndgame) AND it is not a short mating-net shot (mateIn1/mateIn2/
 * oneMove) AND it has <= 10 pieces on the board. The bare `endgame` tag is
 * deliberately NOT accepted — on Lichess it just means "few pieces" and drags
 * in mating nets and tactical shots that merely happen late, which is the
 * "generic tactics wearing an endgame label" problem this mode used to have.
 *
 * The opponent's setup move plays out on the board as a real, visible move
 * (auto: true, same convention as pull-puzzles.mjs) — the solver watches it
 * happen before finding their reply, like a real game, and it makes their
 * side obvious from the piece that just moved.
 *
 * SETUP (one time):
 *   1. Download the DB:  https://database.lichess.org/#puzzles
 *   2. Decompress:       unzstd lichess_db_puzzle.csv.zst
 *      (leaves lichess_db_puzzle.csv in the project root — it is gitignored)
 *   3. Generate:         npm run generate-endgame-rush-pool
 *
 * OPTIONS (all optional):
 *   --csv            Path to the CSV        (default: lichess_db_puzzle.csv)
 *   --out            Output JSON path       (default: static/endgame-rush-pool.json)
 *   --count          Total puzzles to keep  (default: 2000)
 *   --min --max      Rating band            (default: 800 – 2400)
 *   --maxPlies       Max half-moves in a puzzle, keeps them snappy (default: 12)
 *   --minPopularity  Lichess popularity 0-100 quality gate       (default: 80)
 *
 * The pool is sampled EVENLY across five rating bands (reservoir sampling), so
 * you get a genuine easy→hard mix rather than whatever the file lists first.
 *
 * CSV columns: PuzzleId, FEN, Moves, Rating, RatingDeviation, Popularity,
 *              NbPlays, Themes, GameUrl, OpeningTags
 *   - FEN is the position BEFORE the opponent's setup move.
 *   - Moves is space-separated UCI; move[0] is the opponent's, the rest solution.
 */

import { createReadStream, writeFileSync, existsSync } from 'fs';
import { createInterface } from 'readline';
import { homedir } from 'os';
import { join } from 'path';
import { Chess } from 'chess.js';

const args = process.argv.slice(2);
const get = (flag, def) => {
  const i = args.indexOf(flag);
  return i !== -1 ? args[i + 1] : def;
};

// When --csv isn't given, look in the usual spots (project root, then the
// common ~/Downloads location) so a fresh download "just works".
function resolveCsv() {
  const explicit = get('--csv', null);
  if (explicit) return explicit;
  const candidates = [
    'lichess_db_puzzle.csv',
    join(homedir(), 'Downloads', 'lichess_db_puzzle.csv'),
  ];
  return candidates.find((p) => existsSync(p)) ?? candidates[0];
}

// Only the MATERIAL-SPECIFIC endgame tags. The bare `endgame` tag on Lichess
// just means "few pieces on the board" and sweeps in a lot of mating-net and
// tactical-shot puzzles that happen to occur late — which is exactly the
// "just tactics wearing an endgame label" problem this mode had. Requiring a
// piece-type tag keeps it to genuine rook/pawn/minor/queen endings.
const ENDGAME_THEMES = new Set([
  'pawnEndgame', 'rookEndgame', 'bishopEndgame',
  'knightEndgame', 'queenEndgame', 'queenRookEndgame',
]);
const isEndgamePuzzle = (themes) => themes.some((t) => ENDGAME_THEMES.has(t));

// Reject short mating-net puzzles even when they carry a piece-type endgame
// tag — "mate in 1/2" is a calculation shot, not endgame technique, and
// Endgame Rush already has Mate Rush as its sibling for forced mates.
const EXCLUDE_THEMES = new Set(['mateIn1', 'mateIn2', 'oneMove']);
const hasExcludedTheme = (themes) => themes.some((t) => EXCLUDE_THEMES.has(t));

// Piece-count ceiling (both kings included). Real endgames are reduced-material
// positions; anything heavier is a late middlegame. FEN board field only.
const MAX_PIECES = 10;
const pieceCount = (fen) => {
  const board = fen.split(' ')[0];
  let n = 0;
  for (const ch of board) if (/[a-zA-Z]/.test(ch)) n++;
  return n;
};

const CSV = resolveCsv();
const OUT = get('--out', 'static/endgame-rush-pool.json');
const COUNT = parseInt(get('--count', '2000'));
const MIN_ELO = parseInt(get('--min', '800'));
const MAX_ELO = parseInt(get('--max', '2400'));
const MAX_PLIES = parseInt(get('--maxPlies', '12'));
const MIN_POP = parseInt(get('--minPopularity', '80'));

// Five even rating bands across [MIN_ELO, MAX_ELO].
const NUM_BANDS = 5;
const bandSize = (MAX_ELO - MIN_ELO) / NUM_BANDS;
const perBand = Math.ceil(COUNT / NUM_BANDS);
const bandOf = (r) => Math.min(NUM_BANDS - 1, Math.floor((r - MIN_ELO) / bandSize));

// Reservoir sampling per band — uniform random sample without holding the whole
// file in memory. We keep only the raw fields; conversion happens at the end.
const reservoirs = Array.from({ length: NUM_BANDS }, () => []);
const seen = new Array(NUM_BANDS).fill(0);

function offer(band, row) {
  seen[band]++;
  const res = reservoirs[band];
  if (res.length < perBand) {
    res.push(row);
  } else {
    const j = Math.floor(Math.random() * seen[band]);
    if (j < perBand) res[j] = row;
  }
}

// Apply a UCI move, returning the move object or null. chess.js throws on an
// illegal move (rather than returning null), so we must guard every call — a
// single malformed line must skip the puzzle, never crash the whole run.
function tryMove(chess, uci) {
  try {
    return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return null;
  }
}

// Convert a raw puzzle into a Countdown drill. FEN stays the position BEFORE
// the opponent's setup move — TimeTrial's existing auto-step player animates
// it on load (same as pull-puzzles.mjs), instead of baking it in invisibly.
function makeDrill(row) {
  const { puzzleId, fen, uciMoves, rating, themes } = row;
  let chess;
  try {
    chess = new Chess(fen);
  } catch {
    return null; // malformed FEN
  }

  const setupMove = tryMove(chess, uciMoves[0]);
  if (!setupMove) return null;

  // Orientation is the solver's side — whoever is to move right after the
  // opponent's setup move plays.
  const orientation = chess.turn() === 'w' ? 'white' : 'black';

  const steps = [{ move: setupMove.san, auto: true }];
  const solution = uciMoves.slice(1);
  for (let i = 0; i < solution.length; i++) {
    const mv = tryMove(chess, solution[i]);
    if (!mv) return null; // illegal line — drop the puzzle
    // Even indices are the player's moves; odd are the opponent's auto-replies.
    steps.push(i % 2 === 0 ? { move: mv.san } : { move: mv.san, auto: true });
  }
  if (steps.length < 2) return null; // need the setup move + at least one solving move

  return {
    id: `li-${puzzleId}`,
    name: '',
    failMessage: 'Not the winning move — try again.',
    concept: 'tactics',
    orientation,
    fen,             // pre-setup-move position; setup move plays as steps[0]
    steps,
    rating,          // extra metadata (harmless to TimeTrial; useful later)
    themes,
  };
}

console.error(`Building Endgame Rush pool: ${COUNT} endgame puzzles, rating ${MIN_ELO}-${MAX_ELO}, popularity ≥ ${MIN_POP}`);
console.error(`Reading: ${CSV}`);

const stream = createReadStream(CSV, { encoding: 'utf8' });
stream.on('error', () => {
  console.error(`\nCould not open ${CSV}.`);
  console.error('Download from https://database.lichess.org/#puzzles and decompress it first (see this script header).');
  process.exit(1);
});

const rl = createInterface({ input: stream, crlfDelay: Infinity });
let headerSkipped = false;
let scanned = 0;
let matched = 0;

rl.on('line', (line) => {
  if (!headerSkipped) { headerSkipped = true; return; }
  scanned++;
  if (scanned % 500000 === 0) console.error(`  scanned ${scanned.toLocaleString()}…`);

  const cols = line.split(',');
  if (cols.length < 8) return;

  const [puzzleId, fen, movesRaw, ratingStr, , popStr, , themesRaw] = cols;
  const rating = parseInt(ratingStr);
  if (!Number.isFinite(rating) || rating < MIN_ELO || rating > MAX_ELO) return;
  if (parseInt(popStr) < MIN_POP) return;

  const themes = (themesRaw ?? '').split(' ').filter(Boolean);
  if (!isEndgamePuzzle(themes)) return;
  if (hasExcludedTheme(themes)) return;         // short mating-net shot, not technique
  if (pieceCount(fen) > MAX_PIECES) return;     // still a heavy middlegame

  const uciMoves = movesRaw.trim().split(' ');
  if (uciMoves.length < 2) return;              // need opponent move + ≥1 solution move
  if (uciMoves.length > MAX_PLIES + 1) return;  // keep puzzles snappy for the clock

  matched++;
  offer(bandOf(rating), { puzzleId, fen, uciMoves, rating, themes });
});

rl.on('close', () => {
  const selected = reservoirs.flat();
  const drills = [];
  for (const row of selected) {
    const d = makeDrill(row);
    if (d) drills.push(d);
  }
  // Shuffle so bands interleave (Fisher–Yates).
  for (let i = drills.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [drills[i], drills[j]] = [drills[j], drills[i]];
  }

  writeFileSync(OUT, JSON.stringify(drills));
  const perBandCounts = reservoirs.map((r, i) => `${MIN_ELO + i * bandSize | 0}+:${r.length}`).join('  ');
  console.error(`\nScanned ${scanned.toLocaleString()} rows, ${matched.toLocaleString()} matched.`);
  console.error(`Per-band kept: ${perBandCounts}`);
  console.error(`Wrote ${drills.length} puzzles → ${OUT}`);
});
