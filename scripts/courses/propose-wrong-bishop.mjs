#!/usr/bin/env node
/**
 * scripts/courses/propose-wrong-bishop.mjs
 *
 * Line-planning search for the Wrong-Coloured Bishop (K+B+P vs K, rook
 * pawn only). The rule only shows up as a genuine contrast when the
 * SAME king/pawn geometry (defending king reaching the corner area) is
 * tried with BOTH bishop colours and the result actually flips — same
 * method as propose-bishop-vs-knight.mjs. A geometry where both bishop
 * colours give the same result means the corner-race timing is doing
 * all the work, not the bishop's colour, and doesn't belong here.
 */

import { Chess } from 'chess.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, tbStats, quitTablebase } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const FILES = 'abcdefgh';

function sqAt(file, rank) {
  if (file < 0 || file > 7 || rank < 1 || rank > 8) return null;
  return FILES[file] + rank;
}

function squareColor(sq) {
  const file = FILES.indexOf(sq[0]);
  const rank = +sq[1] - 1;
  return (file + rank) % 2 === 0 ? 'dark' : 'light';
}

function buildFen({ pawnRank, bSq, wkSq, bkSq }) {
  const pawnSq = 'a' + pawnRank;
  const squares = new Set([pawnSq, bSq, wkSq, bkSq]);
  if (squares.size !== 4) return null;
  const grid = { [pawnSq]: 'P', [bSq]: 'B', [wkSq]: 'K', [bkSq]: 'k' };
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

// a8 (the a-pawn's queening square) is a light square. Pick one bishop
// square of each colour, close enough to the action to plausibly matter.
const LIGHT_B_SQUARES = ['d1', 'f3', 'h5', 'b3'];
const DARK_B_SQUARES = ['c1', 'e3', 'g5', 'a3'];

const PAWN_RANKS = [3, 4, 5, 6];
const WK_OFFSETS = [];
for (let df = -1; df <= 3; df++) for (let dr = -2; dr <= 2; dr++) if (!(df === 0 && dr === 0)) WK_OFFSETS.push([df, dr]);
// Defending king specifically NEAR the corner (a7/a8/b7/b8 area) — the
// scenario where the colour rule is the whole question, since a king
// too far away would draw/win regardless of bishop colour.
const BK_SQUARES = ['a8', 'a7', 'b8', 'b7', 'a6', 'b6'];

function* geometries() {
  for (const pawnRank of PAWN_RANKS) {
    for (const [wdf, wdr] of WK_OFFSETS) {
      const wkSq = sqAt(0 + wdf, pawnRank + wdr);
      if (!wkSq) continue;
      for (const bkSq of BK_SQUARES) {
        yield { pawnRank, wkSq, bkSq };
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

    const lightBSq = LIGHT_B_SQUARES.find((sq) => squareColor(sq) === 'light' && sq !== g.wkSq && sq !== g.bkSq && sq !== 'a' + g.pawnRank);
    const darkBSq = DARK_B_SQUARES.find((sq) => squareColor(sq) === 'dark' && sq !== g.wkSq && sq !== g.bkSq && sq !== 'a' + g.pawnRank);
    if (!lightBSq || !darkBSq) { collision++; continue; }

    const fenLight = buildFen({ pawnRank: g.pawnRank, bSq: lightBSq, wkSq: g.wkSq, bkSq: g.bkSq });
    const fenDark = buildFen({ pawnRank: g.pawnRank, bSq: darkBSq, wkSq: g.wkSq, bkSq: g.bkSq });
    if (!fenLight || !fenDark) { collision++; continue; }

    let chess;
    try { chess = new Chess(fenLight); if (chess.isCheckmate() || chess.isStalemate() || chess.inCheck()) { collision++; continue; } } catch { collision++; continue; }
    try { chess = new Chess(fenDark); if (chess.isCheckmate() || chess.isStalemate() || chess.inCheck()) { collision++; continue; } } catch { collision++; continue; }

    const key = fenLight.split(' ')[0] + '|' + fenDark.split(' ')[0];
    if (seen.has(key)) continue;
    seen.add(key);

    const tbLight = await tablebase(fenLight);
    const tbDark = await tablebase(fenDark);
    if (!tbLight || !tbDark) { lookupFail++; continue; }

    if (tbLight.category === tbDark.category) { sameResult++; continue; }

    // Right-coloured bishop = light (controls a8). Ship whichever
    // assignment is the WIN as a 'win' line and the DRAW one separately
    // — both halves of the contrast, tagged so the pair is traceable.
    accepted.push({
      name: `a${g.pawnRank} pawn, king ${g.wkSq} vs king ${g.bkSq} — light-squared bishop is ${tbLight.category}`,
      startFen: fenLight, category: tbLight.category,
    });
    accepted.push({
      name: `a${g.pawnRank} pawn, king ${g.wkSq} vs king ${g.bkSq} — dark-squared bishop is ${tbDark.category}`,
      startFen: fenDark, category: tbDark.category,
    });
    process.stderr.write(`  ACCEPT PAIR [${accepted.length - 1},${accepted.length}] pawn a${g.pawnRank}, king ${g.bkSq}: light=${tbLight.category} dark=${tbDark.category}\n`);
  }

  saveTbCache();
  quitTablebase();
  process.stderr.write(`\nTried ${tried}. Accepted ${accepted.length} (${accepted.length / 2} pairs). Rejected: sameResult=${sameResult} lookupFail=${lookupFail} collision=${collision}. ${JSON.stringify(tbStats())}\n`);

  const winRows = accepted.filter((a) => a.category === 'win');
  const drawRows = accepted.filter((a) => a.category === 'draw');

  function writeReport(slug, rows, title) {
    const lines = [`# ${title}`, '', `Generated ${new Date().toISOString()}.`, '', '## Accepted candidates', '', '| # | Name | Start FEN | Result | DTZ |', '|---|---|---|---|---|'];
    rows.forEach((a, i) => lines.push(`| ${i + 1} | ${a.name} | \`${a.startFen}\` | ${a.category} | — |`));
    mkdirSync('scripts/courses/reports', { recursive: true });
    writeFileSync(`scripts/courses/reports/${slug}-lines-review.md`, lines.join('\n'));
  }
  writeReport('wrong-bishop-win', winRows, 'Wrong-Coloured Bishop — win lines (right-coloured bishop)');
  writeReport('wrong-bishop-draw', drawRows, 'Wrong-Coloured Bishop — draw lines (wrong-coloured bishop)');
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
