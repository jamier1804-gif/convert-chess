/**
 * pull-safe-or-blunder.mjs
 *
 * Generates SobDrill[] data from the Lichess puzzle CSV.
 * Every drill produced is a BLUNDER (isSafe: false).
 * You'll need to manually add safe drills (~40% of total) using your drill builder.
 *
 * SETUP:
 *   1. Download the puzzle database from https://database.lichess.org/#puzzles
 *   2. Decompress it: unzstd lichess_db_puzzle.csv.zst
 *   3. Run this script:
 *
 * USAGE:
 *   node scripts/pull-safe-or-blunder.mjs --theme hangingPiece --min 600 --max 1200 --count 30 --out src/lib/data/sob/loosepieces.ts
 *
 * OPTIONS:
 *   --theme   Lichess theme tag (see list below)
 *   --min     Minimum puzzle rating (default: 600)
 *   --max     Maximum puzzle rating (default: 1200)
 *   --count   Number of drills to generate (default: 20)
 *   --csv     Path to the CSV file (default: lichess_db_puzzle.csv)
 *   --out     Output .ts file path (default: prints to stdout)
 *
 * RECOMMENDED THEMES PER COURSE:
 *   Course 1 - Loose Pieces:       hangingPiece
 *   Course 2 - Pinned Defender:    pin
 *   Course 3 - Overloaded:         overloading
 *   Course 4 - Back Rank:          backRankMate
 *   Course 5 - Fork Setup:         fork
 *   Course 6 - Discovered Attack:  discoveredAttack
 *
 * HOW THE LICHESS CSV MAPS TO SobDrill:
 *   CSV FEN     → fen (position BEFORE the blunder — the proposed move's starting position)
 *   moves[0]    → proposedMove + proposedMoveUci (the blunder being evaluated)
 *   moves[1]    → refutation + refutationUci (the punishing response)
 *   themes[0]   → patternTag
 *   rating      → difficulty
 */

import { createReadStream } from 'fs';
import { createInterface } from 'readline';
import { writeFileSync } from 'fs';
import { Chess } from '../node_modules/chess.js/src/chess.js';

// ── Parse args ───────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const get = (flag, def) => {
  const i = args.indexOf(flag);
  return i !== -1 ? args[i + 1] : def;
};

const THEME   = get('--theme', null);
const MIN_ELO = parseInt(get('--min', '600'));
const MAX_ELO = parseInt(get('--max', '1200'));
const COUNT   = parseInt(get('--count', '20'));
const CSV     = get('--csv', 'lichess_db_puzzle.csv');
const OUT     = get('--out', null);

if (!THEME) {
  console.error('Error: --theme is required');
  console.error('Example: node scripts/pull-safe-or-blunder.mjs --theme hangingPiece --min 600 --max 1200 --count 30');
  process.exit(1);
}

// ── Build one SobDrill ────────────────────────────────────────────────────────

function makeDrill(puzzleId, fen, uciMoves, rating, themes, index) {
  const chess = new Chess(fen);

  const blunderUci = uciMoves[0];
  const refutationUci = uciMoves[1];

  if (!blunderUci || !refutationUci) return null;

  // Apply the blunder to get SAN and validate it's legal
  const blunderMove = chess.move({
    from: blunderUci.slice(0, 2),
    to: blunderUci.slice(2, 4),
    promotion: blunderUci[4] ?? undefined,
  });
  if (!blunderMove) return null;

  // Now apply the refutation from the post-blunder position
  const refutationMove = chess.move({
    from: refutationUci.slice(0, 2),
    to: refutationUci.slice(2, 4),
    promotion: refutationUci[4] ?? undefined,
  });
  if (!refutationMove) return null;

  // Orientation: whoever is playing the blunder
  const blunderSide = blunderMove.color === 'w' ? 'white' : 'black';

  // Pick the most relevant pattern tag from themes
  const patternTag = themes.find(t => t === THEME) ?? themes[0] ?? 'unknown';

  const id = `sob-${THEME.slice(0, 4)}-${String(index + 1).padStart(2, '0')}`;

  return {
    id,
    fen,
    orientation: blunderSide,
    proposedMove: blunderMove.san,
    proposedMoveUci: blunderUci,
    isSafe: false,
    refutation: refutationMove.san,
    refutationUci,
    explanation: '', // fill in manually — one sentence explaining why it loses
    patternTag,
    difficulty: rating,
    // lichess reference (for your own use when writing explanations)
    _lichessId: puzzleId,
    _lichessUrl: `https://lichess.org/training/${puzzleId}`,
  };
}

// ── Stream the CSV ────────────────────────────────────────────────────────────

console.error(`Searching for ${COUNT} Safe-or-Blunder drills: theme="${THEME}" rating ${MIN_ELO}-${MAX_ELO}...`);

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
  const themes = themesRaw?.trim().split(' ') ?? [];

  if (rating < MIN_ELO || rating > MAX_ELO) return;
  if (!themes.includes(THEME)) return;

  const uciMoves = movesRaw.trim().split(' ');
  if (uciMoves.length < 2) return;

  const drill = makeDrill(puzzleId, fen, uciMoves, rating, themes, results.length);
  if (!drill) return;

  results.push(drill);
  if (results.length % 5 === 0) console.error(`  Found ${results.length}/${COUNT}...`);
});

rl.on('close', () => {
  if (results.length === 0) {
    console.error(`No drills found. Try widening --min/--max or check the theme name.`);
    process.exit(1);
  }

  console.error(`\nDone. Found ${results.length} drills (scanned ${lineCount.toLocaleString()} lines).`);
  console.error(`\nTODO: fill in the explanation field for each drill (one sentence: why it loses).`);
  console.error(`TODO: add ~${Math.round(results.length * 0.6)} safe drills manually to reach a 40/60 safe/blunder mix.\n`);

  const varName = `${THEME}SobDrills`;

  // Strip the internal _ fields from output
  const drillsJson = results.map(({ _lichessId, _lichessUrl, ...d }) => ({
    ...d,
    // put lichess ref in a comment by embedding it in explanation placeholder
    explanation: `TODO — see ${_lichessUrl}`,
  }));

  const output = `import type { SobDrill } from '$lib/types';

// Generated by pull-safe-or-blunder.mjs
// Theme: ${THEME} | Rating: ${MIN_ELO}-${MAX_ELO} | Count: ${results.length}
// All drills here are BLUNDERS (isSafe: false).
// TODO: fill in explanation for each, then add safe drills to reach ~40% safe mix.

export const ${varName}: SobDrill[] = ${JSON.stringify(drillsJson, null, 2)};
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
