/**
 * pull-puzzles.mjs
 *
 * Pulls puzzles from the Lichess puzzle CSV and generates a Drill[] TypeScript file.
 *
 * SETUP:
 *   1. Download the puzzle database from https://database.lichess.org/#puzzles
 *   2. Decompress it: unzstd lichess_db_puzzle.csv.zst
 *   3. Run this script:
 *
 * USAGE:
 *   node scripts/pull-puzzles.mjs --theme greekGift --min 1300 --max 1700 --count 20 --out src/lib/data/drills/myLevel.ts
 *
 * OPTIONS:
 *   --theme   Lichess theme tag (e.g. greekGift, fork, pin, smotheredMate, kingsideAttack)
 *   --min     Minimum puzzle rating (default: 1200)
 *   --max     Maximum puzzle rating (default: 1800)
 *   --count   Number of puzzles to pull (default: 10)
 *   --csv     Path to the CSV file (default: lichess_db_puzzle.csv)
 *   --out     Output .ts file path (default: prints to stdout)
 *   --prefix  ID prefix for generated drills (default: derived from theme)
 *
 * THEMES (common ones):
 *   Tactics:   fork, pin, skewer, discoveredAttack, deflection, overloading
 *              sacrifice, clearance, interference, zugzwang
 *   Checkmate: mateIn1, mateIn2, mateIn3, smotheredMate, backRankMate
 *              arabianMate, anastasiasMate, bodensMate, doubleBishopMate
 *              operaMate, hookMate, greekGift
 *   Endgame:   endgame, pawnEndgame, rookEndgame, bishopEndgame, knightEndgame
 *              queenEndgame, queenRookEndgame, promotion, underPromotion
 *   Other:     kingsideAttack, queensideAttack, advancedPawn, trappedPiece
 *
 * CSV FORMAT (Lichess puzzle DB columns):
 *   PuzzleId, FEN, Moves, Rating, RatingDeviation, Popularity, NbPlays, Themes, GameUrl, OpeningTags
 *
 * NOTE:
 *   - FEN in the CSV is the position BEFORE the opponent's last move
 *   - Moves is a space-separated UCI string: first move is the opponent's move, rest are the solution
 *   - This script applies the first move automatically (auto: true) and makes the rest the student's steps
 */

import { createReadStream } from 'fs';
import { createInterface } from 'readline';
import { writeFileSync } from 'fs';
import { Chess } from 'chess.js';

// ── Parse args ───────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const get = (flag, def) => {
  const i = args.indexOf(flag);
  return i !== -1 ? args[i + 1] : def;
};

const THEME   = get('--theme', null);
const MIN_ELO = parseInt(get('--min', '1200'));
const MAX_ELO = parseInt(get('--max', '1800'));
const COUNT   = parseInt(get('--count', '10'));
const CSV     = get('--csv', 'lichess_db_puzzle.csv');
const OUT     = get('--out', null);
const PREFIX  = get('--prefix', THEME ? THEME.replace(/([A-Z])/g, '-$1').toLowerCase().slice(0, 6) : 'drill');

if (!THEME) {
  console.error('Error: --theme is required');
  console.error('Example: node scripts/pull-puzzles.mjs --theme greekGift --min 1300 --max 1700 --count 15');
  process.exit(1);
}

// ── UCI → SAN conversion ─────────────────────────────────────────────────────

function uciToSan(fen, uciMoves) {
  const chess = new Chess(fen);
  const sans = [];
  for (const uci of uciMoves) {
    const from = uci.slice(0, 2);
    const to   = uci.slice(2, 4);
    const promotion = uci.length === 5 ? uci[4] : undefined;
    const move = chess.move({ from, to, promotion });
    if (!move) return null; // illegal move — skip this puzzle
    sans.push(move.san);
  }
  return sans;
}

// ── Generate drill object ────────────────────────────────────────────────────

function makeDrill(puzzleId, fen, uciMoves, rating, index) {
  const chess = new Chess(fen);

  // Apply the opponent's first move to get the actual starting position
  const firstUci = uciMoves[0];
  const firstMove = chess.move({ from: firstUci.slice(0, 2), to: firstUci.slice(2, 4), promotion: firstUci[4] });
  if (!firstMove) return null;

  const startFen = chess.fen();
  const orientation = chess.turn() === 'w' ? 'white' : 'black';

  // Convert remaining moves (the solution) to SAN
  const solutionUci = uciMoves.slice(1);
  const sans = [];
  for (let i = 0; i < solutionUci.length; i++) {
    const uci = solutionUci[i];
    const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (!move) return null;
    sans.push({ san: move.san, isPlayer: i % 2 === 0 });
  }

  // Build steps — player moves get empty text (to fill in), opponent moves are auto
  const steps = sans.map(({ san, isPlayer }) => {
    if (isPlayer) {
      return `    { move: ${JSON.stringify(san)}, text: "" }`;
    } else {
      return `    { move: ${JSON.stringify(san)}, auto: true }`;
    }
  });

  const id = `${PREFIX}-${String(index + 1).padStart(2, '0')}`;

  return `  {
    id: ${JSON.stringify(id)},
    name: "",
    failMessage: "",
    orientation: ${JSON.stringify(orientation)},
    fen: ${JSON.stringify(startFen)},
    concept: "",
    // Lichess puzzle ${puzzleId} — rating ${rating}
    // Source: https://lichess.org/training/${puzzleId}
    steps: [
${steps.join(',\n')}
    ]
  }`;
}

// ── Stream the CSV ────────────────────────────────────────────────────────────

console.error(`Searching for ${COUNT} puzzles with theme "${THEME}" rated ${MIN_ELO}-${MAX_ELO}...`);
console.error(`Reading from: ${CSV}`);

let stream;
try {
  stream = createReadStream(CSV, { encoding: 'utf8' });
} catch (e) {
  console.error(`Could not open ${CSV}`);
  console.error('Download from https://database.lichess.org/#puzzles and decompress it first.');
  process.exit(1);
}

const rl = createInterface({ input: stream, crlfDelay: Infinity });

const results = [];
let lineCount = 0;
let headerSkipped = false;

rl.on('line', (line) => {
  if (!headerSkipped) { headerSkipped = true; return; }
  if (results.length >= COUNT) { rl.close(); stream.destroy(); return; }

  lineCount++;
  const cols = line.split(',');
  if (cols.length < 8) return;

  const [puzzleId, fen, movesRaw, ratingStr, , , , themesRaw] = cols;
  const rating = parseInt(ratingStr);
  const themes = themesRaw?.split(' ') ?? [];

  if (rating < MIN_ELO || rating > MAX_ELO) return;
  if (!themes.includes(THEME)) return;

  const uciMoves = movesRaw.trim().split(' ');
  if (uciMoves.length < 2) return; // need at least opponent move + one solution move

  const drill = makeDrill(puzzleId, fen, uciMoves, rating, results.length);
  if (!drill) return;

  results.push(drill);
  if (results.length % 5 === 0) console.error(`  Found ${results.length}/${COUNT}...`);
});

rl.on('close', () => {
  if (results.length === 0) {
    console.error(`No puzzles found. Try widening --min/--max or check the theme name.`);
    process.exit(1);
  }

  console.error(`\nDone. Found ${results.length} puzzles (scanned ${lineCount.toLocaleString()} lines).`);
  console.error(`\nTODO for each drill: fill in name, failMessage, concept, and add arrows/squares.\n`);

  const varName = `${THEME}Drills`;
  const output = `import type { Drill } from '$lib/types';

// Generated by pull-puzzles.mjs
// Theme: ${THEME} | Rating: ${MIN_ELO}-${MAX_ELO} | Count: ${results.length}
// TODO: fill in name, failMessage, concept for each drill

export const ${varName}: Drill[] = [
${results.join(',\n\n')}
];
`;

  if (OUT) {
    writeFileSync(OUT, output);
    console.error(`Written to ${OUT}`);
  } else {
    process.stdout.write(output);
  }
});

rl.on('error', (err) => {
  if (err.code !== 'ERR_STREAM_DESTROYED') console.error('Stream error:', err);
});
