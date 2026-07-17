import fs from 'fs';
import path from 'path';
import readline from 'readline';

// --- CONFIG ---
const INPUT_CSV = process.argv[2];
const TARGET_THEMES = ['bishopEndgame'];
const OUTPUT_FILE = './src/lib/data/drills/proBishopPracticeL1.ts';
const MIN_RATING = 1700;
const MAX_RATING = 2100;
const MAX_DRILLS = 200;
const MAX_SCAN_LINES = 2000000;
const LEVEL_ID = 'pro-l1';

function uciToSan(moves) {
  return moves.split(' ');
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function themeToName(theme) {
  return theme.replace(/([A-Z])/g, ' $1').trim();
}

async function run() {
  if (!INPUT_CSV) {
    console.error('Usage: node scripts/generate-pro-drills.mjs /path/to/lichess_db_puzzle.csv');
    process.exit(1);
  }

  const rl = readline.createInterface({
    input: fs.createReadStream(INPUT_CSV),
    crlfDelay: Infinity
  });

  const drills = [];
  let lineCount = 0;
  let skipped = 0;

  console.log('Scanning puzzles...');

  for await (const line of rl) {
    if (lineCount === 0) { lineCount++; continue; }
    lineCount++;
    if (lineCount > MAX_SCAN_LINES) break;

    const cols = line.split(',');
    if (cols.length < 9) continue;

    const [puzzleId, fen, moves, rating, , , , themes, gameUrl] = cols;
    const ratingNum = parseInt(rating);
    const themeList = themes.split(' ');

    const matchedTheme = themeList.find(t => TARGET_THEMES.includes(t));
    if (!matchedTheme) { skipped++; continue; }
    if (ratingNum < MIN_RATING || ratingNum > MAX_RATING) { skipped++; continue; }

    const moveList = uciToSan(moves);
    if (moveList.length < 2) { skipped++; continue; }

    const opponentMove = moveList[0];
    const playerMove = moveList[1];
    const continuationMoves = moveList.slice(2);

    const steps = [
      { move: opponentMove, uci: opponentMove, auto: true },
      { move: playerMove, uci: playerMove }
    ];

    for (let i = 0; i < continuationMoves.length; i += 2) {
      if (continuationMoves[i]) steps.push({ move: continuationMoves[i], uci: continuationMoves[i], auto: true });
      if (continuationMoves[i + 1]) steps.push({ move: continuationMoves[i + 1], uci: continuationMoves[i + 1] });
    }

    const fenParts = fen.split(' ');
    const activeColor = fenParts[1];

    drills.push({
      id: `${LEVEL_ID}-${puzzleId.toLowerCase()}`,
      name: `${capitalize(themeToName(matchedTheme))} #${drills.length + 1}`,
      fen,
      orientation: activeColor === 'w' ? 'black' : 'white',
      failMessage: "Not quite. Find the best continuation.",
      concept: `Rating: ${ratingNum} — Source: lichess.org/training/${puzzleId}`,
      steps
    });
  }

  // Pick MAX_DRILLS evenly spread across all found puzzles
  const step = Math.max(1, Math.floor(drills.length / MAX_DRILLS));
  const selected = drills.filter((_, i) => i % step === 0).slice(0, MAX_DRILLS);
 selected.forEach((d, i) => d.name = `Pawn Endgame #${i + 1}`); // ← add this

  console.log(`Found ${drills.length} matching puzzles, selected ${selected.length} (scanned ${lineCount} lines, skipped ${skipped})`);

  const ts = `import type { Drill } from '$lib/types';

export const proPracticeL1Drills: Drill[] = ${JSON.stringify(selected, null, 2)};
`;

  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, ts, 'utf8');
  console.log(`Written to ${OUTPUT_FILE}`);
}

run().catch(console.error);