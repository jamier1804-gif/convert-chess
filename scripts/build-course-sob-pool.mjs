// Builds static/pools/course-sob-pool.json: Safe or Blunder drills for each
// course, from the rating test's tablebase-verified position banks
// (content/practice/exam-*.json). The Safe or Blunder page plays them when a
// course opens it (?course=<skill id>).
//
// For every position where the learner is to move this makes up to two
// drills, with every verdict and line computed from the local Syzygy files
// (bin/syzygy via bin/tbserve) and nothing taken on trust:
//   safe     — a move that keeps the position's result (win stays a win,
//              draw stays a draw)
//   blunder  — a move that throws the result away, the mildest one available
//              (a win that becomes a draw before a draw that becomes a loss).
//              Its punishing line is the refuting side's best moves against
//              the other side's best resistance. The page checks the player's
//              moves against one stored move, so a blunder is only used when
//              the refuting move is the ONLY best move at that point, and the
//              line stops at the first move that isn't.
// Positions where the result can't be told from the tablebase (cursed wins,
// blessed losses, too many pieces) are skipped.
//
// Usage: node scripts/build-course-sob-pool.mjs

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';

const LEVELS = [1000, 1200, 1400, 1600, 1800, 2000];
// The Safe or Blunder rating band each ladder level draws from.
const RATING = { 1000: 1150, 1200: 1300, 1400: 1500, 1600: 1700, 1800: 1900, 2000: 2100 };
const MAX_USER_MOVES = 4; // MAX_REFUTATION_USER_MOVES in sobScoring.ts
const ID_BASE = 9_000_000;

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
const probe = (fen) => new Promise((res, rej) => {
  const id = nextId++;
  waiting.set(id, { resolve: res, reject: rej });
  prober.stdin.write(`${JSON.stringify({ id, fen })}\n`);
});

// Seeded, so a rebuild gives the same pool.
let seed = 20261106;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (list) => list[Math.floor(random() * list.length)];

/** A category from the side to move's view: 1 win, 0 draw, -1 loss, null if unclear (cursed/blessed/maybe). */
const value = (category) => (category === 'win' ? 1 : category === 'loss' ? -1 : category === 'draw' ? 0 : null);

const playUci = (chess, uci) => chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

/**
 * The punishing line after `blunderFen` (the refuting side to move), or null.
 * Entries alternate: the player's refutation move, the forced reply, ...
 */
async function punishingLine(blunderFen) {
  const chess = new Chess(blunderFen);
  const line = [];
  for (let user = 0; user < MAX_USER_MOVES; user++) {
    if (chess.isGameOver()) break;
    const lookup = await probe(chess.fen());
    const options = lookup.moves.map((m) => ({ ...m, v: value(m.category) })).filter((m) => m.v !== null);
    if (!options.length) break;
    // The refuting side's result after its move is minus the other side's.
    const best = Math.max(...options.map((m) => -m.v));
    const bestMoves = options.filter((m) => -m.v === best);
    // One stored move is checked, so stop at the first point it isn't unique.
    if (bestMoves.length !== 1) break;
    const move = bestMoves[0];
    playUci(chess, move.uci);
    line.push(move.uci);
    if (chess.isGameOver()) break;
    // The other side resists as long as it can.
    const reply = await probe(chess.fen());
    const replies = reply.moves.map((m) => ({ ...m, v: value(m.category) })).filter((m) => m.v !== null);
    if (!replies.length) break;
    const replyBest = Math.max(...replies.map((m) => -m.v));
    const resisting = replies.filter((m) => -m.v === replyBest)
      .sort((a, b) => Math.abs(b.dtz ?? 0) - Math.abs(a.dtz ?? 0));
    playUci(chess, resisting[0].uci);
    line.push(resisting[0].uci);
  }
  // Must end on the refuting side's move, and have at least one.
  if (line.length % 2 === 0) line.pop();
  return line.length ? line : null;
}

/**
 * Whether the side to move in `fen` (the opponent, just after the player's
 * move) can win a piece outright: a knight, bishop, rook or queen taken with
 * no recapture. Such a "blunder" is obvious (a hanging rook), not the quiet
 * technical mistake the mode is about, so it is never used.
 */
function hangsAPiece(fen) {
  const board = new Chess(fen);
  for (const capture of board.moves({ verbose: true })) {
    if (!capture.captured || capture.captured === 'p') continue;
    const next = new Chess(fen);
    next.move(capture);
    const recaptured = next.moves({ verbose: true }).some((m) => m.to === capture.to && m.captured);
    if (!recaptured) return true;
  }
  return false;
}

const out = [];
const skipped = {};
const skip = (why) => { skipped[why] = (skipped[why] ?? 0) + 1; };
let counter = 0;

for (const level of LEVELS) {
  const bank = JSON.parse(readFileSync(new URL(`../content/practice/exam-${level}.json`, import.meta.url), 'utf-8'));
  for (const p of bank) {
    if (p.sideToPlay !== p.sideToMove) { skip('learner not to move'); continue; }
    let chess;
    try { chess = new Chess(p.fen); } catch { skip('illegal fen'); continue; }
    if (chess.isGameOver()) { skip('already over'); continue; }
    let lookup;
    try { lookup = await probe(p.fen); } catch (error) { skip(`probe: ${error.message}`); continue; }
    const result = value(lookup.category);
    if (result === null || result < 0) { skip('result unclear or lost'); continue; }
    const moves = lookup.moves.map((m) => ({ ...m, after: value(m.category) === null ? null : -value(m.category) }))
      .filter((m) => m.after !== null);
    const keeps = moves.filter((m) => m.after === result);
    const throws = moves.filter((m) => m.after < result);
    if (!keeps.length || !throws.length) { skip('not a real test'); continue; }

    const make = (move, isSafe, line) => {
      const board = new Chess(p.fen);
      const played = playUci(board, move.uci);
      const refutation = line ? playUci(board, line[0]) : null;
      out.push({
        id: ID_BASE + counter++,
        theme: p.theme,
        level,
        fen: p.fen,
        proposed_move_uci: move.uci,
        proposed_move_san: played.san,
        is_safe: isSafe,
        refutation_move_uci: line ? line[0] : null,
        refutation_move_san: refutation ? refutation.san : null,
        pattern_tag: p.theme,
        difficulty: RATING[level],
        continuation_moves_uci: line ? JSON.stringify(line) : null,
        endgame_category: null,
      });
    };

    // The mildest blunder first (a win that becomes a draw), then worse ones.
    // Obvious ones (a piece simply left hanging) are skipped.
    const mildest = Math.max(...throws.map((m) => m.after));
    const ordered = [...throws.filter((m) => m.after === mildest), ...throws.filter((m) => m.after !== mildest)];
    let chosen = null;
    for (const candidate of ordered.sort(() => random() - 0.5).sort((a, b) => b.after - a.after)) {
      const after = new Chess(p.fen);
      playUci(after, candidate.uci);
      if (after.isGameOver()) continue;
      if (hangsAPiece(after.fen())) continue;
      const line = await punishingLine(after.fen());
      if (!line) continue;
      chosen = { candidate, line };
      break;
    }
    if (!chosen) { skip('no quiet blunder with a unique punishment'); continue; }
    make(pick(keeps), true, null);
    make(chosen.candidate, false, chosen.line);

  }
}
prober.kill();

const ids = new Set(out.map((e) => e.id));
if (ids.size !== out.length) throw new Error('duplicate ids');
writeFileSync(new URL('../static/pools/course-sob-pool.json', import.meta.url), `${JSON.stringify(out)}\n`);
const byTheme = {};
for (const e of out) {
  byTheme[e.theme] ??= { safe: 0, blunder: 0 };
  byTheme[e.theme][e.is_safe ? 'safe' : 'blunder']++;
}
console.log(`wrote ${out.length} drills`);
console.table(byTheme);
console.log('skipped', skipped);
