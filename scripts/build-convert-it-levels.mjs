// Builds static/convert-it-levels.json: Convert It positions below (and
// alongside) the original mined pool, so the mode can start at the
// player's level and adapt. Sourced from the rating test's position banks
// (content/practice/exam-*.json), which are already tablebase-verified
// wins graded by Elo level — the same bank the adaptive rating test uses.
//
// Only wins where the learner is to move: Convert It plays the player as
// White, and its grading counts a round as converted at checkmate, so drawn
// targets don't fit. A win for Black to move is the same position with the
// colours swapped (board turned upside down), so those are included
// flipped: it roughly doubles what each course has. Bishop-and-knight mate
// is left out: at 30+ moves it doesn't fit a timed round.
//
// Usage: node scripts/build-convert-it-levels.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { findSetup } from './lib/retroSetup.mjs';

const LEVELS = [1000, 1200, 1400, 1600, 1800, 2000];

// Exam theme -> Convert It type, plus a time limit. Pawn endings get more
// time than the mates: converting them means promoting, then mating.
const THEMES = {
  'queen-mate': { type: 'queen-mate', secs: 90 },
  'rook-mate': { type: 'rook-mate', secs: 100 },
  'ladder-mate': { type: 'ladder-mate', secs: 80 },
  'passed-pawn': { type: 'passed-pawn', secs: 150 },
  'pawn-race': { type: 'pawn-race', secs: 150 },
  opposition: { type: 'opposition', secs: 150 },
  square: { type: 'square', secs: 150 },
  'king-manoeuvre': { type: 'king-manoeuvre', secs: 160 },
  'kp-draw': { type: 'kp-win', secs: 160 },
  'pawn-majority': { type: 'pawn-majority', secs: 160 },
  'queen-vs-pawn': { type: 'queen-vs-pawn', secs: 150 },
  'queen-vs-pawn-draw': { type: 'queen-vs-pawn', secs: 150 },
  lucena: { type: 'rook-pawn-vs-rook', secs: 150 },
  'rook-activity': { type: 'rook-pawn-vs-rook', secs: 150 },
  'corresponding-squares': { type: 'corresponding-squares', secs: 170 },
  'queen-vs-rook': { type: 'queen-vs-rook', secs: 170 },
};

/** The same position with the colours swapped: Black's win becomes White's. */
function flipColours(fen) {
  const [board, turn] = fen.split(' ');
  const flipped = board.split('/').reverse()
    .map((rank) => [...rank].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join(''))
    .join('/');
  return `${flipped} ${turn === 'w' ? 'b' : 'w'} - - 0 1`;
}

// The local tablebase, to find each position's opponent move (see retroSetup.mjs).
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

const out = [];
const skipped = {};
let withOpening = 0;
for (const level of LEVELS) {
  const bank = JSON.parse(readFileSync(new URL(`../content/practice/exam-${level}.json`, import.meta.url), 'utf-8'));
  for (const p of bank) {
    const theme = THEMES[p.theme];
    const why = !theme ? `theme ${p.theme}`
      : p.expectedResult !== 'win' ? 'not a win'
      : p.sideToPlay !== p.sideToMove ? 'learner not to move'
      : null;
    if (why) { skipped[why] = (skipped[why] ?? 0) + 1; continue; }
    const flipped = p.sideToPlay === 'black';
    const fen = flipped ? flipColours(p.fen) : p.fen;
    let chess;
    try { chess = new Chess(fen); } catch { skipped['illegal fen'] = (skipped['illegal fen'] ?? 0) + 1; continue; }
    if (chess.isGameOver()) { skipped['already over'] = (skipped['already over'] ?? 0) + 1; continue; }
    // The opponent plays first: the round opens one Black move earlier.
    const setup = await findSetup(fen, 1, probe);
    if (setup) withOpening++;
    out.push({
      id: flipped ? `lvl-${p.id}-f` : `lvl-${p.id}`,
      type: theme.type,
      // The exact course theme (several themes share a type): course runs match on this.
      theme: p.theme,
      level,
      fen,
      preFen: setup?.fen ?? null,
      openingUci: setup?.uci ?? null,
      // Same tablebase sentinel evalPosition reports for a White-to-move win.
      startCp: 100000 - (p.dtz ?? 0) * 10,
      difficulty: 0.5,
      timeLimitSecs: theme.secs,
      moveCap: 60,
      source: `exam-${level}:${p.theme}${flipped ? ':flipped' : ''}`,
    });
  }
}

prober.kill();
console.log(`${withOpening} of ${out.length} positions open with the opponent's move`);
const ids = new Set(out.map((e) => e.id));
if (ids.size !== out.length) throw new Error('duplicate ids');
writeFileSync(new URL('../static/convert-it-levels.json', import.meta.url), JSON.stringify(out) + '\n');

const byLevel = {};
for (const e of out) byLevel[e.level] = (byLevel[e.level] ?? 0) + 1;
console.log(`wrote ${out.length} positions`, byLevel);
console.log('skipped', skipped);
