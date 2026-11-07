// Builds static/pools/hold-the-draw-levels.json: Hold the Draw positions by
// ladder level (1200 → 2000+), from the rating test's tablebase-verified
// draw banks (content/practice/exam-*.json). Level 1000 has no draws in
// those banks, so the ladder's 1000 level uses the easiest positions of the
// original pool instead (see holdTheDraw.ts).
//
// Hold the Draw always has White defending, so a bank position where Black
// holds is played colour-flipped (same position, colours swapped, board
// mirrored). When the attacker moves first, the attacker's most testing move
// is played into the round as its opening move. Every verdict comes from
// the local Syzygy files (bin/syzygy via bin/tbserve).
//
// Usage: node scripts/build-hold-the-draw-levels.mjs

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { findSetup } from './lib/retroSetup.mjs';

const LEVELS = [1200, 1400, 1600, 1800, 2000];

// Bank theme -> the Hold the Draw archetype whose label and tips fit it.
const ARCHETYPE = {
  opposition: 'pawn_ending_opposition',
  square: 'pawn_ending_opposition',
  'pawn-race': 'pawn_ending_opposition',
  'king-manoeuvre': 'pawn_ending_opposition',
  'kp-draw': 'pawn_ending_opposition',
  'pawn-majority': 'pawn_ending_opposition',
  'corresponding-squares': 'pawn_ending_opposition',
  'queen-vs-pawn-draw': 'stalemate_resource',
  philidor: 'philidor_rook_defence',
  vancura: 'passive_vs_active_rook',
  'rook-activity': 'passive_vs_active_rook',
};
const SURVIVE = 7; // MIN_SURVIVE_MOVES in holdTheDraw.ts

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

/** The same position with colours swapped and the board mirrored top to bottom. */
function flip(fen) {
  const [board, turn, , ep] = fen.split(' ');
  const rows = board.split('/').reverse().map((row) => [...row].map((c) => (/[a-z]/.test(c) ? c.toUpperCase() : c.toLowerCase())).join(''));
  const flippedEp = ep === '-' ? '-' : `${ep[0]}${9 - Number(ep[1])}`;
  return `${rows.join('/')} ${turn === 'w' ? 'b' : 'w'} - ${flippedEp} 0 1`;
}

// Move categories are from the side to move after the move.
const holds = (category) => !['win', 'maybe-win', 'syzygy-win'].includes(category);
const rank = (category) => (category === 'loss' ? 2 : holds(category) ? 1 : 0);

const out = [];
const skipped = {};
let withOpening = 0;
const skip = (why) => { skipped[why] = (skipped[why] ?? 0) + 1; };
for (const level of LEVELS) {
  const bank = JSON.parse(readFileSync(new URL(`../content/practice/exam-${level}.json`, import.meta.url), 'utf-8'));
  for (const p of bank) {
    if (p.expectedResult !== 'draw') { skip('not a draw'); continue; }
    const archetype = ARCHETYPE[p.theme];
    if (!archetype) { skip(`theme ${p.theme}`); continue; }
    let fen = p.sideToPlay === 'white' ? p.fen : flip(p.fen);
    let preFen = null;
    let openingMove = null;
    try {
      if (new Chess(fen).turn() !== 'w') {
        // The attacker moves first: its most testing move (one that keeps
        // the most winning chances, i.e. the best result for it) opens the round.
        const lookup = await probe(fen);
        const best = Math.max(...lookup.moves.map((m) => rank(m.category)));
        const move = lookup.moves.find((m) => rank(m.category) === best);
        if (!move) { skip('no attacker move'); continue; }
        preFen = fen;
        openingMove = move.uci;
        const game = new Chess(fen);
        game.move({ from: move.uci.slice(0, 2), to: move.uci.slice(2, 4), promotion: move.uci[4] });
        fen = game.fen();
      } else {
        // The defender is to move: open one attacker move earlier, so the
        // attacker plays first and the player reacts (see retroSetup.mjs).
        const setup = await findSetup(fen, 0, probe);
        if (setup) { preFen = setup.fen; openingMove = setup.uci; withOpening++; }
      }
      const game = new Chess(fen);
      if (game.isGameOver()) { skip('already over'); continue; }
      const lookup = await probe(fen);
      if (['loss', 'maybe-loss', 'syzygy-loss'].includes(lookup.category)) { skip('lost for White'); continue; }
      const saving = lookup.moves.filter((m) => holds(m.category)).map((m) => m.uci);
      if (!saving.length) { skip('no holding move'); continue; }
      out.push({
        id: `lvl-${p.id}`,
        level,
        archetype,
        // The exact course theme (several themes share an archetype): course runs match on this.
        theme: p.theme,
        fen,
        preFen,
        opening_move: openingMove,
        shallow_eval: 0,
        deep_eval: 0,
        saving_moves: saving,
        drawn_by: 'tablebase',
        min_accurate_moves: SURVIVE - 1,
        source_game_url: `exam-${level}:${p.theme}`,
        difficulty: 0.5,
        timeLimitSecs: 120,
        moveCap: SURVIVE,
      });
    } catch (error) {
      skip(`probe: ${error.message}`);
    }
  }
}
prober.kill();
console.log(`${withOpening} positions got a new opening move`);

const ids = new Set(out.map((e) => e.id));
if (ids.size !== out.length) throw new Error('duplicate ids');
writeFileSync(new URL('../static/pools/hold-the-draw-levels.json', import.meta.url), `${JSON.stringify(out)}\n`);
const byLevel = {};
for (const e of out) byLevel[e.level] = (byLevel[e.level] ?? 0) + 1;
console.log(`wrote ${out.length} positions`, byLevel);
console.log('skipped', skipped);
