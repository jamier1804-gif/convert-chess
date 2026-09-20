#!/usr/bin/env node
/**
 * scripts/courses/propose-bishop-knight-mate.mjs
 *
 * Line-planning + line-building for Bishop and Knight Mate, in one pass
 * (unlike the other courses, there's no separate "signature-based
 * distinctness" search here — the pedagogical space is small and
 * well-known: light-squared-bishop mates, dark-squared-bishop mates,
 * and the defending king starting either in the middle of the board
 * (needs driving to the corner) or already near the mating corner
 * (finishing phase only)). Every candidate is built through
 * lib/mateLine.mjs's bespoke mate-search + 50-move-rule safety net, and
 * only ships if a genuine, verified-safe checkmate is reached.
 */

import { Chess } from 'chess.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { setTablebaseBackend, tablebase, saveTbCache, tbStats, quitTablebase } from './lib/tablebase.mjs';
import { makeMateRanker, buildMateLine } from './lib/mateLine.mjs';

setTablebaseBackend('local');

const SF_PATH = '/opt/homebrew/bin/stockfish';

// Two bishop-color setups. In each, White K/B/N are placed in a modest
// "ready" formation near the center, and only the defending king's
// square varies — that's the axis that actually changes the lesson
// (driving in from the middle vs finishing near the corner).
const SETUPS = [
  {
    label: 'light-squared bishop',
    wkSq: 'e6', wbSq: 'c4', wnSq: 'd4', // c4 is a light square
    bkSquares: ['e4', 'f4', 'g3', 'h2', 'h1', 'g1'],
  },
  {
    label: 'dark-squared bishop',
    wkSq: 'e6', wbSq: 'd4', wnSq: 'c4', // d4 is a dark square
    bkSquares: ['e4', 'f4', 'f3', 'g2', 'h1', 'g8'],
  },
];

function buildFen({ wkSq, wbSq, wnSq, bkSq }) {
  const squares = new Set([wkSq, wbSq, wnSq, bkSq]);
  if (squares.size !== 4) return null;
  const grid = { [wkSq]: 'K', [wbSq]: 'B', [wnSq]: 'N', [bkSq]: 'k' };
  const FILES = 'abcdefgh';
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

async function main() {
  const mateRanker = makeMateRanker(SF_PATH, { depth: 20 });
  await mateRanker.ready;
  process.stderr.write('Mate ranker ready.\n');

  const accepted = [];
  const rejected = [];

  for (const setup of SETUPS) {
    for (const bkSq of setup.bkSquares) {
      const fen = buildFen({ wkSq: setup.wkSq, wbSq: setup.wbSq, wnSq: setup.wnSq, bkSq });
      if (!fen) { rejected.push({ fen: null, reason: 'square collision' }); continue; }

      let chess;
      try { chess = new Chess(fen); } catch { rejected.push({ fen, reason: 'illegal FEN' }); continue; }
      if (chess.isCheckmate() || chess.isStalemate() || chess.inCheck()) { rejected.push({ fen, reason: 'terminal/check at start' }); continue; }

      const tb = await tablebase(fen);
      if (!tb || tb.category !== 'win') { rejected.push({ fen, reason: `not a win (category=${tb?.category})` }); continue; }

      process.stderr.write(`\nBuilding mate line for ${setup.label}, defending king ${bkSq}: ${fen}\n`);
      let result;
      try {
        result = await buildMateLine(fen, mateRanker, (s) => process.stderr.write(s + '\n'), 80);
      } catch (e) {
        rejected.push({ fen, reason: `mate line build failed: ${e.message}` });
        continue;
      }

      const moves = Math.ceil(result.mateInPlies / 2);
      accepted.push({
        name: `${setup.label} — defending king starts on ${bkSq} (mate in ${moves} moves)`,
        startFen: fen,
        mateInPlies: result.mateInPlies,
      });
      process.stderr.write(`  ACCEPT — checkmate in ${result.mateInPlies} plies (${moves} moves)\n`);
    }
  }

  mateRanker.quit();
  saveTbCache();
  quitTablebase();
  process.stderr.write(`\nAccepted ${accepted.length}. Rejected ${rejected.length}. ${JSON.stringify(tbStats())}\n`);

  const lines = [];
  lines.push('# Bishop and Knight Mate — proposed line list');
  lines.push('');
  lines.push(`Generated ${new Date().toISOString()}.`);
  lines.push('');
  lines.push('Every accepted line was built through a bespoke mate-search (Stockfish\'s own');
  lines.push('reported mate distance, re-queried after each WDL-verified candidate move — local');
  lines.push('Syzygy has no DTZ to lean on for "fastest mate") and passed a 50-move-rule safety');
  lines.push('net: chess.js\'s own isDraw() must never fire before the final position, and the');
  lines.push('final position must be an exact isCheckmate(). Nothing here trusts the tablebase\'s');
  lines.push('WDL bit alone for the 50-move question, since WDL tables don\'t encode the halfmove');
  lines.push('counter at all.');
  lines.push('');
  lines.push('## Accepted candidates');
  lines.push('');
  lines.push('| # | Name | Start FEN | Mate in (plies) |');
  lines.push('|---|---|---|---|');
  accepted.forEach((a, i) => lines.push(`| ${i + 1} | ${a.name} | \`${a.startFen}\` | ${a.mateInPlies} |`));
  lines.push('');
  lines.push('## Rejected candidates');
  lines.push('');
  lines.push('| FEN | Reason |');
  lines.push('|---|---|');
  rejected.forEach((r) => lines.push(`| \`${r.fen ?? '—'}\` | ${r.reason} |`));

  mkdirSync('scripts/courses/reports', { recursive: true });
  writeFileSync('scripts/courses/reports/bishop-knight-mate-lines-review.md', lines.join('\n'));
}

main().catch((e) => {
  process.stderr.write(`FATAL ${e && e.stack ? e.stack : String(e)}\n`);
  process.exit(1);
});
