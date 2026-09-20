#!/usr/bin/env node
/**
 * scripts/courses/propose-breakthrough.mjs
 *
 * Line-planning search for Breakthrough (pawn-majority sacrifices). A
 * genuine 3-vs-2 majority breakthrough needs 7+ men, past local Syzygy's
 * 5-man cap — so this uses the minimal real breakthrough shape instead:
 * two connected White pawns vs one Black blocking pawn (3 pawns + 2
 * kings = 5 men), the same sacrifice mechanism (push one pawn to force
 * a capture, clearing the path for the other) in its smallest form.
 * Kings are parked in a fixed distant corner, verified irrelevant.
 *
 * Only accepted if the tablebase-best line contains an actual pawn
 * sacrifice (a capture) — a position that just wins by simple advance
 * without needing to give anything up isn't a breakthrough lesson.
 */

import { setTablebaseBackend, tablebase, saveTbCache, tbStats, quitTablebase } from './lib/tablebase.mjs';
import { makeRanker } from './lib/stockfish.mjs';
import { buildGenericLine } from './mainline.mjs';
import { placementOf, mirrorPlacement } from './lib/lineSearch.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';

setTablebaseBackend('local');

const FILES = 'abcdefgh';

function buildFen({ fileA, fileB, rankAB, blockerFile, blockerRank, wkSq, bkSq }) {
  const sqA = FILES[fileA] + rankAB;
  const sqB = FILES[fileB] + rankAB;
  const sqBlock = FILES[blockerFile] + blockerRank;
  const squares = new Set([sqA, sqB, sqBlock, wkSq, bkSq]);
  if (squares.size !== 5) return null;
  const grid = { [sqA]: 'P', [sqB]: 'P', [sqBlock]: 'p', [wkSq]: 'K', [bkSq]: 'k' };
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

function* candidates() {
  for (let fileA = 0; fileA < 7; fileA++) {
    const fileB = fileA + 1;
    for (const rankAB of [4, 5, 6]) {
      // The blocker sits one rank ahead, on either of the two files.
      for (const blockerFile of [fileA, fileB]) {
        const blockerRank = rankAB + 1;
        if (blockerRank > 7) continue;
        // Kings parked far away — opposite side of the board from the action.
        const wkSq = (fileA < 4 ? 'h' : 'a') + '1';
        const bkSq = (fileA < 4 ? 'h' : 'a') + '8';
        const fen = buildFen({ fileA, fileB, rankAB, blockerFile, blockerRank, wkSq, bkSq });
        if (fen) yield { fen, meta: { fileA, fileB, rankAB, blockerFile, blockerRank, wkSq, bkSq } };
      }
    }
  }
}

function hasSacrifice(steps) {
  return steps.some((s) => s.san.includes('x'));
}

async function main() {
  const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 6, depth: 14 });
  await ranker.ready;
  process.stderr.write('Ranker ready.\n');

  const accepted = [];
  const seenPlacements = new Set();
  let tried = 0;
  let notWin = 0, noSac = 0, dup = 0, probeFail = 0, kingsRelevant = 0;

  for (const cand of candidates()) {
    tried++;
    const placement = placementOf(cand.fen);
    if (seenPlacements.has(placement)) { dup++; continue; }

    const tb = await tablebase(cand.fen);
    if (!tb || tb.category !== 'win') { notWin++; continue; }

    // Verify the kings are genuinely irrelevant: the SAME pawn structure
    // with kings swapped to the OTHER far corner should give the same
    // verdict — if not, the king placement itself is doing the work,
    // not the breakthrough mechanism.
    const altFen = buildFen({ ...cand.meta, wkSq: (cand.meta.fileA < 4 ? 'a' : 'h') + '1', bkSq: (cand.meta.fileA < 4 ? 'a' : 'h') + '8' });
    const altTb = altFen ? await tablebase(altFen) : null;
    if (!altTb || altTb.category !== 'win') { kingsRelevant++; continue; }

    let line;
    try {
      line = await buildGenericLine(cand.fen, 'win', ranker, () => {}, 20);
    } catch {
      probeFail++;
      continue;
    }
    if (!hasSacrifice(line.steps)) { noSac++; continue; }

    seenPlacements.add(placement);
    seenPlacements.add(mirrorPlacement(cand.fen));
    const name = `${FILES[cand.meta.fileA]}+${FILES[cand.meta.fileB]}${cand.meta.rankAB} pawns vs ${FILES[cand.meta.blockerFile]}${cand.meta.blockerRank} blocker — breakthrough sacrifice`;
    accepted.push({ name, startFen: cand.fen, tb: { category: tb.category, dtz: tb.dtz } });
    process.stderr.write(`  ACCEPT [${accepted.length}] ${name} — ${cand.fen}\n`);
  }

  ranker.quit();
  saveTbCache();
  quitTablebase();
  process.stderr.write(
    `\nTried ${tried}. Accepted ${accepted.length}. Rejected: notWin=${notWin} noSac=${noSac} kingsRelevant=${kingsRelevant} dup=${dup} probeFail=${probeFail}. ${JSON.stringify(tbStats())}\n`,
  );

  const lines = [];
  lines.push('# Breakthrough — proposed line list');
  lines.push('');
  lines.push(`Generated ${new Date().toISOString()}. Searched ${tried} candidates.`);
  lines.push('');
  lines.push('Minimal 2-vs-1 breakthrough shapes (3 pawns total) — a genuine 3-vs-2 majority');
  lines.push('breakthrough needs more men than local Syzygy (5-man cap) covers. Only accepted');
  lines.push('if (a) the position is a real win, (b) that win holds regardless of which distant');
  lines.push('corner the kings are parked in (proving they\'re not doing the work), and (c) the');
  lines.push('tablebase-best line contains an actual sacrifice (capture).');
  lines.push('');
  lines.push('## Accepted candidates');
  lines.push('');
  lines.push('| # | Name | Start FEN | Result | DTZ |');
  lines.push('|---|---|---|---|---|');
  accepted.forEach((a, i) => lines.push(`| ${i + 1} | ${a.name} | \`${a.startFen}\` | ${a.tb.category} | ${a.tb.dtz ?? '—'} |`));
  lines.push('');
  lines.push(`## Rejection summary\n\nnotWin=${notWin}, kingsRelevant (result depended on which corner)=${kingsRelevant}, noSac (won without a real sacrifice)=${noSac}, duplicate/mirror=${dup}, probeFail=${probeFail}`);

  mkdirSync('scripts/courses/reports', { recursive: true });
  writeFileSync('scripts/courses/reports/breakthrough-lines-review.md', lines.join('\n'));
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
