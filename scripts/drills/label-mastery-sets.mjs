#!/usr/bin/env node
// Turns a user-supplied list of positions ("<Side> <fen>" lines under a set
// name: see SETS) into Mastery Test rows,
// written to scripts/drills/mastery-positions.json for seed-mastery-positions.mjs.
//
//   node scripts/drills/label-mastery-sets.mjs scripts/drills/mastery-sets-2026-10-29.txt
//
// The Mastery Test grades every move against the tablebase, so a position
// only works if whoever plays it has a result to fight for. Per the user's
// "auto-fix" choice, each position is labelled from the Lichess tablebase:
//   - bare kings, or more than 7 pieces (no tablebase): dropped
//   - the listed side wins: it plays for the win
//   - the listed side is lost: the other side plays for the win
//     (the computer makes the listed side's move first if it's to move)
//   - a draw where the listed side can't go wrong (every move keeps it) and
//     is to move: the other side plays to hold it after the computer's move,
//     if it isn't the side with more material (holding a draw a pawn or a
//     queen up tests nothing) and then has a way to go wrong; otherwise
//     dropped
//   - any other draw: the listed side plays to hold it

import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { resultOf, moveResults } from '../courses/lib/verifyLesson.mjs';
import { setTablebaseBackend, saveTbCache, quitTablebase } from '../courses/lib/tablebase.mjs';

const SETS = {
  opposition: { theme: 'opposition', lesson: 'opposition-white-to-move' },
  'passed-pawns': { theme: 'passed-pawn', lesson: 'promoting-passed-pawn-1' },
  'pawn-race': { theme: 'pawn-race', lesson: 'pawn-race-1' },
  'vancura-v': { theme: 'vancura', lesson: 'vancura-1' },
  'vancura-s': { theme: 'vancura', lesson: 'vancura-1' },
  'queen-mate': { theme: 'queen-mate', lesson: 'queen-shrink-the-box' },
  'ladder-mates': { theme: 'ladder-mate', lesson: 'two-rook-ladder' },
  'rook-mate': { theme: 'rook-mate', lesson: 'rook-build-the-barrier' },
  'kp-draws': { theme: 'kp-draw', lesson: 'pawn-draws-1' },
  'king-manoeuvres': { theme: 'king-manoeuvre', lesson: 'outflank-round-1' },
  'pawn-play': { theme: 'pawn-majority', lesson: 'outside-passer-1' },
  'queen-vs-pawn': { theme: 'queen-vs-pawn', lesson: 'queen-pawn-1' },
  'corresponding-squares': { theme: 'corresponding-squares', lesson: 'corresponding-squares-1' },
  'queen-vs-pawn-draws': { theme: 'queen-vs-pawn-draw', lesson: 'queen-rook-pawn-1' },
  'bn-mate': { theme: 'bn-mate', lesson: 'bn-mate-1' },
  'queen-vs-rook': { theme: 'queen-vs-rook', lesson: 'qvr-1' },
};
const other = (side) => (side === 'white' ? 'black' : 'white');
const stmOf = (fen) => (fen.split(' ')[1] === 'w' ? 'white' : 'black');

async function canGoWrong(fen, side) {
  const result = await resultOf(fen, side);
  const moves = await moveResults(fen, side);
  return [...moves.values()].some((r) => r !== result);
}

/** { side, result } for the learner, or { drop: reason }. */
async function label(fen, listed) {
  const pieces = fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
  if (pieces <= 2) return { drop: 'bare kings' };
  if (pieces > 7) return { drop: `${pieces} pieces, beyond the tablebase` };
  const result = await resultOf(fen, listed);
  if (result === 'win') return { side: listed, result: 'win' };
  if (result === 'loss') return { side: other(listed), result: 'win' };
  if (stmOf(fen) === listed && !(await canGoWrong(fen, listed))) {
    const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    const board = fen.split(' ')[0];
    const material = (side) => [...board]
      .filter((c) => /[a-z]/i.test(c) && (side === 'white') === (c === c.toUpperCase()))
      .reduce((sum, c) => sum + VALUE[c.toLowerCase()], 0);
    if (material(other(listed)) > material(listed)) return { drop: 'a draw the listed side can\'t go wrong in' };
    // The holder after the computer's move must have a way to go wrong
    // after at least one of its replies.
    for (const move of new Chess(fen).moves({ verbose: true })) {
      const game = new Chess(fen);
      game.move(move);
      if (!game.isGameOver() && await canGoWrong(game.fen(), other(listed))) return { side: other(listed), result: 'draw' };
    }
    return { drop: 'a draw where nobody can go wrong' };
  }
  return { side: listed, result: 'draw' };
}

const rows = [];
const dropped = [];
let set = null;
let n = 0;
setTablebaseBackend('remote');
try {
  for (const line of readFileSync(process.argv[2], 'utf8').trim().split('\n')) {
    if (!line.includes('/')) { set = line.trim(); n = 0; continue; }
    n += 1;
    const [side, ...rest] = line.trim().split(' ');
    const fen = rest.join(' ');
    new Chess(fen); // throws on an illegal position
    const labelled = await label(fen, side.toLowerCase());
    if (labelled.drop) { dropped.push(`${set} ${n}: ${labelled.drop}`); continue; }
    rows.push({ set, n, fen, theme: SETS[set].theme, lesson_slug: SETS[set].lesson, side_to_play: labelled.side, expected_result: labelled.result, flipped: labelled.side !== side.toLowerCase() });
  }
} finally {
  saveTbCache();
  quitTablebase();
}
writeFileSync('scripts/drills/mastery-positions.json', `${JSON.stringify(rows, null, 2)}\n`);
for (const name of Object.keys(SETS)) {
  const kept = rows.filter((row) => row.set === name);
  console.log(`${name}: ${kept.length} kept (${kept.filter((row) => row.flipped).length} played by the other side)`);
}
console.log(`dropped ${dropped.length}:\n  ${dropped.join('\n  ')}`);
