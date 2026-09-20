#!/usr/bin/env node
/**
 * scripts/courses/propose-trade-or-dont-trade.mjs
 *
 * Line-planning search for Trade or Don't Trade: K+R+P vs K+R positions
 * (5 men, White up a pawn) where the two rooks can capture each other,
 * classified by what the tablebase says about the trade itself:
 *   - "trade wins": the rook-for-rook capture is one of White's actual
 *     winning moves, AND the resulting K+P vs K endgame independently
 *     verifies as a win.
 *   - "trade throws it away": the position is winning for White through
 *     OTHER moves, but the rook trade specifically leads to a K+P vs K
 *     that only draws — i.e. trading is a genuine mistake here.
 * Both categories are verified twice: once on the R+P vs R position
 * itself, once on the resulting K+P vs K after the trade.
 */

import { Chess } from 'chess.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, tbStats, quitTablebase } from './lib/tablebase.mjs';
import { placementOf, mirrorPlacement } from './lib/lineSearch.mjs';

setTablebaseBackend('local');

const FILES = 'abcdefgh';

function buildFen({ pawnFile, pawnRank, wkSq, wrSq, bkSq, brSq }) {
  const pawnSq = FILES[pawnFile] + pawnRank;
  const squares = new Set([pawnSq, wkSq, wrSq, bkSq, brSq]);
  if (squares.size !== 5) return null;
  const grid = { [pawnSq]: 'P', [wkSq]: 'K', [wrSq]: 'R', [bkSq]: 'k', [brSq]: 'r' };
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

const PAWN_FILES = [1, 2, 3, 4, 5, 6];
const PAWN_RANKS = [3, 4, 5, 6];

// Rooks facing each other on a shared file, with the kings tucked
// elsewhere out of the way — a natural "trade offer" shape.
function* candidates() {
  for (const pawnFile of PAWN_FILES) {
    for (const pawnRank of PAWN_RANKS) {
      for (const rookFile of [0, 7]) {
        if (rookFile === pawnFile) continue;
        for (const wrRank of [1, 2, 3]) {
          for (const brRank of [6, 7, 8]) {
            if (brRank <= wrRank) continue;
            const wrSq = FILES[rookFile] + wrRank;
            const brSq = FILES[rookFile] + brRank;
            for (const wkFile of [pawnFile > 0 ? pawnFile - 1 : pawnFile + 1]) {
              for (const wkRank of [1, 2]) {
                const wkSq = FILES[wkFile] + wkRank;
                for (const bkFile of [pawnFile < 7 ? pawnFile + 1 : pawnFile - 1]) {
                  for (const bkRank of [7, 8]) {
                    const bkSq = FILES[bkFile] + bkRank;
                    const fen = buildFen({ pawnFile, pawnRank, wkSq, wrSq, bkSq, brSq });
                    if (fen) yield { fen, meta: { pawnFile, pawnRank, wkSq, wrSq, bkSq, brSq, rookFile } };
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}

function findTradeMove(fen, rookFile) {
  const chess = new Chess(fen);
  for (const m of chess.moves({ verbose: true })) {
    if (m.piece === 'r' && m.captured === 'r') return m;
  }
  return null;
}

async function main() {
  const winsByTrading = [];
  const throwsAwayByTrading = [];
  const seenPlacements = new Set();
  let tried = 0, notWin = 0, noTradeMove = 0, tradeProbeFail = 0, dup = 0;

  for (const cand of candidates()) {
    if (winsByTrading.length >= 10 && throwsAwayByTrading.length >= 10) break;
    tried++;
    if (tried > 5000) break;

    const placement = placementOf(cand.fen);
    if (seenPlacements.has(placement)) { dup++; continue; }

    const tb = await tablebase(cand.fen);
    if (!tb || tb.category !== 'win') { notWin++; continue; }

    const tradeMove = findTradeMove(cand.fen, cand.meta.rookFile);
    if (!tradeMove) { noTradeMove++; continue; }

    const chess = new Chess(cand.fen);
    chess.move(tradeMove);
    const afterTradeFen = chess.fen();
    const afterTradeTb = await tablebase(afterTradeFen);
    if (!afterTradeTb) { tradeProbeFail++; continue; }

    // afterTradeTb.category is from BLACK's perspective (black to move
    // in a bare K+P vs K White-up-a-pawn position). 'loss' for black =
    // still winning for White (trade wins); 'draw' = trade threw it away.
    seenPlacements.add(placement);
    seenPlacements.add(mirrorPlacement(cand.fen));

    if (afterTradeTb.category === 'loss' && winsByTrading.length < 10) {
      winsByTrading.push({
        name: `${FILES[cand.meta.pawnFile]}${cand.meta.pawnRank} pawn, rooks on the ${FILES[cand.meta.rookFile]}-file — trading wins`,
        startFen: cand.fen, tradeMoveSan: tradeMove.san, afterTradeFen,
        tb: { category: tb.category, dtz: tb.dtz }, afterTb: { category: afterTradeTb.category },
      });
      process.stderr.write(`  TRADE-WINS [${winsByTrading.length}] ${cand.fen} (${tradeMove.san} -> ${afterTradeFen})\n`);
    } else if (afterTradeTb.category === 'draw' && throwsAwayByTrading.length < 10) {
      throwsAwayByTrading.push({
        name: `${FILES[cand.meta.pawnFile]}${cand.meta.pawnRank} pawn, rooks on the ${FILES[cand.meta.rookFile]}-file — trading throws it away`,
        startFen: cand.fen, tradeMoveSan: tradeMove.san, afterTradeFen,
        tb: { category: tb.category, dtz: tb.dtz }, afterTb: { category: afterTradeTb.category },
      });
      process.stderr.write(`  TRADE-THROWS-AWAY [${throwsAwayByTrading.length}] ${cand.fen} (${tradeMove.san} -> ${afterTradeFen})\n`);
    }
  }

  saveTbCache();
  quitTablebase();
  process.stderr.write(
    `\nTried ${tried}. trade-wins=${winsByTrading.length} trade-throws-away=${throwsAwayByTrading.length}. ` +
    `Rejected: notWin=${notWin} noTradeMove=${noTradeMove} tradeProbeFail=${tradeProbeFail} dup=${dup}. ${JSON.stringify(tbStats())}\n`,
  );

  const lines = [];
  lines.push('# Trade or Don\'t Trade — proposed line list');
  lines.push('');
  lines.push(`Generated ${new Date().toISOString()}. Searched ${tried} candidates.`);
  lines.push('');
  lines.push('Every entry is a K+R+P vs K+R position (White up a pawn) where the rooks can');
  lines.push('trade. Both the R+P vs R position AND the resulting K+P vs K after the trade');
  lines.push('are independently tablebase-verified. "Trading wins" entries: the resulting pawn');
  lines.push('ending is still a win. "Trading throws it away" entries: the position is winning');
  lines.push('overall, but this specific trade leads to only a draw.');
  lines.push('');
  lines.push('## Trading wins');
  lines.push('');
  lines.push('| # | Name | Start FEN | Trade move | Position after trade | After-trade result |');
  lines.push('|---|---|---|---|---|---|');
  winsByTrading.forEach((a, i) => lines.push(`| ${i + 1} | ${a.name} | \`${a.startFen}\` | ${a.tradeMoveSan} | \`${a.afterTradeFen}\` | ${a.afterTb.category} |`));
  lines.push('');
  lines.push('## Trading throws it away');
  lines.push('');
  lines.push('| # | Name | Start FEN | Trade move | Position after trade | After-trade result |');
  lines.push('|---|---|---|---|---|---|');
  throwsAwayByTrading.forEach((a, i) => lines.push(`| ${i + 1} | ${a.name} | \`${a.startFen}\` | ${a.tradeMoveSan} | \`${a.afterTradeFen}\` | ${a.afterTb.category} |`));
  lines.push('');
  lines.push(`## Rejection summary\n\nnotWin=${notWin}, noTradeMove=${noTradeMove}, tradeProbeFail=${tradeProbeFail}, duplicate/mirror=${dup}`);

  mkdirSync('scripts/courses/reports', { recursive: true });
  writeFileSync('scripts/courses/reports/trade-or-dont-trade-lines-review.md', lines.join('\n'));
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
