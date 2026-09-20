#!/usr/bin/env node
/**
 * scripts/courses/propose-outflanking.mjs
 *
 * Line-planning search for Outflanking: K+P vs K wins whose best-play
 * line requires the attacking king to go AROUND the defending king (move
 * to a file at least two files from the pawn's own file) rather than
 * just walking straight up it — the signature of "frontal opposition
 * failed, so go around instead." Explicitly excludes positions that are
 * really triangulation (king revisits an exact earlier square) — those
 * belong to that course, not this one.
 */

import { Chess } from 'chess.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, tbStats, quitTablebase } from './lib/tablebase.mjs';
import { makeRanker } from './lib/stockfish.mjs';
import { buildGenericLine } from './mainline.mjs';
import { placementOf, mirrorPlacement } from './lib/lineSearch.mjs';

setTablebaseBackend('local');

const FILES = 'abcdefgh';

function sqAt(file, rank) {
  if (file < 0 || file > 7 || rank < 1 || rank > 8) return null;
  return FILES[file] + rank;
}

function buildFen({ pawnFile, pawnRank, wkSq, bkSq }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  const squares = new Set([pawnSq, wkSq, bkSq]);
  if (squares.size !== 3) return null;
  const grid = { [pawnSq]: 'P', [wkSq]: 'K', [bkSq]: 'k' };
  const rows = [];
  for (let r = 8; r >= 1; r--) {
    let row = '', empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = grid[FILES[f] + r];
      if (p) { if (empty) { row += empty; empty = 0; } row += p; } else empty++;
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return `${rows.join('/')} w - - 0 1`;
}

// Central pawns, mid-board ranks — plenty of room on both sides to
// outflank around either flank.
const PAWN_FILES = [3, 4]; // d, e
const PAWN_RANKS = [3, 4, 5];
const WK_OFFSETS = [];
for (let df = -2; df <= 2; df++) for (let dr = -1; dr <= 2; dr++) if (!(df === 0 && dr === 0)) WK_OFFSETS.push([df, dr]);
const BK_OFFSETS = [[0, 2], [0, 3], [-1, 2], [1, 2], [-1, 3], [1, 3]];

function* candidates() {
  for (const pawnFile of PAWN_FILES) {
    for (const pawnRank of PAWN_RANKS) {
      for (const [wdf, wdr] of WK_OFFSETS) {
        const wkSq = sqAt(pawnFile + wdf, pawnRank + wdr);
        if (!wkSq) continue;
        for (const [bdf, bdr] of BK_OFFSETS) {
          const bkSq = sqAt(pawnFile + bdf, pawnRank + bdr);
          if (!bkSq) continue;
          const fen = buildFen({ pawnFile, pawnRank, wkSq, bkSq });
          if (fen) yield { fen, meta: { pawnFile, pawnRank, wkSq, bkSq } };
        }
      }
    }
  }
}

function whiteKingFileTrack(steps) {
  const files = [];
  for (const s of steps) {
    if (s.mover !== 'white') continue;
    const chess = new Chess(s.fenBefore);
    const board = chess.board();
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const sq = board[r][f];
      if (sq && sq.color === 'w' && sq.type === 'k') files.push(f);
    }
  }
  return files;
}

function isTriangulation(steps) {
  const visited = new Set();
  let first = null;
  for (const s of steps) {
    if (s.mover !== 'white') continue;
    const chess = new Chess(s.fenBefore);
    const board = chess.board();
    let wk = null;
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const sq = board[r][f];
      if (sq && sq.color === 'w' && sq.type === 'k') wk = FILES[f] + (8 - r);
    }
    if (first === null) first = wk;
    else if (wk === first) return true;
    visited.add(wk);
  }
  return false;
}

async function main() {
  const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 8, depth: 14 });
  await ranker.ready;
  process.stderr.write('Ranker ready.\n');

  const accepted = [];
  const seenPlacements = new Set();
  let tried = 0;
  let notWin = 0, notOutflanking = 0, isTri = 0, dup = 0, probeFail = 0;

  for (const cand of candidates()) {
    if (accepted.length >= 20 || tried >= 3000) break;
    tried++;

    const placement = placementOf(cand.fen);
    if (seenPlacements.has(placement)) { dup++; continue; }

    const tb = await tablebase(cand.fen);
    if (!tb || tb.category !== 'win') { notWin++; continue; }

    let line;
    try {
      line = await buildGenericLine(cand.fen, 'win', ranker, () => {}, 30);
    } catch {
      probeFail++;
      continue;
    }

    if (isTriangulation(line.steps)) { isTri++; continue; }

    const fileTrack = whiteKingFileTrack(line.steps);
    const wentAround = fileTrack.some((f) => Math.abs(f - cand.meta.pawnFile) >= 2);
    if (!wentAround) { notOutflanking++; continue; }

    seenPlacements.add(placement);
    seenPlacements.add(mirrorPlacement(cand.fen));
    const name = `${FILES[cand.meta.pawnFile]}${cand.meta.pawnRank} pawn, king ${cand.meta.wkSq} vs king ${cand.meta.bkSq} — outflanking required`;
    accepted.push({ name, startFen: cand.fen, tb: { category: tb.category, dtz: tb.dtz } });
    process.stderr.write(`  ACCEPT [${accepted.length}] ${name} — ${cand.fen}\n`);
  }

  ranker.quit();
  saveTbCache();
  quitTablebase();
  process.stderr.write(
    `\nTried ${tried}. Accepted ${accepted.length}. Rejected: notWin=${notWin} notOutflanking=${notOutflanking} isTriangulation=${isTri} dup=${dup} probeFail=${probeFail}. ${JSON.stringify(tbStats())}\n`,
  );

  const lines = [];
  lines.push('# Outflanking — proposed line list');
  lines.push('');
  lines.push(`Generated ${new Date().toISOString()}. Searched ${tried} candidates.`);
  lines.push('');
  lines.push('Only WIN positions whose tablebase-best main line sends White\'s king at least 2');
  lines.push('files away from the pawn\'s own file (genuine lateral outflanking) were accepted —');
  lines.push('and triangulation-driven wins (king revisits an earlier square) were excluded,');
  lines.push('since those belong to that course instead.');
  lines.push('');
  lines.push('## Accepted candidates');
  lines.push('');
  lines.push('| # | Name | Start FEN | Result | DTZ |');
  lines.push('|---|---|---|---|---|');
  accepted.forEach((a, i) => lines.push(`| ${i + 1} | ${a.name} | \`${a.startFen}\` | ${a.tb.category} | ${a.tb.dtz ?? '—'} |`));
  lines.push('');
  lines.push(`## Rejection summary\n\nnotWin=${notWin}, notOutflanking=${notOutflanking}, isTriangulation=${isTri}, duplicate/mirror=${dup}, probeFail=${probeFail}`);

  mkdirSync('scripts/courses/reports', { recursive: true });
  writeFileSync('scripts/courses/reports/outflanking-lines-review.md', lines.join('\n'));
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
