#!/usr/bin/env npx tsx
/**
 * scripts/generate-training-data.ts
 *
 * Reads the Lichess puzzle CSV and generates (BlunderFacts, DryExplanation)
 * training pairs for fine-tuning a blunder explanation model.
 *
 * CSV format (from https://database.lichess.org/#puzzles):
 *   PuzzleId, FEN, Moves, Rating, ...Themes...
 *   - FEN  = position BEFORE the opponent's blunder
 *   - Moves[0]  = the blunder move (UCI)
 *   - Moves[1:] = the punishment line (opponent's best response first)
 *
 * Pipeline per puzzle:
 *   1. fenBefore  = FEN from CSV
 *   2. blunderSAN = UCI→SAN(Moves[0])
 *   3. pvLine     = Moves[1:]                     ← from CSV (free)
 *   4. bestMoveUCI = Stockfish top move from fenBefore ← one engine call
 *   5. extractBlunderFacts() → BlunderFacts
 *   6. buildDryExplanation() → DryExplanation
 *   7. Verify detected tactical motifs match Lichess theme labels
 *   8. Write JSONL row
 *
 * Output JSONL shape:
 * {
 *   puzzleId:       string
 *   themes:         string[]
 *   detectedMotifs: string[]
 *   blunderSAN:     string
 *   bestMoveSAN:    string
 *   blunderColor:   'white' | 'black'
 *   evalSwingPawns: number
 *   dry: { mistake: string, punishment: string, lesson: string }
 *   factSummary: { ... }   // subset of BlunderFacts for LLM context
 * }
 *
 * Requirements:
 *   stockfish binary on PATH (brew install stockfish)
 *   npx tsx (npm i -D tsx)
 *
 * Usage:
 *   # Decompress first: unzstd lichess_db_puzzle.csv.zst
 *
 *   npx tsx scripts/generate-training-data.ts \
 *     --input  lichess_db_puzzle.csv \
 *     --output training.jsonl \
 *     [--stockfish stockfish]   # path to binary, default: stockfish
 *     [--depth 15]              # search depth per position
 *     [--limit 10000]           # stop after N verified rows (0 = no limit)
 *     [--themes fork,pin,skewer,hangingPiece,discoveredAttack,trappedPiece,backRankMate,overloadedPiece]
 *     [--min-rating 1000]       # skip puzzles below this rating
 *     [--max-rating 2500]
 */

import { spawn, type ChildProcess } from 'child_process';
import { createReadStream, createWriteStream, existsSync } from 'fs';
import { createInterface }           from 'readline';
import { Chess }                     from 'chess.js';
import type { Square }               from 'chess.js';
import { extractBlunderFacts }       from '../src/lib/chess/factExtractor.js';
import { buildDryExplanation }       from '../src/lib/chess/dryExplanation.js';

// ── CLI args ──────────────────────────────────────────────────────────────────

const argv = process.argv.slice(2);
const arg  = (flag: string, fallback: string) => {
  const i = argv.indexOf(flag);
  return i !== -1 && argv[i + 1] ? argv[i + 1] : fallback;
};

const INPUT        = arg('--input',      'lichess_db_puzzle.csv');
const OUTPUT       = arg('--output',     'training.jsonl');
const SF_BINARY    = arg('--stockfish',  'stockfish');
const DEPTH        = parseInt(arg('--depth',      '15'), 10);
const LIMIT        = parseInt(arg('--limit',       '0'), 10);
const MIN_RATING   = parseInt(arg('--min-rating', '800'), 10);
const MAX_RATING   = parseInt(arg('--max-rating', '9999'), 10);
const THEME_FILTER = arg('--themes', '').split(',').filter(Boolean);

// ── Lichess theme → our TacticalMotif name mapping ────────────────────────────

const THEME_TO_MOTIF: Record<string, string | string[]> = {
  fork:             'FORK',
  pin:              ['ABSOLUTE_PIN', 'RELATIVE_PIN'],
  absolutePin:      'ABSOLUTE_PIN',
  skewer:           'SKEWER',
  discoveredAttack: 'DISCOVERED_ATTACK',
  hangingPiece:     'HANGING_PIECE',
  trappedPiece:     'TRAPPED_PIECE',
  backRankMate:     'BACK_RANK',
  zwischenzug:      'ZWISCHENZUG',
  overloadedPiece:  'OVERLOADED_PIECE',
};

const VERIFIABLE_THEMES = new Set(Object.keys(THEME_TO_MOTIF));

// ── Stockfish engine wrapper ──────────────────────────────────────────────────

class StockfishEngine {
  private proc: ChildProcess;
  private buf = '';

  constructor(binary: string) {
    this.proc = spawn(binary, [], { stdio: ['pipe', 'pipe', 'ignore'] });
    this.proc.stdout!.setEncoding('utf8');
  }

  send(cmd: string): void {
    this.proc.stdin!.write(cmd + '\n');
  }

  /** Wait for a line that starts with `token`, optionally calling `action` first. */
  private waitFor(token: string, action?: () => void): Promise<void> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`SF timeout: ${token}`)), 12000);
      const onData = (data: string) => {
        this.buf += data;
        for (const line of this.buf.split('\n')) {
          if (line.trimStart().startsWith(token)) {
            clearTimeout(timer);
            this.proc.stdout!.off('data', onData);
            this.buf = '';
            resolve();
            return;
          }
        }
      };
      this.proc.stdout!.on('data', onData);
      action?.();
    });
  }

  async init(): Promise<void> {
    await this.waitFor('uciok',   () => this.send('uci'));
    this.send('setoption name Threads value 2');
    await this.waitFor('readyok', () => this.send('isready'));
  }

  /**
   * Return the best move UCI from `fen`.
   * Also returns the centipawn evaluation (from the side-to-move's POV).
   */
  async bestMove(fen: string): Promise<{ uci: string; evalCp: number; mateN: number | null } | null> {
    this.send(`position fen ${fen}`);
    this.send(`go depth ${DEPTH}`);

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('SF bestMove timeout')), 15000);
      let lastInfoLine = '';

      const onData = (data: string) => {
        this.buf += data;
        const parts = this.buf.split('\n');
        this.buf = parts.pop() ?? '';

        for (const line of parts) {
          if (line.startsWith('info') && line.includes(' pv ') && line.includes('score')) {
            // Ignore lowerbound/upperbound lines — they're partial
            if (!line.includes('lowerbound') && !line.includes('upperbound')) {
              lastInfoLine = line;
            }
          }
          if (line.startsWith('bestmove')) {
            clearTimeout(timer);
            this.proc.stdout!.off('data', onData);
            this.buf = '';

            if (!lastInfoLine) { resolve(null); return; }

            const pvMatch   = lastInfoLine.match(/\bpv\s+(\S+)/);
            const cpMatch   = lastInfoLine.match(/\bscore cp (-?\d+)/);
            const mateMatch = lastInfoLine.match(/\bscore mate (-?\d+)/);

            const uci = pvMatch?.[1] ?? line.split(' ')[1];
            if (!uci || uci === '(none)') { resolve(null); return; }

            resolve({
              uci,
              evalCp: cpMatch ? parseInt(cpMatch[1]) : 0,
              mateN:  mateMatch ? parseInt(mateMatch[1]) : null,
            });
          }
        }
      };

      this.proc.stdout!.on('data', onData);
    });
  }

  destroy(): void {
    this.send('quit');
    this.proc.kill();
  }
}

// ── Chess helpers ─────────────────────────────────────────────────────────────

function uciToSan(fen: string, uci: string): string | null {
  try {
    const chess = new Chess(fen);
    const r = chess.move({
      from:      uci.slice(0, 2) as Square,
      to:        uci.slice(2, 4) as Square,
      promotion: (uci[4] as 'q' | 'r' | 'b' | 'n') ?? undefined,
    });
    return r?.san ?? null;
  } catch { return null; }
}

function applyUCI(fen: string, uci: string): string | null {
  try {
    const chess = new Chess(fen);
    chess.move({
      from:      uci.slice(0, 2) as Square,
      to:        uci.slice(2, 4) as Square,
      promotion: (uci[4] as 'q' | 'r' | 'b' | 'n') ?? undefined,
    });
    return chess.fen();
  } catch { return null; }
}

// ── Theme verification ────────────────────────────────────────────────────────

/**
 * Returns true when every Lichess theme that we know how to verify
 * is confirmed by at least one detected TacticalMotif.
 * Puzzles with no verifiable themes pass through (they still provide
 * training signal for the lesson/punishment sections).
 */
function themesMatch(detectedMotifs: string[], lichessThemes: string[]): boolean {
  const verifiable = lichessThemes.filter(t => VERIFIABLE_THEMES.has(t));
  if (verifiable.length === 0) return true;

  return verifiable.every(theme => {
    const expected = THEME_TO_MOTIF[theme];
    if (!expected) return false;
    const arr = Array.isArray(expected) ? expected : [expected];
    return arr.some(m => detectedMotifs.includes(m));
  });
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.error(`[init] Input:     ${INPUT}`);
  console.error(`[init] Output:    ${OUTPUT}`);
  console.error(`[init] Stockfish: ${SF_BINARY}  depth=${DEPTH}`);
  console.error(`[init] Limit:     ${LIMIT === 0 ? 'none' : LIMIT}`);
  if (THEME_FILTER.length) console.error(`[init] Themes:    ${THEME_FILTER.join(', ')}`);

  const engine = new StockfishEngine(SF_BINARY);
  await engine.init();
  console.error('[init] Stockfish ready\n');

  // Append mode — safe to re-run after a crash
  const out = createWriteStream(OUTPUT, { flags: 'a' });

  // Load already-processed IDs so we can resume without re-running them
  const done = new Set<string>();
  if (existsSync(OUTPUT)) {
    const existing = createReadStream(OUTPUT);
    const rli = createInterface({ input: existing, crlfDelay: Infinity });
    for await (const l of rli) {
      try {
        const r = JSON.parse(l);
        if (r.puzzleId) done.add(r.puzzleId);
      } catch { /* skip malformed lines */ }
    }
    console.error(`[resume] ${done.size} puzzles already written — skipping them\n`);
  }

  const input = createReadStream(INPUT);
  const rl    = createInterface({ input, crlfDelay: Infinity });

  let headerSkipped = false;
  let lineCount  = 0;
  let processed  = 0;   // puzzles attempted
  let written    = 0;   // rows written to JSONL
  let skipped    = 0;   // skipped before extractBlunderFacts (bad data / filter)
  let mismatch   = 0;   // factExtractor motifs didn't match Lichess themes
  let errors     = 0;   // exceptions from factExtractor / buildDryExplanation

  for await (const line of rl) {
    if (!headerSkipped) { headerSkipped = true; continue; }
    if (LIMIT > 0 && written >= LIMIT) break;

    lineCount++;

    // CSV columns: PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,...
    const cols     = line.split(',');
    const puzzleId = cols[0];
    const fen      = cols[1];
    const movesRaw = cols[2];
    const rating   = parseInt(cols[3] ?? '0', 10);
    const themes   = (cols[7] ?? '').trim().split(' ').filter(Boolean);

    if (done.has(puzzleId)) continue;

    // ── Filters ───────────────────────────────────────────────────────────────
    if (!fen || !movesRaw) { skipped++; continue; }
    if (rating < MIN_RATING || rating > MAX_RATING) { skipped++; continue; }
    if (THEME_FILTER.length && !themes.some(t => THEME_FILTER.includes(t))) {
      skipped++;
      continue;
    }

    const moves = movesRaw.trim().split(' ').filter(Boolean);
    // Need at least: blunder move + one punishment move
    if (moves.length < 2) { skipped++; continue; }

    const blunderUCI = moves[0];
    const pvLine     = moves.slice(1); // opponent's punishment, starting with their best response

    // ── Validate FEN ──────────────────────────────────────────────────────────
    let chess: Chess;
    try { chess = new Chess(fen); } catch { skipped++; continue; }

    const blunderColor: 'white' | 'black' = chess.turn() === 'w' ? 'white' : 'black';

    const blunderSAN = uciToSan(fen, blunderUCI);
    if (!blunderSAN) { skipped++; continue; }

    processed++;
    if (processed % 200 === 0) {
      const matchRate = processed > 0
        ? ((written / processed) * 100).toFixed(1)
        : '0.0';
      process.stderr.write(
        `[${processed}] written=${written}  mismatch=${mismatch}  errors=${errors}  skipped=${skipped}  match_rate=${matchRate}%\n`,
      );
    }

    try {
      // ── Step 1: Stockfish finds the best move the blunderer should have played
      const sfResult = await engine.bestMove(fen);
      if (!sfResult) { skipped++; continue; }

      const bestMoveUCI = sfResult.uci;

      // Stockfish eval is from the blunderer's (side-to-move) POV.
      // Convert to white-positive for factExtractor.
      const evalBefore = blunderColor === 'white' ?  sfResult.evalCp : -sfResult.evalCp;

      // After the blunder it's the opponent's turn.
      // Get eval from the punished position to give factExtractor a realistic evalAfter.
      const fenAfterBlunder = applyUCI(fen, blunderUCI);
      let evalAfter = evalBefore - (blunderColor === 'white' ? 200 : -200); // rough fallback

      if (fenAfterBlunder) {
        const sfAfter = await engine.bestMove(fenAfterBlunder);
        if (sfAfter) {
          // Opponent (now to move) eval is from opponent's POV. Flip to white-positive.
          evalAfter = blunderColor === 'white' ? -sfAfter.evalCp : sfAfter.evalCp;
        }
      }

      // ── Step 2: Extract structured facts ───────────────────────────────────
      const facts = extractBlunderFacts({
        fenBefore:    fen,
        blunderSAN,
        bestMoveUCI,
        pvLine,
        evalBefore,
        evalAfter,
        blunderColor,
      });

      // ── Step 3: Build deterministic dry explanation ─────────────────────────
      const dry = buildDryExplanation(facts);

      // ── Step 4: Verify detected motifs match Lichess theme labels ───────────
      const detectedMotifs = facts.tacticalMotifs.map(m => m.name);
      if (!themesMatch(detectedMotifs, themes)) {
        mismatch++;
        continue;
      }

      // ── Step 5: Write JSONL row ─────────────────────────────────────────────
      const row = {
        puzzleId,
        rating,
        themes,
        detectedMotifs,
        blunderSAN,
        bestMoveSAN:    facts.bestMove,
        blunderColor,
        evalSwingPawns: facts.evalSwingPawns,
        dry,
        // Compact facts snapshot — used as LLM annotation context in the next script
        factSummary: {
          movedPieceName:               facts.movedPieceName,
          movedPieceSquare:             facts.movedPieceSquare,
          movedPieceIsHanging:          facts.movedPieceIsHanging,
          movedPieceAttackers:          facts.movedPieceAttackers,
          movedPieceDefenders:          facts.movedPieceDefenders,
          blunderAbandonedDefense:      facts.blunderAbandonedDefense,
          blunderAbandonedDefenseOf:    facts.blunderAbandonedDefenseOf,
          blunderMovedIntoPinned:       facts.blunderMovedIntoPinned,
          blunderMovedIntoPawnCapture:  facts.blunderMovedIntoPawnCapture,
          opponentFirstResponse:        facts.opponentFirstResponse,
          opponentResponseIsCapture:    facts.opponentResponseIsCapture,
          opponentResponseGivesCheck:   facts.opponentResponseGivesCheck,
          opponentResponseIsCheckmate:  facts.opponentResponseIsCheckmate,
          materialDelta:                facts.materialDelta,
          piecesLostInPV:               facts.piecesLostInPV,
          bestMoveIsCapture:            facts.bestMoveIsCapture,
          bestMoveCapturedPiece:        facts.bestMoveCapturedPiece,
          bestMoveGivesCheck:           facts.bestMoveGivesCheck,
          bestMoveCreatesTwoThreats:    facts.bestMoveCreatesTwoThreats,
          bestMoveThreat1:              facts.bestMoveThreat1,
          bestMoveThreat2:              facts.bestMoveThreat2,
          tacticalMotifs:               facts.tacticalMotifs,
        },
      };

      out.write(JSON.stringify(row) + '\n');
      done.add(puzzleId);
      written++;

    } catch (err) {
      errors++;
      if (errors <= 20) {
        process.stderr.write(`[error][${puzzleId}] ${(err as Error).message}\n`);
      }
    }
  }

  out.end();
  engine.destroy();

  process.stderr.write('\n=== Complete ===\n');
  process.stderr.write(
    `lines=${lineCount}  processed=${processed}  written=${written}  ` +
    `mismatch=${mismatch}  errors=${errors}  skipped=${skipped}\n`,
  );
  process.stderr.write(`Match rate (written/processed): ${processed > 0 ? ((written / processed) * 100).toFixed(1) : 0}%\n`);
  process.stderr.write(`Output: ${OUTPUT}\n`);
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
