// Build the rating test's puzzle rounds: for every approved rating-test
// position, the first moment on best play where the learner has exactly one
// move that keeps the result (or, in the mate themes, exactly one move that
// mates). That moment is the puzzle; the opponent's move into it is its setup.
//
// Every verdict comes from our local 3-4-5 Syzygy files (bin/syzygy, probed by
// bin/tbserve), so nothing here guesses. Re-run after approving positions:
//   node scripts/build-rating-puzzles.mjs
// Writes src/lib/server/ratingPuzzles.json (server-only: it holds the answers).

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';

const OUT = resolve('src/lib/server/ratingPuzzles.json');
const MATE_THEMES = new Set(['queen-mate', 'rook-mate', 'ladder-mate', 'bn-mate']);
/**
 * Learner moves to follow before giving up on a position. The mate themes
 * stay the theme all the way to mate; anything else drifts away from its
 * technique within a few moves (a Lucena line ends with a pawn promoting),
 * so its puzzle has to come early.
 */
const MAX_WALK = { mate: 60, other: 3 };
/** An only move out of one or two legal moves is no puzzle. */
const MIN_LEGAL = 3;

const env = Object.fromEntries(readFileSync('.env', 'utf8').split('\n').filter((l) => l.includes('='))
  .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const headers = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` };

const rows = [];
for (let from = 0; ; from += 1000) {
  const response = await fetch(`${env.PUBLIC_SUPABASE_URL}/rest/v1/practice_positions?select=id,fen,theme,side_to_play,expected_result&approved=eq.true`, { headers: { ...headers, Range: `${from}-${from + 999}` } });
  const page = await response.json();
  rows.push(...page);
  if (page.length < 1000) break;
}

// ── Local prober ────────────────────────────────────────────────────────
const prober = spawn(resolve('bin/tbserve'), ['--path', resolve('bin/syzygy')], { stdio: ['pipe', 'pipe', 'inherit'] });
const waiting = new Map();
let nextId = 1;
createInterface({ input: prober.stdout }).on('line', (line) => {
  const message = JSON.parse(line);
  const entry = waiting.get(message.id);
  waiting.delete(message.id);
  if (message.error) entry.reject(new Error(message.error));
  else entry.resolve(message);
});
const cache = new Map();
function probe(fen) {
  const key = fen.split(' ').slice(0, 4).join(' ');
  if (!cache.has(key)) {
    cache.set(key, new Promise((res, rej) => {
      const id = nextId++;
      waiting.set(id, { resolve: res, reject: rej });
      prober.stdin.write(`${JSON.stringify({ id, fen })}\n`);
    }));
  }
  return cache.get(key);
}

// Move categories are from the side to move after the move.
const keepsWin = (category) => category === 'loss';
const keepsDraw = (category) => !['win', 'maybe-win', 'syzygy-win'].includes(category);

function play(fen, uci) {
  const game = new Chess(fen);
  const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return { fen: game.fen(), game, move };
}

/**
 * Answers that aren't the technique: taking a hanging piece is an only move
 * nobody has to find, and once a pawn promotes the ending is a different one.
 */
const notTheTechnique = (fen, uci) => {
  const { move } = play(fen, uci);
  return !!move.promotion || ['r', 'q', 'b', 'n'].includes(move.captured);
};
const pieceCount = (fen) => fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;

/** The defender's (or, in a draw, the attacker's) most stubborn reply. */
function opponentMove(lookup, goal) {
  if (goal === 'draw') {
    // The attacker keeps trying: any move that doesn't lose, preferring wins on the board.
    const ranked = [...lookup.moves].sort((a, b) => rank(b.category) - rank(a.category));
    return ranked[0]?.uci;
  }
  // The defender: the longest resistance among its best results.
  const best = Math.max(...lookup.moves.map((m) => rank(m.category)));
  return lookup.moves.filter((m) => rank(m.category) === best)
    .sort((a, b) => Math.abs(b.dtz ?? 0) - Math.abs(a.dtz ?? 0))[0]?.uci;
}
// For the side that played the move: a move whose category (next mover) is 'loss' is best.
const rank = (category) => (category === 'loss' ? 2 : keepsDraw(category) ? 1 : 0);

async function puzzleFor(row) {
  const mate = MATE_THEMES.has(row.theme) && row.expected_result === 'win';
  const goal = row.expected_result;
  const learner = row.side_to_play === 'white' ? 'w' : 'b';
  let fen = row.fen;
  let setup = null;
  let seen = 0;
  for (let step = 0; step < (mate ? MAX_WALK.mate : MAX_WALK.other) * 2; step++) {
    const game = new Chess(fen);
    if (game.isGameOver()) return null;
    const lookup = await probe(fen);
    if (game.turn() !== learner) {
      const uci = opponentMove(lookup, goal);
      if (!uci) return null;
      setup = { fen, uci };
      fen = play(fen, uci).fen;
      continue;
    }
    seen += 1;
    const legal = lookup.moves.length;
    const keeping = lookup.moves.filter((m) => (goal === 'win' ? keepsWin : keepsDraw)(m.category));
    if (!keeping.length) return null; // the bank's verdict and the tablebase disagree: skip it
    if (mate) {
      const mating = keeping.filter((m) => play(fen, m.uci).game.isCheckmate());
      if (mating.length === 1 && legal >= MIN_LEGAL) return { fen, setup, answers: [mating[0].uci], kind: 'mate-in-1', depth: seen };
      if (mating.length > 1) return null; // mate in one with several answers: past the point
    } else if (keeping.length === 1 && legal >= MIN_LEGAL && !notTheTechnique(fen, keeping[0].uci) && pieceCount(fen) === pieceCount(row.fen)) {
      return { fen, setup, answers: [keeping[0].uci], kind: 'only-move', depth: seen };
    }
    // Carry on along best play: the fastest win, or any holding move.
    const next = goal === 'win'
      ? [...keeping].sort((a, b) => Math.abs(a.dtz ?? 0) - Math.abs(b.dtz ?? 0))[0]
      : keeping[0];
    const after = play(fen, next.uci);
    if (after.move.promotion || after.game.isGameOver()) return null;
    setup = null;
    fen = after.fen;
  }
  return null;
}

const out = {};
const tally = {};
let done = 0;
for (const row of rows) {
  let puzzle = null;
  try { puzzle = await puzzleFor(row); } catch (error) { console.warn(row.id, error.message); }
  const key = `${row.theme} (${row.expected_result})`;
  tally[key] ??= { positions: 0, puzzles: 0 };
  tally[key].positions += 1;
  if (puzzle) {
    tally[key].puzzles += 1;
    out[row.id] = { fen: puzzle.fen, setup: puzzle.setup, answers: puzzle.answers, kind: puzzle.kind };
  }
  if (++done % 100 === 0) console.log(`${done}/${rows.length}`);
}
prober.kill();
writeFileSync(OUT, `${JSON.stringify(out)}\n`);
for (const [key, value] of Object.entries(tally).sort()) console.log(`${key.padEnd(36)} ${value.puzzles}/${value.positions}`);
console.log(`wrote ${Object.keys(out).length} puzzles to ${OUT}`);
