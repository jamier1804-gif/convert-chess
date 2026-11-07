// Builds static/pools/course-puzzle-pool.json: multi-move "find the move"
// puzzles for each course, from the rating test's tablebase-verified position
// banks (content/practice/exam-*.json). The Puzzles page plays them when a
// course opens it (?course=<skill id>).
//
// A puzzle is a short line, two to four of the player's moves long, like the
// puzzles on chess.com: the player finds a move, the opponent answers, the
// player finds the next one, and so on. Every move comes from the local
// Syzygy files (bin/syzygy via bin/tbserve), never from judgement:
//   win   — a move keeps the win AND keeps making progress (its DTZ is within
//           four plies of the best move's, the same bar the position banks use)
//   draw  — a move keeps the draw
// A step must be a real test (at most four moves pass, at least three fail).
// Only the last step may accept more than one move, because the opponent's
// reply is stored for one move only. The opponent plays its most resisting
// reply, then the one that leaves the player the hardest next choice.
//
// Themes with too few multi-move lines also keep their one-move puzzles.
//
// Each puzzle starts one opponent move earlier, so the player watches the
// opponent move and then reacts: findSetup() looks for a position and an
// opponent move that lead to the puzzle position, where that move is a
// plausible one (it keeps the result and is among the opponent's most
// resisting). A puzzle with no such move is left out.
//
// Usage: node scripts/build-course-puzzle-pool.mjs

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';

const LEVELS = [1200, 1400, 1600, 1800, 2000];
const MAX_ANSWERS = 4;
const MIN_WRONG = 3;
const WIN_PROGRESS_SLACK = 4;
const MAX_STEPS = 4;
const MIN_PER_THEME = 12;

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

/** A category from the side to move's view: 1 win, 0 draw, -1 loss, null if unclear. */
const value = (category) => (category === 'win' ? 1 : category === 'loss' ? -1 : category === 'draw' ? 0 : null);
const play = (fen, uci) => { const c = new Chess(fen); const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); return { fen: c.fen(), move: m, over: c.isGameOver() }; };

/** The player's choice in `fen`: moves that pass and the count that fail, or null if it isn't a real test. */
async function choice(fen, result) {
  let chess;
  try { chess = new Chess(fen); } catch { return null; }
  if (chess.isGameOver()) return null;
  const lookup = await probe(fen);
  if (value(lookup.category) !== result) return null;
  const rootDtz = Math.abs(lookup.dtz ?? 0);
  const moves = lookup.moves.map((m) => ({ ...m, after: value(m.category) === null ? null : -value(m.category) })).filter((m) => m.after !== null);
  const good = moves.filter((m) => m.after === result && (result === 0 || Math.abs(m.dtz ?? 0) <= rootDtz - 1 + WIN_PROGRESS_SLACK));
  const wrong = moves.length - good.length;
  if (!good.length || good.length > MAX_ANSWERS || wrong < MIN_WRONG) return null;
  return { good, wrong };
}

/** The opponent's reply in `fen` (it is to move): most resisting, then hardest for the player. */
async function reply(fen, result) {
  const lookup = await probe(fen);
  // Each move's category is from the player's view (they move next).
  const moves = lookup.moves.map((m) => ({ ...m, lv: value(m.category) })).filter((m) => m.lv !== null);
  if (!moves.length) return null;
  const worst = Math.min(...moves.map((m) => m.lv));
  let candidates = moves.filter((m) => m.lv === worst);
  if (worst === 1) {
    const longest = Math.max(...candidates.map((m) => Math.abs(m.dtz ?? 0)));
    candidates = candidates.filter((m) => Math.abs(m.dtz ?? 0) >= longest - 2);
  }
  let best = null;
  for (const m of candidates) {
    const child = play(fen, m.uci);
    if (child.over) continue;
    const c = await choice(child.fen, result);
    const score = c ? c.good.length * 100 - c.wrong : 1000; // a position that's no test sorts last
    if (!best || score < best.score) best = { m, score, fen: child.fen };
  }
  return best;
}

/** Squares as chess.js names them. */
const FILES = 'abcdefgh';
const squares = [];
for (let r = 1; r <= 8; r++) for (const f of FILES) squares.push(`${f}${r}`);

/**
 * The opponent's last move: a position `setupFen` (opponent to move) and a
 * move `uci` that lead to `fen`, or null. Only quiet moves (no captures).
 */
async function findSetup(fen, result) {
  const base = new Chess(fen);
  const mover = base.turn() === 'w' ? 'b' : 'w'; // the opponent moves in the setup
  const placement = fen.split(' ')[0];
  const found = [];
  for (const t of squares) {
    const piece = base.get(t);
    if (!piece || piece.color !== mover) continue;
    for (const s of squares) {
      if (s === t || base.get(s)) continue;
      if (piece.type === 'p' && (s[1] === '1' || s[1] === '8')) continue;
      const pre = new Chess(fen);
      pre.remove(t);
      if (!pre.put({ type: piece.type, color: piece.color }, s)) continue;
      let setup;
      try { setup = new Chess(`${pre.fen().split(' ')[0]} ${mover} - - 0 1`); } catch { continue; }
      // The other side's king can't be in check with the opponent to move.
      const kingSq = squares.find((q) => { const x = setup.get(q); return x?.type === 'k' && x.color !== mover; });
      if (!kingSq || setup.isAttacked(kingSq, mover)) continue;
      const move = setup.moves({ verbose: true }).find((m) => m.from === s && m.to === t && !m.captured && !m.promotion);
      if (!move) continue;
      const after = new Chess(setup.fen()); after.move(move);
      if (after.fen().split(' ')[0] !== placement || after.turn() === mover) continue;
      found.push({ setupFen: setup.fen(), uci: `${s}${t}` });
    }
  }
  let best = null;
  for (const c of found) {
    let lookup;
    try { lookup = await probe(c.setupFen); } catch { continue; }
    const mine = lookup.moves.find((m) => m.uci === c.uci);
    if (!mine || value(mine.category) !== result) continue; // the move must keep the result
    const worst = Math.min(...lookup.moves.map((m) => (value(m.category) ?? 9)));
    if (value(mine.category) !== worst) continue; // and be among the opponent's best
    const resist = Math.abs(mine.dtz ?? 0);
    if (!best || resist > best.resist) best = { ...c, resist };
  }
  return best ? { fen: best.setupFen, uci: best.uci } : null;
}

const out = [];
const skipped = {};
const skip = (why) => { skipped[why] = (skipped[why] ?? 0) + 1; };
const seen = new Set();
const byTheme = {};

for (const level of LEVELS) {
  const bank = JSON.parse(readFileSync(new URL(`../content/practice/exam-${level}.json`, import.meta.url), 'utf-8'));
  for (const p of bank) {
    if (p.sideToPlay !== p.sideToMove) { skip('learner not to move'); continue; }
    if (seen.has(p.fen)) { skip('duplicate'); continue; }
    seen.add(p.fen);
    let root;
    try { root = await probe(p.fen); } catch (error) { skip(`probe: ${error.message}`); continue; }
    const result = value(root.category);
    if (result === null || result < 0) { skip('result unclear or lost'); continue; }

    const steps = [];
    let fen = p.fen;
    for (let k = 0; k < MAX_STEPS; k++) {
      const c = await choice(fen, result);
      if (!c) break;
      const sans = c.good.map((m) => play(fen, m.uci).move.san);
      const names = sans.length > 1 ? `${sans.slice(0, -1).join(', ')} or ${sans.at(-1)}` : sans[0];
      const subject = sans.length === 1 ? names : sans.length === 2 ? `Either ${names}` : `Any of ${names}`;
      steps.push({
        answers: c.good.map((m) => m.uci),
        sans,
        reply: null,
        replySan: null,
        why: `${subject} ${result === 1 ? 'keeps the win on track' : 'holds the draw'}. ${result === 1 ? 'Every other move lets the win slip.' : 'Every other move loses.'}`,
      });
      if (c.good.length > 1) break; // the opponent's answer is stored for one move only
      const mine = play(fen, c.good[0].uci);
      if (mine.over || mine.move.promotion) break;
      const r = await reply(mine.fen, result);
      if (!r) break;
      steps.at(-1).reply = r.m.uci;
      steps.at(-1).replySan = play(mine.fen, r.m.uci).move.san;
      fen = r.fen;
    }
    // The puzzle ends on the player's move: drop a trailing reply with nothing after it.
    if (steps.length) { steps.at(-1).reply = null; steps.at(-1).replySan = null; }
    if (!steps.length) { skip('not a real test'); continue; }
    byTheme[p.theme] = (byTheme[p.theme] ?? 0) + 1;
    out.push({ id: `pz-${p.theme}-${byTheme[p.theme]}`, theme: p.theme, level, fen: p.fen, result: result === 1 ? 'win' : 'draw', steps });
  }
}

// Prefer lines of two or more moves; a theme short of them keeps its one-move puzzles.
const multi = out.filter((e) => e.steps.length >= 2);
const multiByTheme = {};
for (const e of multi) multiByTheme[e.theme] = (multiByTheme[e.theme] ?? 0) + 1;
const keep = out.filter((e) => e.steps.length >= 2 || (multiByTheme[e.theme] ?? 0) < MIN_PER_THEME);

let withSetup = 0;
for (const e of keep) {
  const setup = await findSetup(e.fen, e.result === 'win' ? 1 : 0);
  if (setup) { e.setup = setup; withSetup++; }
}
console.log(`${withSetup} of ${keep.length} puzzles start with an opponent move`);
// Every puzzle starts on the opponent's move; the few without one are left out.
for (let i = keep.length - 1; i >= 0; i--) if (!keep[i].setup) keep.splice(i, 1);

prober.kill();
writeFileSync(new URL('../static/pools/course-puzzle-pool.json', import.meta.url), `${JSON.stringify(keep)}\n`);
const lens = {};
for (const e of keep) lens[e.steps.length] = (lens[e.steps.length] ?? 0) + 1;
const counts = {};
for (const e of keep) counts[e.theme] = (counts[e.theme] ?? 0) + 1;
console.log(`wrote ${keep.length} puzzles (${out.length} before filtering)`, 'moves per puzzle', lens);
console.log(counts, 'multi-move per theme', multiByTheme);
console.log('skipped', skipped);
