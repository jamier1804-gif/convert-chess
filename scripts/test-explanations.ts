#!/usr/bin/env npx tsx
/**
 * scripts/test-explanations.ts
 *
 * Batch-tests extractBlunderFacts + buildDryExplanation across a sample of
 * real Lichess puzzle positions.
 *
 * Reads training.jsonl (for bestMoveSAN + themes) and cross-references the
 * Lichess CSV (for FEN + moves). Prints every explanation so you can review
 * them all in one shot.
 *
 * Usage:
 *   npx tsx scripts/test-explanations.ts
 *   npx tsx scripts/test-explanations.ts --per-theme 3    # 3 per theme (default 4)
 *   npx tsx scripts/test-explanations.ts --themes fork,pin # only these themes
 *   npx tsx scripts/test-explanations.ts --csv lichess_db_puzzle.csv --jsonl training.jsonl
 */

import { createReadStream } from 'fs';
import { createInterface }  from 'readline';
import { Chess }             from 'chess.js';
import type { Square }       from 'chess.js';
import { extractBlunderFacts } from '../src/lib/chess/factExtractor.js';
import { buildDryExplanation } from '../src/lib/chess/dryExplanation.js';

// ── CLI args ──────────────────────────────────────────────────────────────────

const argv = process.argv.slice(2);
const arg  = (flag: string, fallback: string) => {
  const i = argv.indexOf(flag);
  return i !== -1 && argv[i + 1] ? argv[i + 1] : fallback;
};

const CSV_PATH    = arg('--csv',       'lichess_db_puzzle.csv');
const JSONL_PATH  = arg('--jsonl',     'training.jsonl');
const PER_THEME   = parseInt(arg('--per-theme', '4'), 10);
const THEME_ARG   = arg('--themes', '');

const THEMES_TO_TEST = THEME_ARG
  ? THEME_ARG.split(',').map(t => t.trim())
  : [
      'fork',
      'pin',
      'skewer',
      'hangingPiece',
      'discoveredAttack',
      'trappedPiece',
      'backRankMate',
      'overloadedPiece',
      'mateIn1',
      'mateIn2',
    ];

// ── Helpers ───────────────────────────────────────────────────────────────────

function sanToUci(fen: string, san: string): string | null {
  try {
    const chess = new Chess(fen);
    const result = chess.move(san);
    if (!result) return null;
    return result.from + result.to + (result.promotion ?? '');
  } catch { return null; }
}

function uciToSan(fen: string, uci: string): string | null {
  try {
    const chess = new Chess(fen);
    const result = chess.move({
      from:      uci.slice(0, 2) as Square,
      to:        uci.slice(2, 4) as Square,
      promotion: uci[4] as 'q' | 'r' | 'b' | 'n' | undefined,
    });
    return result?.san ?? null;
  } catch { return null; }
}

// ── Step 1: Read training.jsonl — pick N rows per theme ──────────────────────

interface TrainingRow {
  puzzleId:      string;
  themes:        string[];
  blunderColor:  'white' | 'black';
  evalSwingPawns: number;
  bestMoveSAN:   string;
  blunderSAN:    string;
}

async function readTrainingRows(): Promise<Map<string, TrainingRow>> {
  const map = new Map<string, TrainingRow>();
  const picked = new Map<string, number>(); // theme → count

  const rl = createInterface({ input: createReadStream(JSONL_PATH), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    let row: Record<string, unknown>;
    try { row = JSON.parse(line); } catch { continue; }

    const themes = (row.themes as string[]) ?? [];
    const matchedTheme = themes.find(t => THEMES_TO_TEST.includes(t));
    if (!matchedTheme) continue;

    const count = picked.get(matchedTheme) ?? 0;
    if (count >= PER_THEME) continue;

    const puzzleId = row.puzzleId as string;
    if (!puzzleId || map.has(puzzleId)) continue;

    map.set(puzzleId, {
      puzzleId,
      themes,
      blunderColor:   (row.blunderColor as 'white' | 'black') ?? 'white',
      evalSwingPawns: (row.evalSwingPawns as number) ?? 2,
      bestMoveSAN:    (row.bestMoveSAN as string) ?? '',
      blunderSAN:     (row.blunderSAN as string) ?? '',
    });
    picked.set(matchedTheme, count + 1);

    // Stop early if we have enough for all themes
    const total = [...picked.values()].reduce((a, b) => a + b, 0);
    if (total >= THEMES_TO_TEST.length * PER_THEME) break;
  }

  return map;
}

// ── Step 2: Read CSV — grab FEN + moves for matching puzzleIds ───────────────

interface CsvRow {
  fen:    string;
  moves:  string[];  // Moves[0] = blunder UCI, Moves[1:] = punishment PV
  themes: string[];
}

async function readCsvRows(ids: Set<string>): Promise<Map<string, CsvRow>> {
  const map = new Map<string, CsvRow>();

  const rl = createInterface({ input: createReadStream(CSV_PATH), crlfDelay: Infinity });
  let headerSkipped = false;
  for await (const line of rl) {
    if (!headerSkipped) { headerSkipped = true; continue; }
    if (!line.trim()) continue;

    const cols   = line.split(',');
    const id     = cols[0];
    if (!ids.has(id)) continue;

    const fen    = cols[1];
    const moves  = cols[2]?.split(' ').filter(Boolean) ?? [];
    const themes = cols[7]?.split(' ').filter(Boolean) ?? [];

    map.set(id, { fen, moves, themes });
    if (map.size === ids.size) break; // found them all
  }

  return map;
}

// ── Colour codes ──────────────────────────────────────────────────────────────

const C = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
  red:    '\x1b[31m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  cyan:   '\x1b[36m',
  blue:   '\x1b[34m',
};

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`${C.bold}Loading training rows…${C.reset}`);
  const trainingRows = await readTrainingRows();
  console.log(`  ${trainingRows.size} rows selected across themes: ${THEMES_TO_TEST.join(', ')}\n`);

  console.log(`${C.bold}Loading Lichess CSV for FENs…${C.reset}`);
  const csvRows = await readCsvRows(new Set(trainingRows.keys()));
  console.log(`  ${csvRows.size} FENs found\n`);

  let ok = 0, failed = 0, skipped = 0;
  const failedRows: string[] = [];

  // Group by primary theme for organised output
  const byTheme = new Map<string, string[]>();
  for (const [id, row] of trainingRows) {
    const t = row.themes.find(th => THEMES_TO_TEST.includes(th)) ?? 'other';
    if (!byTheme.has(t)) byTheme.set(t, []);
    byTheme.get(t)!.push(id);
  }

  for (const [theme, ids] of byTheme) {
    console.log(`${'─'.repeat(70)}`);
    console.log(`${C.bold}${C.cyan}THEME: ${theme.toUpperCase()}${C.reset}`);
    console.log(`${'─'.repeat(70)}\n`);

    for (const id of ids) {
      const tr  = trainingRows.get(id)!;
      const csv = csvRows.get(id);

      if (!csv) {
        console.log(`${C.dim}[${id}] FEN not found in CSV — skipped${C.reset}\n`);
        skipped++;
        continue;
      }

      const { fen, moves } = csv;
      const blunderUCI = moves[0];
      const pvLine     = moves.slice(1);

      if (!blunderUCI || pvLine.length === 0) {
        console.log(`${C.dim}[${id}] Not enough moves in CSV — skipped${C.reset}\n`);
        skipped++;
        continue;
      }

      // Convert bestMoveSAN → UCI (needs fenBefore + chess.js)
      const bestMoveUCI = sanToUci(fen, tr.bestMoveSAN);
      if (!bestMoveUCI) {
        console.log(`${C.dim}[${id}] Could not convert bestMoveSAN "${tr.bestMoveSAN}" to UCI — skipped${C.reset}\n`);
        skipped++;
        continue;
      }

      // Reconstruct blunderSAN from UCI (source of truth is the UCI from CSV)
      const blunderSAN = uciToSan(fen, blunderUCI) ?? tr.blunderSAN;
      const blunderColor = tr.blunderColor;

      // Approximate evals: assume position was roughly equal before blunder
      const swing = Math.round(tr.evalSwingPawns * 100);
      const evalBefore = blunderColor === 'white' ?  50  : -50;
      const evalAfter  = blunderColor === 'white' ? -(swing - 50) : (swing - 50);

      // Skip bad data where blunder and best move are the same
      if (blunderSAN === tr.bestMoveSAN) {
        console.log(`${C.dim}[${id}] Bad data: blunderSAN === bestMoveSAN (${blunderSAN}) — skipped${C.reset}\n`);
        skipped++;
        continue;
      }

      let dry: ReturnType<typeof buildDryExplanation>;
      try {
        const facts = extractBlunderFacts({
          fenBefore:     fen,
          blunderSAN,
          bestMoveUCI,
          pvLine,
          evalBefore,
          evalAfter,
          blunderColor,
        });
        dry = buildDryExplanation(facts);
        ok++;
      } catch (err) {
        console.log(`${C.red}[${id}] ERROR: ${(err as Error).message}${C.reset}\n`);
        failed++;
        failedRows.push(id);
        continue;
      }

      // Print
      const themeTag = tr.themes.slice(0, 3).join(', ');
      console.log(`${C.bold}[${id}]${C.reset} ${C.dim}themes: ${themeTag}  blunder: ${blunderSAN}  best: ${tr.bestMoveSAN}  swing: ${tr.evalSwingPawns.toFixed(1)}p${C.reset}`);
      console.log(`${C.yellow}MISTAKE:${C.reset}    ${dry.mistake}`);
      console.log(`${C.red}PUNISHMENT:${C.reset} ${dry.punishment}`);
      console.log(`${C.green}LESSON:${C.reset}     ${dry.lesson}`);
      console.log();
    }
  }

  console.log(`${'═'.repeat(70)}`);
  console.log(`${C.bold}SUMMARY${C.reset}  ok=${C.green}${ok}${C.reset}  failed=${C.red}${failed}${C.reset}  skipped=${C.dim}${skipped}${C.reset}`);
  if (failedRows.length > 0) {
    console.log(`Failed IDs: ${failedRows.join(', ')}`);
  }
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
