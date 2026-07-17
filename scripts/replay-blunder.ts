#!/usr/bin/env npx tsx
/**
 * scripts/replay-blunder.ts
 *
 * Re-runs any entry from blunder-log.jsonl through the pipeline and prints
 * a full diagnostic — no screenshots needed.
 *
 * Usage:
 *   npx tsx scripts/replay-blunder.ts          # show last 10 entries
 *   npx tsx scripts/replay-blunder.ts 47       # replay entry #47 (1-based)
 *   npx tsx scripts/replay-blunder.ts last     # replay the most recent entry
 *   npx tsx scripts/replay-blunder.ts last 5   # replay the last 5 entries
 */

import { readFileSync }          from 'fs';
import { Chess }                 from 'chess.js';
import type { Square }           from 'chess.js';
import { extractBlunderFacts }   from '../src/lib/chess/factExtractor.js';
import { buildDryExplanation }   from '../src/lib/chess/dryExplanation.js';

// ── Colours ───────────────────────────────────────────────────────────────────

const C = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
  red:    '\x1b[31m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  cyan:   '\x1b[36m',
  blue:   '\x1b[34m',
  magenta:'\x1b[35m',
};

// ── Load log ──────────────────────────────────────────────────────────────────

const LOG_PATH = 'blunder-log.jsonl';

function loadEntries(): Record<string, unknown>[] {
  let raw: string;
  try {
    raw = readFileSync(LOG_PATH, 'utf8');
  } catch {
    console.error(`Cannot read ${LOG_PATH} — play some games first.`);
    process.exit(1);
  }
  return raw
    .split('\n')
    .filter(l => l.trim())
    .map((l, i) => {
      try { return JSON.parse(l); }
      catch { console.error(`Bad JSON on line ${i + 1} — skipped`); return null; }
    })
    .filter(Boolean) as Record<string, unknown>[];
}

// ── Replay one entry ──────────────────────────────────────────────────────────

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

function replay(entry: Record<string, unknown>, index: number, total: number) {
  const fen            = entry.fen            as string;
  const blunder_move   = entry.blunder_move   as string;
  const best_move      = entry.best_move      as string;
  const refutation_pv  = (entry.refutation_pv as string[]) ?? [];
  const eval_before    = entry.eval_before    as number;
  const eval_after     = entry.eval_after     as number;
  const forced_mate_in_n = entry.forced_mate_in_n as number | null | undefined;
  const logged_dry     = entry.dry            as { mistake: string; punishment: string; lesson: string } | undefined;
  const ts             = entry.ts             as string | undefined;

  console.log(`${'─'.repeat(72)}`);
  console.log(`${C.bold}Entry #${index}${total > 1 ? ` of ${total}` : ''}${C.reset}${ts ? `  ${C.dim}${ts}${C.reset}` : ''}`);
  const best_move_pv = (entry.best_move_pv as string[]) ?? [];
  console.log(`${C.dim}FEN:        ${fen}${C.reset}`);
  console.log(`${C.dim}Blunder:    ${blunder_move}   Best: ${best_move}   eval ${eval_before}→${eval_after} cp${C.reset}`);
  console.log(`${C.dim}Refut PV:   ${refutation_pv.join(' ') || '(none)'}${C.reset}`);
  console.log(`${C.dim}BestMove PV:${best_move_pv.join(' ') || '(none)'}${C.reset}`);
  console.log();

  let blunderColor: 'white' | 'black';
  try {
    blunderColor = new Chess(fen).turn() === 'w' ? 'white' : 'black';
  } catch {
    console.log(`${C.red}Invalid FEN — cannot replay.${C.reset}\n`);
    return;
  }

  const evalBefore = blunderColor === 'white' ?  eval_before : -eval_before;
  const evalAfter  = blunderColor === 'white' ? -eval_after  :  eval_after;

  let facts: ReturnType<typeof extractBlunderFacts>;
  try {
    facts = extractBlunderFacts({
      fenBefore:     fen,
      blunderSAN:    blunder_move,
      bestMoveUCI:   best_move,
      pvLine:        refutation_pv,
      evalBefore,
      evalAfter,
      forcedMateInN: forced_mate_in_n ?? undefined,
      blunderColor,
    });
  } catch (err) {
    console.log(`${C.red}factExtractor error: ${(err as Error).message}${C.reset}\n`);
    return;
  }

  const dry = buildDryExplanation(facts);

  // ── Print explanation ────────────────────────────────────────────────────

  console.log(`${C.yellow}MISTAKE:${C.reset}    ${dry.mistake}`);
  console.log(`${C.red}PUNISHMENT:${C.reset} ${dry.punishment}`);
  console.log(`${C.green}LESSON:${C.reset}     ${dry.lesson}`);
  console.log();

  // ── Show if explanation changed since it was logged ──────────────────────

  if (logged_dry) {
    const changed =
      logged_dry.mistake    !== dry.mistake    ||
      logged_dry.punishment !== dry.punishment ||
      logged_dry.lesson     !== dry.lesson;

    if (changed) {
      console.log(`${C.magenta}CHANGED since logged:${C.reset}`);
      if (logged_dry.mistake    !== dry.mistake)    console.log(`  ${C.dim}old mistake:    ${logged_dry.mistake}${C.reset}`);
      if (logged_dry.punishment !== dry.punishment) console.log(`  ${C.dim}old punishment: ${logged_dry.punishment}${C.reset}`);
      if (logged_dry.lesson     !== dry.lesson)     console.log(`  ${C.dim}old lesson:     ${logged_dry.lesson}${C.reset}`);
      console.log();
    }
  }

  // ── Print key facts ──────────────────────────────────────────────────────

  const bestMoveSAN = uciToSan(fen, best_move) ?? best_move;
  const flags = [
    facts.bestMoveIsCapture          && `capture(${facts.bestMoveCapturedPiece})`,
    facts.bestMoveGivesCheck         && 'givesCheck',
    facts.bestMoveBlocksCheck        && 'blocksCheck',
    facts.bestMoveEscapesAttack      && `escapesAttack(${facts.bestMoveEscapedPiece}@${facts.bestMoveEscapedFromSquare})`,
    facts.bestMoveLeadsToForcedMate  && `forcedMate(in${facts.forcedMateInN ?? '?'})`,
    facts.opponentPVLeadsToMate      && 'opponentPVMate',
    facts.bestMoveDefusesThreats     && `defuses(${facts.bestMoveDefusedThreat})`,
    facts.bestMoveCreatesTwoThreats  && 'twoThreats',
    facts.bestMoveAttacksAfter.length > 0 && `attacks(${facts.bestMoveAttacksAfter.join(',')})`,
    facts.movedPieceIsHanging        && `hanging(${facts.movedPieceName}@${facts.movedPieceSquare})`,
    facts.blunderAbandonedDefense    && `abandonedDef(${facts.blunderAbandonedDefenseOf}@${facts.blunderAbandonedDefenseOfSquare})`,
    facts.opponentPVLeadsToMate      && `mateFirst(${facts.opponentFirstResponse})`,
    facts.tacticalMotifs.length > 0  && `motifs(${facts.tacticalMotifs.map(m => m.name).join(',')})`,
  ].filter(Boolean);

  console.log(`${C.cyan}Best move: ${bestMoveSAN}   Facts:${C.reset}`);
  for (const flag of flags) {
    console.log(`  ${C.dim}• ${flag}${C.reset}`);
  }
  console.log();
}

// ── Main ──────────────────────────────────────────────────────────────────────

function main() {
  const entries = loadEntries();
  if (entries.length === 0) {
    console.log('blunder-log.jsonl is empty — play some games first.');
    return;
  }

  const arg1 = process.argv[2];
  const arg2 = process.argv[3];

  // No args → list last 10
  if (!arg1) {
    console.log(`${C.bold}blunder-log.jsonl — last 10 entries${C.reset} (${entries.length} total)\n`);
    const start = Math.max(0, entries.length - 10);
    for (let i = start; i < entries.length; i++) {
      const e = entries[i];
      const ts = (e.ts as string | undefined)?.slice(11, 19) ?? '?';
      console.log(
        `  ${C.bold}#${i + 1}${C.reset}  ${C.dim}${ts}${C.reset}  ` +
        `blunder=${e.blunder_move}  best=${e.best_move}  ` +
        `eval ${e.eval_before}→${e.eval_after}`,
      );
    }
    console.log(`\nRun ${C.cyan}npx tsx scripts/replay-blunder.ts <N>${C.reset} to replay entry N.`);
    return;
  }

  // "last" or "last N"
  if (arg1 === 'last') {
    const count = arg2 ? parseInt(arg2, 10) : 1;
    const toReplay = entries.slice(-count);
    const startIdx = entries.length - toReplay.length;
    for (let i = 0; i < toReplay.length; i++) {
      replay(toReplay[i], startIdx + i + 1, toReplay.length);
    }
    return;
  }

  // Numeric index
  const n = parseInt(arg1, 10);
  if (isNaN(n) || n < 1 || n > entries.length) {
    console.error(`Invalid index "${arg1}". Valid range: 1–${entries.length}`);
    process.exit(1);
  }
  replay(entries[n - 1], n, 1);
}

main();
