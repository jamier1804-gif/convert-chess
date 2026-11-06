// Builds static/pools/course-puzzle-pool.json: "find the move" puzzles for
// each course, from the rating test's tablebase-verified position banks
// (content/practice/exam-*.json). The Puzzles page plays them when a course
// opens it (?course=<skill id>).
//
// A position becomes a puzzle when, with the learner to move, only a few
// moves (at most four) keep the result and at least three don't. The
// accepted moves and the verdict on every other move come from the local
// Syzygy files (bin/syzygy via bin/tbserve), never from judgement:
//   win   — a move keeps the win AND keeps making progress (its DTZ is within
//           four plies of the best move's, the same bar the position banks use)
//   draw  — a move keeps the draw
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

const out = [];
const skipped = {};
const skip = (why) => { skipped[why] = (skipped[why] ?? 0) + 1; };
const seen = new Set();
const counts = {};

for (const level of LEVELS) {
  const bank = JSON.parse(readFileSync(new URL(`../content/practice/exam-${level}.json`, import.meta.url), 'utf-8'));
  for (const p of bank) {
    if (p.sideToPlay !== p.sideToMove) { skip('learner not to move'); continue; }
    if (seen.has(p.fen)) { skip('duplicate'); continue; }
    seen.add(p.fen);
    let chess;
    try { chess = new Chess(p.fen); } catch { skip('illegal fen'); continue; }
    if (chess.isGameOver()) { skip('already over'); continue; }
    let lookup;
    try { lookup = await probe(p.fen); } catch (error) { skip(`probe: ${error.message}`); continue; }
    const result = value(lookup.category);
    if (result === null || result < 0) { skip('result unclear or lost'); continue; }
    const rootDtz = Math.abs(lookup.dtz ?? 0);
    const moves = lookup.moves.map((m) => ({ ...m, after: value(m.category) === null ? null : -value(m.category) }))
      .filter((m) => m.after !== null);
    const good = moves.filter((m) => m.after === result
      && (result === 0 || Math.abs(m.dtz ?? 0) <= rootDtz - 1 + WIN_PROGRESS_SLACK));
    const wrong = moves.length - good.length;
    if (!good.length || good.length > MAX_ANSWERS || wrong < MIN_WRONG) { skip('not a real test'); continue; }

    const sans = good.map((m) => new Chess(p.fen).move({ from: m.uci.slice(0, 2), to: m.uci.slice(2, 4), promotion: m.uci[4] }).san);
    const names = sans.length > 1 ? `${sans.slice(0, -1).join(', ')} or ${sans.at(-1)}` : sans[0];
    const everythingElse = moves.every((m) => good.includes(m) || m.after < result)
      ? (result === 1 ? 'Every other move lets the win slip.' : 'Every other move loses.')
      : 'Every other move gives it away.';
    const subject = good.length === 1 ? names : good.length === 2 ? `Either ${names}` : `Any of ${names}`;
    const why = result === 1
      ? `${subject} keeps the win on track. ${everythingElse}`
      : `${subject} holds the draw. ${everythingElse}`;
    counts[p.theme] = (counts[p.theme] ?? 0) + 1;
    out.push({
      id: `pz-${p.theme}-${counts[p.theme]}`,
      theme: p.theme,
      level,
      fen: p.fen,
      answers: good.map((m) => m.uci),
      sans,
      result: result === 1 ? 'win' : 'draw',
      why,
    });
  }
}

prober.kill();
writeFileSync(new URL('../static/pools/course-puzzle-pool.json', import.meta.url), `${JSON.stringify(out)}\n`);
console.log(`wrote ${out.length} puzzles`, counts);
console.log('skipped', skipped);
