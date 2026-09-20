#!/usr/bin/env node
/**
 * scripts/courses/propose-bishop-vs-knight.mjs
 *
 * Line-planning search for Bishop vs Knight. This one's explicitly
 * flagged as mostly a positional-judgement topic, not a forced
 * technique — a bare tablebase win/draw split doesn't capture "which
 * piece is generally better here," so instead of searching for a
 * result directly, this searches for positions where SWAPPING which
 * side has the bishop vs the knight (same king/pawn squares
 * otherwise) actually FLIPS the tablebase result. That's the one
 * genuinely verifiable claim available here: "in this exact structure,
 * having the knight instead of the bishop (or vice versa) is the
 * difference between winning and not." Positions where both piece
 * assignments give the same result are rejected — swapping the piece
 * type not mattering means there's nothing tablebase-checkable to
 * teach about the piece choice itself.
 */

import { setTablebaseBackend, tablebase, saveTbCache, tbStats, quitTablebase } from './lib/tablebase.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';

setTablebaseBackend('local');

const FILES = 'abcdefgh';

function sqAt(file, rank) {
  if (file < 0 || file > 7 || rank < 1 || rank > 8) return null;
  return FILES[file] + rank;
}

function buildFen({ pawnFile, pawnRank, wMinor, wMinorSq, bMinor, bMinorSq, wkSq, bkSq }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  const squares = new Set([pawnSq, wMinorSq, bMinorSq, wkSq, bkSq]);
  if (squares.size !== 5) return null;
  const grid = { [pawnSq]: 'P', [wMinorSq]: wMinor, [bMinorSq]: bMinor.toLowerCase(), [wkSq]: 'K', [bkSq]: 'k' };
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

const PAWN_FILES = [0, 2, 4, 6]; // a, c, e, g — include a rook pawn deliberately (bishop colour often matters there)
const PAWN_RANKS = [4, 5, 6];
const WMINOR_SQUARES = ['d4', 'e3', 'c3', 'f4'];
const BMINOR_OFFSETS = [[0, 2], [0, 3], [-1, 2], [1, 2]];
const WK_OFFSETS = [[-1, 1], [1, 1], [0, -1], [-2, 0], [2, 0]];
const BK_OFFSETS = [[0, 3], [0, 4], [-1, 3], [1, 3]];

function* geometries() {
  for (const pawnFile of PAWN_FILES) {
    for (const pawnRank of PAWN_RANKS) {
      for (const wMinorSq of WMINOR_SQUARES) {
        for (const [bdf, bdr] of BMINOR_OFFSETS) {
          const bMinorSq = sqAt(pawnFile + bdf, pawnRank + bdr);
          if (!bMinorSq) continue;
          for (const [wkdf, wkdr] of WK_OFFSETS) {
            const wkSq = sqAt(pawnFile + wkdf, pawnRank + wkdr);
            if (!wkSq) continue;
            for (const [bkdf, bkdr] of BK_OFFSETS) {
              const bkSq = sqAt(pawnFile + bkdf, pawnRank + bkdr);
              if (!bkSq) continue;
              yield { pawnFile, pawnRank, wMinorSq, bMinorSq, wkSq, bkSq };
            }
          }
        }
      }
    }
  }
}

async function main() {
  const accepted = [];
  const seen = new Set();
  let tried = 0, sameResult = 0, lookupFail = 0, collision = 0;

  for (const g of geometries()) {
    if (accepted.length >= 16 || tried >= 3000) break;
    tried++;

    const fenNvB = buildFen({ ...g, wMinor: 'N', bMinor: 'B' }); // White knight vs Black bishop
    const fenBvN = buildFen({ ...g, wMinor: 'B', bMinor: 'N' }); // White bishop vs Black knight
    if (!fenNvB || !fenBvN) { collision++; continue; }

    const key = fenNvB.split(' ')[0];
    if (seen.has(key)) continue;
    seen.add(key);

    const tbN = await tablebase(fenNvB);
    const tbB = await tablebase(fenBvN);
    if (!tbN || !tbB) { lookupFail++; continue; }

    if (tbN.category === tbB.category) { sameResult++; continue; }
    // Only keep pairs where one assignment is a clean win — that's the
    // only case buildGenericLine can actually demonstrate a forced
    // technique for; a draw-vs-loss split has no winning side to show.
    if (tbN.category !== 'win' && tbB.category !== 'win') { sameResult++; continue; }

    const startFen = tbN.category === 'win' ? fenNvB : fenBvN;
    const winnerHasKnight = tbN.category === 'win';
    accepted.push({
      name: `${FILES[g.pawnFile]}${g.pawnRank} pawn — with a ${winnerHasKnight ? 'knight' : 'bishop'} this wins, with a ${winnerHasKnight ? 'bishop' : 'knight'} in the same spot it only ${winnerHasKnight ? tbB.category : tbN.category}s`,
      startFen, fenNvB, fenBvN, tbN: tbN.category, tbB: tbB.category,
    });
    process.stderr.write(`  ACCEPT [${accepted.length}] pawn ${FILES[g.pawnFile]}${g.pawnRank}: N-vs-B=${tbN.category}, B-vs-N=${tbB.category}\n`);
  }

  saveTbCache();
  quitTablebase();
  process.stderr.write(`\nTried ${tried}. Accepted ${accepted.length}. Rejected: sameResult=${sameResult} (piece type didn't matter) lookupFail=${lookupFail} collision=${collision}. ${JSON.stringify(tbStats())}\n`);

  const lines = [];
  lines.push('# Bishop vs Knight — proposed line list');
  lines.push('');
  lines.push(`Generated ${new Date().toISOString()}. Searched ${tried} geometries.`);
  lines.push('');
  lines.push('This topic is mostly positional judgement, not a forced technique — a bare');
  lines.push('win/draw split doesn\'t capture "which piece is generally better." Instead, each');
  lines.push('geometry was tried BOTH ways (White knight vs Black bishop, and White bishop vs');
  lines.push('Black knight, same king/pawn squares) and only kept if the piece assignment');
  lines.push('actually flips the tablebase result — that\'s the only genuinely verifiable claim');
  lines.push(`available here. ${sameResult} of ${tried} tried geometries gave the SAME result either`);
  lines.push('way (piece type didn\'t matter) and were rejected — expect this course to end up');
  lines.push('thinner than the others.');
  lines.push('');
  lines.push('## Accepted candidates (one FEN per row is the one whose SIDE gets the');
  lines.push('advantageous piece — see the two tb columns for the actual pair)');
  lines.push('');
  lines.push('| # | Name | Start FEN | N-vs-B result | B-vs-N result |');
  lines.push('|---|---|---|---|---|');
  accepted.forEach((a, i) => lines.push(`| ${i + 1} | ${a.name} | \`${a.startFen}\` | ${a.tbN} | ${a.tbB} |`));

  mkdirSync('scripts/courses/reports', { recursive: true });
  writeFileSync('scripts/courses/reports/bishop-vs-knight-lines-review.md', lines.join('\n'));
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
